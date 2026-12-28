/* Cartoon-real ground and water, painted in the shader in real metres: no
   textures at all. Paving, bands and medallions are laid along the ride path, so
   they follow every bend. Lines soften with distance instead of shimmering.
   L.skin(material, pattern) paints a path-space pattern on any lit material,
   L.water(kind) makes the water of a place. */
BoozLook.add('ground',function(L){
'use strict';
var T=L.THREE,B=BoozToon,M=L.MAT,PA=L.PATH,uT={value:0},K_R=L.TRACK/(Math.PI*2);
function f(n){return n.toFixed(4);}
function hex(h){var c=new T.Color(h);return 'vec3('+f(c.r)+','+f(c.g)+','+f(c.b)+')';} /* lit materials work in linear light */
/* path coordinates of a world point: x = metres across (right +), y = metres along */
var COORD={
  s:'vec2 pathOf(vec3 w){float d=-w.z;return vec2(w.x-(sin(d*0.0052)*9.0+sin(d*0.0021+1.2)*5.0),d);}',
  u:'vec2 pathOf(vec3 w){float d=-w.z;return vec2(w.x-(sin(d*0.0035)*13.0+sin(d*0.0016+0.8)*7.0),d);}',
  k:'vec2 pathOf(vec3 w){return vec2('+f(K_R)+'-length(w.xz),atan(-w.x,w.z)*'+f(K_R)+');}',
  n:'vec2 pathOf(vec3 w){return vec2(430.0-length(w.xz),(atan(-w.x,w.z)+1.744186)*430.0);}'
};
var OF={sabarmati:'s',kankaria:'k',atal:'k',nagoa:'n',devka:'u',unity:'u'};
L.pathGLSL=COORD;
var LIB=['float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
  'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}',
  /* a painted line: x = distance to its middle, w = half width, a = pixel size there */
  'float ln(float x,float w,float a){return (1.0-smoothstep(w-a,w+a,abs(x)))*clamp(w*2.4/a,0.0,1.0);}',
  'float gridln(float x,float s,float w,float a){return ln((fract(x/s+0.5)-0.5)*s,w,a);}',
  'float disc(vec2 p,float r,float a){return 1.0-smoothstep(r-a,r+a,length(p));}',
  'float leafy(vec2 p,vec2 r,float ang,float a){float c=cos(ang),s=sin(ang);p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);p.y-=r.y;float k=length(p/r);return 1.0-smoothstep(1.0-a/r.x,1.0+a/r.x,k);}'].join('\n');
/* pattern: glsl that changes diffuseColor.rgb; it may read vP (across, height, along) and px (pixel size in metres) */
L.skin=function(m,o){
  m.map=null;m.color.set(0xffffff);
  m.onBeforeCompile=function(s){
    if(o.uniforms)for(var k in o.uniforms)s.uniforms[k]=o.uniforms[k];
    s.uniforms.uT=uT;
    s.vertexShader='varying vec3 vWp;'+(o.uv?'varying vec2 vUvM;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>',['#include <begin_vertex>',
      'vec4 bw=vec4(transformed,1.0);','#ifdef USE_INSTANCING','bw=instanceMatrix*bw;','#endif','vWp=(modelMatrix*bw).xyz;'+(o.uv?'vUvM=uv;':'')].join('\n'));
    s.fragmentShader='varying vec3 vWp;uniform float uT;'+(o.uv?'varying vec2 vUvM;':'')+'\n'+LIB+'\n'+(o.uv?'':COORD[o.path])+'\n'+(o.head||'')+'\n'+
      s.fragmentShader.replace('#include <color_fragment>',['#include <color_fragment>',
      '{vec2 pq='+(o.uv?'vUvM':'pathOf(vWp)')+';vec3 vP=vec3(pq.x,vWp.y,pq.y);float px=max(length(vec2(length(dFdx(vWp)),length(dFdy(vWp))))*0.55,0.004);',
      o.glsl,'}'].join('\n'));
  };
  m.customProgramCacheKey=function(){return 'skin'+o.key;};
  m.flatten();return m;
};
/* two calm tones over the slabs, joints that fade before they shimmer */
function slabs(g,w,l,shift){
  return 'vec2 sq=vec2(vP.x/'+f(w)+',vP.z/'+f(l)+');'+(shift?'sq.x+=0.5*mod(floor(sq.y),2.0);':'')+
    'vec2 id=floor(sq);float tone=h1(id);float far=clamp(px*1.6,0.0,1.0);vec3 col=mix('+hex(g.a)+','+hex(g.b)+',mix(step(0.55,tone)*0.75,0.38,far));'+
    'vec2 fr=(fract(sq)-0.5)*vec2('+f(w)+','+f(l)+');float jt=max(ln(abs(fr.x)-'+f(w/2)+',0.035,px),ln(abs(fr.y)-'+f(l/2)+',0.035,px));col=mix(col,'+hex(g.line)+',jt*0.75);';
}
/* the paving darkens a touch towards both edges: the lane reads at speed */
var EDGE='col*=1.0-0.10*smoothstep(3.4,6.4,abs(vP.x));';
function band(c,half,inner){return '{float bx=vP.x-('+f(c)+');float ba=1.0-smoothstep('+f(half)+'-px,'+f(half)+'+px,abs(bx));if(ba>0.0){vec3 bc;'+inner+'col=mix(col,bc,ba);}}';}
function medal(every,at,c,inner){return '{float mz=mod(vP.z-'+f(at)+'+'+f(every/2)+','+f(every)+')-'+f(every/2)+';vec2 mp=vec2(vP.x-('+f(c)+'),mz);float mr=length(mp);if(mr<2.2){'+inner+'}}';}
function G(id){return B.of(id).ground;}
function patterns(id){
  var g=G(id),a=hex(g.a),b=hex(g.b),li=hex(g.line),bd=hex(g.band),mk=hex(g.mark),ed=hex(g.edge),pop=B.of(id).pop;
  if(id==='sabarmati')return slabs(g,1.68,2.4)+EDGE+
    /* smooth warm riding lane with painted dashes on both sides */
    'float lane=1.0-smoothstep(2.30-px,2.30+px,abs(vP.x));col=mix(col,'+hex(0xd9a878)+'*(0.97+0.03*step(0.5,fract(vP.z/12.0))),lane);'+
    'col=mix(col,'+mk+',ln(abs(vP.x)-2.46,0.10,px)*step(fract(vP.z/12.0),0.5));'+
    /* tactile strip and a kite tile every 60 m */
    'col=mix(col,'+hex(0xffc75a)+',(1.0-smoothstep(0.24-px,0.24+px,abs(vP.x-5.1))));'+
    'float kz=mod(vP.z+30.0,60.0)-30.0;float kd=abs(vP.x)+abs(kz)*0.72;if(kd<2.4){float kq=step(0.0,vP.x*kz);col=mix(col,'+mk+',1.0-smoothstep(1.50-px,1.50+px,kd));col=mix(col,mix('+hex(pop[0])+','+hex(pop[2])+',kq),1.0-smoothstep(1.28-px,1.28+px,kd));}';
  if(id==='kankaria')return slabs(g,1.5,1.5,true)+EDGE+
    band(-2.6,1.7,'bc='+bd+';float dz=(fract(vP.z/3.0)-0.5)*3.0;float dd=abs(bx)*1.05+abs(dz);bc=mix(bc,'+bd+'*0.90,step(1.52,abs(bx)));'+
      'bc=mix(bc,'+hex(0xc9583a)+',ln(dd-1.02,0.13,px));bc=mix(bc,'+mk+',1.0-smoothstep(0.34-px,0.34+px,dd));');
  if(id==='devka')return slabs(g,2.2,2.2)+EDGE+
    band(0,1.6,'bc='+bd+';float rw=floor(vP.z/0.8);float bz=(fract(vP.z/0.8)-0.5)*0.8;float cx=(fract(bx/0.8+0.5*mod(rw,2.0))-0.5)*0.8;'+
      'bc=mix(bc,'+mk+',ln(length(vec2(cx,bz+0.18))-0.32,0.055,px)*step(-0.20,bz));bc=mix(bc,'+hex(0x7fdfe0)+',ln(length(vec2(cx,bz+0.24))-0.18,0.04,px)*step(-0.24,bz));bc=mix(bc,'+mk+',step(1.48,abs(bx)));')+
    medal(90,45,0,'col=mix(col,'+hex(0x14607a)+',disc(mp,1.55,px));col=mix(col,'+mk+',ln(mr-1.36,0.06,px));col=mix(col,'+hex(0xffcf5a)+',ln(mr-1.12,0.05,px));col=mix(col,'+hex(0xffb255)+',disc(mp-vec2(0.0,0.35),0.36,px));'+
      'float wv=mp.y+0.30+0.12*sin(mp.x*5.0);col=mix(col,'+mk+',(ln(wv,0.05,px)+ln(wv+0.32,0.05,px))*step(mr,0.95));');
  if(id==='atal')return slabs(g,3.0,3.0)+EDGE+
    'col=mix(col,'+ed+',ln(mod(vP.z,12.0)-6.0,0.09,px));'+
    band(0,1.6,'bc='+bd+';float lz=(fract(vP.z/1.7)-0.5)*1.7;vec2 lp=vec2(bx,lz+0.42);float pt=max(leafy(lp,vec2(0.22,0.46),0.0,px),max(leafy(lp,vec2(0.19,0.40),0.62,px),leafy(lp,vec2(0.19,0.40),-0.62,px)));'+
      'pt=max(pt,max(leafy(lp,vec2(0.15,0.36),1.18,px),leafy(lp,vec2(0.15,0.36),-1.18,px)));bc=mix(bc,'+mk+',pt);bc=mix(bc,'+hex(0xffa53a)+',disc(vec2(abs(bx)-1.12,lz),0.11,px));bc=mix(bc,'+mk+',step(1.48,abs(bx)));')+
    medal(90,45,0,'col=mix(col,'+hex(0x0f5f68)+',disc(mp,1.55,px));col=mix(col,'+mk+',ln(mr-1.36,0.06,px));col=mix(col,'+ed+',ln(mr-1.12,0.05,px));vec2 lp=mp+vec2(0.0,0.62);'+
      'float pt=max(leafy(lp,vec2(0.26,0.55),0.0,px),max(leafy(lp,vec2(0.22,0.48),0.62,px),leafy(lp,vec2(0.22,0.48),-0.62,px)));col=mix(col,'+mk+',pt);col=mix(col,'+hex(0xff9331)+',disc(mp-vec2(0.0,0.82),0.13,px));');
  if(id==='nagoa')return slabs(g,1.68,2.4)+EDGE+
    'col=mix(col,'+hex(0xfff0cf)+',smoothstep(4.2,6.2,vP.x+0.7*sin(vP.z*0.23)+0.35*sin(vP.z*1.1))*0.8);'+ /* sand blown in from the beach */
    band(0,1.6,'bc='+bd+';float pz=(fract(vP.z/3.2)-0.5)*3.2;vec2 hp=vec2(bx,pz-0.35);float pt=ln(bx+0.05*sin(pz*3.0),0.075,px)*step(-1.05,pz)*step(pz,0.45);'+
      'for(int i=0;i<5;i++){float an=(float(i)-2.0)*0.72;pt=max(pt,leafy(hp,vec2(0.11,0.42),an,px));}bc=mix(bc,'+mk+',pt);bc=mix(bc,'+hex(0xffd65a)+',disc(vec2(abs(bx)-1.05,pz+0.55),0.13,px));bc=mix(bc,'+mk+',step(1.48,abs(bx)));')+
    medal(90,45,0,'col=mix(col,'+hex(0x128a92)+',disc(mp,1.55,px));col=mix(col,'+mk+',ln(mr-1.36,0.06,px));col=mix(col,'+hex(0xffb255)+',disc(mp-vec2(0.0,0.55),0.34,px));'+
      'float wv=mp.y+0.25+0.12*sin(mp.x*5.0);col=mix(col,'+mk+',(ln(wv,0.05,px)+ln(wv+0.32,0.05,px)+ln(wv+0.62,0.05,px))*step(mr,1.1));');
  /* hidden place and anything new: plain slabs with a band */
  return slabs(g,2.4,1.6,true)+EDGE+band(0,1.6,'bc='+bd+';');
}
L.paving=function(m,id){return L.skin(m,{path:OF[id],key:'pave-'+id,glsl:patterns(id)+'diffuseColor.rgb*=col;'});};
L.paving(M.slab,'sabarmati');L.paving(M.slabDark,'sabarmati');
['kankaria','devka','atal','nagoa','unity'].forEach(function(id){L.paving(PA[id],id);PA[id+'Band'].copy(PA[id]);PA[id+'Band'].onBeforeCompile=PA[id].onBeforeCompile;PA[id+'Band'].customProgramCacheKey=PA[id].customProgramCacheKey;});
B.recolor=function(m,h){m.map=null;m.color.set(h);return m;};
B.recolor(PA.kankariaCause,G('kankaria').a);B.recolor(PA.unityPlaza,G('unity').a);

/* lawns: two greens in big soft shapes, cut like paper */
var LA={value:new T.Color()},LB={value:new T.Color()};
L.skin(M.grass,{path:'s',key:'lawn',head:'uniform vec3 uLawnA,uLawnB;',uniforms:{uLawnA:LA,uLawnB:LB},
  glsl:'float n=vn(vWp.xz*0.085)+0.5*vn(vWp.xz*0.21+7.0);float w=clamp(px*0.35,0.03,0.4);vec3 col=mix(uLawnB,uLawnA,smoothstep(0.72-w,0.72+w,n));'+
    'float tf=step(0.86,h1(floor(vWp.xz*1.1)))*disc((fract(vWp.xz*1.1)-0.5)/1.1,0.11,px)*(1.0-clamp(px*6.0,0.0,1.0));col=mix(col,uLawnA*1.16,tf);diffuseColor.rgb*=col;'});

/* the riverfront's retaining wall: cast panels, warm coping, a painted foot */
(function(){var P=B.of('sabarmati'),w=hex(P.wall);
  L.skin(M.wall,{path:'s',key:'wall',glsl:['vec3 col='+w+';float pn=vP.z/5.4;float id=floor(pn);float pz=(fract(pn)-0.5)*5.4;',
    'col*=0.95+0.08*h1(vec2(id,3.0));',
    'float jt=ln(abs(pz)-2.7,0.05,px);col=mix(col,'+hex(0xb98458)+',jt*0.8);',
    /* every third panel carries a flat kite mural, like the painted riverfront walls */
    'if(mod(id,3.0)<0.5&&vP.y<5.2){vec2 q=vec2(pz,vP.y-2.75);float fr=step(abs(q.x),2.25)*step(abs(q.y),1.75);float r=h1(vec2(id,9.0));',
    'vec3 bg=r<0.34?'+hex(0x2aa7a2)+':r<0.67?'+hex(0xffb545)+':'+hex(0xf2704e)+';vec3 k1=r<0.34?'+hex(0xffc93f)+':r<0.67?'+hex(0xe8408c)+':'+hex(0x2f7fe0)+';vec3 k2='+hex(0xfff6e2)+';',
    'col=mix(col,bg,fr);float kd=abs(q.x)*1.15+abs(q.y-0.15);float in1=1.0-smoothstep(1.25-px,1.25+px,kd);col=mix(col,mix(k1,k2,step(0.0,q.x*(q.y-0.15))),in1*fr);',
    'float tl=ln(q.x-0.18*sin(q.y*6.0),0.05,px)*step(q.y,-1.05)*step(-1.7,q.y);col=mix(col,k2,tl*fr);}',
    'col=mix(col,'+hex(0xc98a5c)+',1.0-smoothstep(0.42-px,0.42+px,vP.y));',
    'diffuseColor.rgb*=col;'].join('\n')});
  B.recolor(M.wallCap,P.wallCap);B.recolor(M.ledge,P.ground.edge);B.recolor(M.sand,P.soil);
})();

/* ---- water ---- */
var SHORE={
  river:COORD.s+'\nfloat shore(vec2 q){return q.x-6.9;}',
  lake:COORD.k+'\nfloat shore(vec2 q){return q.x-7.4;}',
  bay:COORD.n+'\nfloat shore(vec2 q){float s=q.x-34.2+1.1*sin(q.y*0.021+uTime*0.10)+0.7*sin(q.y*0.13+uTime*0.45);return mix(s,70.0,smoothstep(1.86,2.25,abs(q.y/430.0-1.744186)));}',
  sea:COORD.u+'\nfloat shore(vec2 q){return -q.x-47.0+1.2*sin(q.y*0.031+uTime*0.12)+0.8*sin(q.y*0.11-uTime*0.42);}',
  pool:'vec2 pathOf(vec3 w){return w.xz;}\nfloat shore(vec2 q){return 6.0;}',
  open:'vec2 pathOf(vec3 w){return w.xz;}\nfloat shore(vec2 q){return 60.0;}'
};
L.water=function(kind,id){
  var w=B.of(id).water,U={uDeep:{value:B.vec(T,w.deep)},uShal:{value:B.vec(T,w.mid)},uFoam:{value:B.vec(T,w.foam)},uShine:{value:B.vec(T,w.shine)}};
  for(var k in L.skyU)U[k]=L.skyU[k];
  return new T.ShaderMaterial({fog:false,uniforms:U,
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:['varying vec3 vW;uniform vec3 uDeep,uShal,uFoam,uShine;',L.skyGLSL,LIB,SHORE[kind],
    /* rounded dashes lying across the view, each row drifting at its own pace */
    'float dash(vec2 q,vec2 cell,float fill,float t,float ay,float ax){float row=floor(q.y/cell.y);float r=h1(vec2(row,2.7));float x=q.x/cell.x+r*9.0+t*(0.35+0.5*r)*(r>0.5?1.0:-1.0);float id=floor(x);float on=step(h1(vec2(id,row)),fill);',
    ' float ln2=0.22+0.24*h1(vec2(id+5.0,row));vec2 p=vec2((abs(fract(x)-0.5)-ln2)*cell.x,(fract(q.y/cell.y)-0.5)*cell.y);float r2=cell.y*0.17;float d=length(vec2(max(p.x,0.0),p.y))-r2;float a=max(ay,ax*step(0.0,p.x));',
    ' return on*(1.0-smoothstep(-a,a,d))*clamp(r2*2.0/a,0.0,1.0);}',
    'void main(){vec3 V=vW-cameraPosition;float dist=length(V);V/=dist;vec2 q=pathOf(vW);float s=shore(q);float px=dist/max(-V.y,0.03)*0.0022;float pw=dist*0.0016;',
    ' vec3 c=mix(uShal,uDeep,smoothstep(1.0,30.0,s));c=mix(c,uShal,0.35*smoothstep(0.35,0.75,vn(q*0.045+uTime*0.03)));',
    /* the sky lies on the water where it is seen at a flat angle */
    ' vec3 sk=toonSky(normalize(vec3(V.x,abs(V.y)*1.4+0.05,V.z)));float fr=pow(1.0-clamp(-V.y,0.0,1.0),5.0);c=mix(c,sk,0.62*fr);',
    ' float dk=dash(q,vec2(5.2,1.3),0.42,uTime*0.10,px,pw)*(1.0-smoothstep(26.0,70.0,dist));dk=max(dk,dash(q+31.0,vec2(17.0,4.6),0.46,uTime*0.05,px,pw)*smoothstep(18.0,60.0,dist)*(1.0-smoothstep(150.0,330.0,dist)));',
    ' dk=max(dk,dash(q+77.0,vec2(60.0,19.0),0.46,uTime*0.02,px,pw)*smoothstep(110.0,260.0,dist)*(1.0-smoothstep(420.0,900.0,dist)));',
    ' c=mix(c,mix(uShal,uFoam,0.55),dk*0.62);',
    /* sun lane */
    ' float lane=smoothstep(0.90,0.985,dot(normalize(V.xz+1e-4),uToSun))*(1.0-uNight);if(lane>0.0){float gl=dash(q+13.0,vec2(4.0,1.7),0.62,uTime*0.16,px,pw);gl=max(gl,dash(q+53.0,vec2(14.0,6.5),0.70,uTime*0.08,px,pw)*smoothstep(25.0,70.0,dist));c=mix(c,uShine,lane*(0.16+0.75*gl));}',
    kind==='pool'||kind==='open'?'':
    ' float ft=uTime*0.55;float wob=0.22*sin(q.y*1.3+ft)+0.18*sin(q.y*0.53-ft*0.7);float e1=1.0-smoothstep(0.55-px*0.5,0.62+px*0.5,s+wob);float br=fract(uTime*0.07+0.10*sin(q.y*0.05));float e2=ln(s-1.3-br*3.4+wob*1.4,0.16*(1.0-br)+0.03,max(pw,0.02))*(1.0-br);c=mix(c,uFoam,max(e1,e2*0.85)*0.92*step(-1.5,s));',
    ' c=mix(c,vec3(0.10,0.12,0.30)+c*0.28,uNight*0.80);',
    ' float hd=dist*uHaze;c=mix(c,toonHaze(uLow,uWarm,uToSun,V.xz),(1.0-exp(-hd*hd))*0.96);gl_FragColor=vec4(c,1.0);}'].join('\n')});
};
L.river.material=L.water('river','sabarmati');
L.river.geometry=new T.PlaneGeometry(1400,L.TRACK+1500);L.river.position.x=685;L.river.position.z=-L.TRACK/2-200;L.river.updateMatrix(); /* one side to the horizon */
var KIND={kankaria:'lake',atal:'lake',nagoa:'bay',devka:'sea',unity:'open'};
Object.keys(L.groups).forEach(function(id){var ws=[];L.groups[id].traverse(function(o){if(o.name==='water')ws.push(o);});
  ws.forEach(function(o){var flat=o.geometry.type==='CircleGeometry'&&o.geometry.parameters.radius<20;o.material=L.water(flat?'pool':KIND[id],id);o.receiveShadow=false;});});

/* ---- layers the painted ground replaces ---- */
function drop(o){if(o.parent)o.parent.remove(o);var i=L.sabarmatiRoots.indexOf(o);if(i>=0)L.sabarmatiRoots.splice(i,1);if(o.isInstancedMesh)o.dispose();if(o.geometry)o.geometry.dispose();}
B.drop=drop;
L.sabarmatiRoots.slice().forEach(function(o){
  var g=o.geometry&&o.geometry.parameters;if(!g)return;
  if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.material.blending===T.AdditiveBlending&&o.position.y<-1.4)return drop(o); /* old light streaks */
  if(!o.isInstancedMesh)return;
  if(g.width===12.6&&g.height===.03||g.width===.18&&g.depth===6)return drop(o); /* joints and dashes are in the pattern */
  if(o.material.isMeshBasicMaterial&&g.width===1&&g.height===1)drop(o);         /* baked shade strips */
  if(g.width===4.6&&g.height===.56)drop(o);                                       /* raised lane band */
});
Object.keys(L.groups).forEach(function(id){var gone=[];L.groups[id].traverse(function(o){
  var g=o.geometry&&o.geometry.parameters;if(!g)return;
  if(o.isInstancedMesh&&(g.width===12.6&&g.height===.03||/Medal$|Band$/.test(Object.keys(PA).filter(function(k){return PA[k]===o.material;})[0]||'')))gone.push(o);
  if(o.isMesh&&o.material.isMeshBasicMaterial&&o.material.blending===T.AdditiveBlending&&(g.width===150||g.width===58))gone.push(o); /* fake glints */
});gone.forEach(drop);});

/* ---- beaches: one smooth sheet from the path down under the water ---- */
function beach(pos,sign,lats,yOf,skin,parent,d0,d1,step){
  var A=[],N=[],I=[],n=lats.length,seg=Math.round((d1-d0)/step);
  for(var i=0;i<=seg;i++)for(var j=0;j<n;j++){var d=d0+i*step,p=pos(d,lats[j]*sign,yOf(lats[j]));A.push(p.x,p.y,p.z);N.push(0,1,0);
    if(i&&j){var a=(i-1)*n+j-1,b=a+1,e=i*n+j-1,q=e+1;if(sign>0)I.push(a,b,e,b,q,e);else I.push(a,e,b,b,e,q);}}
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(A,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);
  var m=new T.Mesh(g,skin);m.receiveShadow=true;m.matrixAutoUpdate=false;m.frustumCulled=false;parent.add(m);return m;
}
function sandSkin(id,edge,a,b,wet){
  return L.skin(new B.Toon({color:0xffffff,exact:true,side:T.DoubleSide}),{path:OF[id],key:'sand-'+id,glsl:[
    'float la=abs(vP.x);vec3 col='+hex(a)+';float n=vn(vec2(vP.z*0.05,la*0.22));float w=clamp(px*0.4,0.02,0.4);col=mix(col,'+hex(b)+',smoothstep(0.56-w,0.56+w,n));',
    'float rp=ln((fract(la*0.42+0.35*sin(vP.z*0.16)+0.1*sin(vP.z*0.7))-0.5)/0.42,0.10,px)*step(0.42,vn(vec2(vP.z*0.11,la*0.3+4.0)));col=mix(col,'+hex(b)+',rp*0.8);', /* wind ripples */
    'float sw='+f(edge)+'-2.0-1.1*sin(uT*0.42+0.8*sin(vP.z*0.021))+0.5*sin(vP.z*0.19+uT*0.13);col=mix(col,'+hex(wet)+',smoothstep('+f(edge-6.4)+','+f(edge-6.4)+'+0.25+px,la+0.6*sin(vP.z*0.11)));',
    'float fo=ln(la-sw,0.20,px)+0.55*smoothstep(sw,sw+0.05+px,la);col=mix(col,'+hex(0xffffff)+',clamp(fo,0.0,1.0)*0.9);diffuseColor.rgb*=col;'].join('\n')});
}
(function(){
  var G=L.groups.nagoa,gone=[];
  G.children.forEach(function(o){var g=o.geometry&&o.geometry.parameters;if(!o.isInstancedMesh||!g||o.geometry.type!=='BoxGeometry')return;
    if(g.depth===10.6&&(g.width===22||g.width===7)||o.material.isMeshBasicMaterial&&g.height===.05)gone.push(o);});
  if(gone.length<4)throw new Error('Nagoa beach layout changed');
  gone.forEach(drop);
  function pos(d,lat,y){var th=-1.744186+d/430,r=430-lat;return {x:-r*Math.sin(th),y:y,z:r*Math.cos(th)};}
  beach(pos,1,[5.6,9,14,18,22,26,29,32,34,36,40,46],function(l){return -.5-.0024*Math.pow(Math.max(l-14,0),2);},sandSkin('nagoa',34.6,0xfde7b4,0xf6d490,0xe2b877),G,-120,1620,10);
  /* Devka's volcanic beach stays dark, warm instead of black */
  var D=L.groups.devka;gone=[];
  D.children.forEach(function(o){var g=o.geometry&&o.geometry.parameters;if(o.isMesh&&!o.isInstancedMesh&&o.geometry.type==='PlaneGeometry'&&g.width===58)gone.push(o);
    if(o.isMesh&&o.material.isMeshBasicMaterial&&g&&g.height===2050&&g.width<8)o.visible=false;}); /* foam is in the sand and water now */
  gone.forEach(drop);
  function dpos(d,lat,y){return {x:Math.sin(d*.0035)*13+Math.sin(d*.0016+.8)*7+lat,y:y,z:-d};}
  beach(dpos,-1,[6.6,10,16,22,28,34,40,44,47,50,56,66],function(l){return -.50-(l>34?.0062*Math.pow(l-34,2):0);},sandSkin('devka',46.6,0xa98a78,0x957767,0x6d5a5a),D,-260,1780,10);
  D.traverse(function(o){if(o.name==='water'&&o.geometry.type==='PlaneGeometry'){o.position.x=-440;o.updateMatrix();}});
})();
var shown='';
return {update:function(dt,t){
  uT.value=t;var id=L.level();
  if(id!==shown){shown=id;var P=B.of(id);LA.value.set(P.lawn);LB.value.set(P.lawn2);B.recolor(M.rail,P.metal);B.recolor(M.lampPole,P.metal);B.recolor(M.trunk,P.trunk);}
}};
});
