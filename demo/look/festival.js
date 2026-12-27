/* Festival editions: Uttarayan, Navratri, Diwali. Dresses every location
   from track coordinates, so new locations get it with no extra work.
   Follows the calendar by itself; the pause menu can force one or turn it
   off, and ?fest=<id> previews one.
   Cost: at most 8 draw calls and about 35k triangles, no image downloads,
   built once per location.
   All decoration stands outside the rideable width, so it needs no collider;
   pickups are bonuses and never block. */
BoozLook.add('festival',function(L){
'use strict';
var T=L.THREE,TAU=Math.PI*2;
/* inclusive local dates, month 1-12. Lunar festivals move: extend yearly. */
var DATES=[
  ['uttarayan',[1,7],[1,16]],                       /* solar, same every year */
  ['navratri',[2027,9,30],[2027,10,9]],['diwali',[2027,10,24],[2027,11,2]],
  ['navratri',[2028,9,19],[2028,9,28]],['diwali',[2028,10,12],[2028,10,21]]];
var FEST={
  uttarayan:{name:'Uttarayan',tag:'UTTARAYAN · <b>KITE FESTIVAL</b>',item:'cut kites',cry:'KAI PO CHE!',dusk:null},
  navratri:{name:'Navratri',tag:'NAVRATRI · <b>GARBA NIGHTS</b>',item:'dandiya pairs',cry:'GARBA TIME!',dusk:[.9,1],night:[.55,.85]},
  diwali:{name:'Diwali',tag:'DIWALI · <b>FESTIVAL OF LIGHTS</b>',item:'diyas',cry:'SHUBH DIWALI!',dusk:[1,1],night:[.82,1]}};
var KEY='booz-festival-v1',pick='auto';
try{pick=localStorage.getItem(KEY)||'auto';}catch(e){}
var forced=(/[?&]fest=(\w+)/.exec(location.search)||[])[1];
if(forced&&(FEST[forced]||forced==='off'))pick=forced;
if(pick!=='auto'&&pick!=='off'&&!FEST[pick])pick='auto';
function today(){
  var n=new Date(),v=n.getFullYear()*1e4+(n.getMonth()+1)*100+n.getDate();
  function num(a){return a.length===2?n.getFullYear()*1e4+a[0]*100+a[1]:a[0]*1e4+a[1]*100+a[2];}
  for(var i=0;i<DATES.length;i++)if(v>=num(DATES[i][1])&&v<=num(DATES[i][2]))return DATES[i][0];
  return null;
}
/* where the road splits there is no single edge to decorate */
function off(d){var w=L.path();return !!(w&&(w.fork(d)||w.fork(d+30)||w.fork(d-4)));}
function current(){return pick==='off'?null:pick==='auto'?today():pick;}

/* ---- helpers ---- */
var seed=1;function rnd(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}
var uT={value:0},uK={value:0},root=null,built='',items=[],itemMesh=null,duskMats=[],o=new T.Object3D(),c=new T.Color();
/* one sway shared by kites, their strings and the lanterns on them */
var SWAY='uniform float uT;vec3 sway(float p){return vec3(sin(uT*.32+p)*3.4+sin(uT*.9+p*3.1)*.7,sin(uT*.47+p*2.)*1.6,cos(uT*.27+p)*2.2);}\n';
function swayMat(m,inst){
  m.onBeforeCompile=function(s){s.uniforms.uT=uT;
    s.vertexShader=(inst?'attribute float aPh;\n':'attribute float aPh;attribute float aW;\n')+SWAY+s.vertexShader;
    if(inst)s.vertexShader=s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat rk=sin(uT*1.3+aPh*5.)*.32;transformed.xy=mat2(cos(rk),sin(rk),-sin(rk),cos(rk))*transformed.xy;')
      .replace('#include <project_vertex>','vec4 mvPosition=instanceMatrix*vec4(transformed,1.);mvPosition.xyz+=sway(aPh);mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;');
    else s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=sway(aPh)*aW;');};
  m.customProgramCacheKey=function(){return inst?'festKite':'festString';};
  return m;
}
function canvas(w,h,draw){var k=document.createElement('canvas');k.width=w;k.height=h;draw(k.getContext('2d'));
  var t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.anisotropy=L.MAX_ANISO;return t;}
function add(m){m.frustumCulled=false;m.matrixAutoUpdate=false;m.updateMatrix();root.add(m);return m;}
function attr(g,n,a,k){g.setAttribute(n,new T.Float32BufferAttribute(a,k));return g;}
function clear(){
  if(!root)return;
  L.scene.remove(root);
  root.traverse(function(m){if(m.geometry)m.geometry.dispose();if(m.material){if(m.material.map&&m.material.map!==dot)m.material.map.dispose();m.material.dispose();}if(m.isInstancedMesh)m.dispose();});
  root=null;items=[];itemMesh=null;duskMats=[];
}
var dot=canvas(64,64,function(g){var r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.22,'rgba(255,255,255,.85)');r.addColorStop(.5,'rgba(255,255,255,.18)');r.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=r;g.fillRect(0,0,64,64);});
function lights(pos,col,size,dusk){ /* small glowing points; dusk = [day opacity, night opacity] */
  var m=new T.PointsMaterial({map:dot,size:size,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true});
  duskMats.push([m,dusk[0],dusk[1]]);
  return add(new T.Points(attr(attr(new T.BufferGeometry(),'position',pos,3),'color',col,3),m));
}
function v(d,lat,y){return L.trackPos(d,lat,y);}

/* ---- kite shape: paper diamond with bamboo spars and tail flap ---- */
function kiteGeo(s){
  var g=new T.BufferGeometry();
  attr(g,'position',[0,s,0, s*.92,0,0, 0,-s*.98,0, -s*.92,0,0, 0,-s*.80,0, s*.24,-s*1.28,0, -s*.24,-s*1.28,0],3);
  attr(g,'uv',[.5,1, 1,.5, .5,0, 0,.5, .5,.2, .62,.02, .38,.02],2);
  attr(g,'normal',[0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1],3);
  g.setIndex([0,3,1,3,2,1,4,6,5]);return g;
}
function kiteTex(){return canvas(128,128,function(g){
  g.fillStyle='#fff';g.fillRect(0,0,128,128);
  g.fillStyle='#c9c9c9';g.fillRect(0,0,64,64);g.fillRect(64,64,64,64); /* two-tone quarters */
  g.fillStyle='#f4f4f4';g.beginPath();g.arc(64,64,17,0,TAU);g.fill();
  g.strokeStyle='#4a3a2a';g.lineWidth=2.5;g.beginPath();g.moveTo(64,0);g.lineTo(64,128);g.moveTo(0,64);g.quadraticCurveTo(64,20,128,64);g.stroke();
});}
var KITE=[0xe5322b,0xf6a313,0x1f9e8c,0x2b57b8,0xe8569b,0x4fae3f,0xf4622a,0xf2d21c,0x7a3fb0];

function uttarayan(){
  var N=132,g=kiteGeo(1.15),ph=[],im=new T.InstancedMesh(g,swayMat(new T.MeshBasicMaterial({map:kiteTex(),side:T.DoubleSide,color:new T.Color(1.9,1.9,1.9)}),true),N);
  var sp=[],sph=[],sw=[],lp=[],lph=[],lw=[],lc=[];
  for(var i=0;i<N;i++){
    var d=i*(L.TRACK+160)/N+rnd()*8,lat=-38+rnd()*92,y=13+rnd()*30,p=rnd()*TAU*4,s=1.1+rnd()*1.3;
    var q=v(d,lat,y);o.position.copy(q);o.rotation.set(-.35+rnd()*.3,L.trackYaw(d)+(rnd()-.5)*1.3,(rnd()-.5)*.5);
    o.scale.setScalar(s);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.set(KITE[i%9]));ph.push(p);
    /* string sags down to a flyer on the roofs behind the path */
    var a=v(d-14-rnd()*22,-26-rnd()*22,8+rnd()*9),K=9,prev=null;
    for(var k=0;k<=K;k++){var t=k/K,x=q.clone().lerp(a,t);x.y-=Math.sin(t*Math.PI)*q.distanceTo(a)*.07;
      if(prev){sp.push(prev.x,prev.y,prev.z,x.x,x.y,x.z);sph.push(p,p);sw.push(1-(k-1)/K,1-t);}
      /* tukkals: paper lanterns climbing some strings after sunset */
      if(i%4===0&&k>0&&k<7){lp.push(x.x,x.y,x.z);lph.push(p);lw.push(1-t);c.set(0xffa63c);lc.push(c.r,c.g,c.b);}
      prev=x;}
  }
  g.setAttribute('aPh',new T.InstancedBufferAttribute(new Float32Array(ph),1));
  add(im);
  var sg=attr(attr(attr(new T.BufferGeometry(),'position',sp,3),'aPh',sph,1),'aW',sw,1);
  add(new T.LineSegments(sg,swayMat(new T.LineBasicMaterial({color:0xf6ece0,transparent:true,opacity:.30,depthWrite:false}),false)));
  var lm=lights(lp,lc,1.5,[0,.95]);swayMat(lm.material,false);attr(attr(lm.geometry,'aPh',lph,1),'aW',lw,1);
  return kiteGeo(.62);
}

/* poles outside the kerbs carry crossing strings; shared by both night festivals */
function strings(cols,drape){
  var b=L.bounds(),l=b.min-.55,r=b.max+.62,H=4.9,GAP=30,n=Math.floor(L.TRACK/GAP),pole=[],wire=[],bp=[],bc=[],dp=[],dc=[];
  function span(A,B,sag,cnt,hang){var prev=A;
    for(var k=1;k<=cnt;k++){var t=k/cnt,x=A.clone().lerp(B,t);x.y-=Math.sin(t*Math.PI)*sag;
      wire.push(prev.x,prev.y,prev.z,x.x,x.y,x.z);prev=x;
      if(k<cnt){c.set(cols[k%cols.length]);bp.push(x.x,x.y-.07,x.z);bc.push(c.r,c.g,c.b);if(hang)drape(x,k,dp,dc,A,B);}}}
  for(var i=0;i<=n;i++){var d=12+i*GAP;if(off(d))continue;var A=v(d,l,H),B=v(d,r,H);
    [l,r].forEach(function(x){o.position.copy(v(d,x,H/2));o.rotation.set(0,0,0);o.scale.set(1,1,1);o.updateMatrix();pole.push(o.matrix.clone());});
    span(A,B,.75,22,true);
    if(i<n){span(A,v(d+GAP,l,H),.8,18);span(B,v(d+GAP,r,H),.8,18);}}
  var im=add(new T.InstancedMesh(new T.CylinderGeometry(.035,.045,H,7),new T.MeshStandardMaterial({color:0xb08a52,roughness:.8}),pole.length));
  pole.forEach(function(m,i){im.setMatrixAt(i,m);});im.castShadow=true;
  add(new T.LineSegments(attr(new T.BufferGeometry(),'position',wire,3),new T.LineBasicMaterial({color:0x2a2420})));
  lights(bp,bc,.42,[.55,1]);
  return [dp,dc];
}
function flames(p,n){ /* clay lamps along both edges, just past the kerb line */
  var b=L.bounds(),pos=[],col=[],M=[];
  for(var i=0;i<n;i++)if(!off(4+i*L.TRACK/n))[b.min-.30,b.max+.18].forEach(function(x){
    var q=v(4+i*L.TRACK/n,x,.0);o.position.copy(q);o.rotation.set(0,rnd()*TAU,0);o.scale.setScalar(1);o.updateMatrix();M.push(o.matrix.clone());
    pos.push(q.x,q.y+.15,q.z);c.set(0xffa53a);col.push(c.r,c.g,c.b);});
  var im=add(new T.InstancedMesh(diyaGeo(1),new T.MeshStandardMaterial({color:p,roughness:.85}),M.length));
  M.forEach(function(m,i){im.setMatrixAt(i,m);});
  lights(pos,col,.62,[.8,1]);
}
function diyaGeo(s){return new T.LatheGeometry([[0,0],[.06,0],[.12,.05],[.115,.075],[.05,.04]].map(function(q){return new T.Vector2(q[0]*s,q[1]*s);}),9);}
function rangoli(pal,r,gap){
  var tx=canvas(512,512,function(g){g.translate(256,256);
    [[250,16,0],[205,16,1],[158,12,2],[112,8,3],[66,8,4]].forEach(function(q,i){
      for(var k=0;k<q[1];k++){g.save();g.rotate(k/q[1]*TAU+(i%2)*Math.PI/q[1]);g.fillStyle=pal[i%pal.length];
        g.beginPath();g.moveTo(0,-q[0]*.52);g.quadraticCurveTo(q[0]*.30,-q[0]*.80,0,-q[0]);g.quadraticCurveTo(-q[0]*.30,-q[0]*.80,0,-q[0]*.52);g.fill();
        g.strokeStyle='#fff6e6';g.lineWidth=3;g.stroke();g.restore();}});
    g.fillStyle=pal[0];g.beginPath();g.arc(0,0,30,0,TAU);g.fill();g.strokeStyle='#fff6e6';g.lineWidth=4;g.stroke();});
  var n=Math.floor((L.TRACK-60)/gap),im=new T.InstancedMesh(new T.PlaneGeometry(r*2,r*2).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map:tx,transparent:true,opacity:.86,roughness:.95,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),n);
  for(var i=0;i<n;i++){var d=40+i*gap;if(off(d))d=40;o.position.copy(v(d,0,.045));o.rotation.set(0,L.trackYaw(d),0);o.scale.setScalar(1);o.updateMatrix();im.setMatrixAt(i,o.matrix);}
  im.receiveShadow=true;add(im);
}
function navratri(){
  var tri=[],col=[],PAL=[0xe0245e,0xf7b500,0x13a89e,0xf26522,0x7b3fa0,0x3aa655];
  strings([0xffd27a,0xff9a4a,0xfff0c8],function(x,k,dp,dc,A,B){ /* toran bunting */
    var u=B.clone().sub(A).normalize().multiplyScalar(.21);
    tri.push(x.x-u.x,x.y,x.z-u.z,x.x+u.x,x.y,x.z+u.z,x.x,x.y-.5,x.z);
    c.set(PAL[k%6]);for(var i=0;i<3;i++)col.push(c.r,c.g,c.b);});
  var g=attr(attr(new T.BufferGeometry(),'position',tri,3),'color',col,3);
  add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:0xd8d8d8})));
  flames(0xa8492a,150);rangoli(['#d81e5b','#f7b500','#13a89e','#f26522','#7b3fa0'],2.3,118);
  /* dandiya pair: two crossed, banded sticks */
  var a=new T.CylinderGeometry(.045,.045,1.25,8,6).toNonIndexed(),P=[],N=[],C=[];
  [-.55,.55].forEach(function(z){var k=a.clone().rotateZ(z).translate(0,0,z*.12),p=a.attributes.position,q=k.attributes.position,n=k.attributes.normal;
    for(var i=0;i<q.count;i+=3){var y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;c.set([0xf7b500,0xe0245e][Math.floor((y+2)*5)%2]);
      for(var j=i;j<i+3;j++){P.push(q.getX(j),q.getY(j),q.getZ(j));N.push(n.getX(j),n.getY(j),n.getZ(j));C.push(c.r,c.g,c.b);}}});
  return attr(attr(attr(new T.BufferGeometry(),'position',P,3),'normal',N,3),'color',C,3);
}
function diwali(){
  var G=strings([0xffc55a,0xff7a3c,0xffe9b0,0xff5a78],function(x,k,dp,dc){ /* marigold drops */
    for(var j=0;j<(k%2?5:3);j++){dp.push(x.x,x.y-.07-j*.13,x.z);c.set(j%2?0xf7a400:0xee6a00);dc.push(c.r,c.g,c.b);}});
  var fl=canvas(32,32,function(g){g.fillStyle='#fff';g.beginPath();g.arc(16,16,15,0,TAU);g.fill();g.fillStyle='rgba(120,60,0,.35)';for(var i=0;i<14;i++){g.beginPath();g.arc(16+Math.cos(i*2.4)*i*.85,16+Math.sin(i*2.4)*i*.85,2,0,TAU);g.fill();}});
  add(new T.Points(attr(attr(new T.BufferGeometry(),'position',G[0],3),'color',G[1],3),new T.PointsMaterial({map:fl,size:.17,alphaTest:.5,vertexColors:true})));
  flames(0x9c4526,260);rangoli(['#e0245e','#ff9a1f','#2f6fd0','#f7d21c','#7b3fa0'],2.3,96);
  if(!L.reduced)fireworks();
  return diyaGeo(3.4);
}
var fw=null;
function fireworks(){ /* far over the skyline: soft, slow blooms, never full-screen flashes */
  var B=6,N=84,pos=[],a=[];
  for(var b=0;b<B;b++)for(var i=0;i<N;i++){var z=1-2*(i+.5)/N,r=Math.sqrt(1-z*z),t=i*2.39996;
    pos.push(Math.cos(t)*r,z,Math.sin(t)*r);a.push(b,rnd());}
  fw=add(new T.Points(attr(attr(new T.BufferGeometry(),'position',pos,3),'aB',a,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:uT,uK:uK,uM:{value:dot},uPx:{value:1}},
    vertexShader:'attribute vec2 aB;uniform float uT,uK,uPx;varying vec4 vC;float h(float n){return fract(sin(n*91.7)*4373.5);}'+
      'void main(){float t=uT/4.6+aB.x/6.0,n=floor(t)+aB.x*17.0,f=fract(t);float e=1.0-pow(1.0-f,3.0);'+
      'vec3 p=vec3((h(n)-.5)*300.0,62.0+h(n+3.0)*50.0,-(h(n+7.0))*70.0)+position*(20.0+16.0*h(n+5.0))*e*(.86+.14*aB.y);p.y-=f*f*17.0;'+
      'vec3 c=.55+.45*cos(6.2832*(h(n+9.0)+vec3(0.0,.33,.67)));c=mix(vec3(1.0,.85,.6),c,smoothstep(0.0,.35,f));'+
      'float o=smoothstep(0.0,.06,f)*pow(1.0-f,1.4)*(.75+.25*sin(uT*17.0+aB.y*60.0));vC=vec4(c,o*uK);'+
      'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);gl_PointSize=uPx*(4.2+4.4*(1.0-f));}',
    fragmentShader:'uniform sampler2D uM;varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb,vC.a*texture2D(uM,gl_PointCoord).a);if(gl_FragColor.a<.01)discard;}'})));
  fw.matrixAutoUpdate=true;
}

