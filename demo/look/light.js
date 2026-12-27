/* Light: photographed evening sky, sky-lit environment, sun-aware haze,
   golden hour -> dusk over the ride.
   Cost: 1 sky fetch per background pixel, 1 PMREM bake at load, haze is a
   few ALU ops in the existing fog chunk. No post-processing passes.
   Sky: "evening_road_01_puresky", Poly Haven, CC0. */
BoozLook.add('light',function(L){
'use strict';
var T=L.THREE,S=L.SUN_DIR,scene=L.scene;
var small=Math.min(screen.width,screen.height)*(window.devicePixelRatio||1)<500||L.SOFTWARE_GL;
var SUN_U=0.5966796875; /* sun column in the source photo */
var off=SUN_U-Math.atan2(S.z,S.x)/(Math.PI*2);
L.skyU={
  uSky:{value:null},uHaze:{value:scene.fog.color},uDusk:{value:0},uNight:{value:0},
  uSunDir:{value:S},uOff:{value:off},uGrade:{value:new T.Vector4(1.12,.96,.88,1.30)}
};
function f(n){return n.toFixed(6);}
var sh=Math.hypot(S.x,S.z);
/* the haze term is shared by sky, fog and water so the horizon never seams */
var HAZE='vec3 boozHaze(vec3 base,vec3 d){float s=max(dot(normalize(d.xz+1e-5),vec2('+f(S.x/sh)+','+f(S.z/sh)+')),0.0);'+
  'float w=s*s*(0.35+0.65*s*s);return base*mix(vec3(0.78,0.88,1.06),vec3(1.70,1.16,0.70),w);}\n';
L.skyGLSL='uniform sampler2D uSky;uniform vec3 uHaze;uniform float uDusk;uniform float uNight;uniform float uOff;uniform vec4 uGrade;\n'+HAZE+
  'vec3 boozSky(vec3 d){'+
  /* photo sun sits at 10deg, ours higher: ease the low sky upward */
  ' float e=asin(clamp(d.y,-1.0,1.0))*0.63661977;'+
  ' float pe=e>0.0?e*mix(0.50,1.0,smoothstep(0.0,0.75,e)):e*0.2;'+
  ' vec2 uv=vec2(fract(atan(d.z,d.x)*0.15915494+uOff),(pe*90.0+6.0)/96.0);'+
  ' vec3 c=texture2D(uSky,uv).rgb;c=c*c*6.0;'+
  ' float l=dot(c,vec3(0.30,0.55,0.15));'+
  ' c=mix(vec3(l),c,uGrade.w)*uGrade.xyz;c=0.40*c*(0.72+0.55*c);'+         /* dusty Gujarat evening, less alpine blue */
  ' vec3 dk=c*vec3(0.62,0.44,0.62)+vec3(0.030,0.026,0.060);'+
  ' c=mix(c,dk,uDusk);'+
  /* night (festival evenings): the same clouds, moonless blue, city glow low down */
  ' c=mix(c,c*vec3(0.085,0.100,0.190)+vec3(0.0035,0.0050,0.0150)+vec3(0.050,0.026,0.012)*exp(-max(d.y,0.0)*5.0),uNight);'+
  ' vec3 hz=boozHaze(uHaze,d);'+
  ' return mix(c,hz,exp(-max(d.y,0.0)*mix(9.0,12.0,uDusk))*0.94);}\n';

/* fog chunk: distance haze takes the colour of the sky behind it */
var C=T.ShaderChunk;
C.fog_pars_vertex='#ifdef USE_FOG\n varying float vFogDepth;varying vec3 vFogRay;\n#endif';
C.fog_vertex='#ifdef USE_FOG\n vFogDepth=-mvPosition.z;vFogRay=mvPosition.xyz*mat3(viewMatrix);\n#endif';
C.fog_pars_fragment='#ifdef USE_FOG\n uniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogRay;\n'+
  ' #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear;uniform float fogFar;\n #endif\n'+HAZE+'#endif';
C.fog_fragment=C.fog_fragment.replace('fogColor','boozHaze(fogColor,vFogRay)');
if(C.fog_fragment.indexOf('boozHaze')<0)throw new Error('fog chunk changed');

var skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:L.skyU,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'varying vec3 vD;uniform vec3 uSunDir;\n'+L.skyGLSL+
  'void main(){vec3 d=normalize(vD);vec3 c=boozSky(d);'+
  ' vec3 sd=normalize(vec3(uSunDir.x,uSunDir.y*0.70,uSunDir.z));'+
  ' float s=max(dot(d,sd),0.0);'+
  ' c+=vec3(1.0,0.62,0.30)*(pow(s,14.0)*0.30+pow(s,160.0)*0.9)*(1.0-uDusk*0.75)*(1.0-uNight);'+
  ' c+=vec3(1.0,0.86,0.62)*smoothstep(0.99955,0.99985,s)*9.0*(1.0-uDusk)*(1.0-uNight);'+
  ' gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'+
  ' float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));'+
  ' gl_FragColor.rgb+=(n-0.5)/255.0;}'});
