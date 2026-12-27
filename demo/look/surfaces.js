/* Surfaces: scanned stone, concrete and grass laid in real-world metres.
   One material each, shared by all instances: no extra draw calls.
   Cost: +1 texture fetch (broad tone variation that hides tiling).
   Scans: granite_tile_04, concrete_floor_worn_001, concrete_wall_008,
   leafy_grass. Poly Haven, CC0. */
BoozLook.add('surfaces',function(L){
'use strict';
var T=L.THREE,M=L.MAT;
/* o: file, size (metres per repeat), tint, rough, normal, macro, extra(glsl) */
function scan(m,o){
  m.map=L.tex(o.file+'_dif.webp',true);
  m.normalMap=L.tex(o.file+'_nor.webp');
  m.roughnessMap=L.tex(o.file+'_arm.webp');
  m.aoMap=null;m.bumpMap=null;
  m.color.set(o.tint);m.roughness=o.rough==null?1:o.rough;m.metalness=0;
  m.normalScale.setScalar(o.normal==null?.6:o.normal);
  if(o.env!=null)m.envMapIntensity=o.env;
  m.onBeforeCompile=function(s){
    if(o.uniforms)for(var k in o.uniforms)s.uniforms[k]=o.uniforms[k];
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vPath;')
     .replace('#include <uv_vertex>',['#include <uv_vertex>',
      'vec4 bw=vec4(position,1.0);vec3 bn=normal;',
      '#ifdef USE_INSTANCING','bw=instanceMatrix*bw;bn=mat3(instanceMatrix)*bn;','#endif',
      'bw=modelMatrix*bw;bn=abs(mat3(modelMatrix)*bn);vWp=bw.xyz;',
      o.uv?'float pd=uv.y;float pl=uv.x;vPath=vec3(pl,bw.y,pd);': /* metres carried by the strip itself */
      o.arc?'float pd=(atan(-bw.x,bw.z)+1.744186)*430.0;float pl=430.0-length(bw.xz);vPath=vec3(pl,bw.y,pd);':
      'float pd=-bw.z;float pl=bw.x-(sin(pd*0.0052)*9.0+sin(pd*0.0021+1.2)*5.0);vPath=vec3(pl,bw.y,pd);',
      'vec2 bu=(bn.y>bn.x&&bn.y>bn.z)?vec2(pl,pd):(bn.x>bn.z?vec2(pd,bw.y):vec2(pl,bw.y));',
      'bu/=float('+o.size.toFixed(3)+');',
      'vMapUv=bu;vNormalMapUv=bu;vRoughnessMapUv=bu;'].join('\n'));
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vPath;'+(o.head||''))
     .replace('#include <map_fragment>',['#include <map_fragment>',
      'float mac=dot(texture2D(map,vMapUv*0.137+0.31).rgb,vec3(0.333));',
      'float mav='+(o.mean||.12).toFixed(3)+';',
      'diffuseColor.rgb*=mix(1.0,clamp(mac/mav,0.55,1.5),'+(o.macro==null?.35:o.macro).toFixed(2)+');',
      o.extra||''].join('\n'))
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.gloss||''));
  };
  m.customProgramCacheKey=function(){return 'scan'+o.file+o.size+(o.key||'');};
  m.needsUpdate=true;
  return m;
}
L.scan=scan;
/* dirt gathers at the wall and river edge, feet polish the middle */
scan(M.slab,{file:'pave',size:6,tint:0xfff2df,mean:.13,macro:.40,normal:.45,env:.9,key:'p',
  extra:'float ed=smoothstep(3.6,6.6,abs(vPath.x));diffuseColor.rgb*=mix(vec3(2.75,2.62,2.42),vec3(2.0,1.84,1.62),ed);',
  gloss:'roughnessFactor=clamp(roughnessFactor*mix(0.80,1.08,smoothstep(2.0,6.0,abs(vPath.x))),0.3,1.0);'});
scan(M.slabDark,{file:'lane',size:2.4,tint:0xffffff,mean:.09,macro:.6,normal:.8,env:.9,key:'l',
  extra:'diffuseColor.rgb*=vec3(1.75,1.52,1.32);',
  gloss:'roughnessFactor=clamp(roughnessFactor*1.05,0.42,1.0);'});
