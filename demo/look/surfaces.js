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
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vPath;')
     .replace('#include <uv_vertex>',['#include <uv_vertex>',
      'vec4 bw=vec4(position,1.0);vec3 bn=normal;',
      '#ifdef USE_INSTANCING','bw=instanceMatrix*bw;bn=mat3(instanceMatrix)*bn;','#endif',
      'bw=modelMatrix*bw;bn=abs(mat3(modelMatrix)*bn);vWp=bw.xyz;',
      'float pd=-bw.z;float pl=bw.x-(sin(pd*0.0052)*9.0+sin(pd*0.0021+1.2)*5.0);vPath=vec3(pl,bw.y,pd);',
      'vec2 bu=(bn.y>bn.x&&bn.y>bn.z)?vec2(pl,pd):(bn.x>bn.z?vec2(pd,bw.y):vec2(pl,bw.y));',
      'bu/=float('+o.size.toFixed(3)+');',
      'vMapUv=bu;vNormalMapUv=bu;vRoughnessMapUv=bu;'].join('\n'));
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vPath;')
     .replace('#include <map_fragment>',['#include <map_fragment>',
      'float mac=dot(texture2D(map,vMapUv*0.137+0.31).rgb,vec3(0.333));',
      'float mav='+(o.mean||.12).toFixed(3)+';',
      'diffuseColor.rgb*=mix(1.0,clamp(mac/mav,0.55,1.5),'+(o.macro==null?.35:o.macro).toFixed(2)+');',
      o.extra||''].join('\n'))
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.gloss||''));
  };
  m.customProgramCacheKey=function(){return 'scan'+o.file+o.size+(o.key||'');};
  m.needsUpdate=true;
}
/* dirt gathers at the wall and river edge, feet polish the middle */
scan(M.slab,{file:'pave',size:3,tint:0xfff0dc,mean:.13,macro:.45,normal:.55,env:.9,key:'p',
  extra:'float ed=smoothstep(3.6,6.6,abs(vPath.x));diffuseColor.rgb*=mix(vec3(1.5,1.46,1.40),vec3(0.98,0.90,0.80),ed);',
  gloss:'roughnessFactor=clamp(roughnessFactor*mix(0.80,1.08,smoothstep(2.0,6.0,abs(vPath.x))),0.3,1.0);'});
scan(M.slabDark,{file:'lane',size:2.4,tint:0xffffff,mean:.09,macro:.6,normal:.8,env:.9,key:'l',
  extra:'diffuseColor.rgb*=vec3(1.55,1.34,1.17);',
  gloss:'roughnessFactor=clamp(roughnessFactor*1.05,0.42,1.0);'});
scan(M.wall,{file:'wall',size:3.6,tint:0xffffff,mean:.24,macro:.5,normal:1.0,env:.6,key:'w',
  /* rain streaks under the coping, splash dirt at the foot */
  extra:['float sx=vPath.z;float st=fract(sin(floor(sx*3.1)*12.9898)*43758.5)*0.6+fract(sin(floor(sx*1.3)*78.233)*43758.5)*0.4;',
    'float sm=smoothstep(0.5,1.0,abs(fract(sx*3.1)-0.5)*2.0);',
    'float run=smoothstep(5.3-st*4.6,5.3,vPath.y)*(1.0-sm)*st;',
    'diffuseColor.rgb*=vec3(1.02,0.93,0.82)*(1.0-0.34*run);',
    'diffuseColor.rgb*=mix(vec3(0.62,0.55,0.46),vec3(1.0),smoothstep(-0.1,1.1,vPath.y));'].join('')});
scan(M.wallCap,{file:'wall',size:2.2,tint:0xf6e6d0,mean:.24,macro:.5,normal:.7,key:'c'});
scan(M.ledge,{file:'wall',size:2.0,tint:0xffe9d0,mean:.24,macro:.5,normal:.7,env:.8,key:'d'});
scan(M.concrete,{file:'wall',size:4,tint:0xe8e0d6,mean:.24,macro:.5,normal:.8,key:'e'});
scan(M.grass,{file:'grass',size:2.6,tint:0xc8e09a,mean:.16,macro:.7,normal:.9,env:.4,key:'g'});
M.rail.color.set(0x33373b);
/* expansion joints: thin sealed gaps instead of raised planks */
L.sabarmatiRoots.forEach(function(o){
  var g=o.geometry&&o.geometry.parameters;
  if(o.isInstancedMesh&&g&&g.width===12.6&&g.height===.03){o.geometry=new T.BoxGeometry(12.6,.012,.035);
    o.material=new T.MeshStandardMaterial({color:0x2b2520,roughness:1});}
});
return {};
});
