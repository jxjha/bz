/* Atal Pedestrian Bridge, rebuilt from reference photos: rhombic tube of
   crossed steel members, widest at the deck, leaning in to one ridge
   chord above and one keel chord below; tensioned kite fabrics high in each bay;
   V-shaped piers; coloured light washing the steel after sunset.
   Span is compressed to the game's river width (real: 300 m).
   Cost: 5 draw calls, about 30k triangles, no textures. */
BoozLook.add('bridge',function(L){
'use strict';
var T=L.THREE,old=L.scene.getObjectByName('atalBridge');
if(!old)throw new Error('atalBridge not found');
var G=new T.Group();G.name='atalBridge';
G.position.copy(old.position);G.quaternion.copy(old.quaternion);
L.scene.remove(old);var oi=L.sabarmatiRoots.indexOf(old);if(oi>=0)L.sabarmatiRoots.splice(oi,1);
var X0=-16,X1=176,N=26,PI=Math.PI;
function V(x,y,z){return new T.Vector3(x,y,z);}
function a(x){return Math.sin(Math.max(0,Math.min(1,(x-X0)/(X1-X0)))*PI);}
function dy(x){return 8.6+3.4*a(x);}
function deck(x,s){return V(x,dy(x),s*(3.3+1.2*a(x)));}
function top(x,s){return V(x,dy(x)+3.7+2.7*a(x),s*.16);}
function keel(x,s){return V(x,dy(x)-.9-1.5*Math.pow(1-Math.pow(a(x),2),.8)*Math.min(1,a(x)*4),s*.16);}
var mats=[],up=V(0,1,0),o=new T.Object3D();
function tube(p,q,r){var d=q.clone().sub(p),l=d.length();
  o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,d.normalize());
  o.scale.set(r,l+r*.6,r);o.updateMatrix();mats.push(o.matrix.clone());}
function X(i){return X0+(X1-X0)*i/N;}
var cols=[0xe2a21f,0xd65f33,0x3b8d84,0xe2a21f,0xcf5a3a,0xe07f3c,0x2f66b0,0xe2a21f,0x2f66b0,0xe07f3c,0x3b8d84,0xd65f33],
    fp=[],fc=[],fn=[],c=new T.Color();
function fabric(A,B,C,col,s){ /* membrane: edges pulled in, belly pushed out */
  var n=7,ctr=A.clone().add(B).add(C).multiplyScalar(1/3),g=[],i,j;
  var nor=B.clone().sub(A).cross(C.clone().sub(A)).normalize();if(nor.z*s<0)nor.negate();
  function P(u,v){var w=1-u-v,e=1-27*Math.max(0,u*v*w);
    var edge=Math.max(4*u*v*(1-w),4*v*w*(1-u),4*u*w*(1-v));
    var p=V(0,0,0).addScaledVector(A,u).addScaledVector(B,v).addScaledVector(C,w);
    p.lerp(ctr,.20*edge*e+.05);return p.addScaledVector(nor,.42*(1-e));}
  c.set(col);
  for(i=0;i<n;i++)for(j=0;j<n-i;j++){
    var q=[[i,j],[i+1,j],[i,j+1]];tri(q);if(j<n-i-1)tri([[i+1,j],[i+1,j+1],[i,j+1]]);}
  function tri(q){var p=q.map(function(k){return P(k[0]/n,k[1]/n);});
    var m=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();if(m.dot(nor)<0)m.negate();
    p.forEach(function(k){fp.push(k.x,k.y,k.z);fn.push(m.x,m.y,m.z);fc.push(c.r,c.g,c.b);});}
}
for(var s=-1;s<=1;s+=2)for(var i=0;i<N;i++){
  var x=X(i),y=X(i+1),A=deck(x,s),B=deck(y,s),C=top(x,s),D=top(y,s),E=keel(x,s),F=keel(y,s);
  tube(A,B,.20);tube(C,D,.21);tube(E,F,.19);
  tube(A,D,.15);tube(B,C,.15);                   /* crossed members above the deck */
  tube(A,F,.115);tube(B,E,.115);                 /* and in the keel */
  var K=A.clone().add(B).add(C).add(D).multiplyScalar(.25);
  fabric(C.clone().lerp(D,.05),D.clone().lerp(C,.05),K.lerp(C.clone().add(D).multiplyScalar(.5),.10),cols[(i+(s>0?0:5))%cols.length],s);
  var h=V(0,1.12,-s*.3),h2=V(0,.6,-s*.3);        /* handrail */
  tube(A.clone().add(h),B.clone().add(h),.035);tube(A.clone().add(h2),B.clone().add(h2),.018);
  for(var k=0;k<4;k++){var r=A.clone().lerp(B,k/4);r.z-=s*.3;tube(r,r.clone().add(V(0,1.12,0)),.022);}
}
for(i=0;i<=N;i++){x=X(i);
  tube(deck(x,-1),deck(x,1),.13);tube(top(x,-1),top(x,1),.11);tube(keel(x,-1),keel(x,1),.10);
  if(i<N){tube(top(x,-1),top(X(i+1),1),.07);tube(top(x,1),top(X(i+1),-1),.07);}}
/* V piers standing in the river */
var caps=[];
[.34,.68].forEach(function(t){var x=X0+(X1-X0)*t;
  [-1,1].forEach(function(s){[-1,1].forEach(function(d){
    var q=keel(x+d*7.4,s);q.z=s*.9;q.y+=.25;tube(V(x+d*.7,-1.2,s*1.1),q,.36);});});caps.push(x);});
var duskU={value:0},timeU={value:0};
var steel=new T.MeshStandardMaterial({color:0xe9e7e2,roughness:.46,metalness:0,envMapIntensity:.9});
steel.onBeforeCompile=function(m){m.uniforms.uDk=duskU;m.uniforms.uTm=timeU;
  m.vertexShader=m.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBr;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvBr=(instanceMatrix*vec4(position,1.0)).xyz;');
  m.fragmentShader=m.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBr;uniform float uDk,uTm;')
    .replace('#include <emissivemap_fragment>',['#include <emissivemap_fragment>',
      'float ph=vBr.x*0.021+uTm*0.035;',
      'vec3 wash=0.5+0.5*cos(6.28318*(ph+vec3(0.62,0.30,0.02)));wash=mix(wash,vec3(0.45,0.55,1.0),0.35);',
      'float ab=smoothstep(8.6,10.5,vBr.y-3.4*sin(clamp((vBr.x+16.0)/192.0,0.0,1.0)*3.14159));',
      'totalEmissiveRadiance+=wash*(0.05+0.42*ab)*uDk;',
      /* rust and rain marks collect under the deck */
      'diffuseColor.rgb*=mix(vec3(0.78,0.74,0.68),vec3(1.0),smoothstep(-0.8,0.6,vBr.y-8.0));'].join('\n'));};
var im=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,8,1,true),steel,mats.length);
mats.forEach(function(m,i){im.setMatrixAt(i,m);});im.computeBoundingSphere();G.add(im);
/* deck slab, soffit and light strip follow the arch */
function ribbon(w,y,th,mat){var p=[],id=[];
  for(var i=0;i<=52;i++){var x=X0+(X1-X0)*i/52,h=dy(x)+y,z=w(x);p.push(x,h,-z,x,h,z,x,h-th,z,x,h-th,-z);
    if(i<52)for(var k=0;k<4;k++){var a0=i*4+k,b0=i*4+(k+1)%4;id.push(a0,b0,a0+4,b0,b0+4,a0+4);}}
  var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(id);g.computeVertexNormals();
  var m=new T.Mesh(g,mat);G.add(m);return m;}
