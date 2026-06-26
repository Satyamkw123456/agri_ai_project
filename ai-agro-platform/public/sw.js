self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'scan-queue-sync') {
    event.waitUntil(syncScans());
  }
});

self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      vibrate: [100, 50, 100],
      data: {
        dateOfArrival: Date.now(),
        primaryKey: '2'
      }
    };
    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

async function syncScans() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('agro-db', 2);
    request.onerror = () => reject('IndexedDB open error');
    request.onsuccess = async (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('scan-queue')) return resolve();
      const transaction = db.transaction(['scan-queue'], 'readwrite');
      const store = transaction.objectStore('scan-queue');
      const getAllRequest = store.getAll();

      getAllRequest.onsuccess = async () => {
        const queue = getAllRequest.result;
        if (queue.length === 0) return resolve();

        try {
          for (const msg of queue) {
            let endpoint = '';
            if (msg.type === 'DISEASE_SCAN') {
              // TODO: Inject env vars into static sw.js at build time for production
              endpoint = (self.location.origin.includes('localhost:3000') ? 'http://localhost:5000' : self.registration.scope.replace(/\/$/, '')) + '/api/scan/detect';
            }
            
            if (endpoint) {
              const formData = new FormData();
              if (msg.image) formData.append('image', msg.image);
              if (msg.cropType) formData.append('cropType', msg.cropType);

              const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${msg.token}` },
                body: formData
              });
              
              if (res.ok) {
                const delTransaction = db.transaction(['scan-queue'], 'readwrite');
                delTransaction.objectStore('scan-queue').delete(msg.id);
                const clients = await self.clients.matchAll();
                clients.forEach(c => c.postMessage({ type: 'SCAN_SYNCED', scanId: msg.id }));
              }
            }
          }
          resolve();
        } catch (err) {
          console.error('SW Sync failed:', err);
          reject(err);
        }
      };
    };
  });
}