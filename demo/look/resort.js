/* BOOZ look kit: Resort Escape, the stunt round. An invented lagoon resort,
   not a real property. The road (look/path.js) bends right around the villas,
   splits over the pool, climbs a 270 degree spiral, crosses its own line on a
   flyover, splits three ways at the stunt yard and ends on a pier facing the
   low sun. Land is one terrain sheet cut by the lagoon and a canal; the gap in
   the stunt line is real, the ramp carries you over it.
   Cost: the kit's merged parts, two water surfaces, one set of light points.
   No new downloads: scans are the ones the other places already use. */
BoozLook.addPlace('resort',function(K){
'use strict';
var M=K.M,T=K.T,L=K.L,PI=Math.PI,H=PI/2,rnd=K.rnd,W=window.BOOZ_PATHS.resort,HW=W.HW,d,i,k,A;
var CREAM=0xf7ecd9,WHITE=0xf6f2ea,SAND=0xe6d0ae,TEAK=0xb9835a,DTEAK=0x7d5539,TILE=0xc06a48,TEAL=0x2f8f93,ORANGE=0xf26a22,STEEL=0x3b4046,BLUE=0x35c4f2,LEAF=0xb4d684;
var FA=W.forks[0],FB=W.forks[1],PIER=1436,CANAL=1146;

/* ---- materials of this place ---- */
var thatch=K.scan('thatch',1.7,.083,2.3,{macro:.6,normal:1.2,env:.5});
var tile=K.scan('wall',2.4,.24,3.0,{key2:'tile',normal:.6,extra:'float tc=fract(vWp.y*3.4);diffuseColor.rgb*=0.74+0.30*smoothstep(0.0,0.55,tc);'});
var LINES='float sz=vPath.z/3.0;float sw=max(fwidth(sz),0.0005);float sj=0.5-abs(fract(sz)-0.5);diffuseColor.rgb*=1.0-0.42*(1.0-smoothstep(0.004,0.006+sw,sj))*(1.0-smoothstep(0.05,0.25,sw));';
var road=K.scan('pave',6,.13,5.6,{key2:'rd',uv:1,macro:.4,normal:.45,env:.9,extra:LINES});
var tar=K.scan('lane',2.4,.09,8.4,{key2:'tar',uv:1,macro:.5,normal:.8,env:.7});
var wood=K.scan('lane',2.2,.09,7.2,{key2:'wood',uv:1,macro:.5,normal:.4,env:.7,extra:['float pz=vPath.z/0.19;float pw=max(fwidth(pz),0.001);float pf=0.5-abs(fract(pz)-0.5);float pk=1.0-smoothstep(0.3,1.0,pw);',
  'diffuseColor.rgb*=1.0-0.55*pk*(1.0-smoothstep(0.03,0.07+pw,pf));diffuseColor.rgb*=1.0+pk*0.22*(fract(sin(floor(pz)*12.9898)*43758.5)-0.5);'].join('')});
/* lawn that turns to sand where it nears the water */
var ground=K.scan('grass',2.6,.16,1.55,{key2:'isle',macro:.7,normal:.9,env:.4,extra:'float sd=smoothstep(-0.10,-0.24,vPath.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.66,0.53,0.35)*(0.62+0.38*clamp(mac/mav,0.5,1.5)),sd);diffuseColor.rgb*=mix(1.0,0.50,smoothstep(-0.50,-0.80,vPath.y));'});
[road,tar,wood,ground].forEach(function(m){m.userData.flat=1;});

/* ---- water: one shader, a lagoon and a lit tiled pool ---- */
function water(pool){
  var U={uN:{value:L.tex('water_n.webp')},uT:K.uT,uSunDir:{value:L.SUN_DIR},uDensity:{value:.00165},uPool:{value:pool?1:0}};
  for(var n in L.skyU)if(!U[n])U[n]=L.skyU[n];
  return new T.ShaderMaterial({fog:false,uniforms:U,
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:['varying vec3 vW;uniform float uT,uDensity,uPool;uniform sampler2D uN;uniform vec3 uSunDir;',L.skyGLSL,
    'void main(){vec3 V=vW-cameraPosition;float dist=length(V);V/=dist;vec2 p=vW.xz;float t=uT;',
    ' vec2 s=(texture2D(uN,p*0.031+vec2(t*0.006,t*0.009)).xy-0.5)*0.6+(texture2D(uN,p.yx*0.093+vec2(-t*0.014,t*0.010)).xy-0.5)*0.5+(texture2D(uN,p*0.37+vec2(t*0.03,-t*0.022)).xy-0.5)*0.5*exp(-dist*0.03);',
    ' float amp=mix(0.085,0.045,smoothstep(30.0,320.0,dist));vec3 N=normalize(vec3(s.x*amp*2.0,1.0,s.y*amp*2.0));',
    ' float F=min(0.02+0.98*pow(1.0-max(dot(-V,N),0.02),5.0),0.88);vec3 R=reflect(V,N);R.y=abs(R.y)+0.004;vec3 sky=boozSky(normalize(R));',
    ' float li=mix(1.0,0.45,uDusk)*(1.0-0.88*uNight);',
    ' float ca=texture2D(uN,p*0.21+s*0.25+t*0.015).b*texture2D(uN,p*0.27-s*0.2-t*0.017).b;',
    /* pool floor: small tiles, moving light, lamps under the rim after sunset */
    ' vec2 q=p/0.42;vec2 w=max(fwidth(q),vec2(0.001));vec2 f=0.5-abs(fract(q)-0.5);float gr=1.0-min(smoothstep(0.02,0.03+w.x,f.x),smoothstep(0.02,0.03+w.y,f.y));gr*=1.0-smoothstep(0.25,0.8,max(w.x,w.y));',
    ' vec3 tiles=vec3(0.075,0.36,0.40)*(0.72+1.5*smoothstep(0.24,0.55,ca))*(1.0-0.22*gr);',
    ' vec3 body=mix(vec3(0.020,0.082,0.086),tiles,uPool)*li;body+=uPool*vec3(0.02,0.30,0.34)*(0.55*uDusk+0.75*uNight)*(0.7+0.8*ca);',
    ' vec3 c=mix(body,sky,F*mix(1.0,0.72,uPool));',
    ' vec3 sd=normalize(vec3(uSunDir.x,uSunDir.y*0.60,uSunDir.z));vec3 Ng=normalize(vec3(s.x*0.34,1.0,s.y*0.34));',
    ' c+=vec3(1.0,0.72,0.44)*pow(max(dot(reflect(V,Ng),sd),0.0),mix(420.0,130.0,smoothstep(20.0,300.0,dist)))*3.2*(1.0-0.75*uDusk)*(1.0-uNight);',
    ' vec3 hz=boozHaze(uHaze,V);c=mix(c,hz,1.0-exp(-pow(dist*uDensity,2.0)));',
    ' gl_FragColor=vec4(c,1.0);','#include <tonemapping_fragment>','#include <colorspace_fragment>','}'].join('\n')});
}

/* ---- the line in world space, sampled once ---- */
var LINE=[];for(d=-60;d<=1520;d+=5){var f0=W.fork(d),q0=W.raw({},d,0);LINE.push([q0.x,q0.z,f0?Math.abs(f0.b[0].off)*f0.e(d)+W.half(f0,f0.e(d)):HW,d,W.rise(d)]);}
function away(x,z,a,b,low){var m=1e9;for(var n=0;n<LINE.length;n++){var q=LINE[n];if(q[3]<a||q[3]>b||low&&q[4]>.6)continue;var u=x-q[0],v=z-q[1],e=u*u+v*v;if(e<(m+q[2])*(m+q[2]))m=Math.sqrt(e)-q[2];}return m;}
function xz(d,lat){var p=W.raw({},d,lat);return [p.x,p.z];}
var CAN=xz(CANAL,0),ISLES=[xz(330,-66).concat(70),xz(75,34).concat(46),xz(1205,60).concat(48)];
function shore(x,z){                                                         /* + metres inland, - metres out in the water */
  var s=47+7*Math.sin(x*.031+1.3)+5*Math.sin(z*.043)+3*Math.sin((x+z)*.09)-away(x,z,-60,PIER-26);
  ISLES.forEach(function(c){s=Math.max(s,c[2]-Math.hypot(x-c[0],z-c[1]));});
  return Math.min(s,Math.abs(x-CAN[0])-6.4);}
function land(s){return s>4?-.04:s<-5?-1.7:-.04-1.66*W.smooth((4-s)/9);}
(function(){                                                                 /* terrain in cells, so far ones can be dropped */
  var x0=-150,z0=-380,S=5,NX=204,NZ=110,h=[],s=[],x,z,cx,cz;
  for(z=0;z<=NZ;z++)for(x=0;x<=NX;x++){var v=shore(x0+x*S,z0+z*S);s.push(v);h.push(land(v));}
  for(cz=0;cz<NZ;cz+=22)for(cx=0;cx<NX;cx+=34){var P=[],N=[],I=[],n=0,w=Math.min(34,NX-cx),l=Math.min(22,NZ-cz);
    for(z=0;z<=l;z++)for(x=0;x<=w;x++){var q=(cz+z)*(NX+1)+cx+x,gx=cx+x,gz=cz+z;P.push(x*S,h[q],z*S);
      var a=new T.Vector3((gx?h[q-1]:h[q])-(gx<NX?h[q+1]:h[q]),2*S,(gz?h[q-NX-1]:h[q])-(gz<NZ?h[q+NX+1]:h[q])).normalize();N.push(a.x,a.y,a.z);}
    for(z=0;z<l;z++)for(x=0;x<w;x++){var c=(cz+z)*(NX+1)+cx+x;if(Math.max(s[c],s[c+1],s[c+NX+1],s[c+NX+2])<-6)continue;var b=z*(w+1)+x;I.push(b,b+w+1,b+1,b+1,b+w+1,b+w+2);n++;}
    if(!n)continue;var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);
    K.push(ground,g,new T.Matrix4().makeTranslation(x0+cx*S,0,z0+cz*S),LEAF);}
})();
function lay(g,mat,x,y,z){var m=new T.Mesh(g.rotateX(-H),mat);m.position.set(x,y,z);m.matrixAutoUpdate=false;m.updateMatrix();m.receiveShadow=true;K.G.add(m);return m;}
var lag=lay(new T.PlaneGeometry(3600,3600),water(false),380,-.62,-110);lag.frustumCulled=false;lag.renderOrder=-1;
/* hills on the far shore, lost in the haze */
for(i=0;i<26;i++){var an=i*2*PI/26+rnd()*.12,ra=760+rnd()*170;K.on(380+Math.cos(an)*ra*1.15,-16,-110+Math.sin(an)*ra).ball(M.matte,0,0,0,110+rnd()*70,38+rnd()*38,110,[0x8b9670,0x7f8c6c,0x97a07a][i%3]);}

/* ---- the road: strips between two edges, at the road's own height ---- */
function strip(mat,a,b,d0,d1,col,st){                                        /* a,b: d -> [lat,height above sea ground] */
  st=st||3;for(var c0=d0;c0<d1-.01;c0+=36){var c1=Math.min(d1,c0+36),P=[],U=[],I=[],n=0,o=W.raw(new T.Vector3(),c0,0);
    for(var q=c0;q<=c1+.01;q=q>=c1-.01?c1+1:Math.min(c1,q+st),n++){var u=a(q),v=b(q),p=W.raw({},q,u[0],u[1]),r=W.raw({},q,v[0],v[1]);
      P.push(p.x-o.x,p.y,p.z-o.z,r.x-o.x,r.y,r.z-o.z);U.push(u[0],q,v[0],q);if(n){var s=n*2;I.push(s-2,s-1,s,s-1,s+1,s);}}
    var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
    K.push(mat,g,new T.Matrix4().makeTranslation(o.x,0,o.z),col);}}
function lane(f,b,q){return f?W.lane(f,b,q):0;}
function half(f,q){return f?W.half(f,f.e(q)):HW;}
function rise(f,b,q){return W.rise(q)+(f&&W.parted(f,q)&&f.b[b].h?f.b[b].h(q):0);}
function wet(f,b,q){return q>PIER||f===FB&&Math.abs(q-CANAL)<10;}
/* one carriageway: surface, inlaid edge lines, structure under it, edge on each side */
function way(f,b,d0,d1,c){
  function E(s,x,y){return function(q){return [lane(f,b,q)+s*(half(f,q)+x),rise(f,b,q)+y];};}
  var seg=c.gap?[[d0,c.gap.d0],[c.gap.d1,d1]]:[[d0,d1]],mat=c.mat||road;
  seg.forEach(function(z){strip(mat,E(-1,.4,.012),E(1,.4,.012),z[0],z[1],c.slab);
    [-1,1].forEach(function(s){strip(M.lane,E(s,s<0?-.95:-1.2,.022),E(s,s<0?-1.2:-.95,.022),z[0],z[1],c.band);});});
  /* fascia, underside and embankment wherever the road leaves the ground */
  var up=null;for(var q=d0;q<=d1;q+=2){var hi=rise(f,b,q)>.10||wet(f,b,q);if(hi&&up==null)up=q-2;if(up!=null&&(!hi||q+2>d1)){var u0=up,u1=q;up=null;
    [-1,1].forEach(function(s){var hiE=E(s,.4,.012),lo=function(q){var h=rise(f,b,q);return [lane(f,b,q)+s*(half(f,q)+.4),wet(f,b,q)&&h<.9?-1.5:h<1.5?Math.min(-.3,h-1):h-.85];};strip(M.stone,s>0?hiE:lo,s>0?lo:hiE,u0,u1,c.side||CREAM);});
    strip(M.stone,function(q){return [lane(f,b,q)+half(f,q)+.4,rise(f,b,q)-.85];},function(q){return [lane(f,b,q)-half(f,q)-.4,rise(f,b,q)-.85];},u0,u1,0xd9cbb4);}}
  [-1,1].forEach(function(s){
    for(var q=d0;q<d1-.01;q+=3){var m=q+1.5,n=f?f.b.length-1:0;if(c.gap&&m>c.gap.d0-1&&m<c.gap.d1+1)continue;
      if(f&&!W.parted(f,m)&&!(s<0&&b===0||s>0&&b===n))continue;             /* no edge inside the open plaza */
      var h=rise(f,b,m),x=lane(f,b,m)+s*(half(f,m)+.22),la=lane(f,b,q+3)+s*half(f,q+3)-lane(f,b,q)-s*half(f,q),sl=(rise(f,b,q+3)-rise(f,b,q))/3,len=3*(1-W.curve(m)*-x)+.04;
      var F=K.at(m,x,-W.height(m,x)+h,-Math.atan(la/3)).tilt(Math.atan(sl),0);
      if(h>.3||wet(f,b,m)||c.rail){F.box(M.metal,0,0,-len/2+.05,.07,1.02,.07,0xe6e8ea).box(M.metal,0,1.0,0,.10,.07,len,0xf0f1f2).box(M.metal,0,.55,0,.04,.04,len,0xe6e8ea).box(M.lamp,-s*.03,.93,0,.05,.05,len,0xffffff).box(M.stone,0,0,0,.36,.14,len,c.side||CREAM);}
      else F.box(M.stone,0,0,0,.40,.19,len,Math.round(q/3)%2?0xf6f0e4:c.kerb||0xd8b48e);}});
}
var MAIN={slab:0xf6e8d2,band:0xb9764f};
way(null,0,-60,FA.d0,MAIN);way(null,0,FA.d1,505,MAIN);way(null,0,505,905,{slab:0xe9e6e0,band:0x3aa0b8,side:WHITE,rail:1});way(null,0,905,FB.d0,MAIN);way(null,0,FB.d1,PIER,MAIN);way(null,0,PIER,1545,{mat:wood,slab:0xf0c99c,band:0xf6f0e4,side:TEAK});
way(FA,0,FA.d0,FA.d1,{slab:0xe4ecec,band:0x3aa0b8,side:WHITE});way(FA,1,FA.d0,FA.d1,{slab:0xf3dcc0,band:0x6f9a4c});
way(FB,0,FB.d0,FB.d1,{slab:0xe4ecec,band:0x3aa0b8,side:WHITE});way(FB,1,FB.d0,FB.d1,{mat:tar,slab:0x7d8086,band:ORANGE,gap:W.gaps[0],kerb:ORANGE});way(FB,2,FB.d0,FB.d1,{slab:0xf3dcc0,band:0x6f9a4c});
/* the open plazas where branches part: fill between them */
W.forks.forEach(function(f){[[f.d0,f.s0+3],[f.s1-3,f.d1]].forEach(function(z){strip(road,function(q){return [f.b[0].off*f.e(q)-half(f,q),.006];},function(q){var n=f.b.length-1;return [f.b[n].off*f.e(q)+half(f,q),.006];},z[0],z[1],MAIN.slab,2);});});
/* columns, only where no road runs below */
function column(q,lat,w){var h=W.height(q,lat),p=xz(q,lat);if(h<1.9||away(p[0],p[1],-60,1520,true)<3.2)return;
  K.at(q,lat,-h).cyl(M.stone,0,-1.4,0,.62,.78,h+.5,WHITE,20).box(M.stone,0,h-1.5,0,w,.7,1.5,WHITE);}
for(d=546;d<880;d+=17)column(d,0,8.6);for(d=1084;d<1212;d+=15)column(d,W.lane(FB,0,d),5);for(d=312;d<356;d+=14)column(d,W.lane(FA,0,d),5.4);

/* ---- ramps, boost pads, the gap ---- */
var chev=K.canvas(256,512,function(g){g.fillStyle='#10202a';g.fillRect(0,0,256,512);g.strokeStyle='#35c4f2';g.lineWidth=34;g.lineJoin='miter';for(var y=-60;y<560;y+=112){g.beginPath();g.moveTo(26,y+92);g.lineTo(128,y);g.lineTo(230,y+92);g.stroke();}});
var chevM=new T.MeshStandardMaterial({map:chev,emissiveMap:chev,emissive:0xffffff,emissiveIntensity:.9,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
var warn=K.canvas(512,64,function(g){g.fillStyle='#f6f2ea';g.fillRect(0,0,512,64);g.fillStyle='#f04e12';for(var x=-64;x<560;x+=64){g.beginPath();g.moveTo(x,64);g.lineTo(x+32,64);g.lineTo(x+64,0);g.lineTo(x+32,0);g.fill();}});
var warnM=new T.MeshStandardMaterial({map:warn,roughness:.7,emissive:0xffffff,emissiveMap:warn,emissiveIntensity:.25});
W.boosts.forEach(function(b){for(k=0;k<2;k++)K.mesh(new T.PlaneGeometry(b.w,2.2).rotateX(-H),chevM,K.pos(b.d+1.2+k*2.5,b.lat,.05),K.yaw(b.d));});
W.ramps.forEach(function(r){
  var n=10,P=[],U=[],I=[],q=0;for(k=0;k<=n;k++){var t=k/n,y=r.h*Math.pow(t,1.6)+.03;P.push(-r.w/2,y,-t*r.len,r.w/2,y,-t*r.len);U.push(-r.w/2,t*r.len,r.w/2,t*r.len);if(k){q=k*2;I.push(q-2,q-1,q,q-1,q+1,q);}}
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
  A=K.at(r.d,r.lat,0);A.geo(wood,g,0,0,0,0xf2cf9f);
  var sd=[[0,0]];for(k=1;k<=n;k++)sd.push([k/n*r.len,r.h*Math.pow(k/n,1.6)]);sd.push([r.len,0]);
  [-1,1].forEach(function(s){A.shape(M.paint,s*(r.w/2)+(s>0?0:-.10),0,0,sd,.10,s<0?ORANGE:TEAL,[0,H,0]);
    for(k=0;k<5;k++){var u=(k+.5)/5;A.box(M.lamp,s*(r.w/2+.05),r.h*Math.pow(u,1.6)+.02,-u*r.len,.07,.07,r.len/5*.8,0xffffff,[Math.atan(r.h*1.6*Math.pow(u,.6)/r.len),0,0]);}});
  A.box(M.paint,0,0,-r.len+.06,r.w,r.h,.12,0x24282c);
  K.mesh(new T.PlaneGeometry(r.w,.42),warnM,K.pos(r.d+r.len+.02,r.lat,Math.max(.3,r.h-.24)),K.yaw(r.d)+PI);
  [-1,1].forEach(function(s){K.blade(r.d-1,r.lat+s*(r.w/2+(r.w>6?1.25:.55)),s<0?ORANGE:BLUE);});});
(function(){var g=W.gaps[0];[[g.d0,1],[g.d1,-1]].forEach(function(e){A=K.at(e[0],0,0);A.box(M.stone,0,-1.7,e[1]*.25,7.4,1.72,.5,CREAM);K.mesh(new T.PlaneGeometry(7.4,.5),warnM,K.pos(e[0],0,-.27),K.yaw(e[0])+(e[1]>0?PI:0));});})();
/* ring of light over the last jump: you fly through it */
(function(){var C=1306;A=K.at(C,0,0);A.geo(M.lamp,new T.TorusGeometry(3.5,.10,10,60),0,6.2,0,0xffffff).geo(M.metal,new T.TorusGeometry(3.68,.13,8,60),0,6.2,0,0xf26a22);[-1,1].forEach(function(s){A.cyl(M.metal,s*4.55,0,0,.11,.16,8.4,0xf0f1f2,12).tube(M.metal,[[s*4.55,6.2,0],[s*3.7,6.2,0]],.07,0xf0f1f2,2);});})();

/* ---- overhead boards name the routes before each split ---- */
function gantry(d,rows){A=K.at(d,0,0);[-1,1].forEach(function(s){A.cyl(M.metal,s*6.5,0,0,.13,.17,6.9,0xf0f1f2,14).box(M.stone,s*6.5,0,0,.8,.3,.8,CREAM);});A.box(M.metal,0,6.75,0,13.4,.2,.24,0xf0f1f2).box(M.metal,0,5.0,0,13.4,.12,.16,0xf0f1f2);
  var w=12.4/rows.length;rows.forEach(function(r,n){var t=K.canvas(1024,Math.round(1024*1.45/w),function(g,W1,H1){g.fillStyle=r[2];g.fillRect(0,0,W1,H1);g.strokeStyle='#ffffff';g.lineWidth=8;g.strokeRect(12,12,W1-24,H1-24);g.fillStyle='#fff';g.textAlign='center';var s=H1*.40;do{g.font='900 '+s+'px Archivo, Arial';s-=4;}while(g.measureText(r[0]).width>W1*.86);g.fillText(r[0],W1/2,H1*.50);g.font='800 '+H1*.20+'px Archivo, Arial';g.fillText(r[1],W1/2,H1*.78);});
    K.panel(d,0,5.88,w-.18,1.45,t,{glow:.5});var m=K.G.children[K.G.children.length-1],y=K.yaw(d),x=-6.2+w*(n+.5);m.position.x+=Math.cos(y)*x+Math.sin(y)*.12;m.position.z+=-Math.sin(y)*x+Math.cos(y)*.12;m.updateMatrix();});}
gantry(FA.d0-10,[['POOL BRIDGE','◄ LEFT · +150','#1f7f95'],['JUMP GARDEN','RIGHT · RAMP ►','#d9541a']]);
gantry(FB.d0-10,[['SKYWAY','◄ LEFT · +200','#1f7f95'],['STUNT LINE','MIDDLE · 2 JUMPS','#d9541a'],['PALM WALK','RIGHT · EASY ►','#4f8a3c']]);
gantry(494,[['SPIRAL FLYOVER','270° LEFT · KEEP RIGHT OF THE RAIL','#5b3a28']]);

K.dock();
var PL=[];                                                                   /* warm light points, on after sunset */
function light(d,lat,y){var p=K.pos(d,lat,y);PL.push(p.x,p.y,p.z);}
function lightA(A,x,y,z){var p=new T.Vector3(x,y,z).applyMatrix4(A.m);PL.push(p.x,p.y,p.z);}
/* low garden lanterns instead of street poles, on the ground stretches */
for(d=16,i=0;d<1434;d+=22,i++){if(W.rise(d)>.05||W.fork(d))continue;[-1,1].forEach(function(s){if((i%2?1:-1)!==s)return;A=K.at(d,s*6.75,0);A.box(M.stone,0,0,0,.42,.22,.42,CREAM).box(M.metal,0,.22,0,.10,.75,.10,STEEL).box(M.lamp,0,.97,0,.26,.34,.26,0xffffff).box(M.metal,0,1.31,0,.38,.06,.38,STEEL).box(M.metal,0,.93,0,.34,.05,.34,STEEL);light(d,s*6.75,1.15);});}

/* ---- parts used again and again ---- */
function hip(w,l,h,r){var a=w/2,b=l/2,c=r/2,g=new T.BufferGeometry(),q=[[-a,0,b],[a,0,b],[c,h,0],[-a,0,b],[c,h,0],[-c,h,0],[a,0,-b],[-a,0,-b],[-c,h,0],[a,0,-b],[-c,h,0],[c,h,0],[a,0,b],[a,0,-b],[c,h,0],[-a,0,-b],[-a,0,b],[-c,h,0]],P=[];
  q.forEach(function(v){P.push(v[0],v[1],v[2]);});g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;}
/* roof with a boarded soffit and ridge */
function roof(A,mat,c,x,y,z,w,l,h,r){A.box(M.matte,x,y-.16,z,w-.1,.16,l-.1,DTEAK).geo(mat,hip(w,l,h,r),x,y,z,c);if(r>.4)A.box(mat,x,y+h-.10,z,r+.3,.22,.34,c);return A;}
function posts(A,c,x0,x1,n,z,y,h){for(var k=0;k<n;k++){var x=x0+(x1-x0)*k/(n-1);A.box(M.stone,x,y,z,.62,.55,.62,CREAM).cyl(M.matte,x,y+.55,z,.15,.18,h-.55,c,12).box(M.matte,x,y+h-.28,z,.44,.28,.44,DTEAK);}}
function lounger(d,lat,ry,c){A=K.at(d,lat,.02,ry);A.box(M.matte,0,.24,.18,.66,.08,1.35,TEAK).box(M.cloth,0,.32,.18,.60,.10,1.32,WHITE).box(M.matte,0,.40,-.74,.66,.07,.72,TEAK,[.62,0,0]).box(M.cloth,0,.46,-.74,.60,.10,.70,WHITE,[.62,0,0]).box(M.cloth,0,.70,-.92,.46,.10,.22,c,[.62,0,0]).box(M.cloth,0,.425,.62,.58,.03,.42,c);
  [-.27,.27].forEach(function(x){[-.4,.75].forEach(function(z){A.box(M.matte,x,0,z,.07,.25,.07,DTEAK);});});}
function brolly(d,lat,c,s){s=s||1;A=K.at(d,lat,0);A.cyl(M.stone,0,0,0,.30,.34,.09,CREAM,16).cyl(M.matte,0,0,0,.035,.04,2.75*s,TEAK,8).lathe(M.cloth,0,2.28*s,0,[[1.75*s,0],[1.72*s,.06],[.9*s,.42],[.08,.72],[0,.78]],c,12);}
function table(d,lat,c,n,who){A=K.at(d,lat,.02);A.cyl(M.matte,0,.70,0,.62,.62,.05,WHITE,22).cyl(M.cloth,0,.42,0,.60,.70,.28,c,22).cyl(M.metal,0,0,0,.06,.09,.7,STEEL,10).cyl(M.glow,0,.75,0,.05,.05,.12,0xffe0a8,10);light(d,lat,.95);
  for(var k=0;k<n;k++){var a=k*2*PI/n+d,x=Math.cos(a)*1.15,z=Math.sin(a)*1.15;K.at(d-z,lat+x,.02).cyl(M.matte,0,0,0,.22,.18,.46,TEAK,14);if(who!=null&&k<2)K.person(d-z,lat+x,.02,(who+k*5)%14,Math.atan2(-x,-z)+PI,'sit',{seated:true});}}
function festoon(d0,l0,d1,l1,y,sag){var o=K.pos(d0,l0,0),pts=[],q=[],n=11;for(var k=0;k<=n;k++){var t=k/n,p=K.pos(d0+(d1-d0)*t,l0+(l1-l0)*t,y-Math.sin(t*PI)*sag);pts.push(p);if(k&&k<n)PL.push(p.x,p.y-.10,p.z);}
  var g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function(p){return new T.Vector3(p.x-o.x,p.y,p.z-o.z);})),12,.014,4);K.push(M.metal,g,new T.Matrix4().makeTranslation(o.x,0,o.z),0x2a2420);
  for(k=1;k<n;k++){g=new T.SphereGeometry(.07,8,6);K.push(M.glow,g,new T.Matrix4().makeTranslation(pts[k].x,pts[k].y-.1,pts[k].z),0xffe2ae);}}
