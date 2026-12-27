/* River: calm, silty Sabarmati that mirrors the actual sky, the far bank
   and Atal Bridge. Reflections are solved analytically in the shader, so
   there is no second scene render.
   Cost: 1 draw call, 3 ripple fetches + 1 sky fetch per water pixel. */
BoozLook.add('water',function(L){
'use strict';
var T=L.THREE,nt=L.tex('water_n.webp');
if(!L.skyGLSL)throw new Error('water needs the light module');
var bridge=L.trackPos(L.BRIDGE_D,0,0);
var U={uTime:{value:0},uN:{value:nt},uSunDir:{value:L.SUN_DIR},uDensity:{value:.00165},
  uBridge:{value:new T.Vector2(bridge.x,bridge.z)}};
for(var k in L.skyU)if(!U[k])U[k]=L.skyU[k];
L.river.material=new T.ShaderMaterial({fog:false,uniforms:U,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:['varying vec3 vW;uniform float uTime,uDensity;uniform sampler2D uN;uniform vec3 uSunDir;uniform vec2 uBridge;',
  L.skyGLSL,
  'float h1(float n){return fract(sin(n*127.1)*43758.5453);}',
  'void main(){',
  ' vec3 V=vW-cameraPosition;float dist=length(V);V/=dist;',
  ' vec2 p=vW.xz;float t=uTime;',
  ' vec2 s=(texture2D(uN,p*0.031+vec2(t*0.006,t*0.011)).xy-0.5)*0.55',
  '       +(texture2D(uN,p.yx*0.083+vec2(-t*0.017,t*0.012)).xy-0.5)*0.55',
  '       +(texture2D(uN,p*0.29+vec2(t*0.043,-t*0.03)).xy-0.5)*0.5*exp(-dist*0.02);',
  /* cat's paws: patches of breeze between glassy lanes */
  ' float patchy=smoothstep(0.38,0.66,texture2D(uN,p*vec2(0.0043,0.0021)+t*0.0007).b);',
  ' float amp=mix(0.05,0.17,patchy)*mix(1.0,0.42,smoothstep(40.0,420.0,dist));',
  ' vec3 N=normalize(vec3(s.x*amp*2.0,1.0,s.y*amp*2.0));',
  ' float nv=max(dot(-V,N),0.02);',
  ' float F=0.02+0.98*pow(1.0-nv,5.0);F=min(F,0.92);',
  ' vec3 R=reflect(V,N);R.y=abs(R.y)+0.004;R=normalize(R);',
  ' vec3 sky=boozSky(R);',
  ' vec3 hz=boozHaze(uHaze,V);',
  /* far bank: embankment, trees and blocks mirrored on the plane x=170 */
  ' if(R.x>0.01){float q=(172.0-vW.x)/R.x;float hh=R.y*q;float z=vW.z+R.z*q;',
  '  float c0=floor(z/19.0),c1=floor(z/47.0+0.5);',
  '  float top=max(5.0+h1(c0)*4.5+sin(z*0.9)*0.5,(h1(c1+9.0)>0.45?1.0:0.0)*(9.0+h1(c1)*20.0));',
  '  float m=1.0-smoothstep(top*0.85,top*1.08,hh);',
  '  vec3 bank=mix(vec3(0.115,0.085,0.062),vec3(0.07,0.075,0.05),h1(c0+3.0))*(1.0-0.45*uDusk);',
  '  float fg=1.0-exp(-pow((dist+q)*uDensity,2.0));',
  '  sky=mix(sky,mix(bank,boozHaze(uHaze,R),fg),m*0.86);}',
  /* Atal Bridge mirrored on its own plane */
  ' float bq=(uBridge.y-vW.z)/(abs(R.z)<1e-3?1e-3:R.z);',
  ' if(bq>0.0){float bx=vW.x+R.x*bq-uBridge.x;float by=vW.y+R.y*bq;float u=(bx+16.0)/192.0;',
  '  if(u>0.0&&u<1.0){float a=sin(u*3.14159);float dk=8.6+a*3.4;float tp=dk+3.7+a*2.7;',
  '   float m=smoothstep(dk-1.4,dk-0.6,by)*(1.0-smoothstep(tp-0.4,tp+0.9,by));',
  '   float kk=mod(floor(u*26.0),5.0);',
  '   vec3 fab=kk<1.0?vec3(0.66,0.33,0.02):kk<2.0?vec3(0.58,0.12,0.04):kk<3.0?vec3(0.04,0.25,0.22):kk<4.0?vec3(0.03,0.13,0.42):vec3(0.60,0.17,0.04);',
  '   vec3 col=mix(vec3(0.42,0.38,0.35),fab,smoothstep(dk+1.6,dk+2.6,by)*0.75);',
  '   col=mix(col,vec3(1.3,0.72,0.34),uDusk*0.45*(1.0-smoothstep(dk,dk+1.4,by)));',
  '   float fg=1.0-exp(-pow((dist+bq)*uDensity,2.0));',
  '   sky=mix(sky,mix(col,boozHaze(uHaze,R),fg),m*0.8);}}',
  ' vec3 silt=mix(vec3(0.060,0.068,0.050),vec3(0.105,0.100,0.072),patchy)*(1.0-0.45*uDusk);',
  ' vec3 c=mix(silt,sky,F);',
  /* glitter: broken highlights in the sun lane only */
  ' vec3 sd=normalize(vec3(uSunDir.x,uSunDir.y*0.70,uSunDir.z));',
  ' vec3 Ng=normalize(vec3(s.x*0.34,1.0,s.y*0.34));',
  ' float g=pow(max(dot(reflect(V,Ng),sd),0.0),mix(420.0,150.0,smoothstep(20.0,300.0,dist)));',
  ' c+=vec3(1.0,0.66,0.36)*g*3.2*(1.0-uDusk);',
  /* wet, slightly foamy line where the river laps the edge */
  ' float cx=sin(-vW.z*0.0052)*9.0+sin(-vW.z*0.0021+1.2)*5.0;',
  ' float e=vW.x-cx-6.9;c*=mix(0.55,1.0,smoothstep(0.0,2.2+sin(vW.z*0.7+t)*0.25,e));',
  ' float fg=1.0-exp(-pow(dist*uDensity,2.0));',
  ' gl_FragColor=vec4(mix(c,hz,fg),1.0);',
  '#include <tonemapping_fragment>',
  '#include <colorspace_fragment>',
  '}'].join('\n')});
/* the quay bends up to 14 m west; widen the river so no gap opens (850 m) */
L.river.geometry=new T.PlaneGeometry(212,L.TRACK+560);
L.river.position.x=91;L.river.updateMatrix();
/* painted light streaks on the old water are replaced by real reflections */
L.sabarmatiRoots.slice().forEach(function(o){
  if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.material.blending===T.AdditiveBlending&&o.position.y<-1.4){
    L.scene.remove(o);L.sabarmatiRoots.splice(L.sabarmatiRoots.indexOf(o),1);}
});
return {update:function(dt,t){U.uTime.value=t;U.uDensity.value=L.scene.fog.density;}};
});
