/* Offline cache for the game at /demo/, which the main address opens. Own
   cache name and scope. FILES is written by tools/build-demo.py. */
var VERSION='booz-preview-v2';
var FILES=["manifest.webmanifest","look/bridge.js","look/crowd.js","look/festival.js","look/img/crowd_atlas.webp","look/img/crowd_normal.webp","look/img/grass_arm.webp","look/img/grass_dif.webp","look/img/grass_nor.webp","look/img/lane_arm.webp","look/img/lane_dif.webp","look/img/lane_nor.webp","look/img/palmbark_arm.webp","look/img/palmbark_dif.webp","look/img/palmbark_nor.webp","look/img/pave_arm.webp","look/img/pave_dif.webp","look/img/pave_nor.webp","look/img/plaster_arm.webp","look/img/plaster_dif.webp","look/img/plaster_nor.webp","look/img/rider_cloth.webp","look/img/rider_cloth_n.webp","look/img/rider_hair.webp","look/img/rider_skin.webp","look/img/sand_arm.webp","look/img/sand_dif.webp","look/img/sand_nor.webp","look/img/sky_bld_aux.webp","look/img/sky_bld_color.webp","look/img/sky_evening.webp","look/img/sky_evening_s.webp","look/img/sky_morning.webp","look/img/sky_morning_s.webp","look/img/thatch_arm.webp","look/img/thatch_dif.webp","look/img/thatch_nor.webp","look/img/tree_atlas.webp","look/img/wall_arm.webp","look/img/wall_dif.webp","look/img/wall_nor.webp","look/img/water_n.webp","look/landmarks.js","look/light.js","look/look.js","look/missions.js","look/nagoa.js","look/rider.js","look/skyline.js","look/surfaces.js","look/trees.js","look/water.js"];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(['./','/assets/three.min.js']).then(function(){
    return Promise.all(FILES.map(function(f){return c.add(f).catch(function(){});}));});}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){
    return k.indexOf('booz-preview-')===0&&k!==VERSION?caches.delete(k):null;}));}).then(function(){return self.clients.claim();}));
});
/* network first: the game must always show the newest build */
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(function(x){
    if(x.ok){var y=x.clone();caches.open(VERSION).then(function(c){c.put(r,y);});}return x;
  }).catch(function(){return caches.match(r,{ignoreSearch:true});}));
});
