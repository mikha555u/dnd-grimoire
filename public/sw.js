const CACHE_NAME = 'grimoire-pwa-v14';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './data/compendium.json',
  './data/spells-full.json',
  './data/monsters.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('grimoire-pwa-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never intercept Firebase Realtime Database or cross-origin APIs
  if (
    url.origin !== self.location.origin ||
    url.hostname.endsWith('firebasedatabase.app') ||
    url.hostname.endsWith('firebaseio.com')
  ) {
    return;
  }

  // Network-first with 6s timeout for HTML navigations so mobile/VPN never hangs
  if (request.mode === 'navigate') {
    event.respondWith(
      new Promise((resolve) => {
        let settled = false;
        const fallback = () => {
          if (settled) return;
          settled = true;
          caches
            .match('./index.html')
            .then((m) => m || caches.match('./'))
            .then((m) => resolve(m || fetch(request)));
        };
        const timer = setTimeout(fallback, 6000);
        fetch(request)
          .then((res) => {
            clearTimeout(timer);
            if (!settled) {
              settled = true;
              if (res.ok) {
                const copy = res.clone();
                caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)).catch(() => {});
              }
              resolve(res);
            }
          })
          .catch(() => {
            clearTimeout(timer);
            fallback();
          });
      })
    );
    return;
  }

  // Cache-first + background revalidate for static assets & compendium JSON
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
