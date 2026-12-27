/* Small true-to-place pieces from docs/reference/sabarmati.md: far-bank
   embankment wall, blue bins on the tree guards, Patang revolving
   restaurant tower ahead-left. Cost: 3 draw calls, under 4k triangles. */
BoozLook.add('landmarks',function(L){
'use strict';
var T=L.THREE,o=new T.Object3D();
function put(m){m.matrixAutoUpdate=false;m.updateMatrix();return L.sabarmati(m);}
var wall=new T.Mesh(new T.BoxGeometry(1.2,4.6,L.TRACK+540),L.MAT.wall);
wall.position.set(168.6,.75,-L.TRACK/2);put(wall);
var ds=L.treePositions.filter(function(d,i){return i%3===1;});
var bins=new T.InstancedMesh(new T.CylinderGeometry(.19,.15,.46,14),
  new T.MeshStandardMaterial({color:0x1f35a8,roughness:.5}),ds.length);
ds.forEach(function(d,i){var p=L.trackPos(d,-4.5,.95);o.position.copy(p);o.rotation.set(0,L.trackYaw(d),0);o.updateMatrix();bins.setMatrixAt(i,o.matrix);});
bins.computeBoundingSphere();bins.castShadow=true;put(bins);
/* lathe profile (radius, height): slim shaft, flared bowl, glazed deck, cap, lift core.
   Height is an estimate until a source is found. */
var pr=[[4.2,0],[3.7,30],[3.6,41],[5,43],[10.6,49],[11.2,50],[11.2,51.2],[10.6,51.2],[10.6,54],[11.2,54],[11.2,55.4],[4,56.2],[3.6,56.4],[3.6,66],[0,66.2]];
var g=new T.LatheGeometry(pr.map(function(q){return new T.Vector2(q[0],q[1]);}),40),n=g.toNonIndexed();n.computeVertexNormals();
var c=[],P=n.attributes.position;
for(var i=0;i<P.count;i+=3){var y=(P.getY(i)+P.getY(i+1)+P.getY(i+2))/3,r=Math.hypot(P.getX(i),P.getZ(i)),gl=y>51.3&&y<53.9&&r<10.9;
  for(var k=0;k<3;k++)c.push(gl?.05:.47,gl?.06:.45,gl?.08:.42);}
n.setAttribute('color',new T.Float32BufferAttribute(c,3));
var tm=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,emissive:0xffb060,emissiveIntensity:0});
tm.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=1.0-step(0.12,vColor.r);');};
var tower=new T.Mesh(n,tm);tower.position.copy(L.trackPos(1590,-52,3));put(tower);
return {update:function(){tm.emissiveIntensity=1.3*(L.dusk||0);}};
});
