/* Night Glow: the reward for all nine stamps. Any place after dark, with LED
   lines along the edges, neon under every scooter, a headlight that lights
   the road, and tyre marks that burn when the rear steps out.
   Off by default; the switch is in the pause menu and in the Passport.
   Cost while on: 7 draw calls, about 9k triangles, no downloads. The headlight
   is a multiplied decal, not a lamp: a real one would rebuild every material. */
BoozLook.add('night',function(L){
'use strict';
var T=L.THREE,KEY='booz-night-v1',want=false,on=false,root=null,edges=null,edgeFor='',uT={value:0},uK={value:0},uB={value:0};
try{want=localStorage.getItem(KEY)==='1';}catch(e){}
if(/[?&]night=1/.test(location.search)&&window.__booz)want=true;
function stamps(){try{return (JSON.parse(localStorage.getItem('booz-ride-v1')||'{}').stamps||[]).filter(function(q){return q!=='unity';}).length;}catch(e){return 0;}}
function open(){return stamps()>=9||!!(window.boozAdmin&&boozAdmin());}

/* ---- switches ---- */
var css=document.createElement('style');
css.textContent='.night-btn{width:100%;min-height:46px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid var(--line);font-weight:700;font-size:13px;color:inherit}'+
  '.night-btn.on{border-color:#35c4f2;background:linear-gradient(90deg,rgba(53,196,242,.30),rgba(232,86,200,.30));box-shadow:0 0 18px rgba(53,196,242,.35)}'+
  '.night-btn:disabled{opacity:.62}#passFoot .night-btn{margin-top:10px;display:block}';
document.head.appendChild(css);
var rule=document.querySelector('#pauseMenu .crash-rule'),lab=document.createElement('div'),btn=button();
lab.className='pause-label';lab.textContent='NIGHT GLOW';
rule.parentNode.insertBefore(lab,rule);rule.parentNode.insertBefore(btn,rule);
function button(){var b=document.createElement('button');b.className='night-btn';b.type='button';
  b.addEventListener('click',function(){want=!want;try{localStorage.setItem(KEY,want?'1':'0');}catch(e){}mark();if(want&&L.state()!=='pause')L.toast('NIGHT GLOW','NEON · HEADLIGHT · BURNING TYRES');});return b;}
function mark(){var ok=open();[].forEach.call(document.querySelectorAll('.night-btn'),function(b){b.disabled=!ok;b.classList.toggle('on',ok&&want);b.setAttribute('aria-pressed',ok&&want?'true':'false');
  b.textContent=!ok?'Locked · '+stamps()+' of 9 stamps':want?'Night Glow · On':'Night Glow · Off';});}
document.addEventListener('booz-passport',function(){if(open())document.getElementById('passFoot').appendChild(button());mark();});
document.getElementById('pauseBtn').addEventListener('click',mark);
mark();

/* ---- drawing ---- */
var MAX=8,BURN=260,o=new T.Object3D(),c=new T.Color(),v=new T.Vector3(),f=new T.Vector3(),under,bars,beam,warm,flare,burn,flies,who=[],nextWho=0,cur=0;
function glowMat(x){return new T.ShaderMaterial(Object.assign({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-10},x,{uniforms:Object.assign({uT:uT,uK:uK,uB:uB},x.uniforms)}));}
function add(m){m.frustumCulled=false;m.renderOrder=3;root.add(m);return m;}
/* cyan, violet, magenta, booz orange and back: no muddy yellow or green in between */
var NEON='vec3 neon(float h){h=fract(h)*4.0;vec3 a=vec3(0.05,0.85,1.15),b=vec3(0.42,0.22,1.25),c=vec3(1.20,0.12,0.72),d=vec3(1.20,0.42,0.06);return h<1.0?mix(a,b,h):h<2.0?mix(b,c,h-1.0):h<3.0?mix(c,d,h-2.0):mix(d,c,smoothstep(0.0,0.45,h-3.0))*(1.0-smoothstep(0.45,1.0,h-3.0))+a*smoothstep(0.45,1.0,h-3.0);}\n';
function build(){
  root=new T.Group();root.name='night';L.scene.add(root);
  /* neon pool on the ground, one per scooter */
  var g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  under=add(new T.InstancedMesh(g,glowMat({
    vertexShader:'varying vec2 q;varying float h;void main(){q=position.xz*2.0;h=float(gl_InstanceID);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}',
    fragmentShader:NEON+'varying vec2 q;varying float h;uniform float uT,uK;void main(){float r=length(q);float a=pow(max(1.0-r,0.0),1.6);float edge=smoothstep(0.62,0.30,abs(q.x))*smoothstep(1.0,0.45,abs(q.y));'+
      'vec3 col=neon(uT*0.07+h*0.31+q.y*0.10);gl_FragColor=vec4(col*(a*1.5+edge*0.7*a),1.0)*uK;}'}),MAX));
  /* the light bars themselves, bolted under the player's deck */
  bars=add(new T.Mesh(new T.BoxGeometry(1,1,1),glowMat({polygonOffset:false,vertexShader:'varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:NEON+'varying float z;uniform float uT,uK;void main(){gl_FragColor=vec4(neon(uT*0.07+z*0.10)*1.15,1.0)*uK;}'})));
  var P=[],I=[],n=0;[[-.115,.105],[.115,.105]].forEach(function(p){var b=new T.BoxGeometry(.020,.020,.58).translate(p[0],p[1],-.10),q=b.attributes.position;for(var i=0;i<q.count;i++)P.push(q.getX(i),q.getY(i),q.getZ(i));for(i=0;i<b.index.count;i++)I.push(n+b.index.getX(i));n+=q.count;});
  bars.geometry=new T.BufferGeometry();bars.geometry.setAttribute('position',new T.Float32BufferAttribute(P,3));bars.geometry.setIndex(I);bars.matrixAutoUpdate=false;
  /* headlight: a patch of road that follows its slope, brightened twice over */
  var N=14,bp=new T.BufferGeometry(),uv=[],ix=[];for(var i=0;i<=N;i++){for(var j=0;j<5;j++)uv.push(j/2-1,i/N);if(i)for(j=0;j<4;j++){var s=(i-1)*5+j;ix.push(s,s+1,s+5,s+1,s+6,s+5);}}
  bp.setAttribute('position',new T.Float32BufferAttribute(new Float32Array((N+1)*15),3));bp.setAttribute('uv',new T.Float32BufferAttribute(uv,2));bp.setIndex(ix);bp.N=N;
  var VB='varying vec2 q;void main(){q=uv;vec4 p=vec4(position,1.0);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}',
      SHAPE='float x=q.x*(0.55+0.45*q.y);float b=exp(-x*x*3.4)*smoothstep(0.0,0.10,q.y)*pow(1.0-q.y,0.75);b*=0.72+0.55*exp(-pow((q.y-0.26)*5.0,2.0));b*=smoothstep(1.0,0.80,abs(q.x));';
  beam=add(new T.InstancedMesh(bp,glowMat({blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,vertexShader:VB,
    fragmentShader:'varying vec2 q;uniform float uB;void main(){'+SHAPE+'gl_FragColor=vec4(vec3(1.0,0.94,0.80)*min(b*0.95,0.80)*uB,1.0);}'}),2));
  for(i=0;i<2;i++)beam.setMatrixAt(i,o.matrix.identity());
  warm=add(new T.Mesh(bp,glowMat({vertexShader:VB,fragmentShader:'varying vec2 q;uniform float uB;void main(){'+SHAPE+'gl_FragColor=vec4(vec3(0.20,0.16,0.10)*b*uB,1.0);}'})));
  /* lamp flare and soft shaft of light */
  flare=add(new T.Mesh(new T.ConeGeometry(1,1,20,6,true).translate(0,-.5,0).rotateX(Math.PI/2),glowMat({polygonOffset:false,vertexShader:'varying float z;varying float e;void main(){z=position.z;vec4 m=modelViewMatrix*vec4(position,1.0);vec3 n=normalize(normalMatrix*normal);e=abs(dot(n,normalize(m.xyz)));gl_Position=projectionMatrix*m;}',
    fragmentShader:'varying float z;varying float e;uniform float uK;void main(){float k=pow(1.0-clamp(abs(z),0.0,1.0),2.2);gl_FragColor=vec4(vec3(1.0,0.90,0.70)*k*e*e*0.30*uK,1.0);}'})));
  flare.geometry.computeVertexNormals();flare.matrixAutoUpdate=false;
  /* burning tyre marks: white hot, then orange, then embers */
  var bg=new T.PlaneGeometry(.62,.96).rotateX(-Math.PI/2);bg.setAttribute('aB',new T.InstancedBufferAttribute(new Float32Array(BURN*2).fill(-99),2));
  burn=add(new T.InstancedMesh(bg,glowMat({vertexShader:'attribute vec2 aB;varying vec2 q;varying vec2 k;uniform float uT;void main(){q=position.xz/vec2(0.31,0.48);k=vec2(uT-aB.x,aB.y);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);if(k.x>3.6||k.x<0.0)gl_Position=vec4(2.0,2.0,2.0,1.0);}',
    fragmentShader:'varying vec2 q;varying vec2 k;uniform float uT,uK;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}void main(){float t=k.x;float core=exp(-q.x*q.x*30.0);float halo=exp(-q.x*q.x*4.5);float end=smoothstep(1.0,0.55,abs(q.y));'+
      'float fl=0.78+0.22*sin(uT*17.0+q.y*9.0+k.y*40.0);float grain=0.60+0.40*h(floor(q*vec2(9.0,14.0))+floor(k.y*99.0));'+
      'vec3 hot=mix(vec3(1.0,0.93,0.66),vec3(1.0,0.46,0.08),smoothstep(0.0,0.45,t));hot=mix(hot,vec3(0.80,0.10,0.02),smoothstep(0.45,1.8,t));'+
      'float a=(1.0-smoothstep(1.4,3.6,t))*end*(0.5+0.5*k.y);gl_FragColor=vec4((hot*core*1.7*grain+vec3(1.0,0.34,0.05)*halo*0.55*fl*exp(-t*1.3))*a*uK,1.0);}'}),BURN));
  for(i=0;i<BURN;i++)burn.setMatrixAt(i,o.matrix);
  /* fireflies drift in a box that travels with you */
  var fp=[],fa=[];for(i=0;i<150;i++){fp.push(Math.random()*70,Math.random()*3.6+.4,Math.random()*70);fa.push(Math.random()*6.28);}
  var fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fp,3));fg.setAttribute('aP',new T.Float32BufferAttribute(fa,1));
  flies=add(new T.Points(fg,glowMat({uniforms:{uC:{value:new T.Vector3()},uPx:{value:1}},vertexShader:'attribute float aP;uniform float uT,uPx;uniform vec3 uC;varying float a;void main(){vec3 p=position+vec3(sin(uT*0.5+aP)*1.6,sin(uT*0.9+aP*2.0)*0.4,cos(uT*0.4+aP*1.7)*1.6);p.xz=mod(p.xz-uC.xz,70.0)-35.0+uC.xz;p.y+=uC.y;'+
      'vec4 m=modelViewMatrix*vec4(p,1.0);float d=length(p.xz-uC.xz);a=pow(max(sin(uT*1.4+aP*5.0),0.0),2.0)*smoothstep(35.0,24.0,d)*smoothstep(4.0,7.0,d);gl_Position=projectionMatrix*m;gl_PointSize=min(uPx*70.0/max(-m.z,1.0),14.0);}',
    fragmentShader:'varying float a;uniform float uK;void main(){float r=length(gl_PointCoord-0.5)*2.0;gl_FragColor=vec4(vec3(0.85,1.0,0.38)*pow(max(1.0-r,0.0),2.0)*a*uK,1.0);}'})));
}
/* LED line on each edge of the road: a thin strip and its shine on the ground */
function layEdges(id){
  if(edges){root.remove(edges);edges.geometry.dispose();edges.material.dispose();}
  var W=L.path(),b=L.bounds(),P=[],A=[],I=[],n=0;
  function line(d0,d1,lat,s,y){for(var d=d0,i=0;d<=d1+.01;d+=3,i++){var x=lat(d),q=[[x,y],[x,y+.075],[x-s*.02,.05],[x-s*1.25,.05]];
      q.forEach(function(e,k){var p=L.trackPos(d,e[0],e[1]);P.push(p.x,p.y,p.z);A.push(d,k<2?2:3-k,s);});
      if(i){var u=n-4;I.push(u,u+1,n,u+1,n+1,n,u+2,u+3,n+2,u+3,n+3,n+2);}n+=4;}}
  if(!W){[-1,1].forEach(function(s){line(-30,1530,function(){return s<0?b.min-.10:b.max+.10;},s,.09);});}
  else{var at=-30;W.forks.forEach(function(f){[-1,1].forEach(function(s){line(at,f.d0,function(){return s*(W.HW-.05);},s,.09);});
      f.b.forEach(function(_,i){[-1,1].forEach(function(s){var out=s<0&&i===0||s>0&&i===f.b.length-1;line(out?f.d0:f.s0,out?f.d1:f.s1,function(d){return W.lane(f,i,d)+s*(W.half(f,f.e(d))-.05);},s,.09);});});at=f.d1;});
    [-1,1].forEach(function(s){line(at,1530,function(){return s*(W.HW-.05);},s,.09);});}
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aE',new T.Float32BufferAttribute(A,3));g.setIndex(I);
  edges=add(new T.Mesh(g,glowMat({uniforms:{uD:{value:0}},vertexShader:'attribute vec3 aE;varying vec3 e;varying float z;void main(){e=aE;vec4 m=modelViewMatrix*vec4(position,1.0);z=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader:NEON+'varying vec3 e;varying float z;uniform float uT,uK,uD;void main(){float strip=step(1.5,e.y);float run=pow(0.5+0.5*sin((e.x-uT*17.0)*0.16),6.0);'+
      'vec3 col=neon(e.x*0.0045+0.5*step(0.0,e.z)+uT*0.02);float shine=strip>0.5?1.0:pow(clamp(e.y,0.0,1.0),2.4)*0.34;'+
      'float near=exp(-pow(z*0.0052,2.0));gl_FragColor=vec4((col*(0.62+1.0*run)+strip*vec3(0.22)*(0.4+run))*shine*near*uK,1.0);}'})));
  edgeFor=id;
}
L.onSkid=function(p,yaw,str){
  if(!on)return;var P=L.P(),hard=Math.max(P.drift||0,(P.screech||0)*.8);if(hard<.22)return;
  o.position.set(p.x,p.y+.02,p.z);o.rotation.set(0,yaw,0);o.scale.set(1,1,1);o.updateMatrix();burn.setMatrixAt(cur,o.matrix);burn.instanceMatrix.needsUpdate=true;
  var a=burn.geometry.attributes.aB;a.setXY(cur,uT.value,Math.min(1,hard));a.needsUpdate=true;cur=(cur+1)%BURN;
  if(!L.reduced&&Math.random()<.55)L.burst(p.x,p.y+.1,p.z,2,2.4,2.2,0xff8a2a);
};
function lightRoad(me,P){
  var W=L.path(),a=beam.geometry.attributes.position,N=beam.geometry.N,yaw=me.rotation.y-(P.spin||0),i,j;f.set(-Math.sin(yaw),0,-Math.cos(yaw));
  for(i=0;i<=N;i++){var t=i/N,s=.75+Math.min(9,(P.air||0)*2.6)+t*25,w=.55+t*5.2;
    for(j=0;j<5;j++){var lat=(j/2-1)*w,x=me.position.x+f.x*s-f.z*lat,z=me.position.z+f.z*s+f.x*lat,y=W?W.height(P.d+s,W.hold(P.d+s,P.lat+lat*.4,P.d,P.lat)):0;a.setXYZ(i*5+j,x,y+.055+t*.02,z);}}
  a.needsUpdate=true;
}
function off(){on=false;root.visible=false;L.night=0;L.duskOverride=null;edgeFor='';}
return {update:function(dt,t){
  var go=want&&open();
  if(!go){if(on)off();return;}
  if(!root)build();
  if(!on){on=true;root.visible=true;uT.value=0;var ab=burn.geometry.attributes.aB;ab.array.fill(-99);ab.needsUpdate=true;}
  /* after festival.js in the same frame: Diwali and Navratri keep their mood, only darker */
  L.night=Math.max(L.night||0,.93);L.duskOverride=1;
  uT.value+=dt;uK.value=1;
  var id=L.level(),P=L.P(),me=L.playerMesh(),ud,i;if(!me)return;ud=me.userData;
  if(edgeFor!==id)layEdges(id);
  if(t>nextWho){nextWho=t+1.5;who=[];L.scene.traverse(function(g){if(g.userData&&g.userData.barY&&g!==me)who.push(g);});who.unshift(me);}
  if(who[0]!==me)who[0]=me;
  for(i=0;i<MAX;i++){var g=who[i],show=g&&g.visible&&g.parent;
    if(show){var lift=i?0:(P.air||0);o.position.set(g.position.x,g.position.y-lift+.06,g.position.z);o.rotation.set(0,g.rotation.y,0);var z=Math.max(.35,1-lift*.16);o.scale.set(2.5*z,1,3.5*z);}else o.scale.set(0,0,0);
    o.updateMatrix();under.setMatrixAt(i,o.matrix);}
  under.instanceMatrix.needsUpdate=true;
  me.updateMatrix();bars.matrix.copy(me.matrix);bars.matrixWorldNeedsUpdate=true;
  uB.value=P.flip>.25&&P.flip<6?0:(L.camera.position.distanceTo(me.position)<2.4?.42:.85)/(1+(P.air||0)*.35); /* mid-flip the lamp points at the sky */
  lightRoad(me,P);
  v.set(0,(ud.barY||1)-.20,(ud.barZ||-.45)-.10).applyMatrix4(me.matrix);
  o.position.copy(v);o.rotation.set(-.07,me.rotation.y,0,'YXZ');o.scale.set(1.15,1.0,7);o.updateMatrix();flare.visible=!(P.flip>.25&&P.flip<6);flare.matrix.copy(o.matrix);flare.matrixWorldNeedsUpdate=true;o.rotation.order='XYZ';
  flies.material.uniforms.uC.value.set(me.position.x,me.position.y-(P.air||0),me.position.z);flies.material.uniforms.uPx.value=L.renderer.getPixelRatio();
}};
});
