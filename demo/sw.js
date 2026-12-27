/* Offline cache for the graphics preview only. It uses its own cache name
   and scope (/demo/), and never deletes the live game's cache. */
var VERSION='booz-preview-v1';
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(['./','/assets/three.min.js']);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){
    return k.indexOf('booz-preview-')===0&&k!==VERSION?caches.delete(k):null;}));}).then(function(){return self.clients.claim();}));
});
/* network first: a preview must always show the newest build */
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(function(x){
    if(x.ok){var y=x.clone();caches.open(VERSION).then(function(c){c.put(r,y);});}return x;
  }).catch(function(){return caches.match(r,{ignoreSearch:true});}));
});
