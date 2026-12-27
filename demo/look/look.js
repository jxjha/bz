/* BOOZ look kit: core loader.
   Modules register with BoozLook.add(name, build). build(L) receives the
   game handles (see LOOK in tools/build-demo.py) and may return
   {update(dt,t,progress), tier(q)}. A module that throws is skipped and the
   game keeps its original visuals. ?mods=a,b runs only those modules. */
(function(){
'use strict';
var mods=[],live=[],pending=0,installed=false;
var only=(/[?&]mods=([\w,]+)/.exec(location.search)||[])[1];
var base=document.currentScript.src.replace(/[^/]*$/,'');
/* every file carries its content hash, so a phone can keep it for good */
function ver(f){var v=(window.BOOZ_V||{})[f];return base+f+(v?'?v='+v:'');}
function run(m,L){
  if(only&&(','+only+',').indexOf(','+m.name+',')<0)return;
  try{live.push(m.build(L)||{});}
  catch(e){console.error('look module '+m.name+' skipped:',e);}
}
/* prepare the materials side by side instead of one by one. First those in
   view, with drawing held (4 s at most; the page shows its still picture);
   then the rest of the place in the background, so the ride does not stall. */
function warm(L,all){
  var open=!all,end=function(){if(open){open=false;K.hold--;if(!all)warm(L,true);}},S=L.scene;
  var seen={traverse:function(f){S.traverseVisible(f);},traverseVisible:function(){}};
  if(open){K.hold++;setTimeout(end,4000);}
  try{L.renderer.compileAsync(all?S:seen,L.camera,S).then(end,end);}catch(e){end();}
}
var first=true;
/* locations that are fetched the first time somebody opens them. While that
   runs the page shows the still picture of the place, as on start. */
var builders={},places={},open=null;
function script(f,ok,bad){var e=document.createElement('script');e.onload=ok;e.onerror=bad;e.src=ver(f);document.head.appendChild(e);}
function visit(L,dt,t){
  var id=L.extra();
  if(id!==open){
    if(places[open])places[open].G.visible=false;
    open=id;
    if(places[id]){places[id].G.visible=true;L.people(places[id].people);}
    else if(id&&places[id]!==0){
      places[id]=0;K.hold++;pending++;L.people([]);
      var gl=document.getElementById('gl'),still=(window.BOOZ_STILL||{})[id],over=function(){K.hold--;pending--;};
      if(still)gl.style.backgroundImage='url('+still+')';gl.classList.remove('on');
      var bad=function(){over();delete places[id];console.error('look: place '+id+' did not load');if(L.extra()===id){L.toast('NOT LOADED','CHECK YOUR CONNECTION');L.setLevel('sabarmati');}};
      var make=function(){try{
        var G=new L.THREE.Group();G.name=id;G.matrixAutoUpdate=false;G.visible=L.extra()===id;L.scene.add(G);
        var p=K.kit(L).place(id,G);builders[id](p);p.done();places[id]=p;if(G.visible)L.people(p.people);G.updateMatrixWorld(true);
        }catch(e){console.error(e);return bad();}
        over();if(G.visible)warm(L);};
      var world=function(){if(builders[id])make();else script(id+'.js',make,bad);};
      if(K.kit)world();else script('kit.js',world,bad);
    }
  }
  if(places[id])places[id].tick(dt,t);
}
var K=window.BoozLook={
  hold:0,
  addPlace:function(id,build){builders[id]=build;},
  place:function(){return places[open]||null;},
  add:function(name,build){var m={name:name,build:build};if(installed)run(m,K.L);else mods.push(m);},
  ready:function(){return installed&&pending===0&&K.hold===0&&!(places[open]&&places[open].left());},
  install:function(L){
    var T=L.THREE,cache={};
    /* one shared, cached loader; srgb only for colour maps */
    L.tex=function(file,srgb,done){
      if(cache[file]){if(done)done(cache[file]);return cache[file];}
      pending++;
      var t=cache[file]=new T.TextureLoader().load(ver('img/'+file),
        function(x){pending--;if(done)done(x);try{L.renderer.initTexture(x);}catch(e){}},undefined,
        function(){pending--;console.error('look: missing image '+file);});
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=L.MAX_ANISO;
      if(srgb)t.colorSpace=T.SRGBColorSpace;
      return t;
    };
    L.instances=function(im){ /* world matrices of an InstancedMesh */
      var out=[],m;im.updateMatrixWorld(true);
      for(var i=0;i<im.count;i++){m=new T.Matrix4();im.getMatrixAt(i,m);out.push(m.premultiply(im.matrixWorld));}
      return out;
    };
    /* roots that belong to one location follow that location's visibility */
    L.sabarmati=function(o){o.visible=L.level()==='sabarmati';L.sabarmatiRoots.push(o);L.scene.add(o);return o;};
    K.L=L;mods.forEach(function(m){run(m,L);});installed=true;K.hold=1;
    /* big modules the first picture does not need: fetched once it is up */
    var late=window.BOOZ_LATE||[];pending+=late.length;
    if(late.length)requestAnimationFrame(function(){requestAnimationFrame(function(){late.forEach(function(f){
      var e=document.createElement('script'),end=function(){pending--;};
      e.onload=function(){end();if(L.state()==='home')warm(L);};e.onerror=function(){end();console.error('look: missing module '+f);};e.src=ver(f);document.head.appendChild(e);});});});
  },
  update:function(dt,t){
    if(first){first=false;warm(K.L);K.hold--;} /* after the first culling pass */
    visit(K.L,dt,t);
    for(var i=0;i<live.length;i++)if(live[i].update)live[i].update(dt,t,K.L.progress());
  }
};
})();
