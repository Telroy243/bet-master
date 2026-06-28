const CACHE_NAME = 'betting-master-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/db.js',
  '/historique.html',
  '/coach.html',
  '/parametres.html',
  '/normal.html',
  '/montante.html',
  '/manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});