var envs={},old=L.skyDome.material;
var t=L.tex(small?'sky_evening_s.webp':'sky_evening.webp',false,function(tx){
  L.skyU.uSky.value=tx;L.skyDome.material=skyMat;
  bake('evening');
});
function bake(id){ /* sky-lit environment, once per mood */
  if(L.SOFTWARE_GL||envs[id])return;
  var u=L.skyU,k0=u.uDusk.value,n0=u.uNight.value;u.uDusk.value=0;u.uNight.value=0;
  var es=new T.Scene();
  es.add(new T.Mesh(new T.SphereGeometry(50,32,16),skyMat));
  var g=new T.Mesh(new T.CircleGeometry(49,24),new T.MeshBasicMaterial({color:0x6b5743,fog:false}));
  g.rotation.x=-Math.PI/2;g.position.y=-2;es.add(g);
  var pm=new T.PMREMGenerator(L.renderer);envs[id]=pm.fromScene(es,0.02,0.1,100).texture;pm.dispose();
  u.uDusk.value=k0;u.uNight.value=n0;
}
t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.wrapT=T.ClampToEdgeWrapping;

var hemi=null;scene.traverse(function(o){if(o.isHemisphereLight)hemi=o;});
hemi.color.set(0xbccbe2);hemi.groundColor.set(0x8a6a4c);hemi.intensity=.30;
var hc=hemi.color.clone(),nc=new T.Color(0xffc99a);
var sun=L.sunLight,sc=sun.shadow.camera;
sun.color.set(0xffc48c);sun.intensity=4.4;
sc.left=-34;sc.right=34;sc.top=40;sc.bottom=-34;sc.updateProjectionMatrix();
sun.shadow.bias=-0.0004;sun.shadow.normalBias=.05;sun.shadow.radius=2.2;
L.riverFill.intensity=.16;
if(L.sunHalo)L.sunHalo.visible=false;
scene.fog.density=.00165;
var day=new T.Color(0xbf9c82),dusk=new T.Color(0x6e5570),night=new T.Color(0x1d1a2c),moon=new T.Color(0x8ea6dc),
    s0=new T.Color(0xffc48c),s1=new T.Color(0xff8a55);
var lamps=L.MAT.lampHead,glows=[];
L.sabarmatiRoots.forEach(function(o){if(o.isPoints&&o.material.blending===T.AdditiveBlending)glows.push(o.material);});
if(L.dust)L.dust.material.size*=.45; /* fine motes, not floating blobs */
/* moods: which photographed sky a location wakes up under. Loaded on first
   visit only. Sunrise runs the clock the other way: pink half-light at the
   start, full morning by the middle of the ride. */
var EVE={id:'evening',off:off,grade:[1.12,.96,.88,1.30],day:0xbf9c82,dusk:0x6e5570,sun:0xffc48c,low:0xff8a55,tex:t,haze:.00165},
    MORN={id:'morning',off:0.5775-Math.atan2(S.z,S.x)/(Math.PI*2),grade:[1.62,1.52,1.46,1.16],day:0xc9c4c6,dusk:0xa88f98,sun:0xffd6a6,low:0xff9a68,tex:null,haze:.00125,rise:true},
    mood=EVE;
/* clear mid-morning for the campus: same photographed sky, no half-light */
var CAMPUS={id:'campus',off:MORN.off,grade:[1.72,1.74,1.80,1.42],day:0xc6cdd6,dusk:0xc6cdd6,sun:0xffe6c4,low:0xffe6c4,tex:null,haze:.00115,flat:true};
L.moods={nagoa:MORN,parul:CAMPUS};
function setMood(m){
  if(m!==EVE&&!m.tex){m.tex=L.tex(small?'sky_morning_s.webp':'sky_morning.webp',false,function(){m.ready=true;});
    m.tex.generateMipmaps=false;m.tex.minFilter=T.LinearFilter;m.tex.wrapT=T.ClampToEdgeWrapping;}
  if(m!==EVE&&!m.ready)return;
  mood=m;L.skyU.uSky.value=m.tex;L.skyU.uOff.value=m.off;L.skyU.uGrade.value.fromArray(m.grade);
  day.set(m.day);dusk.set(m.dusk);s0.set(m.sun);s1.set(m.low);scene.fog.density=m.haze;bake(m.id);
}
return {update:function(dt,tm,p){
  var want=(!L.night&&L.moods[L.level()])||EVE;if(want!==mood)setMood(want);
  var env=envs[mood.id]||envs.evening;
  if(env&&scene.environment!==env){scene.environment=env;scene.environmentIntensity=1;}
  if(L.sunHalo&&L.sunHalo.visible)L.sunHalo.visible=false;
  var k=Math.max(0,Math.min(1,(p-.30)/.65));k=k*k*(3-2*k);
  if(mood.rise){k=Math.max(0,1-p/.55);k=.34*k*k*(3-2*k);}
  if(mood.flat)k=0;
  if(L.duskOverride!=null)k=L.duskOverride;
  L.dusk=k;L.skyU.uDusk.value=k;
  var n=L.night||0;L.skyU.uNight.value=n;
  scene.fog.color.copy(day).lerp(dusk,k).lerp(night,n);
  sun.color.copy(s0).lerp(s1,k).lerp(moon,n);sun.intensity=(4.4-2.9*k)*(1-n)+.55*n;
  hemi.intensity=(.30+.12*k)*(1-n)+1.0*n; /* lit streets: warm fill keeps people readable */
  hemi.color.copy(hc).lerp(nc,n);
  scene.environmentIntensity=(1.0-.25*k)*(1-.80*n);
  lamps.emissiveIntensity=.35+3.9*k;
  for(var i=0;i<glows.length;i++)glows[i].opacity=.10+.72*k; /* lamps come on with dusk */
}};
});
