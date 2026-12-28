/* Offline cache for the game at /demo/, which the main address opens. Own
   cache name and scope. VERSION and FILES are written by tools/stamp-demo.py. */
var VERSION='booz-preview-207ee00f';
var FILES=["./","manifest.webmanifest","/assets/three.min.js?v=91787256","look/bridge.js?v=49950756","look/crowd.js?v=1965a6fc","look/expo.js?v=455b09fc","look/festival.js?v=b1f6ee64","look/fuse.js?v=f2cc0029","look/img/crowd_atlas.webp?v=a1c496ca","look/img/crowd_normal.webp?v=24d8b22d","look/img/grass_arm.webp?v=974d3523","look/img/grass_dif.webp?v=62837080","look/img/grass_nor.webp?v=5f6f25b2","look/img/lane_arm.webp?v=a8281f56","look/img/lane_dif.webp?v=8f0a4e86","look/img/lane_nor.webp?v=f269d729","look/img/palmbark_arm.webp?v=784b8c43","look/img/palmbark_dif.webp?v=29458eda","look/img/palmbark_nor.webp?v=5c14c3db","look/img/pave_arm.webp?v=8ee1845d","look/img/pave_dif.webp?v=9c467b68","look/img/pave_nor.webp?v=9cb23708","look/img/plaster_arm.webp?v=48375216","look/img/plaster_dif.webp?v=b397bac2","look/img/plaster_nor.webp?v=97aded93","look/img/rider_cloth.webp?v=2c4ce2af","look/img/rider_cloth_n.webp?v=3a83c9de","look/img/rider_hair.webp?v=6c365e97","look/img/rider_skin.webp?v=2c8e1c24","look/img/salt_arm.webp?v=18c2e125","look/img/salt_dif.webp?v=d8d7ecab","look/img/salt_nor.webp?v=ff0cdbcd","look/img/sand_arm.webp?v=8a0377d6","look/img/sand_dif.webp?v=a91a4ccc","look/img/sand_nor.webp?v=af897c61","look/img/sky_bld_aux.webp?v=79732382","look/img/sky_bld_color.webp?v=e3a19b96","look/img/sky_evening.webp?v=b1eca257","look/img/sky_evening_s.webp?v=9bc4d13c","look/img/sky_morning.webp?v=8dac02e5","look/img/sky_morning_s.webp?v=f3562836","look/img/still_atal.webp?v=78807668","look/img/still_devka.webp?v=735f02ca","look/img/still_expo.webp?v=2d3aced2","look/img/still_kankaria.webp?v=ec4cf410","look/img/still_nadabet.webp?v=b415e9da","look/img/still_nagoa.webp?v=23fe325a","look/img/still_parul.webp?v=f2ecd720","look/img/still_resort.webp?v=93a21f8f","look/img/still_sabarmati.webp?v=726caedd","look/img/thatch_arm.webp?v=ede078c1","look/img/thatch_dif.webp?v=074c5511","look/img/thatch_nor.webp?v=89d42940","look/img/tree_atlas.webp?v=c0a87729","look/img/wall_arm.webp?v=293931a1","look/img/wall_dif.webp?v=3f62d5f7","look/img/wall_nor.webp?v=f4b13f86","look/img/water_n.webp?v=cfb103e2","look/kit.js?v=09a5ed5f","look/landmarks.js?v=aa8e0076","look/light.js?v=0329fc4f","look/look.js?v=5aa2d6af","look/missions.js?v=83807695","look/nadabet.js?v=20cfb28f","look/nagoa.js?v=77234c9b","look/night.js?v=7bcf2ba6","look/parul.js?v=3acbe8bb","look/path.js?v=1350cecb","look/resort.js?v=4dfee320","look/rider.js?v=f9ceec37","look/route.js?v=bb40a62a","look/skyline.js?v=59c6e681","look/surfaces.js?v=f2c2335f","look/toon/core.js?v=2c889708","look/toon/ground.js?v=11b945b8","look/toon/palette.js?v=b5ca9974","look/toon/sky.js?v=4a3dfebb","look/trees.js?v=baf03c00","look/water.js?v=6fa56212","play/i18n.js?v=fabf151c","play/rewards.js?v=f391d251"];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){
    /* sequential precache: one file at a time, never a parallel burst
       competing with the first ride */
    return FILES.reduce(function(chain,f){
      return chain.then(function(){return c.add(f).catch(function(){});});
    },Promise.resolve());
  }).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){
    return k.indexOf('booz-preview-')===0&&k!==VERSION?caches.delete(k):null;}));}).then(function(){return self.clients.claim();}));
});
function keep(r,x){if(x.ok){var y=x.clone();caches.open(VERSION).then(function(c){c.put(r,y);});}return x;}
function saved(r){return caches.match(r,{ignoreSearch:true});}
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname.indexOf('/api/')===0)return; /* coupons are never answered from the cache */
  /* a file with its hash in the address can never be out of date: no waiting */
  if(u.searchParams.has('v')){
    e.respondWith(caches.match(r).then(function(x){return x||fetch(r).then(function(y){return keep(r,y);}).catch(function(){return saved(r);});}));
    return;
  }
  /* the page itself: newest build first, the saved one if the network is
     gone or takes longer than 3 seconds */
  /* one saved page, whatever ?s= or ?level= it was opened with */
  var net=fetch(r).then(function(x){return keep(r.mode==='navigate'?'./':r,x);});
  e.respondWith(new Promise(function(done,fail){
    var t=r.mode==='navigate'?setTimeout(function(){saved(r).then(function(x){if(x)done(x);});},3000):0;
    net.then(function(x){clearTimeout(t);done(x);},function(err){clearTimeout(t);saved(r).then(function(x){x?done(x):fail(err);});});
  }));
});