/* ---- pickups: ten per ride, kept clear of people, cones and rings ---- */
function place(geo){
  var P=L.P(),N=10,taken=L.obstacles.map(function(q){return [q.d,13];}).concat(L.rings.map(function(q){return [q.d,9];}),[[L.GOLDEN.d,14]]);
  itemMesh=add(new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0xffffff,vertexColors:!!geo.attributes.color,side:T.DoubleSide,roughness:.6,
    emissive:built.indexOf('diwali')===0?0x7a2c08:0x2a2420,map:built.indexOf('uttarayan')===0?kiteTex():null}),N));
  for(var i=0;i<N;i++){var d=95+i*136,g=0;
    while(g++<44&&(off(d)||taken.some(function(q){return Math.abs(q[0]-d)<q[1];})))d+=6;
    items.push({d:d,lat:Math.sin(i*2.1+.6)*2.3,got:false});
    if(built.indexOf('uttarayan')===0)itemMesh.setColorAt(i,c.set(KITE[i%9]));}
}
function bobItems(t){
  for(var i=0;i<items.length;i++){var it=items[i],b=it.got?0:1;
    if(b){o.position.copy(v(it.d,it.lat+Math.sin(t*.8+i)*.15,1.35+Math.sin(t*1.7+i*2)*.12));
      o.rotation.set(0,L.trackYaw(it.d)+Math.sin(t*1.1+i)*.6,Math.sin(t*1.4+i)*.35);}
    o.scale.setScalar(b);o.updateMatrix();itemMesh.setMatrixAt(i,o.matrix);}
  itemMesh.instanceMatrix.needsUpdate=true;
}

