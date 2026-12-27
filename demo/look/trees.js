/* BOOZ look: trees. Replaces the Riverfront's sphere trees with branching
   neem, peepal, gulmohar and palm trees, planted on the same spots.

   Asset: img/tree_atlas.webp, baked by tools/bake-tree-atlas.py from
   Poly Haven scans (https://polyhaven.com), all CC0 1.0 / public domain:
     shrub_02        leaflets  -> neem spray, palm frond
     shrub_01        leaves    -> peepal spray
     jacaranda_tree  fronds    -> gulmohar spray; branch bark -> tree bark
     tree_small_02   branch bark -> palm bark
   Geometry is procedural and seeded; no third-party mesh is used.

   Cost: one material, one texture, 3 instanced draws per 150 m chunk.
   Near trees <=1500 tris, far trees <=350; LOD is chosen per chunk. */
BoozLook.add('trees',function(L){
'use strict';
var T=L.THREE,CHUNK=150,S=1024;
function V(x,y,z){return new T.Vector3(x,y,z);}
function rng(a){return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^a>>>15,1|a);
  t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* ---------- species: metres at instance scale 1 ---------- */
var CELL={neem:[0,0],peepal:[512,0],gulmohar:[0,512]};
var SPEC={
  neem:    {cell:'neem',seed:11,trunk:2.7,r:.23,lean:.35,cy:5.7,rx:3.3,ry:2.6,limbs:7,subs:4,cards:12,size:1.5,up:.35},
  peepal:  {cell:'peepal',seed:29,trunk:2.3,r:.34,lean:.25,cy:5.5,rx:3.7,ry:2.9,limbs:7,subs:4,cards:10.5,size:1.55,up:.2},
  gulmohar:{cell:'gulmohar',seed:47,trunk:2.5,r:.24,lean:.5,cy:5.3,rx:4.4,ry:1.6,limbs:7,subs:4,cards:12,size:1.7,up:.5},
  young:   {cell:'neem',seed:83,trunk:2.0,r:.075,lean:.14,cy:3.5,rx:1.75,ry:1.35,limbs:6,subs:4,cards:8,size:.9,up:.4}
};

/* ---------- geometry writer ---------- */
function Writer(){this.p=[];this.n=[];this.t=[];this.c=[];this.l=[];this.i=[];}
Writer.prototype.vert=function(p,n,u,v,k,leaf){
  this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.t.push(u/S,1-v/S);
  k=Math.max(0,Math.min(1,k));this.c.push(k*255,k*255,k*255,255);this.l.push(leaf*255);
  return this.p.length/3-1;
};
Writer.prototype.done=function(){
  var g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.t,2));
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(this.c),4,true));
  g.setAttribute('aLeaf',new T.BufferAttribute(new Uint8Array(this.l),1,true));
  g.setIndex(this.i);g.computeBoundingSphere();g.boundingSphere.radius+=.3;
  return g;
};
/* tapered tube along a curve; bark is mirrored round and along, so no seam */
Writer.prototype.tube=function(b,sides,segs,barkX,shadeOf){
  var prev=-1,side=V(1,0,0),tan=V(),bin=V(),p=V(),q=V(),n=V();
  for(var s=0;s<=segs;s++){
    var t=s/segs;b.at(t,p);b.at(Math.min(1,t+.02),q);b.at(Math.max(0,t-.02),tan);
    tan.subVectors(q,tan).normalize();
    side.addScaledVector(tan,-side.dot(tan));if(side.lengthSq()<1e-4)side.set(0,0,1);side.normalize();
    bin.crossVectors(tan,side);
    var r=b.r0+(b.r1-b.r0)*t;if(b.flare&&s===0)r*=b.flare;
    var row=this.p.length/3;
    for(var k=0;k<=sides;k++){
      var a=k/sides*Math.PI*2;n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(bin,Math.sin(a));
      q.copy(p).addScaledVector(n,r);
      this.vert(q,n,barkX+10+236*Math.abs(2*k/sides-1),778+236*(s%2),shadeOf(q),0);
      if(s&&k){var x=row+k,y=prev+k;this.i.push(y-1,y,x-1,y,x,x-1);}
    }
    prev=row;
  }
};
function curve(a,b,c,r0,r1){ /* quadratic bezier */
  return {r0:r0,r1:r1,at:function(t,o){var u=1-t;
    return o.set(u*u*a.x+2*u*t*b.x+t*t*c.x,u*u*a.y+2*u*t*b.y+t*t*c.y,u*u*a.z+2*u*t*b.z+t*t*c.z);}};
}

