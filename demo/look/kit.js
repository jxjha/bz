/* BOOZ look kit: building set for locations that load on demand.
   BoozLook.addPlace(id, build) registers one; build(K) lays it out along the
   shared route with the helpers below. Everything static is merged per
   material and per 190 m of route, so a whole place costs a few dozen draw
   calls and what is behind you is culled. Own work; scans are the kit's CC0 set. */
(function(){
'use strict';
var kits={};
BoozLook.kit=function(L){return kits.k||(kits.k=make(L));};
function make(L){
  var T=L.THREE,TAU=Math.PI*2,PI2=Math.PI/2,CH=190,uT={value:0},o=new T.Object3D(),tmp=new T.Vector3(),nm=new T.Matrix3();
  function cx(d){return Math.sin(d*.0052)*9+Math.sin(d*.0021+1.2)*5;}
  function yaw(d){return -Math.atan((cx(d+2)-cx(d-2))/4);}
  function pos(d,lat,y){return new T.Vector3(cx(d)+(lat||0),y||0,-d);}
  var line=pos,head=yaw;
  function std(c,r,m,x){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m||0,vertexColors:true},x));}
  function scan(file,size,mean,gain,x){return L.scan(new T.MeshStandardMaterial({vertexColors:true}),Object.assign({file:file,size:size,tint:0xffffff,mean:mean,macro:.5,normal:.7,env:.7,key:'k'+file+size+(x&&x.key2||'')},x,
    {extra:'diffuseColor.rgb*='+gain.toFixed(2)+';'+(x&&x.extra||'')}));}
  var foot='diffuseColor.rgb*=mix(vec3(0.66,0.60,0.52),vec3(1.0),smoothstep(-0.1,1.0,vPath.y));';
  var M={
    stone:scan('wall',3.2,.24,3.3,{extra:foot}),plaster:scan('plaster',2.6,.25,4.5,{normal:.5,macro:.22,env:1,extra:foot}),
    pave:scan('pave',6,.13,5.6,{macro:.4,normal:.45,env:.9}),lane:scan('lane',2.4,.09,8.4,{macro:.6,normal:.7,env:.8}),
    soil:scan('sand',4.2,.115,6.4,{macro:.7,normal:1.1}),grass:scan('grass',2.6,.16,1.55,{macro:.7,normal:.9,env:.4}),
    paint:std(0xffffff,.55),matte:std(0xffffff,.86),cloth:std(0xffffff,.9,0,{side:T.DoubleSide}),metal:std(0xffffff,.34,.75),
    glass:std(0xffffff,.09,.15,{envMapIntensity:1.6}),
    glow:std(0xffffff,.6,0,{emissive:0xffb866,emissiveIntensity:.35}),lamp:L.MAT.lampHead
  };
  /* cloth lets the low sun through */
  M.cloth.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.42;');};
  function Place(id,G){
    /* a place with its own road (look/path.js): grouped and culled by world cell, not by d */
    var W=(window.BOOZ_PATHS||{})[id],CELL=150,pos=W?function(d,lat,y){return W.pos(new T.Vector3(),d,lat,y);}:line,yaw=W?W.yaw:head;
    var bins={},K={T:T,L:L,M:M,G:G,id:id,TAU:TAU,uT:uT,cx:cx,pos:pos,yaw:yaw,scan:scan,people:[],ticks:[]},far=[],stands=[],vt=0,seed=hash(id);
    function hash(s){for(var h=7,i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%2147483647;return h;}
    K.rnd=function(){seed=(seed*16807)%2147483647;return seed/2147483647;};
    function bin(mat,z,x){var k=mat.uuid+(W?'@'+Math.floor(x/CELL)+'_'+Math.floor(z/CELL):Math.floor((-z+200)/CH));return bins[k]||(bins[k]={m:mat,x:x,z:z,p:[],n:[],c:[],u:[],i:[]});}
    var col=new T.Color();
    K.push=function(mat,g,m,c){                                             /* geometry under a world matrix */
      var b=bin(mat,m.elements[14],m.elements[12]),P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,s=b.p.length/3,I=g.index,q;
      nm.getNormalMatrix(m);col.set(c==null?0xffffff:c);
      for(q=0;q<P.count;q++){tmp.fromBufferAttribute(P,q).applyMatrix4(m);b.p.push(tmp.x,tmp.y,tmp.z);
        tmp.fromBufferAttribute(N,q).applyMatrix3(nm).normalize();b.n.push(tmp.x,tmp.y,tmp.z);
        if(g.attributes.color)b.c.push(g.attributes.color.getX(q)*col.r,g.attributes.color.getY(q)*col.g,g.attributes.color.getZ(q)*col.b);else b.c.push(col.r,col.g,col.b);
        b.u.push(U?U.getX(q):0,U?U.getY(q):0);}
      if(I)for(q=0;q<I.count;q++)b.i.push(s+I.getX(q));else for(q=0;q<P.count;q++)b.i.push(s+q);
    };
    var geos={};
    function geo(k,f){return geos[k]||(geos[k]=f());}
    function cube(){return geo('b',function(){return new T.BoxGeometry(1,1,1).translate(0,.5,0);});}
    /* a local frame on the route: +x to the right, +z back towards the rider */
    K.at=function(d,lat,y,ry){return frame(pos(d,lat,y),yaw(d)+(ry||0));};
    K.on=function(x,y,z,ry){return frame(new T.Vector3(x,y,z),ry||0);};     /* the same, anywhere in the world */
    function frame(p,ry){
      var F=new T.Matrix4();o.position.copy(p);o.rotation.set(0,ry,0);o.scale.setScalar(1);o.updateMatrix();F.copy(o.matrix);
      var A={m:F,geo:function(mat,g,x,y,z,c,r,s){o.position.set(x,y,z);o.rotation.set(r&&r[0]||0,r&&r[1]||0,r&&r[2]||0);if(s)o.scale.set(s[0],s[1],s[2]);else o.scale.setScalar(1);o.updateMatrix();K.push(mat,g,o.matrix.clone().premultiply(F),c);return A;},
        box:function(mat,x,y,z,w,h,l,c,r){return A.geo(mat,cube(),x,y,z,c,r,[w,h,l]);},             /* y = underside */
        cyl:function(mat,x,y,z,r0,r1,h,c,seg,r){return A.geo(mat,geo('c'+r0/r1+'_'+(seg||14),function(){return new T.CylinderGeometry(r0/r1,1,1,seg||14).translate(0,.5,0);}),x,y,z,c,r,[r1,h,r1]);},
        ball:function(mat,x,y,z,a,b,e,c,r){return A.geo(mat,geo('s',function(){return new T.SphereGeometry(1,20,14);}),x,y,z,c,r,[a,b,e]);},
        lathe:function(mat,x,y,z,pts,c,seg,r,s){return A.geo(mat,new T.LatheGeometry(pts.map(function(q){return new T.Vector2(q[0],q[1]);}),seg||20),x,y,z,c,r,s);},
        shape:function(mat,x,y,z,pts,depth,c,r){var s=new T.Shape();pts.forEach(function(q,i){s[i?'lineTo':'moveTo'](q[0],q[1]);});return A.geo(mat,new T.ExtrudeGeometry(s,{depth:depth,bevelEnabled:false}),x,y,z,c,r);},
        tube:function(mat,pts,r,c,seg){return A.geo(mat,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function(q){return new T.Vector3(q[0],q[1],q[2]);})),seg||10,r,7),0,0,0,c);}};
      A.tilt=function(rx,rz){o.position.set(0,0,0);o.rotation.set(rx||0,0,rz||0);o.scale.setScalar(1);o.updateMatrix();F.multiply(o.matrix);return A;};
      return A;
    }
    /* a cross-section carried along the route; hard corners, colour per face or by distance */
    K.run=function(mat,prof,d0,d1,step,c){
      var cc=new T.Color(),f=typeof c==='function';step=step||6;
      for(var d=d0;d<d1-.01;d+=step){var e=Math.min(d1,d+step),b=bin(mat,-d),A=pos(d,0,0),B=pos(e,0,0);
        for(var j=0;j<prof.length-1;j++){var a=prof[j],q=prof[j+1],nx=-(q[1]-a[1]),ny=q[0]-a[0],l=Math.hypot(nx,ny)||1,s=b.p.length/3;cc.set(f?c(d,j):c==null?0xffffff:c);
          b.p.push(A.x+a[0],a[1],A.z,A.x+q[0],q[1],A.z,B.x+q[0],q[1],B.z,B.x+a[0],a[1],B.z);
          for(var k=0;k<4;k++){b.n.push(nx/l,ny/l,0);b.c.push(cc.r,cc.g,cc.b);}
          b.u.push(a[0],d,q[0],d,q[0],e,a[0],e);b.i.push(s,s+1,s+2,s,s+2,s+3);}}
    };
    K.canvas=function(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=L.MAX_ANISO;return t;};
    K.mesh=function(g,m,p,ry,shadow){var x=new T.Mesh(g,m);x.position.copy(p);x.rotation.y=ry||0;x.castShadow=!!shadow;x.receiveShadow=true;x.matrixAutoUpdate=false;x.updateMatrix();G.add(x);g.computeBoundingSphere();var reach=Math.max(200,Math.min(1200,g.boundingSphere.radius*95));far.push(W?[x,p.x,p.z,reach]:[x,-p.z,reach]);return x;};
    K.panel=function(d,lat,y,w,h,tex,x){x=x||{};var m=new T.MeshStandardMaterial({map:tex,roughness:.7,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:x.glow==null?.18:x.glow,side:x.both?T.DoubleSide:T.FrontSide});
      return K.mesh(new T.PlaneGeometry(w,h),m,pos(d,lat,y).add(new T.Vector3(0,0,x.dz||0)),yaw(d)+(x.ry||0));};
    /* a board on two posts, words on both faces */
    K.sign=function(d,lat,y,w,main,small,bg,fg,ry){var h=w*.26,t=K.canvas(1024,266,function(g){g.fillStyle=bg;g.fillRect(0,0,1024,266);g.strokeStyle=fg;g.globalAlpha=.5;g.lineWidth=5;g.strokeRect(14,14,996,238);g.globalAlpha=1;
        g.fillStyle=fg;g.textAlign='center';var s=112;do{g.font='900 '+s+'px Archivo, Arial';s-=4;}while(g.measureText(main).width>920);g.fillText(main,512,small?138:168);if(small){g.font='700 44px Archivo, Arial';g.fillText(small,512,212);}});
      var A=K.at(d,lat,0,ry);A.box(M.paint,0,y,0,w+.16,h+.16,.14,0x2a2c30);[-1,1].forEach(function(s){A.cyl(M.metal,s*w*.36,0,0,.07,.08,y+.1,0x4a4e54,10);});
      var c=Math.cos(yaw(d)+(ry||0)),n=Math.sin(yaw(d)+(ry||0)),m=new T.MeshStandardMaterial({map:t,roughness:.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.2});
      [1,-1].forEach(function(s){K.mesh(new T.PlaneGeometry(w,h),m,pos(d,lat,y+h/2+.08).add(new T.Vector3(n*.08*s,0,c*.08*s)),yaw(d)+(ry||0)+(s<0?Math.PI:0));});};
    /* cloth that waves in the shader; mast at the hoist */
    K.flag=function(d,lat,y,w,h,tex,ry){var g=new T.PlaneGeometry(w,h,22,8).translate(w/2,0,0),m=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.85,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.12});
      m.onBeforeCompile=function(s){s.uniforms.uT=uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fx=position.x/'+w.toFixed(2)+';float fw=sin(fx*7.0-uT*3.4+position.y*0.35)*0.5+sin(fx*12.0-uT*5.1)*0.2;transformed.z+=fw*fx*'+(w*.10).toFixed(3)+';transformed.y-=fx*fx*'+(h*.10).toFixed(3)+';')
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat fa=position.x/'+w.toFixed(2)+';objectNormal=normalize(vec3(-cos(fa*7.0-uT*3.4+position.y*0.35)*fa*0.36,0.0,1.0));');};
      m.customProgramCacheKey=function(){return 'kflag'+w+h;};var x=K.mesh(g,m,pos(d,lat,y),yaw(d)+(ry||0),true);x.frustumCulled=false;return x;};
    K.tricolour=function(){return K.tri||(K.tri=K.canvas(600,400,function(g){g.fillStyle='#ff9933';g.fillRect(0,0,600,134);g.fillStyle='#ffffff';g.fillRect(0,133,600,134);g.fillStyle='#138808';g.fillRect(0,267,600,133);
      g.strokeStyle='#000080';g.lineWidth=7;g.beginPath();g.arc(300,200,56,0,7);g.stroke();g.lineWidth=2.6;for(var i=0;i<24;i++){var a=i*TAU/24;g.beginPath();g.moveTo(300,200);g.lineTo(300+Math.cos(a)*54,200+Math.sin(a)*54);g.stroke();}g.beginPath();g.arc(300,200,9,0,7);g.fillStyle='#000080';g.fill();}));};
    /* street lamps: one saucer head per pole, warm pool sprite at dusk */
    K.lamps=function(d0,d1,step,lat,hit){var P=[];for(var d=d0;d<d1;d+=step){var A=K.at(d,lat,0),s=lat<0?1:-1;A.cyl(M.metal,0,0,0,.05,.085,4.5,0x35393e,10).cyl(M.metal,0,0,0,.15,.17,.34,0x35393e,10)
        .tube(M.metal,[[0,4.35,0],[s*.12,4.75,0],[s*.6,4.86,0]],.035,0x35393e,6).cyl(M.metal,s*.62,4.74,0,.08,.36,.12,0x35393e,16).cyl(M.lamp,s*.62,4.69,0,.30,.30,.05,0xffffff,16);
        var p=pos(d,lat+s*.62,4.62);P.push(p.x,p.y,p.z);if(hit)K.hit(d,lat,.44,'POLE HIT · SLOWED DOWN');}
      var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));
      var m=new T.PointsMaterial({size:2.4,map:K.glowTex(),color:0xffc37a,transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending});var x=new T.Points(g,m);x.matrixAutoUpdate=false;G.add(x);
      K.ticks.push(function(){m.opacity=.08+.7*(L.dusk||0);});};
    K.glowTex=function(){return kits.g||(kits.g=K.canvas(64,64,function(g){var q=g.createRadialGradient(32,32,1,32,32,31);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.3,'rgba(255,255,255,.38)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);}));};
    /* trees from the kit's own species: [kind,d,lat,scale,y] */
    K.trees=function(list){if(!L.trees)return;var sets={},c=new T.Color();list.forEach(function(t){var far=Math.abs(t[2])>34?1:0,z=far?CH*2:95,k=t[0]+'|'+far+'|'+Math.floor(t[1]/z);if(W){var wp=t[5]?{x:t[5][0],z:t[5][1]}:pos(t[1],t[2]);k=t[0]+'|0|'+Math.floor(wp.x/110)+'|'+Math.floor(wp.z/110);}(sets[k]=sets[k]||[]).push(t);});
      Object.keys(sets).forEach(function(k){var q=k.split('|'),s=sets[k],pair=[],ms=[],cs=[];
        s.forEach(function(t){if(t[5])o.position.set(t[5][0],t[4]||0,t[5][1]);else o.position.copy(pos(t[1],t[2],t[4]||0));o.rotation.set(0,K.rnd()*TAU,0);var z=(t[3]||1)*(.92+K.rnd()*.16);o.scale.set(z,z,z);o.updateMatrix();ms.push(o.matrix.clone());var v=.86+K.rnd()*.22,h=K.rnd();cs.push(c.clone().setRGB(v*(.92+h*.2),v*(.95+h*.06),v*(.95-h*.2)));});
        /* full tree close by, light one further on; only the close one throws a shadow */
        for(var l=+q[1];l<2;l++){var im=new T.InstancedMesh(L.trees.GEO[q[0]][l],L.trees.mat,s.length);ms.forEach(function(m,i){im.setMatrixAt(i,m);im.setColorAt(i,cs[i]);});im.castShadow=l===0;im.computeBoundingSphere();im.matrixAutoUpdate=false;G.add(im);pair.push(im);}
        if(pair.length>1)stands.push(W?[pair[0],pair[1],q[2]*110+55,q[3]*110+55]:[pair[0],pair[1],q[2]*95,q[2]*95+95]);});};
    /* what is too small to see from here is not drawn; near trees swap in */
    function range(d){var i,q,nearD=L.tier()>1&&!L.SOFTWARE_GL?22:45;
      if(W){var pp=L.playerMesh().position,D;for(i=0;i<far.length;i++){q=far[i];q[0].visible=Math.hypot(q[1]-pp.x,q[2]-pp.z)<q[3];}
        for(i=0;i<stands.length;i++){q=stands[i];D=Math.hypot(q[2]-pp.x,q[3]-pp.z)-62;q[0].visible=D<nearD*.6+(q[0].visible?10:0);q[1].visible=!q[0].visible;}return;}
      for(i=0;i<far.length;i++){q=far[i];q[0].visible=q[1]-d<q[2]&&q[1]-d>(q[3]||-90);}
      for(i=0;i<stands.length;i++){q=stands[i];var g=Math.max(q[2]-d,d-q[3],0),n=g<nearD+(q[0].visible?10:0);q[0].visible=n;q[1].visible=!n&&d-q[3]<120;}}
    K.instances=function(g,mat,ms,cols,shadow){if(mat.vertexColors&&!g.attributes.color)g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));var im=new T.InstancedMesh(g,mat,ms.length),c=new T.Color();ms.forEach(function(m,i){im.setMatrixAt(i,m);if(cols)im.setColorAt(i,c.set(cols[i]));});im.castShadow=!!shadow;im.receiveShadow=true;im.computeBoundingSphere();im.matrixAutoUpdate=false;G.add(im);return im;};
    K.m4=function(d,lat,y,ry,sx,sy,sz){o.position.copy(pos(d,lat,y));o.rotation.set(0,ry||0,0);o.scale.set(sx||1,sy||sx||1,sz||sx||1);o.updateMatrix();return o.matrix.clone();};
    K.hit=function(d,lat,r,label,half){L.colliders[id].push({d:d,lat:lat,r:r,label:label,half:half||0,cool:0});};
    /* people: who = outfit number or makePerson options; face = heading off the route */
    var jobs=[];
    K.person=function(d,lat,y,who,face,kind,extra,dir){jobs.push([d,lat,y,who,face,kind||'stand',extra,dir]);};
    function spawn(j){var x=Object.assign({detail:'far'},j[6]),p=typeof j[3]==='number'?L.outfitPerson(j[3],x):L.makePerson(Object.assign(x,j[3]));
      p.position.copy(pos(j[0],j[1],j[2]));p.rotation.y=yaw(j[0])+(j[4]||0);if(j[5]==='sit')p.userData.seatTop=.49;G.add(p);p.updateMatrixWorld(true);L.fresh=1;K.people.push({g:p,u:p.userData,d:j[0],lat:j[1],y:j[2],kind:j[5],dir:j[7]||1,homeD:j[0],phase:K.rnd()*6.28});}
    /* bench facing along +face: seat height matches the seated pose */
    K.bench=function(d,lat,face){K.at(d,lat,0,face||0).box(M.stone,0,.40,0,1.9,.09,.5,0xe6d8c4).box(M.stone,-.7,0,0,.16,.40,.42,0xb8a890).box(M.stone,.7,0,0,.16,.40,.42,0xb8a890);K.hit(d,lat,.62,'BENCH HIT · SLOWED DOWN',.85);};
    K.bin=function(d,lat){K.at(d,lat,0).cyl(M.paint,0,.04,0,.27,.23,.72,0x1f5f63,14).cyl(M.metal,0,.76,0,.24,.28,.06,0x35393e,14);K.hit(d,lat,.5,'BIN HIT · SLOWED DOWN');};
    /* the rideable strip: slabs, inlaid bands, kerbs. c = {slab,band,kerb,kerb2,h} */
    K.path=function(c){K.run(c.mat||M.pave,[[-5.5,.012],[5.5,.012]],-60,1544,4,c.slab);
      [-1,1].forEach(function(s){K.run(M.lane,s<0?[[-4.55,.02],[-4.1,.02]]:[[4.1,.02],[4.55,.02]],-60,1544,4,c.band);
        var p=[[5.6,0],[5.6,c.h],[6.02,c.h],[6.02,-.4]];if(s<0)p=p.map(function(q){return [-q[0],q[1]];}).reverse();
        K.run(M.stone,p,-60,1544,4,function(q){return Math.round(q/4)%2?c.kerb:c.kerb2;});});};
    /* a storeyed building: windows are drawn, sills, bands and roof edge are real.
       ry = PI/2 faces the route from the left, -PI/2 from the right */
    function facade(){if(kits.f)return kits.f;var lit;
      var t=K.canvas(512,512,function(g){g.fillStyle='#f4f1ec';g.fillRect(0,0,512,512);for(var y=0;y<4;y++)for(var x=0;x<4;x++){var X=x*128+20,Y=y*128+24,q=g.createLinearGradient(0,Y,0,Y+76);q.addColorStop(0,'#2b3640');q.addColorStop(1,'#6c7c86');
          g.fillStyle='#cfc9c0';g.fillRect(X-6,Y-6,100,90);g.fillStyle=q;g.fillRect(X,Y,88,76);g.fillStyle='rgba(235,232,222,.72)';if((x*5+y*3)%4===1)g.fillRect(X,Y,44,76);if((x*3+y*7)%5===2)g.fillRect(X+44,Y,44,40);
          g.strokeStyle='#e9e6df';g.lineWidth=5;g.strokeRect(X,Y,88,76);g.beginPath();g.moveTo(X+44,Y);g.lineTo(X+44,Y+76);g.stroke();g.fillStyle='rgba(60,50,40,.10)';g.fillRect(X+8,Y+84,6,20);g.fillRect(X+70,Y+84,8,16);}});
      lit=K.canvas(256,256,function(g){g.fillStyle='#000';g.fillRect(0,0,256,256);for(var y=0;y<4;y++)for(var x=0;x<4;x++)if((x*7+y*5)%8<4){g.fillStyle=(x+y)%3?'#ffcf8a':'#ffe9c4';g.fillRect(x*64+10,y*64+12,44,38);}});
      [t,lit].forEach(function(q){q.wrapS=q.wrapT=T.RepeatWrapping;});
      return kits.f=new T.MeshStandardMaterial({map:t,emissiveMap:lit,emissive:0xffffff,emissiveIntensity:0,roughness:.8,vertexColors:true});}
    K.block=function(d,lat,ry,w,h,l,col,x){x=x||{};var A=K.at(d,lat,0,ry),F=facade(),n=Math.max(1,Math.round(h/3.5)),trim=x.trim||0xf6eee0,k;h=n*3.5;
      if(!K.fac){K.fac=1;K.ticks.push(function(){F.emissiveIntensity=.55*(L.dusk||0);});}
      [[w,0,l/2,0],[l,w/2,0,PI2],[w,0,-l/2,Math.PI],[l,-w/2,0,-PI2]].forEach(function(q){var g=new T.PlaneGeometry(q[0],h),u=g.attributes.uv,b=Math.max(1,Math.round(q[0]/3.6))/4;for(k=0;k<4;k++)u.setXY(k,u.getX(k)*b,u.getY(k)*n/4);A.geo(F,g,q[1],h/2+.4,q[2],col,[0,q[3],0]);});
      A.box(M.stone,0,0,0,w+.5,.4,l+.5,trim).box(M.matte,0,h+.4,0,w+.6,.35,l+.6,trim).box(M.matte,0,h+.75,l/2+.15,w+.6,.6,.25,col).box(M.matte,0,h+.75,-l/2-.15,w+.6,.6,.25,col).box(M.matte,w/2+.15,h+.75,0,.25,.6,l+.6,col).box(M.matte,-w/2-.15,h+.75,0,.25,.6,l+.6,col);
      for(k=1;k<n;k++)A.box(M.matte,0,k*3.5+.22,l/2+.25,w,.13,.6,trim);
      for(k=0;k<=w/7.2;k++)A.box(M.matte,-w/2+k*w/Math.floor(w/7.2),.4,l/2+.12,.5,h,.42,trim);
      if(x.porch){var pw=x.porch;for(k=0;k<4;k++)A.lathe(M.matte,-pw/2+k*pw/3,.4,l/2+4.2,[[.5,0],[.5,.3],[.36,.45],[.31,5.9],[.5,6.2],[.5,6.5]],trim,18);
        A.box(M.stone,0,0,l/2+2.7,pw+2,.4,5.4,trim).box(M.matte,0,6.9,l/2+2.4,pw+1.6,.8,5.0,trim).box(M.glass,0,.4,l/2+.3,pw*.6,4.4,.12,0x223038);}
      if(x.tank)A.cyl(M.paint,w*.3,h+.8,-l*.2,1.1,1.1,1.8,0x23262a,16).box(M.matte,-w*.25,h+.7,-l*.1,5,2.6,4,col);
      if(x.name){var c=Math.cos(K.yaw0=yaw(d)+ry),s=Math.sin(K.yaw0),z=x.porch?l/2+4.95:l/2+.42,y=x.porch?7.3:h-.9,nw=Math.min(w*.8,x.name.length*.62+1.2),tx=K.canvas(1024,96,function(g){g.fillStyle=x.bg||'#7c2f2a';g.fillRect(0,0,1024,96);g.fillStyle='#fff8ec';g.textAlign='center';var f=66;do{g.font='900 '+f+'px Archivo, Arial';f-=3;}while(g.measureText(x.name).width>960);g.fillText(x.name,512,72);});
        K.mesh(new T.PlaneGeometry(nw,Math.min(1.1,nw*.094)),new T.MeshStandardMaterial({map:tx,roughness:.7,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.3}),pos(d,lat,y).add(new T.Vector3(s*z,0,c*z)),yaw(d)+ry);}
      return A;};
    K.bus=function(d,lat,ry,col,trim){var A=K.at(d,lat,0,ry||0),k;A.box(M.paint,0,.42,0,2.45,1.15,9.6,col).box(M.glass,0,1.57,0,2.38,.92,9.4,0x1f2a32).box(M.paint,0,2.49,0,2.45,.42,9.6,col).box(M.paint,0,2.9,0,2.1,.10,9.0,trim).box(M.paint,0,1.02,0,2.49,.16,9.62,trim);
      for(k=0;k<7;k++)A.box(M.paint,0,1.57,-4.6+k*1.533,2.44,.92,.12,col);
      [-1,1].forEach(function(s){[-3,2.9].forEach(function(z){A.cyl(M.paint,s*.98,.48,z,.48,.48,.28,0x1c1d1f,20,[0,0,-s*PI2]).cyl(M.metal,s*1.25,.48,z,.24,.24,.02,0xb8bcc0,14,[0,0,-s*PI2]);});A.box(M.glow,s*.85,.75,-4.82,.34,.2,.05,0xfff2d8).box(M.paint,s*.95,.85,4.81,.22,.4,.04,0xc0281e);});};
    /* tall cloth banner on a pole, blade shaped */
    K.blade=function(d,lat,col,hit){var A=K.at(d,lat,0);A.cyl(M.metal,0,0,0,.025,.035,4.4,0xe6e8ea,8).box(M.stone,0,0,0,.55,.14,.55,0x55585c).shape(M.cloth,0,0,0,[[.04,.9],[.72,1.0],[.78,3.4],[.62,4.0],[.3,4.35],[.04,4.4]],.02,col,[0,.25,0]);if(hit)K.hit(d,lat,.4,'BANNER HIT · SLOWED DOWN');};
    K.planter=function(d,lat,col,fl){var A=K.at(d,lat,0),k;A.lathe(M.stone,0,0,0,[[0,0],[.42,0],[.5,.1],[.62,.55],[.66,.62],[.56,.62],[.5,.5],[0,.48]],col,18);var g=K.leaf||(K.leaf=new T.ConeGeometry(.09,1,4).translate(0,.5,0));
      for(k=0;k<9;k++){var a=k*2.4,h=.3+K.rnd()*.4;A.geo(M.cloth,g,Math.cos(a)*.22,.45,Math.sin(a)*.22,[0x5f7f45,0x7a9a55,0x4b6b3a][k%3],[Math.sin(a)*.5,0,-Math.cos(a)*.5],[1,h+.3,1]);if(fl)A.ball(M.cloth,Math.cos(a)*.42,.62+h*.5,Math.sin(a)*.42,.09,.08,.09,fl);}};
    /* five docking pads and the Booz board at each end */
    K.dock=function(){[0,1500].forEach(function(d){for(var i=0;i<5;i++)K.at(d,-3.4+i*1.85,.012).box(M.paint,0,0,0,1.7,.05,3.2,i===2?0x35c4f2:0x454b54);});
      K.sign(6,-9.4,1.7,5.2,'booz','DOCK HERE','#f04e12','#ffffff',.35);K.sign(1492,-9.4,1.7,5.2,'booz','DOCK · RIDE THIS FOR REAL','#f04e12','#ffffff',.35);};
    K.done=function(){
      Object.keys(bins).forEach(function(k){var b=bins[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setIndex(b.i);
        var m=new T.Mesh(g,b.m);m.castShadow=!b.m.userData.flat&&b.m!==M.glow&&b.m!==M.lamp&&b.m!==M.soil&&b.m!==M.pave&&b.m!==M.lane&&b.m!==M.grass;m.receiveShadow=true;m.matrixAutoUpdate=false;G.add(m);if(W){far.push([m,(Math.floor(b.x/CELL)+.5)*CELL,(Math.floor(b.z/CELL)+.5)*CELL,b.m===M.metal||b.m===M.lamp||b.m===M.glow||b.m===M.cloth?420:1100]);return;}
        var z=Math.floor(+k.slice(b.m.uuid.length))*CH-200+CH/2;far.push([m,z,(b.m===M.metal||b.m===M.lamp||b.m===M.glow||b.m===M.cloth?420:1600),-175]);});
      bins={};jobs.sort(function(a,b){return Math.abs(a[0]-40)-Math.abs(b[0]-40);});jobs.splice(0,8).forEach(spawn);};
    K.tick=function(dt,t){
      if(jobs.length&&!L.SOFTWARE_GL||jobs.length&&(K.fr=(K.fr||0)+1)%2)jobs.splice(0,2).forEach(spawn);
      for(var i=0;i<K.ticks.length;i++)K.ticks[i](dt,t);
      var P=L.P();if(--vt<0){vt=9;range(P.d);}
      for(i=0;i<K.people.length;i++){var p=K.people[i],r=p.d-P.d;p.g.visible=r<140&&r>-50;if(r>115||r<-30)continue;
        if(p.kind==='walk'){p.d+=p.dir*.62*dt;if(p.d>p.homeD+15)p.dir=-1;if(p.d<p.homeD-15)p.dir=1;p.g.position.copy(pos(p.d,p.lat,p.y));p.g.rotation.y=yaw(p.d)+(p.dir>0?0:Math.PI);}
        L.animatePerson(p.u,t+p.phase,p.kind==='guard'?'stand':p.kind,0);}
    };
    K.left=function(){return jobs.length;};
    return K;
  }
  return {place:Place,time:uT};
}
})();
