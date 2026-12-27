/* BOOZ look kit: Nadabet Seema Darshan, the public visitor park and the
   causeway over the white Rann, ending at the public viewing plaza.
   Only what visitors are shown: no fence, posts, patrols or real distances.
   The ride always ends at the plaza railing; beyond it is salt and haze.
   People in uniform stand in the ceremony ground, off the route. */
BoozLook.addPlace('nadabet',function(K){
'use strict';
var M=K.M,T=K.T,L=K.L,PI=Math.PI,rnd=K.rnd,d,i;
var PINK=0xefc3a8,ROSE=0xdb9f86,CREAM=0xf6ead6,OLIVE=0x5d6243,DOLIVE=0x474c35,KHAKI=0xb79f74,ORANGE=0xf07a22,STEEL=0x3b4046;

/* ---- ground: salt crust everywhere, park soil round the visitor centre ---- */
var salt=K.scan('salt',7,.60,1.06,{macro:.34,normal:.9,env:.8,key2:'g',
  extra:'float sd=length(vWp.xz-cameraPosition.xz);diffuseColor.rgb*=mix(vec3(1.0),vec3(1.03,.985,.93),smoothstep(20.0,240.0,sd));'});
K.run(salt,[[-900,-1.05],[-60,-1.05],[60,-1.05],[900,-1.05]],-220,2300,45);
K.run(M.soil,[[-64,-1.0],[-46,-.06],[-6,-.05],[6,-.05],[46,-.06],[64,-1.0]],-140,452,9,0xf0d8b4);
K.run(M.grass,[[-15,-.02],[-6.1,-.02]],-60,430,8,0xc8e09a);K.run(M.grass,[[6.1,-.02],[13.5,-.02]],-60,430,8,0xc8e09a);

/* ---- the route: stone slabs, worn centre lane, sandstone bands and kerb ---- */
K.run(M.pave,[[-5.5,.012],[5.5,.012]],-60,1544,4,0xf4e6d4);
K.run(M.lane,[[-4.55,.02],[-4.1,.02]],-60,1544,4,PINK);K.run(M.lane,[[4.1,.02],[4.55,.02]],-60,1544,4,PINK);
function kerb(a,b,h){[-1,1].forEach(function(s){var p=[[5.6,0],[5.6,h],[6.02,h],[6.02,-1.1]];
  if(s<0)p=p.map(function(q){return [-q[0],q[1]];}).reverse();
  K.run(M.stone,p,a,b,4,function(q){return Math.round(q/4)%2?0xf0cdb4:CREAM;});});}
kerb(-60,452,.24);kerb(452,1252,.46);kerb(1252,1544,.24);
/* causeway shoulders: packed earth, then stone pitching down to the salt */
[-1,1].forEach(function(s){var p=[[6.02,.02],[7.5,-.02],[10.4,-1.1]];if(s<0)p=p.map(function(q){return [-q[0],q[1]];}).reverse();
  K.run(M.soil,p,450,1256,5,0xe8d3b2);});
var rock=new T.DodecahedronGeometry(1,0),ms=[],cs=[];
for(d=456;d<1250;d+=2.1)for(i=-1;i<2;i+=2){var r=.22+rnd()*.34;ms.push(K.m4(d+rnd(),i*(8.4+rnd()*2.2),-.45-rnd()*.5,rnd()*6,r,r*.7,r*1.2));cs.push([0xb9a48c,0xa8937c,0xcdb9a0][(rnd()*3)|0]);}
for(i=0;i<4;i++){var q=Math.ceil(ms.length/4);K.instances(rock,M.stone,ms.slice(i*q,i*q+q),cs.slice(i*q,i*q+q));}

/* shallow brine left on the salt: still water, bright rim */
var pool=new T.MeshStandardMaterial({color:0x5f7f8b,roughness:.05,metalness:.1,envMapIntensity:1.35}),pools=[],rims=[];
function blob(seed){var s=new T.Shape(),n=30;for(var k=0;k<=n;k++){var a=k%n/n*PI*2,r=1+.16*Math.sin(a*2+seed)+.12*Math.sin(a*3+seed*2.1)+.07*Math.sin(a*7+seed);s[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}return new T.ShapeGeometry(s).rotateX(-PI/2);}
[[505,22,9,15],[560,-52,16,20],[640,30,12,26],[700,-24,10,17],[775,26,13,22],[850,40,24,34],[905,-30,14,20],[985,24,9,24],[1040,-26,12,26],[1110,34,18,22],[1180,-22,8,16],[1225,46,22,20],[760,-80,34,40],[980,90,46,50],[1130,-96,44,44]].forEach(function(p,k){
  var g=blob(k*1.7);K.push(pool,g,K.m4(p[0],p[1],-1.02,0,p[2],1,p[3]));K.push(M.paint,g,K.m4(p[0],p[1],-1.035,0,p[2]*1.05+.3,1,p[3]*1.05+.3),0xfffdf8);});
/* flamingos: feeding in the pools beside the deck */
(function(){var W=[],col=new T.Color();
  function part(g,x,y,z,sx,sy,sz,rx,c){g=g.clone();g.scale(sx,sy,sz);if(rx)g.rotateX(rx);g.translate(x,y,z);col.set(c);var n=g.attributes.position.count,a=[];while(n--)a.push(col.r,col.g,col.b);g.setAttribute('color',new T.Float32BufferAttribute(a,3));W.push(g.toNonIndexed());}
  function bird(feed){W=[];var s=new T.SphereGeometry(1,10,8),c=new T.CylinderGeometry(1,1,1,5);
    part(s,0,.95,0,.13,.15,.27,-.12,0xf3c9c6);part(s,0,.93,.2,.05,.06,.16,.3,0xd9647a);[-1,1].forEach(function(k){part(c,k*.05,.42,.02+k*.03,.013,.84,.013,0,0xd98a8a);part(s,k*.1,.96,.05,.045,.1,.22,-.1,0xeb9aa2);});
    var P=(feed?[[0,1.0,-.22],[0,1.16,-.42],[0,.82,-.56],[0,.36,-.52],[0,.12,-.46]]:[[0,1.0,-.22],[0,1.12,-.40],[0,1.42,-.30],[0,1.62,-.40],[0,1.55,-.52]]).map(function(v){return new T.Vector3(v[0],v[1],v[2]);});
    var t=new T.TubeGeometry(new T.CatmullRomCurve3(P),12,.032,5);part(t,0,0,0,1,1,1,0,0xf0bfbd);var e=P[4];part(s,e.x,e.y,e.z,.04,.045,.065,.5,0xf0bfbd);part(s,e.x,e.y-.05,e.z-.06,.018,.05,.03,.4,0x2a2226);
    var n=0;W.forEach(function(g){n+=g.attributes.position.count;});var out=new T.BufferGeometry();['position','normal','color'].forEach(function(k){var a=new Float32Array(n*3),o=0;W.forEach(function(g){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length;});out.setAttribute(k,new T.BufferAttribute(a,3));});return out;}
  var A=[[],[]];[[640,30,9,14,16],[775,26,9,14,14],[850,34,16,22,44],[905,-28,9,13,14],[1040,-25,8,16,18]].forEach(function(f){for(var k=0;k<f[4];k++){var s=1.05+rnd()*.25;A[rnd()<.6?1:0].push(K.m4(f[0]+(rnd()-.5)*f[3]*1.5,f[1]+(rnd()-.5)*f[2]*1.3,-1.06,rnd()*6.3,s));}});
  var m=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});K.instances(bird(0),m,A[0],null,true);K.instances(bird(1),m,A[1],null,true);})();

/* ---- furniture ---- */
K.dock();
K.lamps(20,450,30,-5.95,true);K.lamps(1260,1490,30,-5.95,true);
/* solar street lights on the causeway */
for(d=470;d<1250;d+=45){var s=d/45%2<1?-1:1,A=K.at(d,s*6.45,0);
  A.cyl(M.metal,0,0,0,.055,.09,5.2,0xc9ccd0,10).box(M.stone,0,0,0,.5,.3,.5,CREAM).box(M.metal,-s*.55,5.02,0,1.1,.06,.09,0xc9ccd0).box(M.lamp,-s*.95,4.96,0,.46,.05,.2,0xffffff)
   .box(M.glass,0,5.32,0,1.0,.04,1.5,0x16264a,[.45,0,0]).box(M.metal,0,5.28,0,1.06,.035,1.56,0xd8dade,[.45,0,0]);}
[70,150,235,300,375,1290,1350,1410].forEach(function(d,k){K.bench(d,k%2?5.62:-5.62,k%2?PI/2:-PI/2);K.bin(d+3,k%2?5.75:-5.75);});
/* planters mark the park edge */
for(d=34;d<440;d+=22)[-1,1].forEach(function(s){if((d-34)/22%2===(s>0?1:0))return;var A=K.at(d+7,s*7.1,0);A.lathe(M.stone,0,0,0,[[0,0],[.42,0],[.5,.1],[.62,.55],[.66,.62],[.56,.62],[.5,.5],[0,.48]],PINK,18);
  for(var k=0;k<9;k++){var a=k*2.4,h=.3+rnd()*.4;A.geo(M.cloth,K.leaf||(K.leaf=new T.ConeGeometry(.09,1,4).translate(0,.5,0)),Math.cos(a)*.22,.45,Math.sin(a)*.22,[0x5f7f45,0x7a9a55,0x4b6b3a][k%3],[Math.sin(a)*.5,0,-Math.cos(a)*.5],[1,h+.3,1]);}});
var tr=[];for(d=16;d<436;d+=15){tr.push([['neem','gulmohar','young'][(rnd()*3)|0],d+rnd()*5,-(10.5+rnd()*3),.72+rnd()*.2]);if(rnd()<.8)tr.push([['neem','young','peepal'][(rnd()*3)|0],d+6+rnd()*5,10.5+rnd()*2.4,.7+rnd()*.2]);
  tr.push([rnd()<.5?'neem':'peepal',d,-(36+rnd()*22),.9+rnd()*.3]);tr.push(['neem',d,36+rnd()*22,.9+rnd()*.3]);}
var keep=[[52,92,1],[98,146,-1],[150,186,1],[190,226,-1],[236,312,-1],[296,372,1],[396,440,0]];
K.trees(tr.filter(function(t){return Math.abs(t[2])>34||!keep.some(function(k){return t[1]>k[0]&&t[1]<k[1]&&(!k[2]||k[2]*t[2]>0);});}));

/* ---- entrance gate ---- */
(function(){var A=K.at(30,0,0);[-1,1].forEach(function(s){
  A.box(M.stone,s*8.3,0,0,2.9,7.4,2.2,PINK).box(M.stone,s*8.3,0,0,3.3,.7,2.6,ROSE).box(M.stone,s*8.3,7.4,0,3.4,.4,2.7,CREAM).box(M.stone,s*8.3,3.5,0,3.02,.16,2.32,CREAM)
   .lathe(M.stone,s*8.3,7.8,0,[[1.15,0],[1.2,.18],[1.05,.3],[1.0,.7],[.78,1.15],[.42,1.5],[.1,1.7],[.06,2.1],[0,2.15]],CREAM,24);
  for(var k=0;k<3;k++)A.box(M.paint,s*8.3-.75+k*.75,4.2,1.1,.42,2.4,.06,0x8a4e3a);});
  A.box(M.stone,0,6.1,0,14,1.75,1.5,PINK).box(M.stone,0,7.85,0,14.4,.26,1.8,CREAM).box(M.stone,0,5.9,0,14,.2,1.7,ROSE);
  var t=K.canvas(1024,128,function(g){g.fillStyle='#d58d6c';g.fillRect(0,0,1024,128);g.fillStyle='#fff6e6';g.textAlign='center';g.font='900 74px Archivo, Arial';g.fillText('NADABET  ·  SEEMA DARSHAN',512,90);});
  K.panel(30,0,6.97,10.8,1.24,t,{dz:.78,glow:.3});})();

/* ---- outdoor museum: tank, field gun, retired jet ---- */
function plinth(d,lat,w,l,h){K.at(d,lat,0).box(M.stone,0,0,0,w,h,l,CREAM).box(M.stone,0,0,0,w+.5,.18,l+.5,PINK);}
function chain(d0,d1,lat){for(var d=d0;d<=d1;d+=2.4){K.at(d,lat,0).cyl(M.metal,0,0,0,.05,.06,.9,STEEL,8).ball(M.metal,0,.94,0,.08,.08,.08,0xd2b25a);if(d+2.4<=d1){var a=K.pos(d,lat,0),b=K.pos(d+2.4,lat,0);K.at(d,lat,0,0).tube(M.metal,[[0,.84,0],[0,.62,-1.2],[0,.84,-2.4]],.022,0xb8b2a4,6);}}}
(function tank(){plinth(72,13.4,5.2,9.6,.5);chain(64,81,9.4);var A=K.at(72,13.4,.5,.34),g=OLIVE,k,s;
  A.shape(M.paint,-1.05,.5,0,[[-3.1,.1],[-2.75,-.12],[2.7,-.12],[3.15,.35],[2.3,.78],[-3.05,.72]],2.1,g,[0,PI/2,0]);
  [-1,1].forEach(function(s){
    A.box(M.paint,s*1.36,1.12,0,.66,.07,6.0,g).box(M.paint,s*1.5,1.18,-.9,.36,.26,1.5,DOLIVE).box(M.paint,s*1.5,1.18,1.2,.36,.22,1.2,DOLIVE);
    for(k=0;k<5;k++)A.cyl(M.paint,s*1.60,.46,-1.95+k*.92,.40,.40,.10,0x2b2d28,20,[0,0,-s*PI/2]).cyl(M.paint,s*1.66,.46,-1.95+k*.92,.30,.30,.10,g,18,[0,0,-s*PI/2]);
    A.cyl(M.paint,s*1.60,.62,-2.75,.3,.3,.12,DOLIVE,16,[0,0,-s*PI/2]).cyl(M.paint,s*1.60,.62,2.75,.33,.33,.12,DOLIVE,16,[0,0,-s*PI/2]);
    for(k=0;k<30;k++){var a=k/30,z,y,rx=0;if(a<.42){z=-2.7+a/.42*5.4;y=.03;}else if(a<.5){z=2.95;y=.3+(a-.42)*5;rx=1.2;}else if(a<.92){z=2.7-(a-.5)/.42*5.4;y=.93;}else{z=-2.95;y=.7-(a-.92)*5;rx=-1.2;}A.box(M.paint,s*1.38,y,z,.56,.07,.40,0x35362f,[rx,0,0]);}});
  A.lathe(M.paint,0,1.2,-.25,[[1.32,0],[1.36,.16],[1.22,.42],[.88,.66],[.45,.80],[0,.83]],g,26,null,[1,1,1.12]);
  A.cyl(M.paint,.45,1.92,.1,.30,.34,.16,DOLIVE,16).cyl(M.paint,-.42,1.92,.05,.28,.32,.12,DOLIVE,16);
  A.cyl(M.paint,0,1.58,-1.35,.13,.17,.6,DOLIVE,14,[-PI/2,0,0]).cyl(M.paint,0,1.6,-1.6,.075,.095,3.7,g,14,[-PI/2+.03,0,0]).cyl(M.paint,0,1.7,-5.0,.12,.12,.42,DOLIVE,14,[-PI/2+.03,0,0]);
  K.sign(83,8.6,1.15,2.3,'T-55 BATTLE TANK','OUTDOOR MUSEUM','#3f4632','#f3ead6',-.25);})();
(function jet(){plinth(120,-15.5,4,6,.5);chain(110,131,-9.6);
  K.at(120,-15.5,.5).cyl(M.metal,0,0,.6,.24,.46,3.9,0x8d9297,16);
  var A=K.at(120,-15.5,4.9,-.5).tilt(.16,.20),g=0x8b949a,g2=0x6f7a68,s;
  A.lathe(M.paint,0,0,7.2,[[.0,-.3],[.52,0],[.62,.6],[.74,3],[.80,6],[.78,8.5],[.62,11],[.44,13],[.20,14.4],[.03,15.1],[0,15.2]],g,24,[-PI/2,0,0],[1,1,1.08]);
  A.cyl(M.paint,0,0,7.75,.46,.52,.8,0x2b2c2e,18,[-PI/2,0,0]);
  A.ball(M.glass,0,.62,-3.3,.40,.46,1.35,0x26343c);
  [-1,1].forEach(function(s){A.box(M.paint,s*.82,-.52,-1.4,.42,.98,4.4,g).box(M.paint,s*.86,-.42,-3.62,.34,.80,.06,0x1c1e20);
    A.shape(M.paint,0,.18,0,[[s*.7,-1.6],[s*2.0,-.2],[s*6.6,3.4],[s*6.6,4.5],[s*2.0,2.6],[s*.7,2.7]],.13,s>0?g2:g,[PI/2,0,0]);
    A.shape(M.paint,0,.02,0,[[s*.6,4.6],[s*2.9,6.5],[s*2.9,7.3],[s*.6,7.0]],.09,g2,[PI/2,0,0]);});
  A.shape(M.paint,-.06,.6,0,[[-2.6,0],[-6.9,3.0],[-7.9,3.0],[-7.2,0]],.12,g2,[0,PI/2,0]);
  A.cyl(M.paint,0,0,-7.8,.02,.045,1.5,STEEL,8,[-PI/2,0,0]);
  K.sign(133,-8.8,1.15,2.3,'MiG-27','RETIRED FIGHTER · OUTDOOR MUSEUM','#3a4650','#f3ead6',.25);})();
(function gun(){plinth(166,12.6,4.6,7.4,.4);chain(159,174,9.4);var A=K.at(166,12.6,.4,.3),k;
  [-1,1].forEach(function(s){A.cyl(M.paint,s*1.0,.55,0,.55,.55,.2,0x26272a,24,[0,0,-s*PI/2]).cyl(M.paint,s*1.16,.55,0,.34,.34,.08,OLIVE,18,[0,0,-s*PI/2]);A.box(M.paint,s*.55,.32,1.7,.18,.2,3.5,OLIVE,[0,s*.14,0]);});
  A.cyl(M.paint,0,.55,0,.12,.12,1.9,DOLIVE,12,[0,0,PI/2]).box(M.paint,0,.7,-.35,2.0,1.15,.07,OLIVE,[-.12,0,0]).box(M.paint,0,.95,.35,.5,.42,1.9,DOLIVE,[-.2,0,0]).cyl(M.paint,0,1.32,-.4,.09,.13,4.2,OLIVE,14,[-PI/2+.2,0,0]).cyl(M.paint,0,2.13,-4.3,.15,.15,.4,DOLIVE,14,[-PI/2+.2,0,0]);})();

/* ---- Ajeya Prahari memorial: a curved wall of remembrance ---- */
(function(){var c=K.at(208,-19,0),k;c.cyl(M.stone,0,0,0,7.6,7.9,.22,CREAM,40).cyl(M.stone,0,.22,0,6.6,6.6,.2,PINK,40);
  for(k=0;k<13;k++){var a=PI*.62+k*PI*.063+PI*.5,x=Math.cos(a)*6.1,z=Math.sin(a)*6.1;c.box(M.stone,x,.4,z,1.28,2.6+Math.sin(k/12*PI)*1.6,.42,k%2?PINK:0xe9b094,[0,-a+PI/2,0]);}
  c.box(M.stone,0,.42,0,2.2,.5,2.2,CREAM).box(M.stone,0,.92,0,1.5,.4,1.5,PINK).lathe(M.stone,0,1.3,0,[[.62,0],[.5,.2],[.42,3.4],[.5,3.6],[.36,3.8],[.1,4.6],[0,4.7]],CREAM,20);
  for(k=0;k<8;k++)c.ball(M.cloth,Math.cos(k*.785)*1.35,.55,Math.sin(k*.785)*1.35,.16,.12,.16,k%2?0xf08a24:0xf6c23a);
  K.sign(219,-9.2,1.1,2.9,'AJEYA PRAHARI','MEMORIAL · PLEASE KEEP SILENCE','#8a4a36','#fff3e2',.2);})();

/* ---- Sarhad Gatha museum: long sandstone hall with a deep veranda ---- */
(function(){var A=K.at(274,-27,0,PI/2),k;A.box(M.stone,0,0,0,58,7.4,16,PINK).box(M.stone,0,7.4,0,59.4,.7,17.4,CREAM).box(M.stone,0,0,9.6,58,.5,5,CREAM).box(M.stone,0,4.9,9.9,59,.42,5.6,CREAM);
  for(k=0;k<13;k++)A.cyl(M.stone,-27+k*4.5,.5,11.6,.24,.30,4.4,CREAM,14).box(M.stone,-27+k*4.5,4.6,11.6,.8,.3,.8,PINK).box(M.stone,-27+k*4.5,.5,11.6,.74,.3,.74,PINK);
  var jali=K.canvas(256,256,function(g){g.fillStyle='#4a342c';g.fillRect(0,0,256,256);g.strokeStyle='#dba284';g.lineWidth=9;for(var x=-256;x<512;x+=42){g.beginPath();g.moveTo(x,0);g.lineTo(x+256,256);g.moveTo(x+256,0);g.lineTo(x,256);g.stroke();}g.lineWidth=16;g.strokeRect(6,6,244,244);});
  for(k=0;k<12;k++){if(k===5||k===6)continue;K.panel(274+24.75-k*4.5,-27+8.06,2.9,2.9,3.1,jali,{ry:PI/2,glow:.10});}
  A.box(M.glass,0,.5,8.02,8,4,.1,0x2a3d44);
  [-1,1].forEach(function(s){A.box(M.stone,s*18,8.1,0,6,2.2,6,PINK).lathe(M.stone,s*18,10.3,0,[[2.6,0],[2.7,.3],[2.3,1.2],[1.4,2.2],[.3,2.8],[.12,3.4],[0,3.5]],CREAM,28);});
  var t=K.canvas(1024,110,function(g){g.fillStyle='#8f4c36';g.fillRect(0,0,1024,110);g.fillStyle='#fff3e0';g.textAlign='center';g.font='900 66px Archivo, Arial';g.fillText('SARHAD GATHA MUSEUM',512,78);});
  K.panel(274,-27+12.76,6.05,14,1.5,t,{ry:PI/2,glow:.35});
  K.run(M.lane,[[-13.5,.0],[-6.1,.0]],267,281,4,CREAM);})();

/* ---- food court and craft stalls ---- */
[[306,'CHAI · NASTA',0xd8542a],[319,'KUTCH CRAFTS',0x1f7a78],[332,'FAFDA · JALEBI',0xe09a28],[345,'WATER · ICE CREAM',0x2f6da6],[358,'SOUVENIRS',0x9a3550]].forEach(function(q,n){var A=K.at(q[0],13.2,0,-PI/2),k;
  A.box(M.stone,0,0,0,8,.16,5.2,CREAM).box(M.plaster,0,.16,-1.4,7.4,2.9,.2,0xf3e4cc).box(M.plaster,-3.6,.16,0,.2,2.9,3,0xf3e4cc).box(M.plaster,3.6,.16,0,.2,2.9,3,0xf3e4cc).box(M.paint,0,.16,1.5,6.9,.98,.55,q[2]).box(M.stone,0,1.14,1.5,7.1,.08,.8,CREAM);
  for(k=0;k<8;k++)A.box(M.cloth,-3.5+k,2.85,2.1,1,.04,2.3,k%2?0xfff4e4:q[2],[.28,0,0]);
  A.box(M.plaster,0,3.06,-.1,8,.18,4.0,0xe2cba8);
  for(k=0;k<16;k++)A.box(M.paint,-3.0+(k%8)*.86,1.55+(k>7?.62:0),-1.2,.34,.32,.26,[0xf2b544,0xd8542a,0x2e8a8a,0xf3ead8,0x7a2e3a][(k*3+n)%5]);
  for(k=0;k<2;k++)A.box(M.paint,0,1.48+k*.62,-1.2,7,.06,.4,0x8a6a48);
  A.box(M.glow,0,2.92,.6,5.4,.06,.16,0xfff0d0);
  var t=K.canvas(512,76,function(g){g.fillStyle='#'+(0x1000000+q[2]).toString(16).slice(1);g.fillRect(0,0,512,76);g.fillStyle='#fff6e6';g.textAlign='center';g.font='900 46px Archivo, Arial';g.fillText(q[1],256,55);});
  K.panel(q[0],13.2-2.35,3.52,5.6,.84,t,{ry:-PI/2,glow:.4});
  K.person(q[0]+1.5,13.6,.16,(n*3+2)%14,PI/2,'stand');K.person(q[0]-1,9.6,0,(n*5+1)%14,-PI/2,'stand',{pose:n%2?'cup':'none'});if(n%2)K.person(q[0]+1.2,9.2,0,(n*7+4)%14,-PI/2+.5,'stand',{pose:'bag'});});

/* ---- the T-Junction pillar with its painted panels ---- */
(function(){var A=K.at(418,-13.5,0),k;A.cyl(M.stone,0,0,0,5.4,5.6,.3,CREAM,36).cyl(M.stone,0,.3,0,4.2,4.2,.3,PINK,36).box(M.stone,0,.6,0,3.1,8.6,3.1,PINK).box(M.stone,0,9.2,0,3.6,.4,3.6,CREAM).box(M.stone,0,.6,0,3.5,.7,3.5,ROSE).lathe(M.stone,0,9.6,0,[[1.3,0],[1.2,.5],[.7,1.1],[.2,1.5],[0,1.6]],CREAM,24);
  var mural=K.canvas(512,1024,function(g){var q=g.createLinearGradient(0,0,0,1024);q.addColorStop(0,'#f0a35a');q.addColorStop(.45,'#f6d9a4');q.addColorStop(.62,'#fbf4e8');q.addColorStop(1,'#e9ddcb');g.fillStyle=q;g.fillRect(0,0,512,1024);
    g.fillStyle='#fff1cf';g.beginPath();g.arc(330,330,78,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=5;for(var i=0;i<9;i++){g.beginPath();g.moveTo(256,600);g.lineTo(-300+i*140,1024);g.stroke();}
    g.fillStyle='#6b4a36';[[150,640,1],[250,655,1.1],[360,670,1.25]].forEach(function(c){g.save();g.translate(c[0],c[1]);g.scale(c[2],c[2]);g.beginPath();g.ellipse(0,0,46,22,0,0,7);g.fill();g.beginPath();g.ellipse(-4,-24,17,22,0,0,7);g.fill();g.lineWidth=11;g.strokeStyle='#6b4a36';g.beginPath();g.moveTo(40,-4);g.quadraticCurveTo(70,10,72,-40);g.stroke();g.beginPath();g.ellipse(82,-44,17,8,.2,0,7);g.fill();g.lineWidth=7;[-34,-20,22,36].forEach(function(x){g.beginPath();g.moveTo(x,10);g.lineTo(x+2,72);g.stroke();});g.restore();});
    g.fillStyle='#8a3d28';g.font='900 74px Archivo, Arial';g.textAlign='center';g.fillText('NADABET',256,880);g.font='700 34px Archivo, Arial';g.fillText('WHERE THE RANN BEGINS',256,935);g.strokeStyle='#8a3d28';g.lineWidth=12;g.strokeRect(14,14,484,996);});
  [0,PI/2].forEach(function(r){var y=K.yaw(418)+r;K.mesh(new T.PlaneGeometry(2.7,5.6),new T.MeshStandardMaterial({map:mural,roughness:.75,emissive:0xffffff,emissiveMap:mural,emissiveIntensity:.14}),K.pos(418,-13.5,5.3).add(new T.Vector3(Math.sin(y)*1.57,0,Math.cos(y)*1.57)),y);});
  K.sign(434,8.8,1.5,3.6,'WHITE RANN','NEXT 800 METRES · ENJOY THE SILENCE','#e07a34','#ffffff',-.15);})();

/* ---- Nadeshwari Mata temple ---- */
(function(){var z=600;K.run(M.soil,[[-64,-1.06],[-50,-.1],[-7,-.05]],560,640,8,0xf0d8b4);K.run(M.soil,[[-64,-1.06],[-7,-1.06]],556,560,4,0xf0d8b4);
  var A=K.at(z,-27,0,PI/2),k,s;A.box(M.stone,0,0,0,22,.9,17,CREAM).box(M.stone,0,.9,0,20.6,.3,15.6,PINK);
  for(k=0;k<5;k++)A.box(M.stone,0,0,8.6+k*.42,5.6,.9-k*.18,.44,CREAM);
  A.box(M.stone,0,1.2,3.6,11,.3,7,CREAM);for(k=0;k<4;k++)for(s=0;s<3;s++)A.lathe(M.stone,-4.6+k*3.07,1.5,1.0+s*2.75,[[.34,0],[.34,.3],[.22,.42],[.22,2.5],[.34,2.7],[.40,3.0]],PINK,14);
  A.box(M.stone,0,4.5,3.75,11.6,.4,7.6,CREAM);[[5.2,.55],[4.2,.55],[3.1,.55],[2.0,.55]].forEach(function(q,n){A.box(M.stone,0,4.9+n*.55,3.75,q[0]*2,q[1],q[0]*1.35,n%2?CREAM:PINK);});
  A.lathe(M.stone,0,7.1,3.75,[[.9,0],[1.0,.2],[.6,.6],[.12,.9],[.08,1.3],[0,1.4]],CREAM,20);
  A.box(M.stone,0,1.2,-3.6,7.2,4.2,7.2,PINK).box(M.stone,0,5.4,-3.6,7.8,.4,7.8,CREAM);
  /* curved spire with its ribs */
  for(k=0;k<11;k++){var f=k/11,w=6.6*(1-Math.pow(f,1.9)*.80);A.box(M.stone,0,5.8+k*.92,-3.6,w,.80,w,k%2?0xeab99c:PINK).box(M.stone,0,5.8+k*.92+.80,-3.6,w+.22,.12,w+.22,CREAM).box(M.stone,0,5.8+k*.92,-3.6,w*.42,.80,w+.62,CREAM).box(M.stone,0,5.8+k*.92,-3.6,w+.62,.80,w*.42,CREAM);}
  A.lathe(M.stone,0,15.9,-3.6,[[1.2,0],[1.55,.25],[1.2,.55],[.5,.7],[.62,1.0],[.3,1.4],[.08,1.9],[0,2.0]],CREAM,24).cyl(M.metal,2.0,12,-3.6,.04,.05,7.2,0xc9a24a,8);
  var red=K.canvas(64,32,function(g){g.fillStyle='#d0261e';g.fillRect(0,0,64,32);g.fillStyle='#f2b544';g.fillRect(0,26,64,6);});
  K.flag(z-0,-30.6,18.4,2.6,1.4,red,.4);
  for(k=0;k<5;k++)A.geo(M.metal,new T.SphereGeometry(.16,10,8),-2+k,4.15,7.1,0xd2a13c);
  K.run(M.lane,[[-17,.0],[-6.1,.0]],594,606,4,CREAM);
  K.sign(586,-8.4,1.2,3.0,'NADESHWARI MATA','TEMPLE · ALL ARE WELCOME','#a63a24','#fff3e0',.2);
  [[601,-9,3,PI/2],[599,-11.5,6,PI/2],[603,-13,0,PI/2],[596,-10,9,PI/2-.4],[604.5,-8.4,5,-PI/2]].forEach(function(p){K.person(p[0],p[1],0,p[2],p[3],'stand');});
  K.trees([['peepal',570,-16,1.0],['neem',632,-15,.95],['neem',566,-34,1.1],['peepal',636,-36,1.1]]);})();

/* ---- causeway stops: shade pavilion, flamingo deck, photo frame, solar trees ---- */
(function(){function deck(d,s,len){K.at(d,s*9.6,0).box(M.stone,0,-1.1,0,7.2,1.12,len,CREAM);for(var k=0;k<=len/2;k++)K.at(d-len/2+k*2,s*13.0,0).cyl(M.metal,0,0,0,.035,.035,1.05,STEEL,8);[.5,.78,1.05].forEach(function(y){K.at(d,s*13.0,0).box(M.metal,0,y,0,.05,.05,len,STEEL);});}
  deck(690,1,16);var A=K.at(690,10,0),k;[-1,1].forEach(function(x){[-1,1].forEach(function(z){A.box(M.stone,x*2.2,0,z*5.6,.42,3.3,.42,PINK);});});
  A.box(M.stone,0,3.3,0,6.0,.3,13.2,CREAM).shape(M.stone,-3.2,3.6,-6.8,[[0,0],[6.4,0],[3.2,1.5]],13.6,ROSE);A.box(M.stone,1.9,.42,0,.6,.1,8,CREAM).box(M.stone,1.9,0,-3,.5,.42,.4,PINK).box(M.stone,1.9,0,3,.5,.42,.4,PINK).box(M.stone,1.9,0,0,.5,.42,.4,PINK);
  [[686,11.9,4],[688,11.9,8],[692.5,11.9,1]].forEach(function(p){K.person(p[0],p[1],0,p[2],PI/2,'sit',{seated:true});});K.person(694,9,0,10,-.6,'stand',{pose:'phone'});
  K.sign(680,8.4,1.3,2.6,'REST PAVILION','DRINKING WATER','#1f6d72','#ffffff',-.2);
  deck(850,1,30);K.sign(832,8.6,1.4,3.4,'FLAMINGO DECK','WINTER VISITORS TO THE RANN','#c4566b','#ffffff',-.2);
  [[840,12.2,6],[843,12.3,11],[848,12.2,2],[852,12.3,0],[857,12.2,13],[861,12.2,7]].forEach(function(p,n){K.person(p[0],p[1],0,p[2],-PI/2,'stand',{pose:n%3===1?'phone':n%3===2?'point':'none'});});
  [845,855].forEach(function(d){K.at(d,12.6,0).cyl(M.metal,0,0,0,.05,.09,1.2,STEEL,10).cyl(M.metal,-.25,1.32,0,.09,.12,.62,0xd8dade,14,[0,0,-PI/2-.05]);});
  deck(1010,-1,14);var B=K.at(1010,-10,0);[[0,5.0,3.4,.26],[0,0,3.4,.26]].forEach(function(q){B.box(M.paint,0,q[1]*.62,0,q[2],q[3],.3,ORANGE);});[-1,1].forEach(function(s){B.box(M.paint,s*1.57,0,0,.26,3.3,.3,ORANGE);});
  K.sign(1010,-10,3.45,3.4,'#NADABET','','#f07a22','#ffffff',0);K.person(1009.2,-10.4,.26,5,PI,'stand',{pose:'wave'});K.person(1009.2,-9.6,.26,0,PI,'stand');K.person(1003.6,-9.6,0,7,0,'stand',{pose:'phone'});
  [[1090,1],[1150,-1]].forEach(function(q){deck(q[0],q[1],10);var C=K.at(q[0],q[1]*10.2,0);C.cyl(M.metal,0,0,0,.12,.2,4.6,0xe8eaec,14);for(k=0;k<6;k++){var a=k*PI/3;C.tube(M.metal,[[0,4,0],[Math.cos(a)*.9,4.6,Math.sin(a)*.9],[Math.cos(a)*1.7,4.9,Math.sin(a)*1.7]],.05,0xe8eaec,6).box(M.glass,Math.cos(a)*1.9,4.95,Math.sin(a)*1.9,1.3,.05,1.0,0x182a50,[.22*Math.sin(a),-a,-.22*Math.cos(a)]);}});
})();
[[480,-1,'SALT CAUSEWAY','STAY ON THE PATH'],[930,1,'WHITE RANN','SEASONAL SALT MARSH'],[1210,1,'VIEWING PLAZA','200 METRES · RIDE ENDS THERE']].forEach(function(q){K.sign(q[0],q[1]*8.1,1.3,2.9,q[2],q[3],'#7d4a34','#fff3e0',-q[1]*.2);});

/* ---- viewing plaza: stands on the right, ceremony ground on the left ---- */
(function(){K.run(M.soil,[[-80,-1.06],[-66,-.06],[-6,-.05],[6,-.05],[52,-.06],[62,-1.06]],1250,1548,8,0xf0d8b4);
  K.run(M.lane,[[-34,-.0],[-6.1,-.0]],1330,1530,5,0xe9b79c);K.run(M.lane,[[-24,.012],[-23.4,.012]],1330,1530,5,0xffffff);K.run(M.lane,[[-10.2,.012],[-9.6,.012]],1330,1530,5,0xffffff);
  var k,j,A,seat=[0xd98a3a,0xf0ead8,0x4b8a52];
  for(d=1348;d<1500;d+=38){A=K.at(d,16,0,-PI/2);for(k=0;k<7;k++){A.box(M.stone,0,0,-.2-k*.95,34,.42+k*.44,.95,k%2?CREAM:0xe6d0b4);for(j=0;j<17;j++)A.box(M.paint,-16+j*2,.42+k*.44,-.3-k*.95,1.7,.07,.44,seat[Math.floor(j/17*3)]);}
    A.box(M.plaster,0,0,-7.3,34.6,5.2,.4,0xf0dcc0);for(k=0;k<5;k++)A.cyl(M.metal,-15.6+k*7.8,3.2,-6.9,.10,.12,5.2,0xe8e4da,12);
    A.box(M.cloth,0,8.0,-3.6,35.4,.10,8.6,0xf8efe0,[.12,0,0]).box(M.paint,0,7.42,.62,35.4,.30,.08,ORANGE);
    for(k=0;k<8;k++)K.person(d-15+k*4+rnd()*2,16.35+(k%4)*.95,.42+(k%4)*.44-.42+.07,(k*5+d)%14,PI/2,'sit',{seated:true});}
  /* ceremony ground: two lines at rest, flag party by the mast */
  var uni={style:'shirt',top:0xa8926a,lower:0xa08a62,accent:0x5a4630,hair:'cap',shoe:0x1a1512};
  for(k=0;k<6;k++){K.person(1408+k*3.2,-13.2,0,Object.assign({skin:k%4},uni),-PI/2,'guard');K.person(1408+k*3.2,-20.6,0,Object.assign({skin:(k+2)%4},uni),PI/2,'guard');}
  [-1,1].forEach(function(s){K.person(1474,-17+s*1.8,0,Object.assign({skin:1},uni),0,'guard');});
  A=K.at(1480,-17,0);A.cyl(M.stone,0,0,0,3.6,3.8,.35,CREAM,36).cyl(M.stone,0,.35,0,2.6,2.6,.35,PINK,36).cyl(M.stone,0,.7,0,1.5,1.6,.35,CREAM,30).cyl(M.metal,0,1,0,.09,.24,27,0xe8eaec,16).ball(M.metal,0,28.1,0,.22,.22,.22,0xd2b25a);
  K.flag(1480,-17,24.6,9,6,K.tricolour(),.35);
  /* two tall gate pillars frame the last metres */
  A=K.at(1494,0,0);[-1,1].forEach(function(s){A.box(M.stone,s*7.6,0,0,1.8,7.2,1.8,PINK).box(M.stone,s*7.6,0,0,2.2,.7,2.2,ROSE).box(M.stone,s*7.6,7.2,0,2.2,.35,2.2,CREAM).lathe(M.stone,s*7.6,7.55,0,[[.8,0],[.84,.15],[.6,.7],[.2,1.1],[0,1.3]],CREAM,20);});
  A.box(M.stone,0,6.0,0,13.4,1.15,.9,PINK).box(M.stone,0,7.15,0,13.8,.2,1.2,CREAM);
  var t=K.canvas(1024,90,function(g){g.fillStyle='#b9694c';g.fillRect(0,0,1024,90);g.fillStyle='#fff6e6';g.textAlign='center';g.font='900 56px Archivo, Arial';g.fillText('ZERO POINT  ·  VIEWING AREA',512,66);});K.panel(1494,0,6.58,11.6,1.02,t,{dz:.47,glow:.35});
  /* the ride and the place end here: public railing across the full plaza */
  for(j=-34;j<=30;j+=2)K.at(1534,j,0).cyl(M.metal,0,0,0,.05,.06,1.15,0xe8e4da,10);[.45,.8,1.15].forEach(function(y){K.at(1534,-2,0).box(M.metal,0,y,0,64,.06,.06,0xe8e4da);});
  K.at(1534,-2,0).box(M.stone,0,0,.0,64.4,.22,.5,CREAM);
  [[-3.6,2],[-2.6,6],[2.1,10],[3.2,1],[7.6,8],[-8.4,4],[11,13]].forEach(function(p,n){K.person(1532.6,p[0],0,p[1],0,'stand',{pose:n%3===0?'phone':'none'});});})();

/* ---- people along the route: always at the edges, never hidden ---- */
[[46,-4.7,0],[88,4.8,6],[112,-4.8,3],[140,4.6,11],[196,-4.7,8],[262,4.7,2],[270,-4.8,5],[322,4.6,13],[340,4.9,1],[392,-4.7,9],[520,4.8,7],[612,-4.8,4],[668,4.7,10],[742,-4.8,0],[836,4.8,12],[866,4.7,3],[960,-4.8,6],[1024,-4.7,2],[1120,4.8,8],[1196,-4.8,11],[1282,4.7,5],[1340,4.8,13],[1392,4.6,0],[1446,4.8,9]].forEach(function(p,n){
  if(n%2)K.person(p[0],p[1],0,p[2],0,'walk',{pose:['none','bag','phone'][n%3]},n%4<2?1:-1);
  else{K.person(p[0],p[1],0,p[2],p[1]>0?-PI/2:PI/2,'stand',{pose:['phone','none','point'][n%3]});K.person(p[0]+.95,p[1]+(p[1]>0?.15:-.15),0,p[2]+5,p[1]>0?-PI/2+.4:PI/2-.4,'stand');}});
});
