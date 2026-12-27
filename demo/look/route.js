/* The route itself: what fills the screen while riding.
   Soft contact shadows ground every person and scooter; the path gets worn
   paint, drain covers, repaired patches, tactile paving and leaf litter.
   Everything is flat on the ground: nothing here can be hit.
   Cost: 2 draw calls, about 1.4k triangles, one 1024 texture. */
BoozLook.add('route',function(L){
'use strict';
var T=L.THREE,seed=5;function rnd(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}
var cv=document.createElement('canvas');cv.width=cv.height=1024;
(function(g){
  function cell(x,y,f){g.save();g.beginPath();g.rect(x*256,y*256,256,256);g.clip();g.translate(x*256,y*256);f();g.restore();}
  function wear(n,r){g.globalCompositeOperation='destination-out';for(var i=0;i<n;i++){g.globalAlpha=.25+rnd()*.6;g.beginPath();g.ellipse(rnd()*256,rnd()*256,1+rnd()*r,1+rnd()*r*2,rnd()*3,0,7);g.fill();}g.globalAlpha=1;g.globalCompositeOperation='source-over';}
  /* leaves: sparse, and a denser drift */
  [[0,0,20],[1,0,46]].forEach(function(c){cell(c[0],c[1],function(){for(var i=0;i<c[2];i++){var a=rnd()*6.28,r=Math.sqrt(rnd())*108;
    g.save();g.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);g.rotate(rnd()*6.28);var s=4+rnd()*4;
    g.fillStyle='rgba(20,14,8,.35)';g.beginPath();g.ellipse(1.5,2,s*1.5,s*.6,0,0,7);g.fill();
    g.fillStyle=['#8a6a2c','#6f7434','#a07a34','#5d4a26','#7d8238'][i%5];g.beginPath();g.moveTo(-s*1.6,0);g.quadraticCurveTo(0,-s,s*1.6,0);g.quadraticCurveTo(0,s,-s*1.6,0);g.fill();
    g.strokeStyle='rgba(255,235,180,.3)';g.lineWidth=.8;g.beginPath();g.moveTo(-s*1.4,0);g.lineTo(s*1.4,0);g.stroke();g.restore();}});});
  /* cast-iron cover */
  cell(2,0,function(){g.fillStyle='#4a443c';g.beginPath();g.arc(128,128,118,0,7);g.fill();g.fillStyle='#2f2c29';g.beginPath();g.arc(128,128,106,0,7);g.fill();
    g.strokeStyle='#5a544c';g.lineWidth=7;for(var i=-5;i<6;i++){g.beginPath();g.moveTo(128+i*19-52,40);g.lineTo(128+i*19+52,216);g.stroke();}
    g.globalCompositeOperation='destination-in';g.beginPath();g.arc(128,128,118,0,7);g.fill();g.globalCompositeOperation='source-over';
    g.strokeStyle='#1d1b19';g.lineWidth=5;g.beginPath();g.arc(128,128,112,0,7);g.stroke();});
  /* slot drain */
  cell(3,0,function(){g.fillStyle='#57514a';g.fillRect(8,70,240,116);g.fillStyle='#17150f';for(var i=0;i<12;i++)g.fillRect(20+i*18.5,84,9,88);});
  /* worn lane paint: scooter symbol, and an arrow */
  cell(0,1,function(){g.strokeStyle=g.fillStyle='#e9e2d2';g.lineWidth=15;g.lineCap='round';g.lineJoin='round';
    g.beginPath();g.moveTo(52,196);g.lineTo(168,196);g.lineTo(190,60);g.lineTo(150,54);g.stroke();
    [[44,204],[196,204]].forEach(function(p){g.beginPath();g.arc(p[0],p[1],21,0,7);g.lineWidth=12;g.stroke();});wear(230,4);});
  cell(1,1,function(){g.fillStyle='#e9e2d2';g.beginPath();g.moveTo(128,14);g.lineTo(196,112);g.lineTo(150,112);g.lineTo(150,244);g.lineTo(106,244);g.lineTo(106,112);g.lineTo(60,112);g.closePath();g.fill();wear(230,4);});
  /* repaired patch and dried water stain, soft edges */
  cell(2,1,function(){g.fillStyle='rgba(28,24,21,.42)';g.beginPath();g.moveTo(22,30);g.lineTo(230,22);g.lineTo(236,220);g.lineTo(120,232);g.lineTo(28,226);g.closePath();g.fill();
    g.strokeStyle='rgba(12,10,9,.6)';g.lineWidth=5;g.stroke();});
  cell(3,1,function(){for(var i=0;i<16;i++){var x=128+(rnd()-.5)*90,y=128+(rnd()-.5)*90,r=34+rnd()*48,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(38,28,20,.13)');q.addColorStop(1,'rgba(38,28,20,0)');g.fillStyle=q;g.fillRect(0,0,256,256);}});
  /* tactile paving, lower half: four studded yellow tiles */
  g.save();g.translate(0,512);for(var y=0;y<2;y++)for(var x=0;x<8;x++){var k=.92+rnd()*.12;g.fillStyle='rgb('+(196*k|0)+','+(152*k|0)+','+(62*k|0)+')';g.fillRect(x*128,y*128,127,127);
    g.fillStyle='rgba(60,40,14,.35)';g.fillRect(x*128,y*128+123,128,5);g.fillRect(x*128+123,y*128,5,128);
    for(var a=0;a<4;a++){g.fillStyle='rgba(70,46,14,.4)';g.fillRect(x*128+12,y*128+17+a*28,102,13);g.fillStyle='rgba(232,196,104,.95)';g.fillRect(x*128+12,y*128+13+a*28,102,11);}}
  g.restore();
})(cv.getContext('2d'));
var tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=L.MAX_ANISO;
function flat(o){return Object.assign({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8},o);}
var mat=new T.MeshStandardMaterial(flat({map:tex,roughness:.88,metalness:0,envMapIntensity:.6}));
var mesh=null,cache={};
/* per place: half width of the rideable strip, tactile strip, tree litter */
var PLACE={sabarmati:{w:5.6,tact:5.15,leaf:1,sym:1},kankaria:{w:5,leaf:.8,sym:0},devka:{w:5,leaf:.25,sym:0},atal:{w:5,leaf:.5,sym:0},nagoa:{w:4.9,leaf:.35,sym:1},nadabet:{w:4.9,leaf:.15,sym:1},parul:{w:4.9,leaf:.8,sym:1},expo:{w:4.9,leaf:.12,sym:0},resort:{w:4.9,leaf:.4,sym:1}};
function build(id){
  var c=PLACE[id]||PLACE.kankaria,P=[],N=[],U=[],I=[],v;seed=5;
  var W=L.path();
  function quad(d,lat,w,len,cell,rot,uv){
    if(W&&W.fork(d))return;
    var yw=L.trackYaw(d)+(rot||0),ct=L.trackPos(d,lat,0),cs=Math.cos(yw),sn=Math.sin(yw),b=P.length/3,u=uv||[cell[0]*.25+.004,1-(cell[1]+1)*.25+.004,.242,.242];
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){var x=q[0]*w/2,z=-q[1]*len/2;P.push(ct.x+x*cs+z*sn,(W?L.trackPos(d-x*Math.sin(rot||0)-z*Math.cos(rot||0),lat,0).y:0)+.045,ct.z-x*sn+z*cs);N.push(0,1,0);U.push(u[0]+(q[0]+1)/2*u[2],u[1]+(q[1]+1)/2*u[3]);});
    I.push(b,b+1,b+2,b,b+2,b+3);}
  var d,s;
  if(c.tact)for(d=2;d<L.TRACK;d+=4){quad(d,c.tact,.6,4.02,[0,0]);v=U.length-8;
    /* tiles repeat along the strip */
    [[0,.255],[0,.37],[.82,.37],[.82,.255]].forEach(function(z,k){U[v+k*2]=z[0];U[v+k*2+1]=z[1];});}
  for(d=9;d<L.TRACK;d+=11+rnd()*9)quad(d,(rnd()-.5)*c.w*1.5,2.2+rnd()*2,2.4+rnd()*3,[3,1],rnd()*6.28);
  for(d=36;d<L.TRACK;d+=74+rnd()*40)quad(d,(rnd()<.5?-1:1)*(1.2+rnd()*2),.82,.82,[2,0],rnd()*3);
  for(d=58;d<L.TRACK;d+=62)quad(d,-c.w*.93,.5,1.0,[3,0],Math.PI/2);
  for(d=80;d<L.TRACK;d+=96+rnd()*70)quad(d,(rnd()-.5)*4,1.3+rnd(),1.5+rnd()*1.6,[2,1],rnd()*.12);
  if(c.sym)for(d=48;d<L.TRACK;d+=125){quad(d,0,1.15,2.1,[0,1]);quad(d+3.1,0,.75,1.9,[1,1]);}
  /* leaves gather along the edges, a few blow across */
  for(d=6;d<L.TRACK;d+=3.4/c.leaf){s=rnd()<.68?-1:1;quad(d+rnd()*2,s*(c.w*(.66+rnd()*.30)),1.6+rnd(),1.6+rnd(),[rnd()<.45?1:0,0],rnd()*6.28);
    if(rnd()<.3)quad(d,(rnd()-.5)*5,1.9,1.9,[0,0],rnd()*6.28);}
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g;
}
/* contact shadows */
var sc=document.createElement('canvas');sc.width=sc.height=64;(function(g){var q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(0,0,0,.85)');q.addColorStop(.45,'rgba(0,0,0,.42)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64);})(sc.getContext('2d'));
var MAX=48,blobs=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial(flat({map:new T.CanvasTexture(sc),color:0x000000,opacity:.62,fog:false})),MAX);
blobs.frustumCulled=false;blobs.renderOrder=2;blobs.count=0;L.scene.add(blobs);
var who=[],next=0,o=new T.Object3D(),w=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
function shown(g){for(;g;g=g.parent)if(!g.visible)return false;return true;}
return {update:function(dt,t){
  var id=L.level();
  if(!cache[id])cache[id]=build(id);
  if(!mesh){mesh=new T.Mesh(cache[id],mat);mesh.receiveShadow=true;mesh.renderOrder=1;mesh.frustumCulled=false;L.scene.add(mesh);}
  mesh.geometry=cache[id];
  if(t>next){next=t+1.5;who=[];L.scene.traverse(function(g){var u=g.userData;if(u&&(u.barY||(u.torso&&u.baseTorsoX!=null)))who.push(g);});}
  var n=0,me=L.playerMesh(),pp=me.position;
  for(var i=0;i<who.length&&n<MAX;i++){var g=who[i];g.getWorldPosition(w);
    if((w.x-pp.x)*(w.x-pp.x)+(w.z-pp.z)*(w.z-pp.z)>4200||!shown(g))continue;
    var sco=g.userData.barY;g.getWorldQuaternion(q);e.setFromQuaternion(q,'YXZ');
    o.position.set(w.x,(sco?L.path()?w.y-(g===me?L.P().air||0:0):0:w.y)+.05,w.z);o.rotation.set(0,e.y,0);o.scale.set(sco?.62:.78,1,sco?1.9:.7);o.updateMatrix();blobs.setMatrixAt(n++,o.matrix);}
  blobs.count=n;blobs.instanceMatrix.needsUpdate=true;
}};
});
