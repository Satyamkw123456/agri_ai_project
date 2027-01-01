const CACHE_NAME = 'satyam-agro-shell-v5';
const OFFLINE_URL = '/offline';
const STATIC_ASSETS = [
  OFFLINE_URL,
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/favicon-32.png',
  '/icons/app-icon-192.png',
  '/icons/app-icon-512.png',
  '/brand/satyam-agrotech-symbol.svg',
  '/brand/satyam-agrotech-horizontal.svg',
  '/brand/satyam-agrotech-dark.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(STATIC_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data?.type === 'CLEAR_USER_CACHE') {
    // Wipe any runtime navigation caches on logout while preserving static shell assets
    event.waitUntil(
      caches.open(CACHE_NAME).then(async (cache) => {
        const requests = await cache.keys();
        await Promise.all(
          requests
            .filter((req) => {
              const pathname = new URL(req.url).pathname;
              return pathname.startsWith('/dashboard') || pathname.startsWith('/admin');
            })
            .map((req) => cache.delete(req))
        );
      })
    );
  }
});

// Cache-first ONLY for static public assets; never cache private API JSON across users.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) return;

  if (/\.(png|jpg|jpeg|webp|svg|ico|woff2?|webmanifest)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return res;
          })
      )
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        return (await caches.match(OFFLINE_URL)) || Response.error();
      })
    );
  }
});

self.addEventListener('push', (event) => {
  if (!event.data) return;
  try {
    const data = event.data.json();
    event.waitUntil(
      self.registration.showNotification(data.title || 'Satyam Agrotech Alert', {
        body: data.body || '',
        icon: '/icons/app-icon-192.png',
        badge: '/icons/app-icon-192.png',
        data: { url: data.url || '/dashboard' },
      })
    );
  } catch {
    // ignore malformed push payload
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data?.url || '/dashboard';
  event.waitUntil(self.clients.openWindow(target));
});