/* ---------- broadleaf skeleton: trunk > limbs > boughs > leaf sprays ---------- */
function skeleton(o){
  var R=rng(o.seed),j=function(a){return(R()-.5)*2*a;};
  var top=V(j(o.lean),o.trunk,j(o.lean)),c=V(top.x*1.2,o.cy,top.z*1.2);
  var trunk=curve(V(0,-.15,0),V(-top.x*.7,o.trunk*.5,-top.z*.7),top,o.r,o.r*.72);trunk.flare=1.45;
  var limbs=[],boughs=[],cards=[],clumps=[];
  for(var i=0;i<o.limbs;i++){
    var lead=i===0,az=(i+j(.32))/(o.limbs-1)*Math.PI*2,out=lead?.15:.5+R()*.25;
    var e=V(c.x+Math.cos(az)*o.rx*out,c.y+(lead?.55:j(.42))*o.ry,c.z+Math.sin(az)*o.rx*out);
    var s=trunk.at(lead?1:.8+R()*.2,V());
    var m=V(s.x+(e.x-s.x)*.42,s.y+(e.y-s.y)*(.55+o.up*.4),s.z+(e.z-s.z)*.42);
    var limb=curve(s,m,e,o.r*(lead?.7:.52),o.r*.15);limbs.push(limb);
    clumps.push(e);
    for(var k=0;k<o.subs;k++){
      var f=limb.at(.38+.55*(k+R()*.6)/o.subs,V()),a2=az+(k%2?1:-1)*(.35+R()*.95);
      var g=V(Math.cos(a2),.15+j(.75),Math.sin(a2)).normalize();
      /* reach for an uneven crown surface: some boughs stop short, leaving sky gaps */
      var reach=.5+R()*.62,h=V(c.x+g.x*o.rx*reach,c.y+g.y*o.ry*reach*1.1,c.z+g.z*o.rx*reach);
      h.lerp(e,.18);
      boughs.push(curve(f,V((f.x+h.x)/2,(f.y+h.y)/2+o.ry*.12,(f.z+h.z)/2),h,o.r*.17,o.r*.05));
      clumps.push(h);
    }
  }
  clumps.forEach(function(q,qi){
    var n=Math.round(o.cards*(.55+R()*.9)),kTone=.9+R()*.1;
    for(var i=0;i<n;i++){
      var d=V(q.x-c.x,(q.y-c.y)*1.3,q.z-c.z).multiplyScalar(.45/o.rx);
      d.x+=j(1);d.y+=j(.8)+.18;d.z+=j(1);d.normalize();
      var b=V(q.x+j(.2)*o.size,q.y+j(.18)*o.size,q.z+j(.2)*o.size);
      cards.push({b:b,d:d,s:o.size*(.72+R()*.45),roll:R()*Math.PI,q:q,flip:R()<.5,k:kTone*(.9+R()*.1)});
    }
  });
  return {o:o,c:c,trunk:trunk,limbs:limbs,boughs:boughs,cards:cards};
}
function broadleaf(sk,far){
  var w=new Writer(),o=sk.o,c=sk.c,cell=CELL[o.cell];
  /* crown shade: dark heart and underside, open light at the rim */
  function crown(p){
    var x=(p.x-c.x)/o.rx,y=(p.y-c.y)/o.ry,z=(p.z-c.z)/o.rx,r=Math.min(1.15,Math.sqrt(x*x+y*y+z*z));
    return .30+.52*r*r/1.32+.18*Math.max(0,Math.min(1,y*.5+.5));
  }
  function wood(p){return p.y<c.y-o.ry*.7?.92:.55;}
  w.tube(sk.trunk,far?5:8,far?2:5,512,wood);
  sk.limbs.forEach(function(b){w.tube(b,far?3:5,far?2:4,512,wood);});
  if(!far)sk.boughs.forEach(function(b){w.tube(b,3,2,512,wood);});
  var step=far?3.4:1,grow=far?1.62:1,X=V(),N=V(),P=V(),A=V(),pick=0;
  sk.cards.forEach(function(d,i){
    if(far){if(i<pick)return;pick+=step;}
    var s=d.s*grow;
    A.set(Math.cos(d.roll*2),.2,Math.sin(d.roll*2));X.crossVectors(d.d,A).normalize();
    var id=[];
    for(var v=0;v<2;v++)for(var u=0;u<2;u++){
      P.copy(d.b).addScaledVector(d.d,s*(v?.92:-.06)).addScaledVector(X,(u-.5)*s);
      N.set((P.x-c.x)/o.rx,(P.y-c.y)/o.ry+.15,(P.z-c.z)/o.rx).normalize();
      A.subVectors(P,d.q).normalize();N.multiplyScalar(.75).addScaledVector(A,.6).normalize();
      id.push(w.vert(P,N,cell[0]+((u===1)!==d.flip?504:8),cell[1]+(v?8:510),crown(P)*d.k,1));
    }
    w.i.push(id[0],id[1],id[2],id[1],id[3],id[2]);
  });
  return w.done();
}

