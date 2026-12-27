/* BOOZ Ride offline cache.
   The game shell (page, three.js, icons, manifest) is precached on
   install; same-origin assets are then served cache-first and the
   page itself network-first with a cache fallback, so a repeat visit
   loads fast and keeps working on a flaky connection. Bump VERSION
   whenever the shell changes so old caches are dropped on activate. */
var VERSION = 'booz-ride-v8';
var SHELL = [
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
          /* only this worker's own old copies: /demo/ keeps its own */
          return key !== VERSION && key.indexOf('booz-ride-') === 0 ? caches.delete(key) : null;
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  /* the staff app and the coupon API always come fresh from the server */
  if (url.origin === self.location.origin && /^\/(api|admin)(\/|$)/.test(url.pathname)) return;

  /* The main address forwards to the game at /demo/, which keeps its own
     offline copy. Offline, send the rider there directly. /?classic=1 opens
     the earlier look and needs a connection. */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(function () {
        return url.pathname.indexOf('/demo') === 0 ? Response.error() : Response.redirect('/demo/', 302);
      })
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
