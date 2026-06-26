'use client';

import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface AgroDB extends DBSchema {
  'scan-queue': {
    key: string;
    value: {
      id: string;
      type: string;
      payload: Record<string, unknown>;
      timestamp: number;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<AgroDB>> | null = null;

if (typeof window !== 'undefined') {
  dbPromise = openDB<AgroDB>('agro-db', 1, {
    upgrade(db) {
      db.createObjectStore('scan-queue', { keyPath: 'id' });
    },
  });
}

export const offlineService = {
  queueMessage: async (type: string, payload: Record<string, unknown>) => {
    if (!dbPromise) return;
    const db = await dbPromise;
    const newMessage = {
      id: Math.random().toString(36).substring(7),
      type,
      payload,
      timestamp: Date.now()
    };
    await db.put('scan-queue', newMessage);

    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await (registration as any).sync.register('scan-queue-sync');
      } catch (err) {
        console.error('Background Sync registration failed:', err);
      }
    }
    return true;
  },

  getQueue: async () => {
    if (!dbPromise) return [];
    const db = await dbPromise;
    return await db.getAll('scan-queue');
  },

  clearQueue: async () => {
    if (!dbPromise) return;
    const db = await dbPromise;
    await db.clear('scan-queue');
  },

  removeMessage: async (id: string) => {
    if (!dbPromise) return;
    const db = await dbPromise;
    await db.delete('scan-queue', id);
  },

  sync: async () => {
    // This sync logic will mostly run inside the Service Worker.
    // However, we provide a fallback for browsers that don't support Background Sync
    if (!dbPromise) return;
    const db = await dbPromise;
    const queue = await db.getAll('scan-queue');
    if (queue.length === 0) return;

    for (const msg of queue) {
      try {
        // In reality, map msg.type to the correct API endpoint.
        // E.g., if type === 'DISEASE_SCAN', POST to /api/disease-detect
        let endpoint = '';
        if (msg.type === 'DISEASE_SCAN') {
            endpoint = '/api/disease-detect';
        }
        
        if (endpoint) {
           const res = await fetch(endpoint, {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify(msg.payload)
           });
           if (res.ok) {
             await db.delete('scan-queue', msg.id);
           }
        }
      } catch (err) {
        console.error('Sync failed for message', msg.id, err);
      }
    }
  }
};

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    // We only call this fallback if SyncManager is not supported.
    if (!('SyncManager' in window)) {
       offlineService.sync();
    }
  });
}