/* ---------- date-palm style: ringed trunk, arching folded fronds ---------- */
function palm(far){
  var R=rng(61),w=new Writer(),H=6.2,top=V(.45,H,.2);
  var t=curve(V(0,-.15,0),V(-.1,H*.55,0),top,.21,.15);t.flare=1.5;
  w.tube(t,far?5:8,far?3:9,768,function(p){return p.y>H-.7?.6:.95;});
  var count=far?17:30,segs=far?3:5,d=V(),up=V(0,1,0),X=V(),N=V(),P=V(),q=V();
  for(var i=0;i<count;i++){
    var ring=i/count,az=i*2.39996+(R()-.5)*.4,el=1.25-ring*1.75+(R()-.5)*.2,len=2.5+R()*.7,wd=(far?1.25:1.05)*(.85+R()*.3);
    q.set(top.x,top.y+.1-ring*.3,top.z);var prev=-1;
    for(var s=0;s<=segs;s++){
      var u=s/segs,a=el-u*u*1.15-u*.25; /* droops towards the tip */
      d.set(Math.cos(az)*Math.cos(a),Math.sin(a),Math.sin(az)*Math.cos(a));
      if(s)q.addScaledVector(d,len/segs);
      X.crossVectors(d,up).normalize();N.crossVectors(X,d).normalize();
      var row=w.p.length/3;
      for(var e=-1;e<=1;e++){
        P.copy(q).addScaledVector(X,e*wd*.5).addScaledVector(N,-Math.abs(e)*wd*.2);
        var n=V(P.x-top.x,(P.y-top.y)*.8+.7,P.z-top.z).normalize();
        w.vert(P,n,518+498*u,640+e*108,(.42+.5*u)*(1-ring*.32)+.06,1);
      }
      if(s)for(var k=0;k<2;k++)w.i.push(prev+k,prev+k+1,row+k,prev+k+1,row+k+1,row+k);
      prev=row;
    }
  }
  return w.done();
}
var GEO={palm:[palm(false),palm(true)]};
Object.keys(SPEC).forEach(function(k){var s=skeleton(SPEC[k]);GEO[k]=[broadleaf(s,false),broadleaf(s,true)];});

/* ---------- one shared material ---------- */
var map=L.tex('tree_atlas.webp',true);
map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=Math.min(4,L.MAX_ANISO);
var U={uTime:{value:0},uSun:{value:L.SUN_DIR},uSunCol:{value:new T.Color(1,.72,.47)}};
var mat=new T.MeshStandardMaterial({map:map,vertexColors:true,alphaTest:.5,alphaToCoverage:true,
  side:T.DoubleSide,roughness:.92,metalness:0,envMapIntensity:.55});
