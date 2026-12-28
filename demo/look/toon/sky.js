/* Cartoon-real light and sky: painted gradient dome, sun with a halo, flat
   cloud puffs, one sun + one sky light, haze in the colour of the horizon.
   All colours come from palette.js and glide from the start of a ride to its end.
   Cost: 1 dome, 2 instanced cloud shapes, no textures. */
BoozLook.add('light',function(L){
'use strict';
var T=L.THREE,B=BoozToon,S=L.SUN_DIR,scene=L.scene,V=function(){return new T.Vector3();};
var fog=scene.fog=new T.Fog(0xffe3b8,1,2),dens=.0015;
/* the festival and night modules turn the haze up and down by this name */
Object.defineProperty(fog,'density',{get:function(){return dens;},set:function(v){dens=v;}});
var U=L.skyU={uTop:{value:V()},uMid:{value:V()},uLow:{value:V()},uWarm:{value:V()},uSunDir:{value:S},uToSun:{value:new T.Vector2(1,0)},
  uHaze:{value:.0015},uTime:{value:0},uNight:{value:0},uDusk:{value:0},uCloud:{value:V()},uCloudLow:{value:V()}};
/* the same sky, for water: colours are screen colours, no conversion after it */
L.skyGLSL='uniform vec3 uTop,uMid,uLow,uWarm,uSunDir;uniform vec2 uToSun;uniform float uHaze,uTime,uNight,uDusk;\n'+B.hazeGLSL+
  'vec3 toonSky(vec3 d){float h=max(d.y,0.0);vec3 lo=toonHaze(uLow,uWarm,uToSun,d.xz);'+
  'vec3 c=mix(lo,uMid,smoothstep(0.015,0.30,h));return mix(c,uTop,smoothstep(0.22,0.78,h));}\n';
var dome=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:U,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'varying vec3 vD;\n'+L.skyGLSL+
  'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}\n'+
  'void main(){vec3 d=normalize(vD);vec3 c=toonSky(d);vec3 sd=normalize(vec3(uSunDir.x,uSunDir.y*0.62,uSunDir.z));float s=dot(d,sd);float day=1.0-uNight;'+
  'float an=acos(clamp(s,-1.0,1.0));'+
  /* three painted halo rings, then the disc */
  'vec3 glow=mix(uWarm,vec3(1.0),0.45);c=mix(c,glow,day*(0.16*(1.0-smoothstep(0.30,0.34,an))+0.22*(1.0-smoothstep(0.17,0.19,an))+0.32*(1.0-smoothstep(0.095,0.105,an))));'+
  'c=mix(c,mix(vec3(1.0,0.97,0.84),vec3(1.0,0.80,0.52),uDusk),day*(1.0-smoothstep(0.050,0.054,an)));'+
  /* night: a pale moon disc and a few round stars */
  'c=mix(c,vec3(0.96,0.95,0.86),uNight*(1.0-smoothstep(0.040,0.043,an)));'+
  'if(uNight>0.01&&d.y>0.05){vec2 q=vec2(atan(d.z,d.x)*22.0,d.y*34.0);vec2 i=floor(q);float r=hs(i);vec2 f=fract(q)-0.5-0.3*(vec2(hs(i+3.1),hs(i+7.7))-0.5);c+=uNight*step(0.86,r)*(1.0-smoothstep(0.03,0.07,length(f)))*0.75;}'+
  'float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));gl_FragColor=vec4(c+(n-0.5)/255.0,1.0);}'});
L.skyDome.material=dome;L.skyDome.renderOrder=-10;L.skyDome.frustumCulled=false;
if(L.sunHalo)L.sunHalo.visible=false;

/* clouds: two puffy shapes, flat base, light top and tinted belly. They ride
   with the camera like the dome, so they always sit at the same far distance. */
function puff(list){
  var parts=list.map(function(q){return new T.IcosahedronGeometry(1,2).scale(q[3],q[3]*.78,q[3]*.8).translate(q[0],q[1],q[2]);});
  var g=T.BufferGeometryUtils.mergeGeometries(parts),p=g.attributes.position;
  for(var i=0;i<p.count;i++)if(p.getY(i)<0)p.setY(i,p.getY(i)*.16);
  return g;
}
var shapes=[puff([[0,.5,0,1.25],[-1.35,.25,.1,.85],[1.4,.3,-.1,.95],[2.5,.1,0,.58],[-2.35,.08,0,.55],[.55,1.05,.1,.8]]),
            puff([[0,.35,0,.95],[1.15,.2,0,.7],[-1.1,.18,0,.62],[2.0,.06,0,.42]])];
var cmat=new T.ShaderMaterial({fog:false,depthWrite:false,uniforms:U,
  vertexShader:'varying float vY;varying float vH;uniform float uTime;void main(){vec4 p=instanceMatrix*vec4(position,1.0);vY=normalize(mat3(instanceMatrix)*normal).y;'+
    'float a=uTime*0.0016;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;vH=p.y/length(p.xyz);gl_Position=projectionMatrix*modelViewMatrix*p;}',
  fragmentShader:'varying float vY;varying float vH;uniform vec3 uCloud,uCloudLow,uLow;void main(){vec3 c=mix(uCloudLow,uCloud,0.55*smoothstep(-0.05,0.05,vY)+0.45*smoothstep(0.42,0.52,vY));gl_FragColor=vec4(mix(uLow,c,smoothstep(0.02,0.16,vH)),1.0);}'});
