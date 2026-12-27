/* BOOZ look kit: Ahmedabad skyline, both banks of the Sabarmati.
   Assets: img/sky_bld_color.webp, img/sky_bld_aux.webp. Both are painted from
   code by tools/build-skyline-atlas.py: original work, no photos, no
   third-party textures, nothing to license.
   Every facade bay is 3.3 m and every floor 3.1 m in the atlas AND in the
   geometry, so nothing is stretched. All buildings are merged into one mesh
   per ~220 m of bank and share one material. */
BoozLook.add('skyline',function(L){
'use strict';
var T=L.THREE,BAY=3.3,FL=3.1,CH=220,D0=-200,D1=2240;
var seed=20260;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
function rr(a,b){return a+rnd()*(b-a);}
function ri(a,b){return a+Math.floor(rnd()*(b-a+1));}
function pick(a){return a[Math.floor(rnd()*a.length)];}
/* same curve as the ride; the fallback only matters if another level is live */
function cx(d){return L.level()==='sabarmati'?L.trackPos(d,0,0).x:Math.sin(d*.0052)*9+Math.sin(d*.0021+1.2)*5;}

/* ---------- remove the old towers, roof clutter, dome, east boxes ---------- */
(function clear(){
  var m=new T.Matrix4(),gone=[];
  L.sabarmatiRoots.forEach(function(o){
    if(!o.isMesh||!o.geometry||!o.geometry.parameters)return;
    var g=o.geometry,q=g.parameters,i;
    if(o.isInstancedMesh){
      if(g.type!=='BoxGeometry'&&g.type!=='CylinderGeometry')return;
      for(i=0;i<o.count;i++){o.getMatrixAt(i,m);var e=m.elements;
        if(e[12]-cx(-e[14])>-28||e[13]<5.3)return;}
      if(o.count)gone.push(o);
    }else if(g.type==='SphereGeometry'){if(q.radius===10.5&&o.position.x<-20)gone.push(o);}
    else if(g.type==='BoxGeometry'){
      if(q.width===24&&q.height===6&&q.depth===20&&o.position.x<-20)gone.push(o);
      else if(q.depth===18&&o.position.x>200&&q.width<60)gone.push(o);
    }
  });
  gone.forEach(function(o){
    L.sabarmatiRoots.splice(L.sabarmatiRoots.indexOf(o),1);
    if(o.parent)o.parent.remove(o);
    o.geometry.dispose();if(o.isInstancedMesh)o.dispose();
  });
  if(gone.length<10)console.warn('skyline: only '+gone.length+' old pieces found');
})();

/* ---------- material ---------- */
var map=L.tex('sky_bld_color.webp',true),aux=L.tex('sky_bld_aux.webp',false);
map.wrapT=aux.wrapT=T.ClampToEdgeWrapping;
map.anisotropy=aux.anisotropy=Math.min(4,L.MAX_ANISO);
var mat=new T.MeshStandardMaterial({map:map,roughnessMap:aux,roughness:1,metalness:0,vertexColors:true,
  emissive:0xffa85c,emissiveIntensity:.2});
mat.envMapIntensity=.62;
/* the lamp mask shares the roughness texture: one sampler, one download */
mat.onBeforeCompile=function(s){
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',
    'vec4 skyLamp=texture2D(roughnessMap,vRoughnessMapUv);\n'+
    'totalEmissiveRadiance*=skyLamp.r*mix(vec3(1.0),vec3(.8,1.25,1.9),skyLamp.b);');
};
mat.customProgramCacheKey=function(){return 'boozSkyline';};

/* ---------- merged geometry writer ---------- */
var B=null,F={ox:0,oy:0,oz:0,c:1,s:0};
function bucket(){return {p:new Float32Array(48e3),n:new Int8Array(64e3),u:new Float32Array(32e3),c:new Uint8Array(64e3),i:[],v:0,cap:16e3};}
function grow(a){var n=new a.constructor(a.length*2);n.set(a);return n;}
function vert(x,y,z,nx,ny,nz,u,v,c,k){
  if(B.v===B.cap){B.p=grow(B.p);B.n=grow(B.n);B.u=grow(B.u);B.c=grow(B.c);B.cap*=2;}
  var i=B.v++,a=i*3,b=i*4,e=i*2,q=k*255;
  B.p[a]=F.ox+x*F.c+z*F.s;B.p[a+1]=F.oy+y;B.p[a+2]=F.oz-x*F.s+z*F.c;
  B.n[b]=(nx*F.c+nz*F.s)*127;B.n[b+1]=ny*127;B.n[b+2]=(-nx*F.s+nz*F.c)*127;
  B.u[e]=u;B.u[e+1]=v;
  B.c[b]=Math.min(255,c.r*q);B.c[b+1]=Math.min(255,c.g*q);B.c[b+2]=Math.min(255,c.b*q);B.c[b+3]=255;
}
function idx(a){B.i.push(a,a+1,a+2,a,a+2,a+3);}
/* faces: 0 +x, 1 +z, 2 -x, 3 -z. A wall runs left to right seen from outside */
var NX=[1,0,-1,0],NZ=[0,1,0,-1],TX=[0,1,0,-1],TZ=[-1,0,1,0];
function wallQuad(f,x,z,a,b,y0,y1,out,u0,u1,v0,v1,c,k){
  var nx=NX[f],nz=NZ[f],tx=TX[f],tz=TZ[f],q=B.v;x+=nx*out;z+=nz*out;
  vert(x+tx*a,y0,z+tz*a,nx,0,nz,u0,v0,c,k);vert(x+tx*b,y0,z+tz*b,nx,0,nz,u1,v0,c,k);
  vert(x+tx*b,y1,z+tz*b,nx,0,nz,u1,v1,c,k);vert(x+tx*a,y1,z+tz*a,nx,0,nz,u0,v1,c,k);idx(q);
}
var P=8/2048,SH=256/2048,FH=120/2048;
function stripV(t,floors){return 1-(t+1)*SH+P+floors*FH;}
/* cell rect in metres (cell = 6.6 x 6.2 m), larger pieces clamp to the cell */
function cellQuad(f,x,z,a,b,y0,y1,out,cell,c,k,top){
  var w=Math.min(6.4,b-a),h=Math.min(6.1,y1-y0),u=(cell+.015)/8,v=top?stripV(7,2)-h/FL*FH:stripV(7,0);
  wallQuad(f,x,z,a,b,y0,y1,out,u,u+w/6.6/8,v,v+h/FL*FH,c,k);
}
function flat(x0,x1,z0,z1,y,up,cell,c,k){
  var u=(cell+.1)/8,v=stripV(7,1.2),q=B.v,n=up?1:-1,e=.08;
  if(up){vert(x0,y,z1,0,n,0,u,v,c,k);vert(x1,y,z1,0,n,0,u+e,v,c,k);vert(x1,y,z0,0,n,0,u+e,v+e/2,c,k);vert(x0,y,z0,0,n,0,u,v+e/2,c,k);}
  else{vert(x0,y,z0,0,n,0,u,v,c,k);vert(x1,y,z0,0,n,0,u+e,v,c,k);vert(x1,y,z1,0,n,0,u+e,v+e/2,c,k);vert(x0,y,z1,0,n,0,u,v+e/2,c,k);}
  idx(q);
}
/* thing standing proud of face f between a..b along it: slab, chajja, balcony */
function proud(f,x,z,a,b,y0,y1,out,cell,c,k,noTop){
  cellQuad(f,x,z,a,b,y0,y1,out,cell,c,k,true);
  var nx=NX[f],nz=NZ[f],tx=TX[f],tz=TZ[f];
  cellQuad((f+1)%4,x+tx*a,z+tz*a,0,out,y0,y1,0,cell===2?2:0,c,k*.9,true);
  cellQuad((f+3)%4,x+tx*b+nx*out,z+tz*b+nz*out,0,out,y0,y1,0,cell===2?2:0,c,k*.9,true);
  var xa=x+tx*a,xb=x+tx*b+nx*out,za=z+tz*a,zb=z+tz*b+nz*out;
  flat(Math.min(xa,xb),Math.max(xa,xb),Math.min(za,zb),Math.max(za,zb),y0,false,5,c,k*.62);
  if(!noTop)flat(Math.min(xa,xb),Math.max(xa,xb),Math.min(za,zb),Math.max(za,zb),y1,true,5,c,k*.95);
}
function boxy(x0,x1,z0,z1,y0,y1,cell,c,k,roof){
  cellQuad(0,x1,z1,0,z1-z0,y0,y1,0,cell,c,k);cellQuad(1,x0,z1,0,x1-x0,y0,y1,0,cell,c,k);
  cellQuad(2,x0,z0,0,z1-z0,y0,y1,0,cell,c,k);cellQuad(3,x1,z0,0,x1-x0,y0,y1,0,cell,c,k);
  if(roof)flat(x0,x1,z0,z1,y1,true,5,c,k*.9);
}
function drum(x,z,y,r,h,c){
  var N=8,i,q,u=(5.3)/8,v=stripV(7,.6);
  for(i=0;i<=N;i++){var t=i/N*Math.PI*2,a=Math.cos(t),b=-Math.sin(t);q=B.v;
    vert(x+a*r,y,z+b*r,a,0,b,u,v,c,.8);vert(x+a*r,y+h,z+b*r,a,.35,b,u,v+.02,c,1);vert(x+a*r*.3,y+h*1.2,z+b*r*.3,0,1,0,u,v+.03,c,1.2);
    if(i<N)B.i.push(q,q+3,q+4,q,q+4,q+1,q+1,q+4,q+5,q+1,q+5,q+2);}
}

/* ---------- colours: multiplied over the near-white painted plaster ---------- */
function C(h){return new T.Color(h);}
var PLASTER=[0xfff4e2,0xf4e3c8,0xf2ead8,0xe9d6b6,0xe6e2da,0xd9d5cd,0xf6ecdc,0xe8c99c,0xe2cdb4,0xd8c4aa,0xcfd3cf,0xefd9c4].map(C);
var OLD=[0xf0dcc0,0xe4c9a2,0xdccbb4,0xcfd6cc,0xe6d2c2,0xc9c0b2,0xead9b0,0xd4b99a].map(C);
var OFFICE=[0xe8e4dc,0xd8d2c6,0xefe6d6,0xc8c4bc].map(C),GLASS=[0xffffff,0xdfe6e4,0xe8dfd2].map(C),BRICK=[0xffffff,0xf2e6dc].map(C);
var BLACK=C(0x23242a),TANKW=C(0xd8d6ce),STEEL=C(0x8d8a84),PANEL=C(0x2c3444),RUST=C(0x9a8674),PANELB=C(0x9fb0b8),DUST=C(0xa8917a),WALLC=C(0xcfc0aa);
function tintFor(t){return pick(t===3?OLD:t===4?OFFICE:t===5?GLASS:t===6?BRICK:PLASTER);}

/* one block with real bays and floors. det: 0 far, 1 mid, 2 near */
function mass(x0,z0,nx,nz,y0,fl,t,c,det,side,blank){
  var x1=x0+nx*BAY,z1=z0+nz*BAY,h=fl*FL,front=side>0?0:2,f,b,m,y;
  var ax=[x1,x0,x0,x1],az=[z1,z1,z0,z0],len=[nz,nx,nz,nx];
  for(f=0;f<4;f++){
    if(det<2&&f===(side>0?2:0))continue; /* back face: never visible */
    var n=len[f],bl=blank===f,off=[],seen=f===front||f===1;
    for(b=0;b<fl;b+=2){
      var k=Math.min(2,fl-b),ao=b===0?.86:1;off.push(ri(0,7)*2);y=y0+b*FL;
      if(bl)for(m=0;m<n;m+=2){var e=Math.min(2,n-m),cu=(rnd()<.4?1:0)/8;
        wallQuad(f,ax[f],az[f],m*BAY,(m+e)*BAY,y,y+k*FL,0,cu+.002,cu+e/16-.002,stripV(7,0),stripV(7,k),c,ao);}
      else wallQuad(f,ax[f],az[f],0,n*BAY,y,y+k*FL,0,off[b/2]/16,(off[b/2]+n)/16,stripV(t,0),stripV(t,k),c,ao);
    }
    if(bl||!seen||det===0)continue;
    for(b=0;b<fl;b++){
      y=y0+b*FL;var L0=n*BAY;
      if(t===1)proud(f,ax[f],az[f],0,L0,y+2.5,y+2.62,.55,5,c,.95,true);
      else if(t===4)proud(f,ax[f],az[f],-.2,L0+.2,y+2.62,y+2.8,.45,5,c,.95,true);
      else if(t===6)proud(f,ax[f],az[f],-.1,L0+.1,y,y+.4,.3,5,STEEL,1.6,true);
      else if(t===0){
        for(m=0;m+1<n;m+=2){
          proud(f,ax[f],az[f],m*BAY+3.42,m*BAY+6.48,y+.04,y+1.2,1.15,F.rail,c,F.rk,true);
          if(det===2)proud(f,ax[f],az[f],m*BAY+.5,m*BAY+2.7,y+2.42,y+2.52,.5,5,c,.95,true);
        }
      }else if(t===2&&b%2===0){
        var kk=Math.min(2,fl-b),o=off[b/2];
        for(m=0;m+1<n;m+=2){
          wallQuad(f,ax[f],az[f],m*BAY+.2,m*BAY+3.9,y+.2,y+kk*FL,.85,(o+m)/16+.2/52.8,(o+m)/16+3.9/52.8,stripV(2,.2/FL),stripV(2,kk),c,1.03);
          var X=ax[f],Z=az[f],tx=TX[f],tz=TZ[f];
          cellQuad((f+1)%4,X+tx*(m*BAY+.2),Z+tz*(m*BAY+.2),0,.85,y+.2,y+kk*FL,0,0,c,.86);
          cellQuad((f+3)%4,X+tx*(m*BAY+3.9)+NX[f]*.85,Z+tz*(m*BAY+3.9)+NZ[f]*.85,0,.85,y+.2,y+kk*FL,0,0,c,.86);
        }
      }else if(t===3&&det===2&&rnd()<.45){
        m=ri(0,n-1);proud(f,ax[f],az[f],m*BAY+.3,m*BAY+2.5,y+.02,y+1.1,.9,2,c,1,true);
      }
    }
  }
  /* parapet + coping, roof slab */
  var ph=t===5?.6:1.05,yt=y0+h;
  for(f=0;f<4;f++)cellQuad(f,ax[f],az[f],0,len[f]*BAY,yt,yt+ph,t===5?0:.12,3,c,1,true);
  flat(x0,x1,z0,z1,yt+.1,true,5,c,.8);
  return yt;
}
function tank(x,z,y,big){
  if(big){ /* RCC tank on columns */
    boxy(x-1.5,x+1.5,z-1.8,z+1.8,y+1.5,y+3.3,3,PLASTER[5],.95,true);
    [[-1.3,-1.6],[1.05,-1.6],[-1.3,1.35],[1.05,1.35]].forEach(function(o){boxy(x+o[0],x+o[0]+.25,z+o[1],z+o[1]+.25,y,y+1.5,5,STEEL,1);});
  }else{boxy(x-.75,x+.75,z-.75,z+.75,y,y+.7,5,STEEL,.9);drum(x,z,y+.7,.72,1.35,rnd()<.72?BLACK:TANKW);}
}
function roofLife(x0,z0,nx,nz,y,c,det){
  var w=nx*BAY,l=nz*BAY,sx=x0+rr(.1,.45)*(w-4),sz=z0+rr(.05,.8)*(l-5);
  boxy(sx,sx+3.6,sz,sz+4.4,y,y+2.8,1,c,.97,true);              /* stair head room */
  proud(1,sx-.3,sz+4.4,0,4.2,y+2.8,y+2.98,.35,5,c,.95);proud(0,sx+3.6,sz+4.4,0,4.4,y+2.8,y+2.98,.35,5,c,.95);
  if(rnd()<.45)tank(sx+1.8,sz+2.1,y+2.95,true);else{tank(sx+1,sz+1.2,y+2.9);if(rnd()<.6)tank(sx+2.6,sz+1.4,y+2.9);}
  var n=det===0?1:ri(1,3),i;
  for(i=0;i<n;i++)tank(x0+rr(1.2,w-1.2),z0+rr(1.2,l-1.2),y+.1);
  if(rnd()<(det?.3:.12)){ /* sheet-roof room added later */
    var hx0=x0+rr(.4,w*.4),hz0=z0+rr(.4,l*.5);boxy(hx0,hx0+rr(3,5),hz0,hz0+rr(3.5,6),y,y+2.3,6,pick([RUST,PLASTER[5],PANELB]),1,true);}
  if(det===2&&rnd()<.5){ /* solar water heater rack */
    var hx=x0+w*.6,hz=z0+rr(.2,.7)*l;boxy(hx,hx+2.2,hz,hz+1.4,y+.6,y+1.25,5,PANEL,1,true);drum(hx+.3,hz+.2,y+1.2,.3,.5,TANKW);}
  if(rnd()<(det?.16:.1)){ /* telecom mast */
    var mx=x0+w*.5,mz=z0+l*.5,H=rr(6,11);boxy(mx-.14,mx+.14,mz-.14,mz+.14,y,y+H,5,RUST,1);
    [.95,.78].forEach(function(q){boxy(mx-.6,mx-.3,mz-.2,mz+.2,y+H*q-1.8,y+H*q,5,TANKW,1);boxy(mx+.3,mx+.6,mz-.2,mz+.2,y+H*q-1.8,y+H*q,5,TANKW,1);});
  }else if(det===2&&rnd()<.6)boxy(x0+w*.8,x0+w*.8+.07,z0+l*.3,z0+l*.3+.07,y,y+3.4,5,RUST,1);
}
/* nz bays along the river, nx bays deep, front face at x (river side) */
function building(front,d,y,side,nz,nx,fl,t,det,yaw){
  var W=nx*BAY,D=nz*BAY,c=tintFor(t),x0=side>0?-W:0,z0=-D/2,blank=-1;
  F={ox:front,oy:y,oz:-d,c:Math.cos(yaw),s:Math.sin(yaw),rail:rnd()<.42?2:3,rk:rr(.86,1.02)};
  if(t!==5&&t!==4&&rnd()<.12)blank=1;
  var set=det&&fl>6&&nz>4&&rnd()<.42?ri(1,2):0,top;
  mass(x0,z0,nx,nz,-1.5,0,t,c,0,side,-1); /* parapet strip hides under the plinth */
  boxy(x0,x0+W,z0,z0+D,-3,0,0,c,.8);
  top=mass(x0,z0,nx,nz,0,fl-set,t,c,det,side,blank);
  if(set){ /* stepped-back upper floors */
    var nz2=nz-2,x2=side>0?x0:x0+BAY;
    top=mass(x2,z0+(rnd()<.5?0:2*BAY),nx-1,nz2,top,set,t,c,det,side,-1);
    roofLife(x2,z0+BAY,nx-1,nz2-1,top,c,det);
  }else roofLife(x0,z0,nx,nz,top,c,det);
  /* stair core: runs through the wall and one floor above the roof */
  if(det&&t!==5&&t!==3&&rnd()<.5){
    var a=(nz>5&&rnd()<.5?Math.floor(nz/4)*2:nz-2)*BAY,f=side>0?0:2,o=1.5,H=(fl-set)*FL+3.4,b,
        zz=side>0?D/2-a:-D/2+a,za=Math.min(zz,zz+TZ[f]*3.3),xb=side>0?-3:-o,xe=side>0?o:3,
        c2=rnd()<.4?pick(PLASTER):c,jali=rnd()<.6,u0=jali?4.12/8:1.04/8,u1=jali?4.88/8:1.54/8;
    for(b=0;b<H;b+=6.2){var hh=Math.min(6.2,H-b),v=stripV(7,0);
      wallQuad(f,0,zz,0,3.3,b,b+hh,o,u0,u1,v,v+hh/FL*FH,c2,1);
      cellQuad(1,xb,za+3.3,0,xe-xb,b,b+hh,0,1,c2,.93);cellQuad(3,xe,za,0,xe-xb,b,b+hh,0,1,c2,.93);
      if(b+hh>=H)cellQuad((f+2)%4,side>0?xb:xe,side>0?za:za+3.3,0,3.3,b,b+hh,0,1,c2,.93);}
    flat(xb-.25,xe+.25,za-.25,za+3.55,H,false,5,c2,.6);
    boxy(xb-.25,xe+.25,za-.25,za+3.55,H,H+.18,5,c2,.95,true);
  }
  /* hoarding frame on a few office roofs, no brand */
  if(det===2&&t===4&&rnd()<.4)cellQuad(1,x0+1,z0+D-1,0,6.2,top+1.2,top+6.2,0,7,TANKW,1);
}

/* ---------- city plan ---------- */
var chunks={},root=new T.Group();root.name='boozSkyline';
function into(d,bank){var k=bank+Math.floor((d-D0)/CH);B=chunks[k]||(chunks[k]=bucket());B.mid=D0+(Math.floor((d-D0)/CH)+.5)*CH;}
function nearBridge(d,half){return Math.abs(d+150)<half+9||Math.abs(d-1390)<half+9;}
function row(bank,from,to,fn){for(var d=from;d<to;){var r=fn(d);d+=r;}}
var FLATS=[0,0,1,1,2,2,6,4],MIXED=[0,1,1,2,3,4,5,6];
/* WEST near: flats and offices behind the riverfront road */
row('w',-60,1720,function(d){
  var nz=ri(2,4)*2,fl=pick([5,6,7,7,8,9,10,11,12,14]),t=pick(FLATS),len=nz*BAY,c=d+len/2;
  if(rnd()<.09){t=5;fl=ri(8,12);}
  if(rnd()<.16){t=3;fl=ri(3,4);}
  if(!nearBridge(c,len/2)){into(c,'w');building(cx(c)-rr(31,43),c,5.3,1,nz,ri(3,5),fl,t,2,-Math.atan((cx(c+2)-cx(c-2))/4)+rr(-.05,.05));}
  return len+(rnd()<.14?rr(14,26):rr(3.5,9));
});
/* WEST mid, then the hazy back rows */
row('w',-60,2100,function(d){
  var nz=ri(2,4)*2,fl=ri(5,14),len=nz*BAY,c=d+len/2;into(c,'w');
  building(cx(c)-rr(70,92),c,5.3,1,nz,ri(3,4),fl,pick(MIXED),1,rr(-.12,.12));return len+rr(4,16);});
row('w',-40,D1,function(d){
  var nz=ri(2,5)*2,fl=ri(6,17),len=nz*BAY,c=d+len/2;into(c,'w');
  building(cx(c)-rr(125,240),c,5.3,1,nz,4,fl,pick(MIXED),0,rr(-.3,.3));return len+rr(2,18);});
/* EAST front: tight old-city fabric, 2-5 floors, a few taller blocks between */
row('e',-60,1760,function(d){
  var tall=rnd()<.17,nz=tall?ri(2,3)*2:ri(2,5),fl=tall?ri(6,9):pick([2,3,3,3,4,4,5]),len=nz*BAY,c=d+len/2,t=tall?pick(FLATS):3;
  if(!tall&&rnd()<.3){t=pick([0,1]);nz+=nz%2;len=nz*BAY;c=d+len/2;}
  if(!nearBridge(c,len/2)){into(c,'e');building(rr(232,241),c,.6,-1,nz,ri(3,4),fl,t,1,rr(-.09,.09));}
  return len+(rnd()<.1?rr(6,15):rr(.2,1.6));});
row('e',-60,1900,function(d){
  var nz=ri(1,3)*2,fl=rnd()<.25?ri(7,11):ri(3,6),len=nz*BAY,c=d+len/2;
  if(!nearBridge(c,len/2)){into(c,'e');building(rr(259,268),c,.6,-1,nz,3,fl,pick([3,3,1,0,2,4]),0,rr(-.12,.12));}
  return len+rr(.5,9);});
row('e',-60,2150,function(d){
  var nz=ri(2,4)*2,fl=ri(5,12),len=nz*BAY,c=d+len/2;into(c,'e');
  building(rr(280,320),c,.6,-1,nz,4,fl,pick(MIXED),0,rr(-.15,.15));return len+rr(1,12);});
row('e',-40,D1,function(d){
  var nz=ri(2,5)*2,fl=ri(7,18),len=nz*BAY,c=d+len/2;into(c,'e');
  building(rr(370,520),c,.6,-1,nz,4,fl,pick(MIXED),0,rr(-.3,.3));return len+rr(4,26);});

/* ground the back rows stand on, and the compound wall along the east road */
for(var gd=D0;gd<D1;gd+=CH/4){
  var gm=gd+CH/8,q=CH/8;
  into(gm,'w');F={ox:cx(gm),oy:5.27,oz:-gm,c:1,s:0};flat(-420,-36,-q,q,0,true,5,DUST,1);
  into(gm,'e');F={ox:0,oy:.62,oz:-gm,c:1,s:0};flat(286,680,-q,q,0,true,5,DUST,1);
  if(gd<1780)for(var gi=-4;gi<4;gi++)if(!nearBridge(gm+gi*q/4,4)&&rnd()<.93)
    cellQuad(2,228,-gi*q/4-q/4,0,q/4-.02,0,2.1,0,rnd()<.5?1:3,WALLC,rr(.86,1.04),true);
}

/* ---------- upload ---------- */
var meshes=[],tris=0;
Object.keys(chunks).forEach(function(k){
  var b=chunks[k],g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(b.p.slice(0,b.v*3),3));
  g.setAttribute('normal',new T.BufferAttribute(b.n.slice(0,b.v*4),4,true));
  g.setAttribute('uv',new T.BufferAttribute(b.u.slice(0,b.v*2),2));
  g.setAttribute('color',new T.BufferAttribute(b.c.slice(0,b.v*4),4,true));
  g.setIndex(new T.BufferAttribute(new Uint32Array(b.i),1));
  g.computeBoundingSphere();g.computeBoundingBox();
  var m=new T.Mesh(g,mat);m.name='skyline_'+k;m.castShadow=m.receiveShadow=false;
  m.matrixAutoUpdate=false;m.userData.d=b.mid;root.add(m);meshes.push(m);tris+=b.i.length/3;
});
root.matrixAutoUpdate=false;root.userData.tris=tris;
L.sabarmati(root);chunks=B=null;

/* k 0 golden hour .. 1 full dusk */
function dusk(k){k=Math.max(0,Math.min(1,k));mat.emissiveIntensity=.2+1.5*k;mat.envMapIntensity=.62-.17*k;}
function update(dt,t,p){
  if(!root.visible)return;
  var k=Math.max(0,Math.min(1,(p-.45)/.55));dusk(Math.max(k*k*(3-2*k),L.night||0));
  /* hide chunks once the fog leaves under ~2% of them, whatever fog is set */
  var d=p*L.TRACK,fg=L.scene.fog,SEE=(fg&&fg.density?Math.min(1500,2/fg.density):1100)+CH/2;
  for(var i=0;i<meshes.length;i++)meshes[i].visible=Math.abs(meshes[i].userData.d-d)<SEE; /* past this the fog has it */
}
return {update:update,dusk:dusk,root:root};
});
