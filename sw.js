const CACHE_NAME = 'sherlock-v1.6.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// Installation
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activation
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
    ))
  );
  self.clients.claim();
});

// Interception réseau : réseau d'abord, copie en cache au passage, cache en secours.
// La base d'accords commune (mylittlecellar.app/accords.js) est gardée pour le hors-ligne.
const ACCORDS_URL = 'https://mylittlecellar.app/accords.js';
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const aGarder = url.origin === self.location.origin || req.url.startsWith(ACCORDS_URL);
  event.respondWith(
    fetch(req)
      .then(response => {
        if (aGarder && (response.ok || response.type === 'opaque')) {
          const copie = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copie));
        }
        return response;
      })
      .catch(() => caches.match(req, { ignoreSearch: url.origin === self.location.origin })
        .then(cached => cached || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