var sky=new T.Group(),o=new T.Object3D(),seed=5;function r(){seed=(seed*16807)%2147483647;return seed/2147483647;}
[[9,34,62],[12,20,36]].forEach(function(n,k){
  var im=new T.InstancedMesh(shapes[k],cmat,n[0]);
  for(var i=0;i<n[0];i++){var a=(i+r()*.7)/n[0]*Math.PI*2+k,R=780,h=95+r()*(k?230:190),s=n[1]+r()*(n[2]-n[1]);
    o.position.set(Math.cos(a)*R,h,Math.sin(a)*R);o.rotation.set(0,-a-Math.PI/2,0);o.scale.set(s*1.25,s*.72,s*.6);o.updateMatrix();im.setMatrixAt(i,o.matrix);}
  im.frustumCulled=false;im.renderOrder=-9;im.matrixAutoUpdate=false;sky.add(im);
});
sky.name='toon-clouds';scene.add(sky);

/* skyline: two layers of flat paper cut-outs on the horizon, one shape set per
   place. They turn a little as the ride moves on, the near layer more. */
function ring(kind,layer,mask){
  var A=[],K=[],I=[],n=0,a=0,R=layer?800:840,q=layer*37+kind.length*11+3,rr=function(){q=(q*16807+11)%2147483647;return q/2147483647;};
  function col(x,h){A.push(Math.cos(x)*R,-14,Math.sin(x)*R,Math.cos(x)*R,h,Math.sin(x)*R);K.push(layer,layer);n+=2;}
  function quad(x0,h0,x1,h1){var b=n;col(x0,h0);col(x1,h1);I.push(b,b+1,b+2,b+1,b+3,b+2);}
  while(a<Math.PI*2){
    var w,h,open=mask(a);
    if(kind==='city'){w=.012+rr()*.030;h=layer?10+rr()*rr()*46:22+rr()*rr()*70;if(!open)quad(a,h,a+w,h);if(rr()>.72&&!open)quad(a+w*.3,h+5+rr()*5,a+w*.55,h+5+rr()*5);}
    else{w=.02;var f=function(x){return kind==='hills'?(layer?9:20)+(layer?7:15)*Math.sin(x*3+layer*2)+(layer?4:9)*Math.sin(x*7+1+layer):
        kind==='dunes'?(layer?4:8)+(layer?3:5)*Math.sin(x*5+layer)+2*Math.sin(x*13):
        /* trees */ (layer?11:17)+(layer?6:8)*Math.abs(Math.sin(x*(layer?31:19)))+4*Math.sin(x*5+layer);};
      if(!open)quad(a,Math.max(1,f(a)),a+w,Math.max(1,f(a+w)));}
    a+=w;
  }
  return [A,K,I];
}
var HZ={sabarmati:['city','trees'],kankaria:['city','trees'],nagoa:['hills','trees'],devka:['city','trees'],atal:['city','trees'],expo:['city','trees'],parul:['hills','trees'],nadabet:['dunes','dunes'],unity:['hills','hills'],resort:['hills','trees']};
var SEA={nagoa:function(a){return Math.abs(a-Math.PI*1.5)<1.15;},devka:function(a){return Math.abs(a-Math.PI)<1.45;}};
var hu={uA:{value:V()},uB:{value:V()},uRot:{value:new T.Vector2()}};for(var hk in U)hu[hk]=U[hk];
var hmat=new T.ShaderMaterial({fog:false,depthWrite:false,side:T.DoubleSide,uniforms:hu,
  vertexShader:'attribute float aL;varying float vL;varying vec3 vD;uniform vec2 uRot;void main(){float a=aL>0.5?uRot.y:uRot.x;vec3 p=position;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;vL=aL;vD=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
  fragmentShader:'varying float vL;varying vec3 vD;uniform vec3 uA,uB;\n'+L.skyGLSL+'void main(){vec3 hz=toonHaze(uLow,uWarm,uToSun,vD.xz);vec3 c=mix(uA,uB,vL);c=mix(c,vec3(0.13,0.14,0.34),uNight*0.8);c=mix(c,c*vec3(0.92,0.72,0.86),uDusk*0.6);gl_FragColor=vec4(mix(hz,c,mix(0.42,0.66,vL)*smoothstep(-14.0,16.0,vD.y+8.0)),1.0);}'});
var horizon=new T.Mesh(new T.BufferGeometry(),hmat),rings={};horizon.frustumCulled=false;horizon.renderOrder=-8;horizon.name='toon-horizon';scene.add(horizon);
function skyline(id){
  if(!rings[id]){var h=HZ[id]||HZ.sabarmati,mask=SEA[id]||function(){return false;},a=ring(h[0],0,mask),b=ring(h[1],1,mask),o1=a[0].length/3,g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(a[0].concat(b[0]),3));g.setAttribute('aL',new T.Float32BufferAttribute(a[1].concat(b[1]),1));
    g.setIndex(a[2].concat(b[2].map(function(i){return i+o1;})));rings[id]=g;}
  horizon.geometry=rings[id];
  var f=B.of(id).far;B.setVec(hu.uB.value,f[0],f[0],0);B.setVec(hu.uA.value,f[1],f[1],0);
}

