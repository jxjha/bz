/* Nagoa Beach, Diu, at sunrise. Rebuilds the look of the horseshoe bay on
   the game's own layout: clear shallows over real depth, swash on wet sand,
   branching Hoka palms, bougainvillea, thatched shacks, rounded camels.
   Nothing the rider can touch moves, so colliders stay true.
   Cost: about 24 draw calls and 85k triangles for the whole bay, replacing
   more draws than it adds; reflections are analytic (no second render).
   Scans: damp_beach_sand, thatch_roof_angled, palm_tree_bark,
   white_plaster_02 (Poly Haven, CC0). Leaf atlas and camels: own work. */
BoozLook.add('nagoa',function(L){
'use strict';
var T=L.THREE,G=L.nagoaGroup,TAU=Math.PI*2,R0=430,built=false,uT={value:0};
if(!G||!L.scan||!L.skyGLSL)throw new Error('nagoa needs light and surfaces');
function pos(d,lat,y){var th=-1.744186+d/R0,r=R0-lat;return new T.Vector3(-r*Math.sin(th),y||0,r*Math.cos(th));}
function yaw(d){return Math.PI/2+1.744186-d/R0;}
var seed=77;function rnd(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}
var o=new T.Object3D(),c=new T.Color();
function put(m){m.matrixAutoUpdate=false;m.updateMatrix();G.add(m);return m;}
function inst(g,mat,ms,shadow,cols){
  var im=new T.InstancedMesh(g,mat,ms.length);ms.forEach(function(m,i){im.setMatrixAt(i,m);if(cols)im.setColorAt(i,c.set(cols[i]));});
  im.computeBoundingSphere();im.castShadow=!!shadow;im.receiveShadow=true;return put(im);}
function mat4(p,ry,sx,sy,sz){o.position.copy(p);o.rotation.set(0,ry||0,0);o.scale.set(sx||1,sy||sx||1,sz||sx||1);o.updateMatrix();return o.matrix.clone();}

/* beach profile, shared by the mesh, the wet sand and the sea floor */
function sandY(l){return -.5-.0024*Math.pow(Math.max(l-14,0),2);}
var SHORE='float swashEdge(float d,float t){return 34.6-2.6*(0.5+0.5*sin(t*0.55+sin(d*0.021)*2.4))-0.55*sin(d*0.19+t*0.13)-0.3*sin(d*0.53);}\n';

function build(){
  /* ---- clear away the greybox pieces this module replaces ---- */
  var gone=[],hokas=[],coco=[],beds=[],hedge=[],umb=[],shacks=[],resorts=[],rocks=null,camels=[],horse=null;
  G.children.slice().forEach(function(m){
    var g=m.geometry&&m.geometry.parameters,ty=m.geometry&&m.geometry.type;
    if(m.isInstancedMesh&&g){
      if(ty==='BoxGeometry'&&g.depth===10.6&&(g.width===22||g.width===7)||(m.material.isMeshBasicMaterial&&ty==='BoxGeometry'))gone.push(m);
      else if(ty==='CylinderGeometry'&&g.height===5.6){coco=L.instances(m);gone.push(m);}
      else if(ty==='SphereGeometry'&&g.radius===1.7)gone.push(m);
      else if(ty==='BoxGeometry'&&g.width===3.4&&g.depth===9.8){beds=beds.concat(L.instances(m));gone.push(m);}
      else if(ty==='BoxGeometry'&&g.width===1.1&&g.depth===10.4){hedge.push(m);}
      else if(ty==='ConeGeometry'&&g.radius===1.85)umb.push(m);
      else if(ty==='DodecahedronGeometry')rocks=m;
      else if(ty==='BoxGeometry'&&g.width===.55&&g.height===.78)m.material=new T.MeshStandardMaterial({color:0xcdbfa8,roughness:.9});
      else if(ty==='BoxGeometry'&&g.width===.22)m.material=new T.MeshStandardMaterial({color:0x5f9a9c,roughness:.8});
      else if(ty==='BoxGeometry'&&g.width===12.6){m.geometry=new T.BoxGeometry(12.6,.012,.035);m.material=new T.MeshStandardMaterial({color:0x5a4c3c,roughness:1});}
    }else if(m.isMesh&&ty==='PlaneGeometry'&&g.width===2600)gone.push(m);
    else if(m.isMesh&&ty==='BoxGeometry'&&g.width===17&&g.depth===34)resorts.push(m);
    else if(m.isMesh&&ty==='BoxGeometry'&&g.width===19&&g.depth===36)gone.push(m);
    else if(m.isGroup){
      var k=m.children,cone=k.some(function(q){return q.geometry&&q.geometry.type==='ConeGeometry'&&q.geometry.parameters.radialSegments===9;});
      if(cone){hokas.push(m.position.clone());gone.push(m);}
      else if(k[0]&&k[0].geometry&&k[0].geometry.parameters.height===2.7&&k[0].geometry.parameters.depth===3.2)shacks.push(m);
      else if(k[0]&&k[0].geometry&&k[0].geometry.parameters.width===.95&&k[0].geometry.parameters.height===1.05)camels.push(m);
      else if(k[0]&&k[0].geometry&&k[0].geometry.parameters.width===.72&&k[0].geometry.parameters.depth===1.8)horse=m;
    }
  });
  if(gone.length<10||!hokas.length)throw new Error('Nagoa layout changed');
  gone.forEach(function(m){G.remove(m);});

  /* ---- beach: one smooth crescent from the path down under the water ---- */
  var lats=[5.6,9,14,18,22,25,27.5,30,32,34,36,39,44,54,70],A=[],N=[],I=[],n=lats.length,seg=175;
  for(var i=0;i<=seg;i++)for(var j=0;j<n;j++){
    var d=-120+i*1740/seg,l=lats[j],dune=l>8&&l<28?.05*Math.sin(d*.31+l*.9)*Math.sin(l*.7):0,p=pos(d,l,sandY(l)+dune);
    A.push(p.x,p.y,p.z);var s=.0048*Math.max(l-14,0),q=1/Math.sqrt(1+s*s),r=Math.hypot(p.x,p.z);
    N.push(-p.x/r*s*q,q,-p.z/r*s*q);
    if(i&&j){var a=(i-1)*n+j-1,b=a+1,e=i*n+j-1,f=e+1;I.push(a,b,e,b,f,e);}}
  var sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(A,3));sg.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  sg.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(A.length/3*2),2));sg.setIndex(I);
  var sm=L.scan(new T.MeshStandardMaterial(),{file:'sand',size:3.4,tint:0xffffff,mean:.115,macro:.55,normal:1.3,env:.9,key:'nsand',arc:true,uniforms:{uT:uT},
    head:'uniform float uT;\n'+SHORE,
    extra:['float ed=swashEdge(vPath.z,uT);float lt=vPath.x;',
      'float damp=smoothstep(28.0,33.5,lt+sin(vPath.z*0.11)*0.8);',        /* sand the last waves reached */
      'float film=smoothstep(ed-0.05,ed+0.5,lt);',
      'diffuseColor.rgb*=mix(vec3(3.55,3.75,4.25),vec3(1.70,1.72,1.85),damp);',
      /* raked footprints and drift lines */
      'float tr=texture2D(map,vPath.xz*vec2(0.021,0.013)).g/0.12;diffuseColor.rgb*=mix(1.0,clamp(tr,0.7,1.25),0.6*(1.0-damp));',
      'float wr=smoothstep(0.35,0.0,abs(lt-27.6-sin(vPath.z*0.043)*0.9-sin(vPath.z*0.31)*0.2))*step(0.45,fract(sin(floor(vPath.z*2.3)*12.9)*43758.5));diffuseColor.rgb*=1.0-0.35*wr;',
      'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.62,0.86,0.84)+vec3(0.0,0.035,0.035),film);',
      'float lace=smoothstep(0.42,0.0,abs(lt-ed-0.12+0.15*sin(vPath.z*2.1)))*0.9+film*0.30*smoothstep(0.75,1.1,texture2D(map,vPath.xz*0.23+uT*0.01).g/0.12+0.12*sin(vPath.z*0.9+lt*2.0));',
      'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.82,0.84,0.82),clamp(lace,0.0,0.85));'].join('\n'),
    gloss:'roughnessFactor=mix(roughnessFactor,mix(0.34,0.07,film),damp);'});
  var sand=put(new T.Mesh(sg,sm));sand.receiveShadow=true;sand.frustumCulled=false;

  /* ---- sea ---- */
  var U={uT:uT,uN:{value:L.tex('water_n.webp')},uSunDir:{value:L.SUN_DIR},uDensity:{value:.00125}};
  for(var k in L.skyU)if(!U[k])U[k]=L.skyU[k];
  var sea=new T.Mesh(new T.RingGeometry(1,2300,96,24).rotateX(-Math.PI/2),new T.ShaderMaterial({fog:false,uniforms:U,
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:['varying vec3 vW;uniform float uT,uDensity;uniform sampler2D uN;uniform vec3 uSunDir;',L.skyGLSL,SHORE,
    'void main(){vec3 V=vW-cameraPosition;float dist=length(V);V/=dist;float t=uT;vec2 p=vW.xz;float r=length(p);',
    ' float lat=430.0-r;float ang=atan(-p.x,p.y);float d=(ang+1.744186)*430.0;',
    /* open water beyond the two headlands */
    ' float open=smoothstep(1.86,2.25,abs(ang));lat=mix(lat,90.0,open);',
    ' float dep=max(0.0,0.0024*(lat-14.0)*(lat-14.0)-1.05);dep=clamp(dep,0.0,max(0.0,1.2+(lat-34.0)*0.055));',
    ' vec2 s=(texture2D(uN,p*0.027+vec2(t*0.008,t*0.012)).xy-0.5)*0.6+(texture2D(uN,p.yx*0.079+vec2(-t*0.019,t*0.013)).xy-0.5)*0.55',
    '  +(texture2D(uN,p*0.31+vec2(t*0.045,-t*0.031)).xy-0.5)*0.5*exp(-dist*0.02);',
    /* low swell lines rolling in, breaking on the last metres */
    ' float nz=texture2D(uN,vec2(d*0.0051,t*0.004)).b;float ph=lat*0.50+t*0.75+nz*5.0+sin(d*0.017)*1.4;',
    ' float near=smoothstep(66.0,38.0,lat);float w=sin(ph);vec2 rad=p/max(r,1.0);',
    ' float amp=mix(0.10,0.055,smoothstep(40.0,420.0,dist));',
    ' vec3 N=normalize(vec3(s.x*amp*2.0,1.0,s.y*amp*2.0)+vec3(rad.x,0.0,rad.y)*cos(ph)*0.10*near);',
    ' float nv=max(dot(-V,N),0.02);float F=min(0.02+0.98*pow(1.0-nv,5.0),0.86);',
    ' vec3 Rr=reflect(V,N);Rr.y=abs(Rr.y)+0.004;vec3 sky=boozSky(normalize(Rr));',
    /* light through water: sand seen through a turquoise column */
    ' float path=dep*(1.0+0.55/max(-V.y,0.22));vec3 T0=exp(-path*vec3(0.62,0.115,0.10));',
    ' float ca=texture2D(uN,p*0.17+s*0.25+t*0.015).b*texture2D(uN,p*0.21-s*0.2-t*0.017).b;',
    ' float li=mix(1.0,0.45,uDusk)*(1.0-0.88*uNight);',
    ' vec3 bed=vec3(0.44,0.37,0.26)*(0.86+1.1*smoothstep(0.26,0.55,ca)*exp(-dep*0.5));',
    ' float weed=smoothstep(0.56,0.70,texture2D(uN,p*0.0061).b)*smoothstep(1.0,2.4,dep);bed*=1.0-0.45*weed;',
    ' vec3 body=(bed*T0+vec3(0.006,0.130,0.150)*(1.0-exp(-path*0.33)))*li;',
    ' vec3 c=mix(body,sky,F);',
    ' vec3 sd=normalize(vec3(uSunDir.x,uSunDir.y*0.60,uSunDir.z));vec3 Ng=normalize(vec3(s.x*0.36,1.0,s.y*0.36));',
    ' c+=vec3(1.0,0.76,0.50)*pow(max(dot(reflect(V,Ng),sd),0.0),mix(420.0,140.0,smoothstep(20.0,300.0,dist)))*3.4*(1.0-0.8*uDusk)*(1.0-uNight);',
    ' float tex=texture2D(uN,p*0.47+vec2(t*0.02,0.0)).b;',
    ' float crest=smoothstep(0.80,0.99,w)*smoothstep(50.0,39.0,lat)*smoothstep(0.30,0.62,tex*0.6+nz*0.5);',
    ' float trail=smoothstep(0.2,0.95,sin(ph-0.9))*smoothstep(43.0,36.0,lat)*smoothstep(0.50,0.68,tex)*0.55;',
    ' float edge=smoothstep(0.55,0.0,dep)*(0.35+0.4*smoothstep(0.42,0.60,tex));',
    ' c=mix(c,vec3(0.86,0.87,0.85)*li,clamp(crest*0.85+trail+edge,0.0,0.9)*(1.0-open));',
    ' c=mix(c,vec3(0.105,0.115,0.050)*li,1.0-smoothstep(-2.0,2.0,lat));', /* scrub inland of the bay */
    ' vec3 hz=boozHaze(uHaze,V);c=mix(c,hz,1.0-exp(-pow(dist*uDensity,2.0)));',
    ' gl_FragColor=vec4(c,1.0);','#include <tonemapping_fragment>','#include <colorspace_fragment>','}'].join('\n')}));
  sea.position.y=-1.55;sea.frustumCulled=false;sea.renderOrder=-1;put(sea);

  /* ---- boardwalk: calm pale stone with a soft terracotta lane ---- */
  L.scan(L.PATH.nagoa,{file:'pave',size:6,tint:0xffffff,mean:.13,macro:.4,normal:.45,env:.9,key:'np',arc:true,
    extra:'diffuseColor.rgb*=mix(vec3(3.15,2.98,2.70),vec3(2.45,2.22,1.92),smoothstep(3.8,6.6,abs(vPath.x)+0.5*sin(vPath.z*0.4)));'
      +'float sd=smoothstep(4.4,6.4,vPath.x+0.6*sin(vPath.z*0.23)+0.3*sin(vPath.z*1.3));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.50,0.42,0.31),sd*0.55);'}); /* sand blown in */
  L.scan(L.PATH.nagoaBand,{file:'lane',size:2.4,tint:0xffffff,mean:.09,macro:.6,normal:.7,env:.8,key:'nb',arc:true,
    extra:'diffuseColor.rgb*=vec3(4.1,2.15,1.52);float bl=abs(vPath.x);float bw=max(fwidth(vPath.x),0.012);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.62,0.57,0.48),smoothstep(1.50-bw,1.50,bl));'});
  L.PATH.nagoaMedal.color.set(0xb8b0a6);L.PATH.nagoaMedal.roughness=.85;

  /* ---- leaves: one painted atlas (fan, frond, leaf spray, blossom) ---- */
  var cv=document.createElement('canvas');cv.width=cv.height=1024;
  (function(g){
    function blade(x,y,a,len,w,col){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=col;g.beginPath();g.moveTo(0,0);
      g.quadraticCurveTo(w,-len*.45,0,-len);g.quadraticCurveTo(-w,-len*.45,0,0);g.fill();
      g.strokeStyle='rgba(235,240,190,.28)';g.lineWidth=1.4;g.beginPath();g.moveTo(0,0);g.lineTo(0,-len*.9);g.stroke();g.restore();}
    function green(k){return 'hsl('+(78+k*20)+','+(26+k*12)+'%,'+(30+k*17)+'%)';}
    g.strokeStyle='#7d8450';g.lineWidth=9;g.beginPath();g.moveTo(256,508);g.lineTo(256,372);g.stroke();
    for(var i=0;i<27;i++){var a=(i/26-.5)*3.7;blade(256,378,a,236+Math.cos(a*.7)*96-(i%2)*16,19,green(rnd()));}   /* Hoka fan */
    g.strokeStyle='#8f8a55';g.lineWidth=6;g.beginPath();g.moveTo(768,510);g.lineTo(768,14);g.stroke();
    for(i=0;i<44;i++){var y=486-i*10.6,q=i/43,len=(70+170*Math.sin(Math.min(1,q*1.25+.18)*Math.PI*.72))*(1-q*.35);
      blade(768,y,1.05-q*.55,len,8,green(rnd()));blade(768,y,-1.05+q*.55,len,8,green(rnd()));}                      /* coconut frond */
    for(i=0;i<130;i++){var t=Math.sqrt(rnd())*200,b=rnd()*TAU;blade(256+Math.cos(b)*t,790+Math.sin(b)*t*.95,rnd()*TAU,46+rnd()*22,15,green(rnd()*.9));}
    for(i=0;i<46;i++){t=Math.sqrt(rnd())*200;b=rnd()*TAU;blade(768+Math.cos(b)*t,790+Math.sin(b)*t*.95,rnd()*TAU,48,14,green(rnd()*.7));}
    for(i=0;i<150;i++){t=Math.sqrt(rnd())*205;b=rnd()*TAU;var x=768+Math.cos(b)*t,z=790+Math.sin(b)*t*.95,v=214+rnd()*41|0;
      for(var k=0;k<3;k++){var e=k*TAU/3+b;g.fillStyle='rgb('+v+','+v+','+v+')';g.beginPath();g.ellipse(x+Math.cos(e)*8,z+Math.sin(e)*8,11,8,e,0,TAU);g.fill();}
      g.fillStyle='#e8d890';g.beginPath();g.arc(x,z,2.6,0,TAU);g.fill();}
  })(cv.getContext('2d'));
  var at=new T.CanvasTexture(cv);at.colorSpace=T.SRGBColorSpace;at.anisotropy=L.MAX_ANISO;
  var leaf=new T.MeshStandardMaterial({map:at,alphaTest:.42,side:T.DoubleSide,roughness:.72,vertexColors:true,envMapIntensity:.7});
  leaf.onBeforeCompile=function(s){s.uniforms.uT=uT;s.uniforms.uS={value:L.SUN_DIR};
    s.vertexShader='uniform float uT;attribute float aW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat wp=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;transformed+=aW*vec3(sin(uT*1.3+wp+position.y),.35*sin(uT*2.1+wp*2.+position.x*2.),cos(uT*1.1+wp+position.x))*.075;\n#endif');
    s.fragmentShader='uniform vec3 uS;\n'+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{vec3 sd=normalize((viewMatrix*vec4(uS,0.)).xyz);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.86,.42)*(.55*pow(max(dot(-normalize(vViewPosition),sd),0.),2.)+.16);}');};
  function W(){this.p=[];this.n=[];this.u=[];this.c=[];this.w=[];this.i=[];}
  W.prototype={v:function(p,n,u,v,k,w){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.u.push(u,v);this.c.push(k.r,k.g,k.b);this.w.push(w);return this.p.length/3-1;},
    done:function(){var g=new T.BufferGeometry();[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3],['aW',this.w,1]].forEach(function(a){g.setAttribute(a[0],new T.Float32BufferAttribute(a[1],a[2]));});g.setIndex(this.i);g.computeBoundingSphere();return g;},
    /* leaf strip from p along dir, drooping; cell = atlas quarter */
    leaf:function(p,dir,len,wd,droop,cell,col,cup,steps,up){
      var side=new T.Vector3(0,1,0).cross(dir);if(side.lengthSq()<1e-3)side.set(1,0,0);side.normalize();
      var q=p.clone(),d=dir.clone().normalize(),base=-1,u0=cell%2*.5,v0=cell<2?.5:0;
      for(var i=0;i<=steps;i++){var t=i/steps,nn=side.clone().cross(d).normalize();if(nn.y<0)nn.negate();nn.lerp(up,.45).normalize();
        for(var s=-1;s<=1;s++){var x=q.clone().addScaledVector(side,s*wd*.5);x.y+=Math.abs(s)*cup;
          var id=this.v(x,nn,u0+.004+(s+1)*.246,v0+.004+t*.492,col,t*t*len*.6);if(base<0)base=id;}
        if(i)for(s=0;s<2;s++){var a=base+(i-1)*3+s;this.i.push(a,a+1,a+3,a+1,a+4,a+3);}
        d.y-=droop/steps;d.normalize();q.addScaledVector(d,len/steps);}},
    tube:function(pts,rad,sides,k){var cur=new T.CatmullRomCurve3(pts),m=(pts.length-1)*3,side=new T.Vector3(1,0,0),base=this.p.length/3,bi=new T.Vector3();
      for(var i=0;i<=m;i++){var t=i/m,p=cur.getPoint(t),tn=cur.getTangent(t);side.addScaledVector(tn,-side.dot(tn)).normalize();bi.crossVectors(tn,side);
        var f=t*(rad.length-1),j=Math.min(rad.length-2,f|0),r=rad[j]+(rad[j+1]-rad[j])*(f-j);
        for(var s=0;s<=sides;s++){var a=s/sides*TAU,nn=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi,Math.sin(a));
          this.v(p.clone().addScaledVector(nn,r),nn,s/sides*2,p.y*.8,k,0);
          if(i&&s){var b=base+(i-1)*(sides+1)+s-1;this.i.push(b,b+1,b+sides+1,b+1,b+sides+2,b+sides+1);}}}}};
  var white=new T.Color(1,1,1),dead=new T.Color(1.05,.74,.42),UP=new T.Vector3(0,1,0);
  function V(x,y,z){return new T.Vector3(x,y,z);}
  function hoka(forks){ /* trunk divides, then divides again: the tree's signature */
    var t=new W(),f=new W(),tips=[];
    function limb(p,dir,len,r,dep){
      var e=p.clone().addScaledVector(dir,len),mid=p.clone().lerp(e,.5).add(V((rnd()-.5)*.25,0,(rnd()-.5)*.25));
      t.tube([p,mid,e],[r,r*.86,r*.80],dep?7:9,white);
      if(dep>=forks)return tips.push([e,dir]);
      var a=rnd()*TAU;[0,Math.PI].forEach(function(k){var out=V(Math.cos(a+k),0,Math.sin(a+k));
        limb(e.clone().addScaledVector(dir,-r*.6),dir.clone().multiplyScalar(.82).addScaledVector(out,.52+rnd()*.16).normalize(),len*(.60+rnd()*.12),r*.76,dep+1);});}
    limb(V(0,-.5,0),V((rnd()-.5)*.16,1,(rnd()-.5)*.16).normalize(),3.1,.20,0);
    tips.forEach(function(q){for(var i=0;i<19;i++){var a=i*2.4,h=i/18,el=1.25-h*1.75;
      var dir=V(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el));
      f.leaf(q[0].clone().addScaledVector(dir,.10),dir,1.25+rnd()*.25,1.18,.35+h*.5,0,i>15?dead:white,.13,2,V(dir.x*.5,1,dir.z*.5).normalize());}});
    return [t.done(),f.done()];}
  function coconut(){
    var t=new W(),f=new W(),e=V(.9,6.4,.3);t.tube([V(0,-.4,0),V(.12,1.8,0),V(.55,4.3,.1),e],[.26,.17,.14,.12],9,white);
    for(var i=0;i<19;i++){var a=i*2.4,h=i/18,el=1.2-h*1.5,dir=V(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el));
      f.leaf(e.clone(),dir,2.9+rnd()*.5,1.25,1.15+h*.4,1,i>16?dead:white,-.16,5,UP);}
    return [t.done(),f.done()];}
  function bush(){
    var f=new W();for(var i=0;i<30;i++){var a=rnd()*TAU,h=rnd(),q=V(Math.cos(a)*1.35*(1-h*.45),.15+h*.75,Math.sin(a)*1.35*(1-h*.45)),nn=V(q.x,h+.5,q.z).normalize();
      f.leaf(q,V(nn.x*.5,.75+rnd()*.3,nn.z*.5).normalize(),.72,.80,.5,i%5<2?2:3,i%5<2?new T.Color(.52,.62,.42):white,.05,1,nn);}
    return f.done();}
  var bark=new T.MeshStandardMaterial({map:L.tex('palmbark_dif.webp',true),normalMap:L.tex('palmbark_nor.webp'),color:0xb9a48c,roughness:.95,vertexColors:true});
  /* plant: existing spots, plus more of the grove where nobody can ride */
  var pl=hokas.map(function(p){return [p,1+rnd()*.25];});
  for(i=0;i<46;i++){var dd=10+i*33+rnd()*14,la=-20.5-rnd()*14;pl.push([pos(dd,la,-.4),.95+rnd()*.5]);}
  var forms=[hoka(1),hoka(2),hoka(2)];
  function chunk(list,geo,shadow){ /* split along the arc so off-screen groves are culled */
    var ch={};list.forEach(function(q){var th=Math.atan2(-q[0].x,q[0].z),k=Math.floor((th+1.8)/.9);(ch[k]=ch[k]||[]).push(mat4(q[0],rnd()*TAU,q[1]));});
    Object.keys(ch).forEach(function(k){inst(geo[0],bark,ch[k],shadow);inst(geo[1],leaf,ch[k],shadow);});}
  forms.forEach(function(f,i){chunk(pl.filter(function(q,k){return k%3===i;}),f,true);});
  chunk(coco.map(function(m){var p=new T.Vector3().setFromMatrixPosition(m);p.y=-.4;return [p,1+rnd()*.35];}),coconut(),true);
  /* bougainvillea: loose clumps in drifts of one colour, not flat blocks */
  var ms=[],cols=[],PAL=[0xd8327a,0xd8327a,0xe8629a,0xe07a34,0xf0e6da,0xb02a78];
  beds.forEach(function(m,i){var p=new T.Vector3().setFromMatrixPosition(m),k=Math.floor(i*7.3)%6;
    for(var j=0;j<3;j++){var d=(Math.atan2(-p.x,p.z)+1.744186)*R0+(j-1)*3.3+(rnd()-.5),w=.8+rnd()*.5;
      ms.push(mat4(pos(d,-9.6+(rnd()-.5)*1.3,-.05),rnd()*TAU,w,w*(.75+rnd()*.4),w));cols.push(PAL[(Math.floor(d/47)*5+k%2)%6<0?0:(Math.floor(d/47)*5+k%2)%6]);}});
  var bg=bush();for(i=0;i<3;i++)inst(bg,leaf,ms.filter(function(m,j){return Math.floor(j/ms.length*3)===i||false;}),false,cols.filter(function(m,j){return Math.floor(j/cols.length*3)===i;}));
  hedge.forEach(function(m){m.material=L.MAT.grass;m.geometry=new T.BoxGeometry(1.0,.55,10.4);});

  /* ---- shacks: lime plaster and thatch ---- */
  var thatch=L.scan(new T.MeshStandardMaterial(),{file:'thatch',size:1.7,tint:0xffffff,mean:.083,macro:.6,normal:1.2,env:.5,key:'nt',arc:true,extra:'diffuseColor.rgb*=vec3(2.9,2.35,1.62);'}),
      tones=[0xf3e9d6,0xf0d9b8,0xe6efe6,0xf4dccb].map(function(q,i){return L.scan(new T.MeshStandardMaterial(),{file:'plaster',size:2.6,tint:q,mean:.25,macro:.5,normal:.5,env:.7,key:'nw',arc:true,
        extra:'diffuseColor.rgb*=2.1*mix(vec3(0.62,0.56,0.48),vec3(1.0),smoothstep(-0.1,0.9,vPath.y));'});});
  shacks.forEach(function(g,i){g.children.forEach(function(m){var q=m.geometry&&m.geometry.parameters;if(!q||!m.isMesh)return;
    if(q.height===2.7)m.material=tones[i%4];
    else if(q.height===.16){m.geometry=new T.BoxGeometry(q.width+.9,.38,5.2);m.material=thatch;}});});
  var par=new T.ConeGeometry(1.95,.85,16,1);umb.forEach(function(m){m.geometry=par;m.material=thatch;});
  /* resorts: white walls, shaded balconies */
  var fc=document.createElement('canvas');fc.width=fc.height=512;
  (function(g){g.fillStyle='#ece5d8';g.fillRect(0,0,512,512);
    for(var y=0;y<4;y++)for(var x=0;x<4;x++){var X=x*128+14,Y=y*128+16;
      var s=g.createLinearGradient(0,Y,0,Y+92);s.addColorStop(0,'#4a4540');s.addColorStop(1,'#8b8276');g.fillStyle=s;g.fillRect(X,Y,100,92);
      g.fillStyle='#38505a';g.fillRect(X+22,Y+18,56,74);g.fillStyle='rgba(235,225,205,.85)';g.fillRect(X+22,Y+18,(x*7+y*5)%3*12+8,74);
      g.fillStyle='#d9d1c2';g.fillRect(X-4,Y+92,108,9);g.strokeStyle='#f3ede2';g.lineWidth=3;for(var b=0;b<11;b++){g.beginPath();g.moveTo(X+b*10,Y+62);g.lineTo(X+b*10,Y+92);g.stroke();}
      g.fillStyle='#f3ede2';g.fillRect(X-2,Y+58,104,5);g.fillStyle='rgba(120,100,80,.10)';g.fillRect(X+30,Y+101,8,20);}})(fc.getContext('2d'));
  var ft=new T.CanvasTexture(fc);ft.colorSpace=T.SRGBColorSpace;ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(2,1);ft.anisotropy=L.MAX_ANISO;
  var fm=new T.MeshStandardMaterial({map:ft,roughness:.85});
  resorts.forEach(function(m,i){m.material=fm;var g=m.geometry.parameters;m.geometry=new T.BoxGeometry(g.width,g.height,g.depth);
    var cap=new T.Mesh(new T.BoxGeometry(17.6,.7,34.6),tones[0]);cap.position.set(0,g.height/2+.3,0);cap.matrixAutoUpdate=false;cap.updateMatrix();m.add(cap);});
  /* rocks: rounded, layered basalt instead of dice */
  if(rocks){var rg=new T.IcosahedronGeometry(1.2,3),rp=rg.attributes.position,v=V();
    for(i=0;i<rp.count;i++){v.fromBufferAttribute(rp,i);var h=Math.sin(v.x*3.1+v.y*2.2)*Math.sin(v.z*2.7+1)+.5*Math.sin(v.y*6.3+v.x*4.1)*Math.sin(v.z*5.9);v.multiplyScalar(1+h*.16);v.y*=.8;rp.setXYZ(i,v.x,v.y,v.z);}
    rg.computeVertexNormals();rocks.geometry=rg;
    rocks.material=L.scan(new T.MeshStandardMaterial(),{file:'wall',size:2.8,tint:0xffffff,mean:.24,macro:.9,normal:1.6,env:.5,key:'nr',arc:true,extra:'diffuseColor.rgb*=vec3(0.62,0.54,0.46)*mix(0.45,1.0,smoothstep(-1.5,-0.6,vPath.y));'});}

  /* ---- camels and horse, as rounded bodies ---- */
  function beast(cfg){var w=new W();
    function t(a,r,k,s){w.tube(a.map(function(q){return V(q[0],q[1],q[2]);}),r,s||10,new T.Color(k));}
    t(cfg.body,cfg.br,cfg.col,14);if(cfg.hump)t(cfg.hump,[.02,.34,.42,.34,.02],cfg.col,12);
    t(cfg.neck,cfg.nr,cfg.col);t(cfg.head,cfg.hr,cfg.col);
    cfg.legs.forEach(function(q){t([[q[0],cfg.hip,q[1]],[q[0]*1.02,cfg.hip*.52,q[1]+q[2]],[q[0],cfg.hip*.25,q[1]],[q[0],.02,q[1]+.02]],[cfg.lr*1.9,cfg.lr*.95,cfg.lr*.62,cfg.lr*.9],cfg.col,8);});
    [-1,1].forEach(function(s){var h=cfg.head[0];t([[s*.09,h[1]+.06,h[2]],[s*.15,h[1]+.22,h[2]-.03],[s*.15,h[1]+.29,h[2]-.03]],[.05,.05,.01],cfg.col,6);});
    t(cfg.tail,[.05,.035,.06,.01],cfg.dark,6);
    t(cfg.cloth,cfg.cr,cfg.rug,16);
    return w.done();}
  var hide=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
  var camel=beast({col:0xb98f5c,dark:0x6f5232,rug:0x9c2f3a,hip:1.75,lr:.105,
    body:[[0,1.75,-1.35],[0,1.95,-.8],[0,1.98,0],[0,1.92,.7],[0,1.85,1.25]],br:[.12,.46,.56,.52,.20],
    hump:[[0,2.2,-.75],[0,2.45,-.4],[0,2.95,-.1],[0,2.45,.25],[0,2.2,.6]],
    neck:[[0,1.9,.95],[0,1.72,1.45],[0,2.05,1.85],[0,2.75,2.0]],nr:[.36,.24,.17,.15],
    head:[[0,2.84,1.86],[0,2.88,2.15],[0,2.76,2.5],[0,2.70,2.64]],hr:[.05,.17,.12,.03],
    legs:[[-.27,.88,.03],[.27,.88,.03],[-.27,-.95,-.10],[.27,-.95,-.10]],
    tail:[[0,1.9,-1.32],[0,1.6,-1.48],[0,1.25,-1.45],[0,1.1,-1.44]],
    cloth:[[0,2.02,-.62],[0,2.06,-.4],[0,2.06,.2],[0,2.0,.5]],cr:[.50,.60,.60,.52]});
  var pony=beast({col:0x6b3f26,dark:0x22150e,rug:0x1f5a63,hip:1.1,lr:.075,
    body:[[0,1.25,-.95],[0,1.32,-.55],[0,1.28,0],[0,1.3,.5],[0,1.28,.85]],br:[.10,.35,.36,.35,.16],
    neck:[[0,1.36,.62],[0,1.62,.95],[0,1.92,1.18],[0,2.02,1.25]],nr:[.26,.19,.13,.11],
    head:[[0,2.06,1.12],[0,2.0,1.35],[0,1.78,1.62],[0,1.71,1.70]],hr:[.06,.14,.09,.05],
    legs:[[-.17,.6,.02],[.17,.6,.02],[-.17,-.65,-.06],[.17,-.65,-.06]],
    tail:[[0,1.38,-.92],[0,1.15,-1.1],[0,.8,-1.08],[0,.6,-1.05]],
    cloth:[[0,1.33,-.35],[0,1.34,-.2],[0,1.34,.15],[0,1.33,.3]],cr:[.33,.40,.40,.34]});
  function swap(g,geo){g.children.forEach(function(m){m.visible=false;});var m=new T.Mesh(geo,hide);m.castShadow=true;m.matrixAutoUpdate=false;g.add(m);}
  camels.forEach(function(g){swap(g,camel);});if(horse)swap(horse,pony);
  G.updateMatrixWorld(true);
}
return {update:function(dt,t){
  uT.value=t;
  if(!built&&L.level()==='nagoa'){built=true;build();} /* only paid for when visited */
}};
});