/* ---- pause-menu choice ---- */
var css=document.createElement('style');
css.textContent='#festRow{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}#festRow button{grid-column:span 2;min-height:44px;border-radius:12px;'+
  'background:rgba(255,255,255,.07);border:1px solid var(--line);font-weight:700;font-size:13px}#festRow button:nth-child(-n+2){grid-column:span 3}'+
  '#festRow .sel{border-color:var(--orange2);background:rgba(255,176,32,.18)}';
document.head.appendChild(css);
var rule=document.querySelector('#pauseMenu .crash-rule'),lab=document.createElement('div'),row=document.createElement('div');
lab.className='pause-label';lab.textContent='FESTIVAL LOOK';row.id='festRow';row.setAttribute('role','group');row.setAttribute('aria-label','Festival look');
[['auto','By date'],['off','Off'],['uttarayan','Uttarayan'],['navratri','Navratri'],['diwali','Diwali']].forEach(function(q){
  var b=document.createElement('button');b.textContent=q[1];b.dataset.fest=q[0];
  b.addEventListener('click',function(){pick=q[0];try{localStorage.setItem(KEY,pick);}catch(e){}mark();});row.appendChild(b);});
rule.parentNode.insertBefore(lab,rule);rule.parentNode.insertBefore(row,rule);
function mark(){[].forEach.call(row.children,function(b){var on=b.dataset.fest===pick;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on);});}
mark();