/* ---- one sun, one sky light ---- */
var hemi=null;scene.traverse(function(q){if(q.isHemisphereLight)hemi=q;});
L.riverFill.visible=false;
var sun=L.sunLight,sc=sun.shadow.camera;
sc.left=-15;sc.right=15;sc.top=19;sc.bottom=-13;sc.near=70;sc.far=170;sc.updateProjectionMatrix();
sun.shadow.bias=-.0006;sun.shadow.normalBias=.045;sun.shadow.radius=1.6;
var ca=new T.Color(),cb=new T.Color();
function mixc(c,a,b,k){c.set(a);if(k>0)c.lerp(cb.set(b),k);return c;}
function hexmix(a,b,k){return ((a>>16)+((b>>16)-(a>>16))*k<<16)|((a>>8&255)+((b>>8&255)-(a>>8&255))*k<<8)|((a&255)+((b&255)-(a&255))*k);}
var lamps=L.MAT.lampHead,glows=[],shown='',N=B.NIGHT;
function glowing(q){if((q.isPoints||q.isSprite)&&q.material.blending===T.AdditiveBlending&&glows.indexOf(q.material)<0){q.material.userData.full=q.material.opacity;glows.push(q.material);}}
L.sabarmatiRoots.forEach(glowing);Object.keys(L.groups).forEach(function(k){L.groups[k].traverse(glowing);});
if(L.dust){L.dust.material.size*=.5;L.dust.material.opacity=.3;}
L.moods={};
function look(P,k,n){
  var a=P.a,b=P.b,q=[0,1,2,3].map(function(i){return hexmix(hexmix(a.sky[i],b.sky[i],k),N.sky[i],n);});
  B.setVec(U.uTop.value,q[0],q[0],0);B.setVec(U.uMid.value,q[1],q[1],0);B.setVec(U.uLow.value,q[2],q[2],0);B.setVec(U.uWarm.value,q[3],q[3],0);
  /* halfway between day and dusk two clean colours average to grey: put the colour back */
  var sat=1+1.5*k*(1-k)*(1-n);[U.uTop,U.uMid,U.uLow].forEach(function(u){var v=u.value,l=v.x*.3+v.y*.59+v.z*.11;v.set(l+(v.x-l)*sat,l+(v.y-l)*sat,l+(v.z-l)*sat);});
  B.setVec(U.uCloud.value,hexmix(0xffffff,0xffe2c8,k),0x6f74b4,n);B.setVec(U.uCloudLow.value,hexmix(hexmix(0xd9e8f6,q[1],.25),hexmix(0xf2a7a0,q[1],.3),k),0x3a3f80,n);
  fog.color.setRGB(Math.max(0,Math.min(1,U.uLow.value.x)),Math.max(0,Math.min(1,U.uLow.value.y)),Math.max(0,Math.min(1,U.uLow.value.z)),T.SRGBColorSpace);B.packHaze(fog,q[3],S,dens);U.uHaze.value=dens;
  mixc(sun.color,hexmix(a.sun,b.sun,k),N.sun,n);sun.intensity=(a.si+(b.si-a.si)*k)*(1-n)+N.si*n;
  mixc(hemi.color,hexmix(a.up,b.up,k),N.up,n);mixc(hemi.groundColor,hexmix(a.down,b.down,k),N.down,n);hemi.intensity=(a.hi+(b.hi-a.hi)*k)*(1-n)+N.hi*n;
}
return {update:function(dt,t,p){
  var id=L.level(),P=B.of(id);
  if(id!==shown){shown=id;S.set(P.sun[0],P.sun[1],P.sun[2]).normalize();U.uToSun.value.set(S.x,S.z).normalize();dens=P.haze;skyline(id);}
  var k=Math.max(0,Math.min(1,(p-.12)/.80));k=k*k*(3-2*k);
  if(L.duskOverride!=null)k=L.duskOverride;
  L.dusk=(id==='nagoa'||id==='parul')&&L.duskOverride==null?0:k; /* mornings: lamps stay off */
  var n=L.night||0;U.uDusk.value=L.dusk;U.uNight.value=n;U.uTime.value=t;
  look(P,k,n);
  if(L.sunHalo&&L.sunHalo.visible)L.sunHalo.visible=false;
  L.riverFill.visible=false;
  sky.position.copy(L.camera.position);horizon.position.copy(L.camera.position);
  hu.uRot.value.set(p*.06,p*.14);
  var lit=Math.max(L.dusk,n);lamps.emissiveIntensity=.3+1.4*lit;
  for(var i=0;i<glows.length;i++){var gm=glows[i];gm.opacity=gm.userData.full*(gm.size<1?.45+.55*lit:.10+.75*lit);}
}};
});