mat.onBeforeCompile=function(sh){
  sh.uniforms.uTime=U.uTime;sh.uniforms.uSun=U.uSun;sh.uniforms.uSunCol=U.uSunCol;
  sh.vertexShader=sh.vertexShader
    .replace('#include <common>','#include <common>\nattribute float aLeaf;varying float vLeaf;uniform float uTime;')
    .replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'vLeaf=aLeaf;',
      '#ifdef USE_INSTANCING',
      'float ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21;',
      'float hw=position.y*position.y*.0011;', /* trunk foot stays put */
      'transformed.x+=hw*(sin(uTime*.9+ph)+.4*sin(uTime*1.7+ph*2.3));',
      'transformed.z+=hw*.7*sin(uTime*.75+ph*1.6);',
      'transformed.y+=aLeaf*.014*sin(uTime*2.1+ph+position.x*2.3+position.z*1.9);',
      '#endif'].join('\n'));
  sh.fragmentShader=sh.fragmentShader
    .replace('#include <common>','#include <common>\nvarying float vLeaf;uniform vec3 uSun;uniform vec3 uSunCol;')
    /* lower mips average alpha away: lift it so far crowns keep their coverage */
    .replace('#include <alphatest_fragment>',[
      'vec2 mx=dFdx(vMapUv)*1024.,my=dFdy(vMapUv)*1024.;',
      'diffuseColor.a*=1.+.22*clamp(.5*log2(max(dot(mx,mx),dot(my,my))),0.,5.);',
      '#include <alphatest_fragment>'].join('\n'))
    /* cards borrow the crown's rounded normals: never flip them per face */
    .replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;')
    /* waxy cuticle glare off the low sun turns a rough card beige: keep a trace of it */
    .replace('#include <lights_physical_fragment>',[
      '#include <lights_physical_fragment>',
      'material.specularColorBlended*=1.-.75*vLeaf;material.specularF90=1.-.9*vLeaf;',
      'material.diffuseContribution*=mix(vec3(1.),vec3(.70,.63,.44),vLeaf);'].join('\n'))
    .replace('#include <emissivemap_fragment>',[
      '#include <emissivemap_fragment>',
      'vec3 sv=normalize((viewMatrix*vec4(uSun,0.)).xyz);',
      'float toward=pow(clamp(dot(-normalize(vViewPosition),sv),0.,1.),3.);',
      'float thru=clamp(.55-.45*dot(normal,sv),0.,1.);',
      'float open=vColor.r*vColor.r;', /* the dark heart of the crown passes no light */
      'totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*vec3(1.05,1.12,.24)*(vLeaf*open*(.20*thru+.55*toward));'
    ].join('\n'));
};

/* ---------- take the old trees out, keep their planting spots ---------- */
var CANOPY=[1.55,1.9,1.05],KIND={'2.4':'prom','3.1':'upper','1.6':'ghat','3.2':'east'};
var spots=[],gone=[];
L.sabarmatiRoots.forEach(function(o){
  if(!o.isInstancedMesh)return;
  var g=o.geometry,p=g.parameters||{};
  if(g.type==='CylinderGeometry'&&o.material===L.MAT.trunk&&KIND[p.height]){
    var kind=KIND[p.height];gone.push(o);
    L.instances(o).forEach(function(m){
      var e=m.elements,sy=Math.hypot(e[4],e[5],e[6]);
      spots.push({kind:kind,x:e[12],y:e[13]-p.height*sy/2,z:e[14]});
    });
  }else if(g.type==='SphereGeometry'&&CANOPY.indexOf(p.radius)>=0&&o.count>4)gone.push(o);
});
if(!spots.length)throw new Error('no tree positions found');
gone.forEach(function(o){
  L.sabarmatiRoots.splice(L.sabarmatiRoots.indexOf(o),1);
  if(o.parent)o.parent.remove(o);o.geometry.dispose();o.dispose();
});

