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
var K=window.BoozLook={
  add:function(name,build){mods.push({name:name,build:build});},
  ready:function(){return installed&&pending===0;},
  install:function(L){
    var T=L.THREE,cache={};
    /* one shared, cached loader; srgb only for colour maps */
    L.tex=function(file,srgb,done){
      if(cache[file]){if(done)done(cache[file]);return cache[file];}
      pending++;
      var t=cache[file]=new T.TextureLoader().load(base+'img/'+file,
        function(x){pending--;if(done)done(x);},undefined,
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
    mods.forEach(function(m){
      if(only&&(','+only+',').indexOf(','+m.name+',')<0)return;
      try{var r=m.build(L)||{};live.push(r);}
      catch(e){console.error('look module '+m.name+' skipped:',e);}
    });
    K.L=L;installed=true;
  },
  update:function(dt,t){
    for(var i=0;i<live.length;i++)if(live[i].update)live[i].update(dt,t,K.L.progress());
  }
};
})();
