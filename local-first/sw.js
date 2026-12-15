const CACHE_NAME = 'sm-local-suite-v3';
const ROOT = new URL('./', self.location.href).pathname;
const APPS = ['LocalVault', 'HireLens', 'StudyOS', 'ShopLocal', 'HealthDesk', 'EventPort', 'CodeCanvas'];
const SHELL = [
  ROOT,
  ROOT + 'index.html',
  ROOT + 'style.css',
  ROOT + 'app.js',
  ROOT + 'icon.svg',
  ...APPS.flatMap((name) => [ROOT + name + '/', ROOT + name + '/index.html', ROOT + name + '/manifest.webmanifest', ROOT + name + '/icon.svg'])
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('sm-local-suite-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(ROOT));
    })
  );
});