/* ---------- planting ---------- */
var PALETTE=[['neem','gulmohar'],['peepal','palm'],['gulmohar','neem'],['neem','palm'],['peepal','gulmohar']];
var root=new T.Group();root.name='look-trees';root.matrixAutoUpdate=false;
var R=rng(20240),chunks={},list=[],dummy=new T.Object3D(),col=new T.Color();
spots.forEach(function(s){
  var d=-s.z,east=s.kind==='east',low=s.kind==='prom'||s.kind==='ghat',len=east?900:low?2*CHUNK:CHUNK,id=Math.floor((d+40)/len);
  var key=(east?'e':low?'y':'u')+id,c=chunks[key];
  if(!c){c=chunks[key]={a:id*len-40,b:id*len-40+len,east:east,sets:{},near:[],far:[],lod:-1};list.push(c);}
  var pal=PALETTE[((id%5)+5)%5],lat=s.x-L.trackPos(d,0,0).x,kind,sc,x=s.x,y=s.y;
  if(s.kind==='prom'){kind='young';sc=.95+R()*.16;y=0;}
  else if(s.kind==='ghat'){kind='young';sc=.66+R()*.12;x+=2.05;} /* out of the wall, into the open planter */
  else if(east){kind=id%2?'gulmohar':'neem';sc=.9+R()*.5;}
  else{
    y=5.28;
    var bed=((d-30)%90+90)%90;
    if(lat<-12.6&&lat>-16.4&&(bed<9.5||bed>80.5)){x+=-16.8-lat;lat=-16.8;} /* step out of the flower bed */
    var front=lat>-14.5;
    kind=pal[front?(R()<.75?1:0):(R()<.7?0:1)];
    sc=front?.82+R()*.16:.95+R()*.3;
    if(kind==='palm')sc*=1.12;
  }
  dummy.position.set(x,y,s.z);dummy.rotation.set((R()-.5)*.05,R()*Math.PI*2,(R()-.5)*.05);
  dummy.scale.set(sc*(.94+R()*.12),sc*(.94+R()*.14),sc*(.94+R()*.12));dummy.updateMatrix();
  /* dusty olive to fresh green */
  var h=R(),v=.86+R()*.24;
  col.setRGB(v*(.92+h*.2),v*(.95+h*.06),v*(.95-h*.2));
  (c.sets[kind]=c.sets[kind]||[]).push({m:dummy.matrix.clone(),c:col.clone()});
});
list.forEach(function(c){
  Object.keys(c.sets).forEach(function(kind){
    for(var lod=c.east?1:0;lod<2;lod++){
      var im=new T.InstancedMesh(GEO[kind][lod],mat,c.sets[kind].length);
      c.sets[kind].forEach(function(t,i){im.setMatrixAt(i,t.m);im.setColorAt(i,t.c);});
      im.castShadow=lod===0;im.receiveShadow=false;im.visible=false;
      im.matrixAutoUpdate=false;im.computeBoundingSphere();
      c[lod?'far':'near'].push(im);root.add(im);
    }
  });
  c.sets=null;
});
L.sabarmati(root);root.updateMatrixWorld(true);

function show(a,v){for(var i=0;i<a.length;i++)a[i].visible=v;}
function update(dt,t){
  U.uTime.value=t;
  U.uSunCol.value.copy(L.sunLight.color).multiplyScalar(Math.min(1.3,L.sunLight.intensity/3.5));
  if(!root.visible)return;
  var cd=-L.camera.position.z,fog=L.scene.fog,reach=fog&&fog.density?Math.min(1000,1.9/fog.density):1000;
  var nearD=L.tier()>1&&!L.SOFTWARE_GL?25:65;
  for(var i=0;i<list.length;i++){
    var c=list[i],gap=Math.max(c.a-cd,cd-c.b,0);
    /* 12 m of hysteresis so a chunk never flickers between levels */
    var lod=c.east?(gap<reach?1:2):gap<nearD+(c.lod===0?12:0)?0:gap<reach?1:2;
    if(lod===c.lod)continue;
    c.lod=lod;show(c.near,lod===0);show(c.far,lod===1);
  }
}
L.trees={GEO:GEO,mat:mat}; /* locations that load on demand plant the same species */
update(0,0);
if(/[?&]qa=1/.test(location.search))window.__trees={GEO:GEO,list:list,root:root,mat:mat,renderer:L.renderer};
return {update:update};
});