scan(M.wall,{file:'wall',size:3.6,tint:0xffffff,mean:.24,macro:.5,normal:1.0,env:.6,key:'w',
  /* rain streaks under the coping, splash dirt at the foot */
  extra:['float sx=vPath.z;float st=fract(sin(floor(sx*3.1)*12.9898)*43758.5)*0.6+fract(sin(floor(sx*1.3)*78.233)*43758.5)*0.4;',
    'float sm=smoothstep(0.5,1.0,abs(fract(sx*3.1)-0.5)*2.0);',
    'float run=smoothstep(5.3-st*4.6,5.3,vPath.y)*(1.0-sm)*st;',
    'diffuseColor.rgb*=vec3(1.62,1.60,1.62)*(1.0-0.26*run);',
    /* cast in tall panels: open vertical joints, two pour lines, each panel its own tone */
    'float pn=vPath.z/2.7;float pf=abs(fract(pn)-0.5)*2.7;float jw=max(fwidth(vPath.z),0.012);',
    'float joint=smoothstep(1.35-0.022-jw,1.35-0.022,pf);',
    'float ln=min(abs(vPath.y-2.05),abs(vPath.y-3.95));float jy=max(fwidth(vPath.y),0.01);joint=max(joint,1.0-smoothstep(0.02,0.02+jy,ln));',
    'float row=step(2.05,vPath.y)+step(3.95,vPath.y);',
    'diffuseColor.rgb*=0.90+0.20*fract(sin(floor(pn)*17.13+row*41.7)*43758.5);',
    'diffuseColor.rgb*=1.0-0.52*joint;',
    'diffuseColor.rgb*=mix(vec3(0.66,0.58,0.48),vec3(1.0),smoothstep(-0.1,1.1,vPath.y));'].join('')});
scan(M.wallCap,{file:'wall',size:2.2,tint:0xffffff,mean:.24,macro:.5,normal:.7,key:'c',extra:'diffuseColor.rgb*=vec3(1.45,1.42,1.42);'});
scan(M.ledge,{file:'wall',size:2.0,tint:0xffffff,mean:.24,macro:.5,normal:.7,env:.8,key:'d',extra:'diffuseColor.rgb*=vec3(1.50,1.44,1.40);'});
scan(M.concrete,{file:'wall',size:4,tint:0xe8e0d6,mean:.24,macro:.5,normal:.8,key:'e'});
scan(M.grass,{file:'grass',size:2.6,tint:0xc8e09a,mean:.16,macro:.7,normal:.9,env:.4,key:'g'});
M.rail.color.set(0x33373b);
/* street furniture from the photo: saucer lamps on forked brackets, tall
   mesh tree guards. Same positions, so colliders still match. */
var mesh=document.createElement('canvas');mesh.width=64;mesh.height=192;
(function(c){c.fillStyle='#fff';for(var x=0;x<=64;x+=8)c.fillRect(x-.5,0,1,192);for(var y=0;y<=192;y+=8)c.fillRect(0,y-.5,64,1);
  c.fillRect(0,0,5,192);c.fillRect(59,0,5,192);[0,92,186].forEach(function(y){c.fillRect(0,y,64,6);});})(mesh.getContext('2d'));
var mt=new T.CanvasTexture(mesh);mt.anisotropy=L.MAX_ANISO;
var forks=[];
L.sabarmatiRoots.slice().forEach(function(o){
  var g=o.geometry&&o.geometry.parameters;if(!o.isInstancedMesh||!g)return;
  if(g.width===.95&&g.height===1.1){o.geometry=new T.BoxGeometry(.6,1.7,.6).translate(0,.3,0);
    o.material=new T.MeshStandardMaterial({color:0x1c1e21,alphaMap:mt,alphaTest:.42,side:T.DoubleSide,roughness:.6});}
  if(o.material===M.lampHead){o.geometry=new T.CylinderGeometry(.58,.50,.045,24).translate(0,.17,0);forks=L.instances(o);}
});
if(forks.length){var fg=[],q=new T.Object3D(),fm=new T.InstancedMesh(new T.CylinderGeometry(.022,.03,1,6),M.lampPole,forks.length*4);
  forks.forEach(function(m,i){for(var k=0;k<4;k++){var a=k*Math.PI/2+.78;
    q.position.set(Math.cos(a)*.2,-.03,Math.sin(a)*.2);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(a)*.40,.42,Math.sin(a)*.40).normalize());
    q.scale.set(1,.58,1);q.updateMatrix();fm.setMatrixAt(i*4+k,m.clone().multiply(q.matrix));}});
  fm.computeBoundingSphere();fm.matrixAutoUpdate=false;L.sabarmati(fm);}
/* expansion joints: thin sealed gaps instead of raised planks */
L.sabarmatiRoots.forEach(function(o){
  var g=o.geometry&&o.geometry.parameters;
  if(o.isInstancedMesh&&g&&g.width===12.6&&g.height===.03){o.geometry=new T.BoxGeometry(12.6,.012,.035);
    o.material=new T.MeshStandardMaterial({color:0x2b2520,roughness:1});}
});
return {};
});
