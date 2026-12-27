/* BOOZ Ride offline cache.
   The game shell (page, three.js, icons, manifest) is precached on
   install; same-origin assets are then served cache-first and the
   page itself network-first with a cache fallback, so a repeat visit
   loads fast and keeps working on a flaky connection. Bump VERSION
   whenever the shell changes so old caches are dropped on activate. */
var VERSION = 'booz-ride-v2';
var SHELL = [
  '/',
  '/index.html',
  '/assets/three.min.js',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/icon-180.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION)
      .then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === VERSION ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  /* Page navigations: fresh copy when online, cached shell offline. */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          var copy = res.clone();
          caches.open(VERSION).then(function (cache) { cache.put('/', copy); });
          return res;
        })
        .catch(function () { return caches.match('/'); })
    );
    return;
  }

  /* Same-origin assets (three.js, icons): cache-first. */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(VERSION).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        });
      })
    );
    return;
  }

  /* Cross-origin (web fonts): network-first, cached copy as fallback. */
  event.respondWith(
    fetch(req)
      .then(function (res) {
        var copy = res.clone();
        caches.open(VERSION).then(function (cache) { cache.put(req, copy); });
        return res;
      })
      .catch(function () { return caches.match(req); })
  );
});