ribbon(function(x){return 3.3+1.2*a(x);},.12,.34,new T.MeshStandardMaterial({color:0xa79a8a,roughness:.85,side:T.DoubleSide}));
var led=new T.MeshStandardMaterial({color:0x8f8d90,emissive:0x5a48ff,emissiveIntensity:0,roughness:.5,side:T.DoubleSide});
ribbon(function(x){return 3.56+1.2*a(x);},-.02,.09,led);
var g=new T.BufferGeometry();
g.setAttribute('position',new T.Float32BufferAttribute(fp,3));g.setAttribute('normal',new T.Float32BufferAttribute(fn,3));
g.setAttribute('color',new T.Float32BufferAttribute(fc,3));
var cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72});
cloth.onBeforeCompile=function(m){m.uniforms.uDk=duskU;m.uniforms.uSd={value:L.SUN_DIR};
  m.fragmentShader=m.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDk;uniform vec3 uSd;')
   .replace('#include <emissivemap_fragment>',['#include <emissivemap_fragment>',
    /* sun behind the membrane shines through it; lamps do so at dusk */
    'vec3 sv=normalize((viewMatrix*vec4(uSd,0.0)).xyz);',
    'float bk=pow(max(dot(-normalize(vViewPosition),sv),0.0),1.5);',
    'totalEmissiveRadiance+=diffuseColor.rgb*(bk*0.85*(1.0-uDk)+0.75*uDk);'].join('\n'));};
G.add(new T.Mesh(g,cloth));
var cap=new T.InstancedMesh(new T.CylinderGeometry(2.6,2.9,1.5,20),L.MAT.pierWet,caps.length);
caps.forEach(function(x,i){cap.setMatrixAt(i,new T.Matrix4().makeTranslation(x,-1.45,0));});G.add(cap);
/* west landing: ramp down to the upper promenade */
var ramp=new T.Mesh(new T.BoxGeometry(15,.4,6.6),L.MAT.deckPale);ramp.position.set(X0-7,7,0);ramp.rotation.z=.22;G.add(ramp);
G.traverse(function(o){o.matrixAutoUpdate=false;o.updateMatrix();});
L.sabarmati(G);
return {update:function(dt,t){duskU.value=L.dusk||0;timeU.value=t;led.emissiveIntensity=2.4*(L.dusk||0);}};
});