function board(d,lat,y,ry,w,h,main,bg,fg,dx,dz){var t=K.canvas(1024,Math.round(1024*h/w),function(g,W,Hh){g.fillStyle=bg;g.fillRect(0,0,W,Hh);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';var s=Hh*.66;do{g.font='900 '+s+'px Archivo, Arial';s-=3;}while(g.measureText(main).width>W*.92);g.fillText(main,W/2,Hh*.54);});K.panel(d,lat,y,w,h,t,{ry:ry,glow:.4,dz:dz||0});}

function cart(d,lat,ry,c){A=K.at(d,lat,0,ry);A.box(M.paint,0,.34,0,1.24,.30,2.5,c).box(M.paint,0,.55,-1.0,1.16,.34,.55,c).box(M.cloth,0,.64,.12,1.12,.20,.60,CREAM).box(M.cloth,0,.84,.45,1.12,.52,.14,CREAM,[-.14,0,0]).box(M.cloth,0,1.86,.05,1.36,.10,2.05,WHITE).box(M.glass,0,1.0,-.86,1.1,.72,.03,0x9fc4cc,[.2,0,0]).box(M.glow,-.4,.62,-1.29,.18,.12,.03,0xfff2d8).box(M.glow,.4,.62,-1.29,.18,.12,.03,0xfff2d8);
  [-1,1].forEach(function(s){[-.82,.78].forEach(function(z){A.cyl(M.paint,s*.55,.27,z,.27,.27,.18,0x1c1d1f,16,[0,0,-s*H]).cyl(M.metal,s*.70,.27,z,.13,.13,.05,0xd0d3d6,12,[0,0,-s*H]);A.cyl(M.metal,s*.55,.62,z*1.08,.022,.022,1.26,0xe6e8ea,6);});});}
function villa(d,lat,ry,c,n){A=K.at(d,lat,0,ry);A.box(M.stone,0,0,0,14,.5,12.5,CREAM).box(M.plaster,0,.5,-1.6,11.6,3.5,7.6,c).box(M.glass,0,.5,2.22,6.4,2.7,.08,0x2a3a40).box(M.plaster,0,3.2,2.2,6.8,.24,.2,WHITE);[-3.2,-1.05,1.05,3.2].forEach(function(x){A.box(M.matte,x,.5,2.28,.12,2.7,.08,DTEAK);});
  A.box(M.cloth,-2.6,.55,2.34,1.1,2.6,.05,WHITE).box(M.glow,0,3.05,2.6,5.4,.06,.10,0xffe4b4);posts(A,TEAK,-6.2,6.2,4,5.4,.5,3.35);roof(A,tile,TILE,0,4.05,.2,16.2,15,3.0,5.4);
  A.box(M.matte,-3.6,.5,3.9,1.7,.40,.8,TEAK).box(M.cloth,-3.6,.90,3.9,1.6,.14,.76,WHITE).box(M.matte,3.6,.5,3.9,.7,.45,.7,TEAK).box(M.stone,0,0,7.0,3.0,.25,1.6,SAND);
  light(d,lat+(lat>0?-5.6:5.6),3.5);light(d+4,lat+(lat>0?-5.6:5.6),3.3);light(d-4,lat+(lat>0?-5.6:5.6),3.3);}

/* ================= 1 · arrival, 0 to 110 m ================= */
(function(){A=K.at(28,0,0);                                                  /* gateway: the road runs under one wide roof */
  [-1,1].forEach(function(s){A.box(M.stone,s*8.6,0,0,2.9,.8,7.4,CREAM);[-2.6,2.6].forEach(function(z){A.box(M.stone,s*8.6,.8,z,1.25,4.8,1.25,WHITE).box(M.stone,s*8.6,5.6,z,1.6,.3,1.6,SAND);});A.box(M.matte,s*8.6,.8,0,.5,3.6,3.9,TEAK);for(k=0;k<6;k++)A.box(M.matte,s*8.32,1.0,-1.6+k*.64,.06,3.2,.16,DTEAK);});
  A.box(M.matte,0,5.9,0,21.6,.5,8.4,DTEAK);roof(A,tile,TILE,0,6.5,0,24.5,11,3.1,14);roof(A,tile,TILE,0,9.2,0,9.5,5.2,1.9,4.6);
  board(28,0,6.16,0,9.6,.92,'RESORT ESCAPE','#5b3a28','#ffe9c8',0,4.26);
  [-6.6,6.6].forEach(function(x){A.box(M.metal,x,5.1,3.4,.03,.8,.03,STEEL).box(M.lamp,x,4.5,3.4,.4,.6,.4,0xffffff);light(24.6,x,4.8);});
  /* open lobby pavilion, steep double roof */
  A=K.at(74,33,0,-H);A.box(M.stone,0,0,0,44,.6,18,CREAM).box(M.stone,0,0,9.6,16,.3,1.4,SAND);posts(A,TEAK,-20.5,20.5,9,8.2,.6,4.6);posts(A,TEAK,-20.5,20.5,9,-8.2,.6,4.6);
  A.box(M.plaster,0,.6,-6.6,42,4.4,.3,0xf3e2c4).box(M.matte,0,.6,-4.6,11,1.12,.8,TEAK).box(M.stone,0,1.72,-4.6,11.4,.08,1.1,WHITE).box(M.glow,0,4.2,-6.3,26,.10,.12,0xffe7bd).box(M.cloth,-13,2.0,-6.4,5,1.9,.06,TEAL).box(M.cloth,13,2.0,-6.4,5,1.9,.06,ORANGE);
  for(k=0;k<4;k++){A.box(M.cloth,-15+k*10,.6,2.6,2.6,.42,1.0,[TEAL,WHITE,ORANGE,WHITE][k]).box(M.cloth,-15+k*10,.95,2.1,2.6,.55,.25,[TEAL,WHITE,ORANGE,WHITE][k]).box(M.matte,-15+k*10,.6,4.2,1.1,.36,.7,TEAK);}
  roof(A,tile,TILE,0,5.35,0,48,22,3.6,30);roof(A,tile,TILE,0,8.5,0,24,10,3.2,14);
  for(k=0;k<7;k++)lightA(A,-18+k*6,4.2,8.6);
  board(74,33-11.45,4.62,-H,11,.86,'WELCOME · GUEST LOBBY','#5b3a28','#ffe9c8');
  [[70,16,3,'wave'],[78,15,8,'none'],[74,27.5,6,'none'],[81,27,11,'phone']].forEach(function(p){K.person(p[0],p[1],p[1]>21?.6:0,p[2],-H,'stand',{pose:p[3]});});
  /* fountain court on the left */
  A=K.at(74,-21,0);A.cyl(M.lane,0,-.02,0,12.5,12.5,.05,0xeed7b4,48).cyl(M.stone,0,0,0,6.6,6.8,.62,CREAM,44).cyl(M.glass,0,.50,0,6.1,6.1,.08,0x5fb3bd,44).lathe(M.stone,0,.4,0,[[1.5,0],[1.2,.4],[.34,.7],[.30,1.7],[1.9,2.2],[2.1,2.45],[1.8,2.4],[.3,2.3],[.22,3.3],[1.0,3.6],[1.12,3.78],[.9,3.72],[.1,3.7],[.08,4.2],[0,4.3]],WHITE,30);
  for(k=0;k<12;k++){var a=k*PI/6;A.tube(M.glass,[[Math.cos(a)*1.0,4.05,Math.sin(a)*1.0],[Math.cos(a)*1.7,3.9,Math.sin(a)*1.7],[Math.cos(a)*2.3,2.6,Math.sin(a)*2.3]],.028,0xdff3f6,6).tube(M.glass,[[Math.cos(a+.2)*2.1,2.8,Math.sin(a+.2)*2.1],[Math.cos(a+.2)*3.6,2.7,Math.sin(a+.2)*3.6],[Math.cos(a+.2)*4.8,.6,Math.sin(a+.2)*4.8]],.03,0xdff3f6,6);}
  for(k=0;k<26;k++){a=k*2*PI/26;A.ball(M.cloth,Math.cos(a)*8.2,.18,Math.sin(a)*8.2,.62,.42,.62,[0xe0407a,0xf2b544,0xffffff][k%3]);}
  cart(48,10.2,0,WHITE);cart(44.4,10.2,0,WHITE);cart(40.8,10.2,0,ORANGE);})();

/* ================= 2 · garden villas round the first bend, 120 to 245 m ================= */
[[126,0xf6e4c6],[152,0xf3d9bb],[178,0xf8ecd8],[204,0xf0d3b4],[230,0xf6e4c6]].forEach(function(v,n){villa(v[0],-24,H,v[1],n);K.sign(v[0]-5,-8.6,.75,1.5,'VILLA '+(n+1),'','#5b3a28','#ffe9c8',.3);if(n%2)K.person(v[0]+2,-17.5,.5,(n*3+1)%14,H,'stand',{pose:'cup'});});
/* water villas on stilts in the lagoon, seen across the bend */
(function(){var c=xz(330,58);for(i=0;i<6;i++){var x=c[0]-82+i*31,z=c[1]+(i%2)*5;A=K.on(x,0,z,PI);[-4.4,0,4.4].forEach(function(u){[-4,4].forEach(function(v){A.cyl(M.matte,u,-1.7,v,.16,.18,2.0,DTEAK,8);});});
    A.box(M.matte,0,.02,0,11.4,.30,13,TEAK).box(M.plaster,0,.32,-1.2,8.6,3.0,7.4,i%2?0xf3d9bb:0xf8ecd8).box(M.glass,0,.42,2.55,4.6,2.3,.08,0x2a3a40).box(M.glow,0,2.86,2.7,3.6,.06,.08,0xffe4b4);posts(A,TEAK,-4.8,4.8,3,5.4,.32,2.9);roof(A,thatch,0xe9c795,0,3.35,.2,12.6,14.6,3.6,3.2);lightA(A,0,2.7,5.6);lightA(A,3,2.5,5.6);}
  K.on(c[0]-4,.02,c[1]-9).box(M.matte,0,0,0,178,.14,2.4,TEAK);})();

/* ================= 3 · pool bridge and jump garden, 262 to 402 m ================= */
(function(){var c=xz(332,-23);function oval(a,b){var s=new T.Shape();s.absellipse(0,0,a,b,0,2*PI);return new T.ShapeGeometry(s,56);}
  var deck=lay(oval(50,25.5),new T.MeshStandardMaterial({color:0xd2aa7c,roughness:.8}),c[0],.015,c[1]-9),cop=lay(oval(42.7,18.1),new T.MeshStandardMaterial({color:0xf4ead8,roughness:.7}),c[0],.045,c[1]);
  lay(oval(42,17.5),water(true),c[0],.09,c[1]);
  function ring(t,a,b){return [c[0]+Math.cos(t)*a,c[1]-Math.sin(t)*b];}      /* + = far side of the pool */
  for(i=0;i<9;i++){var t=.34+i*.305,p=ring(t,46,21.5);[-.9,.9].forEach(function(o){lounge(p[0]+o,p[1],0,i%2?ORANGE:TEAL);});brolly(p[0],p[1]+.3,i%2?0xf4e6cc:0xf0a24a);}
  function lounge(x,z,ry,col){A=K.on(x,.03,z,ry);A.box(M.matte,0,.24,.18,.66,.08,1.35,TEAK).box(M.cloth,0,.32,.18,.60,.10,1.32,WHITE).box(M.matte,0,.40,-.74,.66,.07,.72,TEAK,[.62,0,0]).box(M.cloth,0,.46,-.74,.60,.10,.70,WHITE,[.62,0,0]).box(M.cloth,0,.70,-.92,.46,.10,.22,col,[.62,0,0]);}
  function brolly(x,z,col){A=K.on(x,0,z);A.cyl(M.stone,0,0,0,.30,.34,.09,CREAM,16).cyl(M.matte,0,0,0,.035,.04,2.75,TEAK,8).lathe(M.cloth,0,2.28,0,[[1.75,0],[1.72,.06],[.9,.42],[.08,.72],[0,.78]],col,12);}
  /* swim-up bar island */
  A=K.on(c[0]+20,0,c[1]-5);A.cyl(M.stone,0,0,0,4.6,4.8,.42,CREAM,30).cyl(M.matte,0,.42,0,2.2,2.2,1.05,TEAK,24).cyl(M.stone,0,1.47,0,2.45,2.45,.08,WHITE,24);for(k=0;k<6;k++)A.cyl(M.matte,Math.cos(k*PI/3)*3.6,.4,Math.sin(k*PI/3)*3.6,.11,.13,3.0,TEAK,10);A.lathe(thatch,0,3.3,0,[[5.2,0],[5.1,.12],[2.4,1.6],[.3,3.1],[0,3.3]],0xe9c795,26);lightA(A,3,3,0);lightA(A,-3,3,0);lightA(A,0,3,3);
  /* hotel wings behind the pool */
  [[272,-62],[332,-68],[392,-62]].forEach(function(b,n){K.block(b[0],b[1],H,54,n===1?24.5:17.5,15,n===1?0xf6e6cc:0xf3dcbc,{porch:n===1?14:0,name:n===1?'RESORT ESCAPE':'',bg:'#5b3a28'});var y=n===1?25:18;roof(K.at(b[0],b[1],y,H),tile,TILE,0,1.2,0,58,19,4.2,40);
    A=K.at(b[0],b[1],0,H);for(k=1;k<(n===1?7:5);k++)A.box(M.stone,0,k*3.5+.3,8.4,52,.14,1.6,CREAM).box(M.glass,0,k*3.5+.44,9.1,52,.9,.04,0xa9c6c8).box(M.metal,0,k*3.5+1.34,9.1,52,.05,.07,0xe6e8ea);});
  /* jump garden: hedges and flower drums round the ramp, a lawn with watchers */
  for(d=290;d<372;d+=2.1){var q=W.lane(FA,1,d);if(Math.abs(d-331)<62)K.at(d,q+4.75,0).ball(M.cloth,0,.2,0,.55,.52,.95,[0xe0407a,0x6f9a4c,0xf28c28,0x6f9a4c][(d/2.1|0)%4]);}
  [[296,2.75],[362,-2.7]].forEach(function(p){var q=W.lane(FA,1,p[0])+p[1];K.planter(p[0],q,0xe9c9a4,0xe0407a);K.hit(p[0],q,.78,'PLANTER HIT · SLOWED DOWN');});
  for(k=0;k<9;k++)K.person(322+k*3.6,17.2+(k%3)*1.1,0,(k*5+2)%14,H,k%3===1?'sit':'stand',k%3===1?{seated:true}:{pose:['wave','phone','none'][k%3]});
  for(k=1;k<9;k+=3)K.at(322+k*3.6+.4,17.2+1.1,0).box(M.cloth,0,.02,0,1.0,.42,1.0,[ORANGE,TEAL,0xf2b544][k/3|0]);
  for(d=300;d<366;d+=20)festoon(d,16.2,d+20,16.2,4.6,.8);for(d=300;d<=360;d+=20)K.at(d,16.2,0).cyl(M.matte,0,0,0,.06,.08,4.7,DTEAK,8);})();

/* ================= 4 · spiral flyover round the sky tower, 491 to 905 m ================= */
(function(){var a=xz(491,0),c=[0,0],n=0;for(d=520;d<=700;d+=6){var p=xz(d,0);c[0]+=p[0];c[1]+=p[1];n++;}c=[c[0]/n-4,c[1]/n];var R=1e9;for(d=505;d<720;d+=5){p=xz(d,0);R=Math.min(R,Math.hypot(p[0]-c[0],p[1]-c[1]));}
  A=K.on(c[0],0,c[1]);A.cyl(M.stone,0,-.02,0,R-13,R-13,.05,0xf4ead8,60).cyl(M.glass,0,.03,0,R-14,R-14,.03,0x3f8f96,60);
  A.cyl(M.stone,0,0,0,9.6,9.9,.7,CREAM,44).lathe(M.stone,0,.6,0,[[4.2,0],[3.2,1.2],[2.35,4],[2.0,12],[1.9,24],[2.4,27.4],[6.2,29.4],[6.6,30],[6.6,30.4],[0,30.4]],WHITE,36).cyl(M.glass,0,31.0,0,6.0,5.7,3.3,0x2c4650,36).cyl(M.matte,0,34.3,0,7.4,7.4,.4,DTEAK,36);
  A.lathe(tile,0,34.7,0,[[7.6,0],[7.4,.2],[3.4,2.3],[.5,4.6],[0,4.8]],TILE,30).cyl(M.metal,0,39.4,0,.05,.10,5,0xf0f1f2,8);[29.2,34.2].forEach(function(y){A.geo(M.lamp,new T.TorusGeometry(y>30?7.45:6.5,.09,8,60),0,y,0,0xffffff,[H,0,0]);});
  /* light rings climb the shaft */
  for(k=0;k<7;k++)A.geo(M.lamp,new T.TorusGeometry(2.45-k*.05,.07,8,40),0,4+k*3.4,0,0xffffff,[H,0,0]);
  for(k=0;k<30;k++){var g=k*2*PI/30;A.ball(M.cloth,Math.cos(g)*(R-11.4),.2,Math.sin(g)*(R-11.4),1.2,.62,1.2,[0xe0407a,0x6f9a4c,0xf2b544,0x6f9a4c][k%4]);}
  for(k=0;k<8;k++){g=k*PI/4+.3;var u=R-18;A.lathe(M.glass,Math.cos(g)*u,0,Math.sin(g)*u,[[.16,0],[.10,2.6],[.42,3.4],[.30,3.5],[.05,2.7]],0xdff3f6,10);}
  board2(c[0],19.5,c[1]);
  function board2(x,y,z){for(k=0;k<2;k++){var t=K.canvas(256,1024,function(g){g.fillStyle='#5b3a28';g.fillRect(0,0,256,1024);g.fillStyle='#ffe9c8';g.font='900 150px Archivo, Arial';g.textAlign='center';'BOOZ'.split('').forEach(function(q,n){g.fillText(q,128,210+n*215);});}),m=new T.MeshStandardMaterial({map:t,roughness:.6,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.7}),r=k?.2:PI-1.1;K.mesh(new T.PlaneGeometry(2.6,10.4),m,new T.Vector3(x+Math.sin(r)*2.5,y,z+Math.cos(r)*2.5),r);}}
  /* bend arrows on the outer rail */
  for(d=512;d<722;d+=15){var t=K.at(d,HW+.5,0);t.box(M.paint,0,1.2,0,.08,1.0,1.7,0x1c1d1f).box(M.lamp,-.06,1.62,0,.04,.16,1.1,0xffffff);}
  /* golf greens below the straight part */
  [[770,44,10],[838,40,12],[880,46,9]].forEach(function(q,n){A=K.at(q[0],q[1],0);A.cyl(M.grass,0,-.03,0,q[2],q[2]+.4,.09,0xdaf0a0,40).cyl(M.metal,.4,.07,-.3,.018,.018,2.5,0xf4f4f0,6).box(M.cloth,.76,2.1,-.3,.7,.42,.02,ORANGE);[[-1,1],[1.1,.4]].forEach(function(e){A.lathe(M.stone,e[0]*(q[2]+3.1),-.05,e[1]*(q[2]-1),[[0,.02],[2.0,.03],[2.6,.12],[2.9,.03]],0xfff0cc,26,null,[1,1,1.35]);});});
  A=K.at(806,-26,0,H);A.box(M.stone,0,0,0,22,.4,12,CREAM).box(M.plaster,0,.4,-1.2,19,3.4,8,0xf6e4c6).box(M.glass,0,.4,2.85,13,2.7,.08,0x2a3a40);posts(A,TEAK,-10,10,5,5.4,.4,3.3);roof(A,tile,TILE,0,4.0,.2,25,15,3.4,12);for(k=0;k<4;k++)lightA(A,-8+k*5,3.4,5.6);
  K.sign(478,8.9,1.2,2.8,'LEAN INTO IT','LONG LEFT · CLIMB','#5b3a28','#ffe9c8',-.2);})();

/* ================= 5 · spa on the second bend, 905 to 1025 m ================= */
(function(){var D=962,S=33;A=K.at(D,S,0,-H);A.box(M.stone,0,0,0,40,.7,17,CREAM).box(M.plaster,0,.7,-3.2,34,3.8,8.6,0xf8ecd8).box(M.glass,0,.7,1.18,11,3.2,.08,0x2a3a40);
  for(k=-3;k<=3;k++)if(Math.abs(k)>1)for(i=0;i<9;i++)A.box(M.matte,k*4.7-1.6+i*.4,.9,1.2,.12,3.0,.14,i%2?TEAK:DTEAK);
  posts(A,TEAK,-18.6,18.6,8,7.4,.7,3.9);roof(A,thatch,0xe9c795,0,4.7,0,43,20,4.4,24);roof(A,thatch,0xe9c795,0,8.5,0,17,8.4,2.7,8);A.box(M.glow,0,4.1,1.5,30,.08,.1,0xffe4b4);for(k=0;k<8;k++)lightA(A,-18+k*5,4,7.8);
  board(D,S-10.15,4.45,-H,8.5,.8,'LOTUS SPA','#6b4a78','#ffffff');
  [936,988].forEach(function(c){var B=K.at(c,17,0);B.box(M.stone,0,-.02,0,7.6,.34,18,CREAM).box(M.glass,0,.33,0,6.8,.02,17.2,0x3f7f80);for(k=0;k<20;k++){var x=(rnd()-.5)*6,z=(rnd()-.5)*16;B.cyl(M.cloth,x,.355,z,.34+rnd()*.2,.34,.015,[0x5f8f4a,0x77a356][k%2],14);if(k%4===0)for(i=0;i<7;i++)B.ball(M.cloth,x+Math.cos(i*.9)*.11,.45,z+Math.sin(i*.9)*.11,.055,.14,.055,k%8?0xf0a0bc:0xffffff,[Math.sin(i*.9)*.5,0,-Math.cos(i*.9)*.5]);}});
  [[958,14,5],[967,13.6,0]].forEach(function(p){K.person(p[0],p[1],0,p[2],-H,'stand');});
  K.sign(918,8.7,1.1,2.4,'LOTUS SPA','QUIET ZONE · BELL SOFTLY','#6b4a78','#ffffff',-.2);})();

/* ================= 6 · stunt yard, 1036 to 1360 m ================= */
(function(){
  /* stands with guests, facing the landing */
  function stand(D,lat,s,n){A=K.at(D,lat,0,s*H);for(k=0;k<4;k++)A.box(M.stone,0,0,2.2-k*1.5,22,.45+k*.45,1.5,k%2?CREAM:SAND);[-10.6,0,10.6].forEach(function(x){A.cyl(M.metal,x,0,-3.4,.09,.11,6.2,0xf0f1f2,10);});A.box(M.cloth,0,5.3,-.6,23,.10,7.4,ORANGE,[.10,0,0]).box(M.cloth,0,5.36,-.6,7.6,.10,7.5,WHITE,[.10,0,0]);
    for(k=0;k<n;k++){var row=k%4,u=-9+((k*7.3)%18);K.person(D+(s>0?-u:u),lat+s*(2.0-row*1.5),.45+row*.45,(k*5+3)%14,s*H,k%3?'sit':'stand',k%3?{seated:true}:{pose:k%2?'wave':'phone'});}
    for(k=0;k<4;k++)lightA(A,-9+k*6,5.0,2.6);}
  stand(1176,25.5,-1,12);stand(1312,15,-1,11);stand(1330,-15,1,11);
  /* tyres and drums to steer round after the big gap */
  [[1190,-1.9],[1203,1.8]].forEach(function(p){A=K.at(p[0],p[1],0);for(k=0;k<3;k++)A.geo(M.paint,new T.TorusGeometry(.40,.17,8,18),0,.17+k*.32,0,k===1?WHITE:0x1c1d1f,[H,0,0]);K.hit(p[0],p[1],.95,'TYRES HIT · SLOWED DOWN');});
  [[1096,-2.0],[1194,2.0]].forEach(function(p){var q=W.lane(FB,2,p[0])+p[1];K.planter(p[0],q,0xe9c9a4,0xf2b544);K.hit(p[0],q,.78,'PLANTER HIT · SLOWED DOWN');});
  /* container wall with paint between the skyway and the stunt line */
  [[1100,0x2f8f93],[1112.6,ORANGE],[1174,0x3a6fb0],[1186.6,0xe0a030]].forEach(function(c,n){A=K.at(c[0],-6.35,0);A.box(M.paint,0,0,0,2.3,2.5,12.2,c[1]);for(k=0;k<24;k++)[-1,1].forEach(function(s){A.box(M.paint,s*1.17,.15,-5.8+k*.504,.06,2.2,.2,c[1]);});
    var t=K.canvas(1024,192,function(g){g.clearRect(0,0,1024,192);g.font='italic 900 150px Archivo, Arial';g.textAlign='center';g.lineWidth=22;g.strokeStyle='#14181c';g.fillStyle=['#ffd23c','#ffffff','#ffd23c','#ffffff'][n];var w=['SEND IT','BOOZ','BIG AIR','NICE ONE'][n];g.strokeText(w,512,146);g.fillText(w,512,146);}),m=new T.MeshStandardMaterial({map:t,transparent:true,roughness:.8,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.15});
    var y=K.yaw(c[0]),p=K.pos(c[0],-6.35+1.23,1.3);K.mesh(new T.PlaneGeometry(9.6,1.8),m,p,y+H);});
  for(d=1262;d<1356;d+=11)[-1,1].forEach(function(s){K.blade(d,s*7.4,[ORANGE,BLUE,0xf2b544][(d/11|0)%3]);});
  for(d=1262;d<1350;d+=22)[-1,1].forEach(function(s){K.at(d,s*8.4,0).cyl(M.matte,0,0,0,.06,.08,6.3,DTEAK,8);if(d<1328)festoon(d,s*8.4,d+22,s*8.4,6.2,1.1);});
  /* palm walk: a green tunnel of planters */
  for(d=1066;d<1226;d+=9.5){if(Math.abs(d-CANAL)<14)continue;var q=W.lane(FB,2,d);K.at(d,q+4.6,0).box(M.stone,0,0,0,1.0,.55,4.6,CREAM).ball(M.cloth,0,.62,0,.52,.42,2.2,[0x6f9a4c,0xe0407a][(d/9.5|0)%2]);}
})();

/* ================= 7 · beach club and sunset pier, 1360 to 1500 m ================= */
(function(){
  /* dining decks along the pier, under string lights */
  [-1,1].forEach(function(s){strip(wood,function(q){return s<0?[-19,.03]:[HW+.4,.03];},function(q){return s<0?[-HW-.4,.03]:[19,.03];},1466,1512,0xe6b888);
    strip(M.stone,function(q){return s<0?[-19,-1.4]:[19,.03];},function(q){return s<0?[-19,.03]:[19,-1.4];},1466,1512,TEAK);
    for(d=1468;d<1512;d+=8)[10,18.4].forEach(function(x){K.at(d,s*x,-1.8).cyl(M.matte,0,0,0,.16,.18,1.8,DTEAK,8);});
    for(d=1466;d<1511;d+=3)K.at(d+1.5,s*18.8,0).box(M.metal,0,0,0,.05,1.0,.05,0xe6e8ea).box(M.metal,0,.98,0,.07,.06,3.02,0xf0f1f2).box(M.metal,0,.5,0,.04,.04,3.02,0xe6e8ea);
    for(d=1472,i=0;d<1510;d+=9,i++)[10,15].forEach(function(x,n){if((i+n)%4===3)return;table(d+n*2.4,s*x,[ORANGE,TEAL,WHITE][(i+n)%3],3,(i+n)%2===0?(i*3+n*4+(s>0?5:0))%14:null);});
    [1467,1489,1511].forEach(function(q){[7,18.4].forEach(function(x){K.at(q,s*x,0).cyl(M.matte,0,0,0,.06,.08,4.6,DTEAK,8);});});
    [1467,1489].forEach(function(q){festoon(q,s*7,q+22,s*18.4,4.6,.9);festoon(q,s*18.4,q+22,s*7,4.6,.9);festoon(q,s*7,q+22,s*7,4.6,.6);});
    /* fire bowls line the last stretch */
    for(d=1374;d<1500;d+=20){A=K.at(d,s*7.5,0);if(d>1440&&d<1466)continue;A.lathe(M.stone,0,0,0,[[.34,0],[.26,.3],[.30,.5],[.72,.86],[.78,1.0],[.66,.98],[.2,.8],[0,.78]],0x6a5a50,20);for(k=0;k<5;k++)A.lathe(M.glow,Math.cos(k*1.3)*.2,.92,Math.sin(k*1.3)*.2,[[.16,0],[.15,.18],[.06,.44],[0,.62+k%2*.16]],k%2?0xff9a3a:0xffd070,8);light(d,s*7.5,1.35);light(d,s*7.5,1.2);}});
  /* beach club inside the bend */
  A=K.at(1402,-26,0,H);A.box(M.matte,0,0,0,20,.4,11,TEAK).box(M.matte,0,.4,-1.8,12,1.05,.8,DTEAK).box(M.stone,0,1.45,-1.8,12.4,.08,1.2,WHITE).box(M.cloth,0,.4,-4.6,17,3.4,.1,0x8a3a5a);posts(A,TEAK,-9,9,4,4.6,.4,3.5);posts(A,TEAK,-9,9,4,-4.6,.4,3.5);roof(A,thatch,0xe9c795,0,4.1,0,24,15,4.2,9);for(k=0;k<5;k++)lightA(A,-8+k*4,3.6,4.8);
  board(1402,-26+8.0,4.0,H,7.4,.76,'BEACH CLUB','#8a3a5a','#ffe9c8');
  [[1396,-15,7],[1404,-14.4,12],[1409,-15.6,2]].forEach(function(p,n){K.person(p[0],p[1],0,p[2],H,'stand',{pose:['cup','wave','phone'][n]});});
  /* small boats at rest off the pier */
  [[1482,-32,.3,ORANGE],[1500,33,-.4,TEAL],[1522,-27,.7,WHITE],[1466,40,.2,ORANGE]].forEach(function(b){A=K.at(b[0],b[1],-.60,b[2]);A.lathe(M.paint,0,.06,0,[[0,0],[.5,.02],[.72,.34],[.66,.36],[.46,.12],[0,.10]],b[3],18,null,[1,1,2.9]).box(M.matte,0,.30,-.5,1.1,.05,.24,TEAK).box(M.matte,0,.30,.6,1.1,.05,.24,TEAK);});
  /* last arch, open to the sun */
  A=K.at(1494,0,0);[-1,1].forEach(function(s){A.box(M.stone,s*7.2,0,0,1.3,.8,1.3,CREAM).box(M.matte,s*7.2,.8,0,.7,5.4,.7,TEAK);A.box(M.cloth,s*6.7,2.2,0,.4,3.8,.5,WHITE);});A.box(M.matte,0,6.2,0,16.4,.42,.8,DTEAK).box(M.cloth,0,5.75,0,13.2,.42,.7,WHITE);
  for(k=0;k<13;k++)A.ball(M.cloth,-6+k,6.0,.42,.42,.34,.3,[0xe0407a,0xffffff,0xf2b544,0xf28c28][k%4]);[-5,0,5].forEach(function(x){light(1494,x,5.6);});
  [[1487,-7.6,1],[1484,-8.4,6],[1489,7.6,12],[1486,8.2,4]].forEach(function(p,n){K.person(p[0],p[1],.03,p[2],n<2?H:-H,'stand',{pose:n%2?'phone':'wave'});});})();

/* ---- planting: an avenue in, then trees wherever there is lawn and room ---- */
(function(){var tr=[],keep=[xz(74,33).concat(29),xz(74,-21).concat(15),xz(332,-32).concat(58),xz(272,-62).concat(34),xz(392,-62).concat(34),xz(962,33).concat(28),xz(806,-26).concat(17),xz(1402,-26).concat(17),xz(1176,25).concat(16),xz(1312,15).concat(15),xz(1330,-15).concat(15),xz(770,44).concat(14),xz(838,40).concat(16),xz(880,46).concat(13),xz(1430,30).concat(6)];
  [126,152,178,204,230].forEach(function(v){keep.push(xz(v,-24).concat(12.5));});
  var twr=[0,0],n=0;for(d=520;d<=700;d+=6){var p=xz(d,0);twr[0]+=p[0];twr[1]+=p[1];n++;}keep.push([twr[0]/n,twr[1]/n,40]);
  for(d=-30;d<246;d+=11)[-1,1].forEach(function(s){var q=xz(d,s*8.6);if(Math.abs(d-28)<13||keep.some(function(c){return Math.hypot(q[0]-c[0],q[1]-c[1])<c[2]*.72;}))return;tr.push(['palm',d,s*8.6,1]);keep.push(q.concat(3));});
  var tries=0;while(tr.length<330&&tries++<5200){var x=-60+rnd()*880,z=-350+rnd()*430,e=away(x,z,-60,1520);if(e<4.2||e>30&&rnd()<.55)continue;if(shore(x,z)<5)continue;
    if(keep.some(function(c){return Math.hypot(x-c[0],z-c[1])<c[2];}))continue;
    /* nothing tall under the skyway or the flyover's line */
    keep.push([x,z,e<14?5.2:6.6]);tr.push([rnd()<.62?'palm':['gulmohar','neem','young','peepal'][(rnd()*4)|0],0,0,(e<9?.70:.92)+rnd()*.3,-.05,[x,z]]);}
  K.trees(tr);
  for(d=36;d<1430;d+=24){if(W.quiet(d)||W.fork(d))continue;K.planter(d,7.3,0xe9c9a4,[0xe0407a,0xf2b544,0xffffff][(d/24|0)%3]);if(d%48<24)K.planter(d+9,-7.3,0xe9c9a4,[0xffffff,0xe0407a][(d/48|0)%2]);}
  for(d=60;d<1430;d+=62)if(!W.quiet(d)&&!W.fork(d)){K.bench(d,6.9,-H);}})();

/* ---- guests along the ground stretches: at the edges, in plain view ---- */
for(i=0,d=44;d<1470;d+=27+rnd()*9,i++){if(W.quiet(d)||W.quiet(d+16)||W.fork(d))continue;var s=i%2?1:-1,o=[3,8,1,11,6,13,0,9,5,2][i%10];
  if(i%3===1)K.person(d,s*4.75,0,o,0,'walk',{pose:['none','bag','phone'][i%3]},i%4<2?1:-1);
  else{K.person(d,s*4.95,0,o,s>0?-H:H,'stand',{pose:['phone','none','cup','bag'][i%4]});if(i%2)K.person(d+.95,s*5.05,0,o+5,(s>0?-H:H)+(s>0?.6:-.6),'stand');}}

/* ---- all warm lights in one draw ---- */
(function(){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(PL,3));var m=new T.PointsMaterial({size:1.5,map:K.glowTex(),color:0xffbf72,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending}),x=new T.Points(g,m);x.matrixAutoUpdate=false;x.frustumCulled=false;K.G.add(x);
  K.ticks.push(function(){m.opacity=.10+.80*(L.dusk||0);chevM.emissiveIntensity=.55+.6*(L.dusk||0);});})();
});
