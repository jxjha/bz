/* BOOZ look kit: one scooter used to cost over a hundred draw calls. Parts
   that never move against each other and share a finish become one mesh.
   Same shapes, same materials; wheels, steering, blinkers and riders keep
   their own nodes, so every animation still works. */
BoozLook.add('fuse',function(L){
'use strict';
var T=L.THREE,v=new T.Vector3(),nm=new T.Matrix3(),done=new WeakSet(),wait=0;
function tex(t){return t?t.uuid+t.repeat.x+','+t.repeat.y+','+t.offset.x+','+t.offset.y:'';}
function finish(m){ /* two materials that would draw alike get the same key */
  if(!m.isMeshStandardMaterial)return m.uuid;
  return [m.type,m.color.getHex(),m.roughness,m.metalness,m.envMapIntensity,m.emissive.getHex(),m.emissiveIntensity,m.side,m.clearcoat||0,m.clearcoatRoughness||0,m.vertexColors,m.flatShading,m.alphaTest,m.bumpScale,m.normalScale.x,
    tex(m.map),tex(m.normalMap),tex(m.roughnessMap),tex(m.bumpMap),tex(m.metalnessMap),tex(m.aoMap),tex(m.emissiveMap),m.onBeforeCompile===T.Material.prototype.onBeforeCompile?'':m.customProgramCacheKey()+m.uuid].join('|');
}
function fuse(g){
  var u=g.userData,keep=new Set([u.tailMat,u.rider]),sets=new Map();done.add(g);
  (u.blinkers||[]).forEach(function(b){keep.add(b);keep.add(b.material);if(b.traverse)b.traverse(function(o){keep.add(o);});});
  if(u.tailGlow)keep.add(u.tailGlow);
  (function walk(o){
    if(keep.has(o)||(u.riderParts&&(o===u.riderParts.torso||o===u.riderParts.head)))return;
    o.children.slice().forEach(function(c){
      if(c.isMesh&&!c.isSkinnedMesh&&!c.isInstancedMesh&&!c.children.length&&c.visible&&!c.userData.dyn&&!c.matrixAutoUpdate&&!keep.has(c)&&
        c.material&&!Array.isArray(c.material)&&!keep.has(c.material)&&!c.material.transparent&&c.geometry.attributes.uv&&c.geometry.attributes.normal&&!c.geometry.attributes.color){
        var k=o.uuid+finish(c.material)+c.castShadow+c.receiveShadow+c.renderOrder;
        if(!sets.has(k))sets.set(k,[]);sets.get(k).push(c);
      }else if(!c.isSkinnedMesh)walk(c);
    });
  })(g);
  sets.forEach(function(a){
    if(a.length<2)return;
    var P=[],N=[],U=[],I=[];
    a.forEach(function(c){
      c.updateMatrix();nm.getNormalMatrix(c.matrix);
      var q=c.geometry,p=q.attributes.position,n=q.attributes.normal,t=q.attributes.uv,s=P.length/3,i,flip=c.matrix.determinant()<0,from=q.drawRange.start,to=Math.min(q.index?q.index.count:p.count,from+q.drawRange.count);
      for(i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(c.matrix);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);U.push(t.getX(i),t.getY(i));}
      for(i=from;i<to;i+=3){var x=[0,1,2].map(function(e){return s+(q.index?q.index.getX(i+e):i+e);});I.push(x[0],flip?x[2]:x[1],flip?x[1]:x[2]);}
      c.parent.remove(c);
    });
    var f=a[0],geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);
    var m=new T.Mesh(geo,f.material);m.castShadow=f.castShadow;m.receiveShadow=f.receiveShadow;m.renderOrder=f.renderOrder;m.matrixAutoUpdate=false;f.userData.home.add(m);
  });
}
function scooter(g){return g&&g.userData&&g.userData.updateSteer&&!done.has(g);}
function one(g){g.traverse(function(o){if(o.isMesh)o.userData.home=o.parent;});fuse(g);g.traverse(function(o){if(o.isMesh)delete o.userData.home;});}
function all(){L.scene.children.forEach(function(g){if(scooter(g))one(g);});}
all();
return {update:function(){
  if(scooter(L.playerMesh()))one(L.playerMesh());   /* new colour or model */
  if(++wait>90){wait=0;all();}                        /* parked and ghost scooters arrive later */
}};
});