if(window.__booz)window.__booz.items=function(){return items;};
var lastP=null,tagWas=null,tagEl=document.getElementById('liveTag');
function build(id){
  clear();fw=null;seed=20270114;
  if(tagWas!=null&&!id){tagEl.innerHTML=tagWas;tagWas=null;}
  L.fest=id?{id:id,name:FEST[id].name,item:FEST[id].item,got:0,total:10}:null;
  L.duskOverride=null;L.night=0;
  if(!id)return;
  root=new T.Group();root.name='festival';root.matrixAutoUpdate=false;
  place(({uttarayan:uttarayan,navratri:navratri,diwali:diwali})[id]());
  L.scene.add(root);
}
return {update:function(dt,t){
  var id=current(),key=id?id+'@'+L.level():'';
  if(key!==built){built=key;build(id);}
  if(!id)return;
  if(tagEl.innerHTML!==FEST[id].tag){
    if(!Object.keys(FEST).some(function(f){return FEST[f].tag===tagEl.innerHTML;}))tagWas=tagEl.innerHTML;
    tagEl.innerHTML=FEST[id].tag;}
  uT.value=t;
  var F=FEST[id],P=L.P(),pr=Math.max(0,Math.min(1,L.progress()));
  if(F.dusk)L.duskOverride=F.dusk[0]+(F.dusk[1]-F.dusk[0])*pr;
  L.night=F.night?F.night[0]+(F.night[1]-F.night[0])*pr:0;
  var k=L.dusk||0;uK.value=k;
  duskMats.forEach(function(q){q[0].opacity=q[1]+(q[2]-q[1])*k;});
  if(fw){fw.position.copy(v(P.d+300,40,0));fw.rotation.y=L.trackYaw(P.d);fw.material.uniforms.uPx.value=L.renderer.getPixelRatio()*innerHeight/700;}
  if(P!==lastP){lastP=P;items.forEach(function(i){i.got=false;});L.fest.got=0;}
  if(L.state()==='ride')items.forEach(function(it){
    if(it.got||Math.abs(P.d-it.d)>1.9||Math.abs(P.lat-it.lat)>1.3)return;
    it.got=true;L.fest.got++;
    L.addScore(100,F.cry+' '+L.fest.got+'/10');L.sfx.ring(P.combo);
    var q=v(it.d,it.lat,1.4);L.burst(q.x,q.y,q.z,26,4,3,0xffb347);
    if(navigator.vibrate)navigator.vibrate(20);});
  bobItems(t);
}};
});
