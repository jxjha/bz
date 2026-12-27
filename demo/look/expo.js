/* BOOZ look kit: Vibrant Gujarat trade show, Gandhinagar. Compressed ride
   from Mahatma Mandir and the salt-mound shaped Dandi Kutir along the
   exhibition avenue of the Helipad ground: thirteen themed halls, banners,
   crowds, food zone and stage. Evening; the halls light up as you ride. */
BoozLook.addPlace('expo',function(K){
'use strict';
var M=K.M,T=K.T,L=K.L,PI=Math.PI,H=PI/2,rnd=K.rnd,d,i,k,A;
var CREAM=0xf6ead6,SAND=0xe9c9a4,WHITE=0xf6f4ee,STEEL=0x3b4046,HUES=[0xe0522a,0x1f7a78,0xe09a28,0x2f5da6,0xa8325c,0x3c8a4a];
function hex(c){return '#'+(0x1000000+c).toString(16).slice(1);}
function board(w,h,main,small,bg){return K.canvas(1024,Math.round(1024*h/w),function(g,W,Hh){g.fillStyle=bg;g.fillRect(0,0,W,Hh);g.fillStyle='#fff8ec';g.textAlign='center';var f=Hh*(small?.50:.66);do{g.font='900 '+f+'px Archivo, Arial';f-=2;}while(g.measureText(main).width>W*.92);g.fillText(main,W/2,Hh*(small?.54:.70));if(small){f=Hh*.22;do{g.font='700 '+f+'px Archivo, Arial';f-=2;}while(g.measureText(small).width>W*.9);g.fillText(small,W/2,Hh*.85);}});}

K.run(M.soil,[[-460,-.4],[-120,-.12],[120,-.12],[460,-.4]],-240,2100,30,0xe2cca8);
K.run(M.grass,[[-24,-.03],[-6.02,-.03]],-60,400,8,0xb9d088);K.run(M.grass,[[6.02,-.03],[24,-.03]],-60,400,8,0xb9d088);
K.run(M.lane,[[-22,-.02],[-6.02,-.02]],400,1544,6,0xe4ddd2);K.run(M.lane,[[6.02,-.02],[22,-.02]],400,1544,6,0xe4ddd2);
K.path({slab:0xe6e3e2,band:0x2c6f7c,kerb:0xf2ece0,kerb2:0xe0b48c,h:.20});
/* event carpet down the middle of the avenue */
var rug=K.scan('plaster',1.3,.25,1.5,{normal:.9,macro:.25,env:.35,key2:'rug'});K.run(rug,[[-1.7,.022],[1.7,.022]],24,1492,4,0xc02a30);[-1,1].forEach(function(s){K.run(rug,[[s*1.62-.05,.027],[s*1.62+.05,.027]],24,1492,4,0xffd9a0);});
K.dock();K.lamps(20,1490,30,-5.95,true);
for(d=70;d<1480;d+=70){K.bench(d,5.62,-H);K.bin(d+3,5.75);}

/* entrance arch */
(function(){A=K.at(28,0,0);[-1,1].forEach(function(s){A.box(M.paint,s*7.6,0,0,1.9,7.6,1.9,HUES[s<0?0:1]).box(M.paint,s*7.6,.0,0,2.3,.5,2.3,WHITE);for(k=0;k<6;k++)A.box(M.paint,s*7.6,1.0+k*1.1,.97,1.5,.5,.06,HUES[(k+2)%6]);});
  A.box(M.paint,0,6.2,0,13.4,1.9,1.4,0xf4efe6).box(M.paint,0,8.1,0,17.4,.24,2.1,HUES[2]);for(k=0;k<9;k++)A.shape(M.cloth,-6.6+k*1.65,8.34,0,[[-.7,0],[.7,0],[0,1.1]],.06,HUES[k%6]);
  K.panel(28,0,7.12,11.4,1.6,board(11.4,1.6,'VIBRANT GUJARAT EXPO','GANDHINAGAR','#b4422a'),{dz:.74,glow:.3});})();

/* Mahatma Mandir: broad convention hall, deep roof, tall columns, glass front */
(function(){A=K.at(150,46,0,-H);A.box(M.stone,0,0,0,96,1.0,44,CREAM).box(M.stone,0,1,-4,90,15,32,SAND).box(M.stone,0,16,0,98,1.5,46,WHITE).box(M.stone,0,17.5,-3,60,3.2,24,SAND).box(M.stone,0,20.7,-3,62,.6,26,WHITE);
  for(k=0;k<13;k++)A.box(M.stone,-45+k*7.5,1,20.2,1.5,15,1.5,WHITE);
  for(k=0;k<12;k++)A.box(M.glass,-41.2+k*7.5,1,12.3,6.4,13,.2,0x35505c).box(M.metal,-41.2+k*7.5,7.4,12.5,6.6,.16,.16,0xcfd2d4);
  for(k=0;k<5;k++)A.box(M.stone,0,0,22.4+k*.5,40,1.0-k*.2,.52,WHITE);
  K.panel(150,46-20.95-2.2,16.75,30,1.3,board(30,1.3,'MAHATMA MANDIR','', '#9a5a3c'),{ry:-H,glow:.35});K.run(M.lane,[[6.1,.0],[21.4,.0]],132,168,6,0xf3e9da);
  for(k=0;k<6;k++)K.person(134+k*6.5,13+rnd()*6,0,k*3+1,rnd()*6,'stand',{pose:['phone','none','point'][k%3]});})();
/* Dandi Kutir: the ribbed white salt mound, with its footbridge */
(function(){var pts=[],n=30;for(k=0;k<=n;k++){var f=k/n;pts.push([23*Math.pow(1-f,.80)*(1-.10*Math.sin(f*PI))+.02,38*f]);}
  A=K.at(300,-62,0);A.cyl(M.stone,0,0,0,30,31,1.0,CREAM,56).lathe(M.matte,0,1,0,pts,WHITE,56);
  for(k=1;k<22;k++){var f=k/22,r=23*Math.pow(1-f,.80)*(1-.10*Math.sin(f*PI));A.geo(M.matte,new T.TorusGeometry(r+.05,.20,6,56),0,1+38*f,0,k%2?0xe6e0d4:0xffffff,[H,0,0]);}
  A.box(M.stone,25,1,0,8,6,11,SAND).box(M.stone,25,7,0,9,.7,12,WHITE).box(M.glass,29.1,1,0,.2,4.6,6,0x35505c);
  K.sign(286,-9,1.4,3.6,'DANDI KUTIR','THE SALT MOUND MUSEUM','#9a5a3c','#fff3e0',.2);K.run(M.lane,[[-32,.0],[-6.1,.0]],295,305,5,0xf3e9da);
  [[299,-12,2],[301.5,-13.5,9],[303,-10,6],[297,-16,12]].forEach(function(p,n){K.person(p[0],p[1],0,p[2],H,'stand',{pose:n%2?'phone':'none'});});})();
/* photo wall beside the first plaza */
(function(){A=K.at(352,11,0,-H);A.box(M.paint,0,0,0,9,3.6,.3,0x23415c);K.panel(352,11-.2,1.85,8.6,3.2,board(8.6,3.2,'GATEWAY TO THE FUTURE','VIBRANT GUJARAT · GANDHINAGAR','#1f7a78'),{ry:-H,glow:.3});K.person(351,9.3,0,0,H,'stand',{pose:'wave'});K.person(352.2,9.3,0,5,H,'stand');K.person(353.3,9.3,0,6,H,'stand');K.person(352,6.9,0,7,-H,'stand',{pose:'phone'});})();

/* thirteen halls: white clear-span tents with a coloured portal each */
var NAMES=['MAKE IN GUJARAT','AATMANIRBHAR BHARAT','E-MOBILITY','STARTUPS','GREEN ENERGY','BLUE ECONOMY','SMART INFRASTRUCTURE','MSME','TEXTILES','CERAMICS','AGRI & FOOD','TOURISM','INTERNATIONAL'];
NAMES.forEach(function(name,n){var s=n%2?1:-1,d=430+Math.floor(n/2)*158+(n%2?66:0),c=HUES[n%6],lat=s*45;if(d>1440)return;
  A=K.at(d,lat,0,s<0?H:-H);
  A.box(M.matte,0,0,-1,58,5.4,42,WHITE);
  /* gable roof: ribs over taut cloth */
  A.shape(M.matte,0,5.4,-22,[[-30,0],[30,0],[30,.3],[0,8.2],[-30,.3]],42.6,0xfaf7f0);
  for(k=0;k<9;k++)A.box(M.metal,-28+k*7,0,20.9,.3,5.6,.3,0xc9ccd0);
  [-1,1].forEach(function(q){A.box(M.metal,q*15,9.62,20.75,31.2,.35,.35,0xc9ccd0,[0,0,-q*.258]);});
  for(k=0;k<8;k++)if(k!==3&&k!==4)A.box(M.glass,-24.5+k*7,.5,20.1,6.2,4.2,.12,0x2c4654).box(M.glow,-24.5+k*7,4.75,20.3,6.0,.14,.1,0xfff0d0);
  /* portal */
  A.box(M.paint,-8,0,22.2,2.2,8.4,2.6,c).box(M.paint,8,0,22.2,2.2,8.4,2.6,c).box(M.paint,0,5.9,22.2,18.2,2.9,2.8,c).box(M.paint,0,8.8,22.2,19,.3,3.2,WHITE).box(M.glow,0,5.78,22.2,13.6,.12,1.6,0xffe6b8).box(M.glass,0,0,20.2,13.6,5.7,.1,0x1c2a32);
  K.panel(d,lat-s*23.68,7.35,15.6,2.4,board(15.6,2.4,name,'HALL '+(n+1),hex(c)),{ry:s<0?H:-H,glow:.4});
  for(k=0;k<3;k++)K.person(d-5+k*5+rnd()*2,s*(17+rnd()*3),0,n*3+k*5,s*(k%2?H:-H),'stand',{pose:['bag','none','phone'][(n+k)%3]});
  for(k=0;k<4;k++)K.blade(d-19+k*12.6,s*9.2,HUES[(n+k)%6]);
  for(k=0;k<2;k++)K.planter(d-11+k*22,s*8.0,0xe8e2d6,0xf2b544);});
/* power poles of the avenue: strings of pennants over the route */
for(d=400;d<1470;d+=54){[-1,1].forEach(function(s){K.at(d,s*7.3,0).cyl(M.metal,0,0,0,.05,.09,7.4,0xe6e8ea,10).box(M.stone,0,0,0,.7,.3,.7,0xb8b2a6);});var P=[];for(k=0;k<=12;k++){var x=-7.3+k*14.6/12,y=7.3-1.2*(1-Math.pow(x/7.3,2));P.push([x,y,0]);if(k<12)K.at(d,0,0).shape(M.cloth,x+.6,y-.12-.02*k%.1,0,[[-.27,0],[.27,0],[0,-.56]],.015,HUES[k%6]);}K.at(d,0,0).tube(M.metal,P,.014,0xf0ece4,24);}

/* central plaza: fountain ringed by colour, halfway */
(function(){A=K.at(750,-16,0);A.cyl(M.stone,0,0,0,7.4,7.6,.55,CREAM,48).cyl(M.glass,0,.5,0,6.9,6.9,.09,0x4f8ea0,48).cyl(M.stone,0,.5,0,2.4,2.7,.8,CREAM,30).cyl(M.glass,0,1.28,0,2.2,2.2,.06,0x4f8ea0,30).lathe(M.stone,0,1.2,0,[[.6,0],[.3,.4],[.25,1.3],[1.1,1.7],[1.15,1.8],[0,1.75]],WHITE,24);
  var jm=new T.MeshBasicMaterial({color:0xe6f4fa,transparent:true,opacity:.34,depthWrite:false}),jets=[];for(k=0;k<12;k++){var a=k*PI/6,g=new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(Math.cos(a)*6,.5,Math.sin(a)*6),new T.Vector3(Math.cos(a)*4.6,4.6,Math.sin(a)*4.6),new T.Vector3(Math.cos(a)*2,1.3,Math.sin(a)*2)),12,.05,5);jets.push(K.mesh(g,jm,K.pos(750,-16,0),0));}
  K.ticks.push(function(dt,t){jets.forEach(function(j,i){j.scale.y=.80+.20*Math.sin(t*1.7+i*1.05);j.updateMatrix();j.matrixWorldNeedsUpdate=true;});});
  [[742,-9.5,3],[746,-8.6,8],[755,-8.8,1],[759,-10.5,12],[750,-8.2,6]].forEach(function(p,n){K.person(p[0],p[1],0,p[2],H,'stand',{pose:['phone','none','point'][n%3]});});K.sign(728,-8.6,1.3,2.8,'CENTRAL PLAZA','HALLS 1-13','#2f5da6','#ffffff',.2);})();

/* food zone, shuttle bay, stage at the end */
[[1296,'KATHIYAWADI THALI',0xb8452e],[1309,'FARSAN',0xe09a28],[1322,'CHAI',0x3c8a4a],[1335,'KULFI · FALOODA',0xa8325c]].forEach(function(q,n){A=K.at(q[0],15,0,-H);
  A.box(M.stone,0,0,0,10,.16,5,CREAM).box(M.plaster,0,.16,-1.5,9.6,3,.2,0xf3e4cc).box(M.paint,0,.16,1.5,9.4,.98,.55,q[2]).box(M.stone,0,1.14,1.5,9.6,.08,.8,WHITE).box(M.glow,0,2.95,.6,8,.06,.16,0xfff0d0);[-4.7,4.7].forEach(function(x){A.box(M.plaster,x,.16,0,.2,3,3.2,0xf3e4cc);});A.shape(M.cloth,0,3.16,-2.4,[[-5.2,0],[5.2,0],[0,1.9]],4.6,q[2]);
  K.panel(q[0],15-2.4,3.7,4.6,.62,board(4.6,.62,q[1],'',hex(q[2])),{ry:-H,glow:.4});K.person(q[0]+1.5,15.5,.16,n*3+2,H,'stand');K.person(q[0]-1.2,11.6,0,n*5+1,-H,'stand',{pose:'cup'});K.person(q[0]+.4,11.4,0,n*5+4,-H,'stand');});
for(k=0;k<3;k++)K.bus(60+k*13,-28,0,0xf4f2ec,HUES[k]);K.run(M.lane,[[-32,.0],[-24,.0]],48,100,8,0xd9d4cc);
(function(){A=K.at(1430,-26,0,H);A.box(M.paint,0,0,0,22,1.2,12,0x23262c).box(M.paint,0,1.2,-5.6,22,8,.4,0x1b2a40).box(M.metal,-11.2,0,5.6,.5,10,.5,0xc9ccd0).box(M.metal,11.2,0,5.6,.5,10,.5,0xc9ccd0).box(M.metal,0,9.6,5.6,23,.5,.5,0xc9ccd0).box(M.metal,-11.2,9.6,0,.5,.5,11.6,0xc9ccd0).box(M.metal,11.2,9.6,0,.5,.5,11.6,0xc9ccd0);for(k=0;k<9;k++)A.cyl(M.lamp,-9.6+k*2.4,9.1,5.6,.22,.16,.5,0xffffff,12);
  K.panel(1430,-26+(-5.6+.25)*-1-10.7,5.4,20,7,board(20,7,'CULTURE STAGE','GARBA · FOLK MUSIC · NIGHTLY','#a8325c'),{ry:H,glow:.55});
  for(k=0;k<14;k++)K.person(1421+(k%7)*3,-(12+(k/7|0)*2.4),0,k*3+1,H,'stand',{pose:k%5===0?'phone':'none'});[[1427,2],[1430,6],[1433,9]].forEach(function(p){K.person(p[0],-24,1.2,p[1],-H,'stand',{pose:'wave'});});})();
/* parked shuttles */
[[392,8.6],[884,-8.9],[1210,8.8]].forEach(function(q){A=K.at(q[0],q[1],0);A.box(M.paint,0,.35,0,1.35,.42,3.0,WHITE).box(M.paint,0,.77,-1.25,1.35,.5,.35,0xe0522a).box(M.cloth,0,.77,-.1,1.2,.34,.5,0x5a4030).box(M.cloth,0,.77,.9,1.2,.34,.5,0x5a4030).box(M.cloth,0,1.0,.15,1.2,.5,.1,0x5a4030).box(M.cloth,0,1.0,1.18,1.2,.5,.1,0x5a4030).box(M.paint,0,2.0,0,1.45,.08,3.0,0xe0522a).box(M.glow,-.45,.85,-1.44,.18,.14,.03,0xfff2d8).box(M.glow,.45,.85,-1.44,.18,.14,.03,0xfff2d8);[-1,1].forEach(function(s){[-1,1].forEach(function(z){A.cyl(M.metal,s*.64,.77,z*1.36,.022,.022,1.25,STEEL,8).cyl(M.paint,s*.58,.28,z*.98,.28,.28,.2,0x1c1d1f,18,[0,0,-s*H]);});});});

/* planting */
var tr=[];for(d=44;d<390;d+=13)[-1,1].forEach(function(s){if((s>0&&d>126&&d<176)||(s>0&&d>338&&d<366)||(s<0&&d>290&&d<312))return;tr.push([d%26<13?'palm':'neem',d+rnd()*3,s*(11+rnd()*3),.78+rnd()*.2]);});
for(d=420;d<1480;d+=40)tr.push(['neem',d,-(84+rnd()*20),1.1],['peepal',d+20,84+rnd()*20,1.1]);K.trees(tr);
for(d=50;d<390;d+=24)[-1,1].forEach(function(s){K.planter(d,s*7.4,0xe8e2d6,HUES[(d/24|0)%6]);});
/* far city blocks */
for(d=0;d<1700;d+=90){K.block(d,-(150+rnd()*40),H,40+rnd()*20,21+rnd()*21,18,[CREAM,0xe3d3c0,0xd9c6b4][(rnd()*3)|0]);K.block(d+40,150+rnd()*40,-H,40+rnd()*20,21+rnd()*21,18,[CREAM,0xe3d3c0,0xd9c6b4][(rnd()*3)|0]);}

/* visitors: thicker towards the plaza */
for(i=0,d=44;d<1470;d+=(d>400&&d<1100?16:24)+rnd()*7,i++){var s=i%2?1:-1,o=[13,3,2,8,0,6,12,1,10,4][i%10];
  if(i%3===0)K.person(d,s*4.75,0,o,0,'walk',{pose:['bag','none','phone'][i%4%3]},i%4<2?1:-1);
  else{K.person(d,s*4.85,0,o,s>0?-H:H,'stand',{pose:['none','bag','phone','cup'][i%4]});K.person(d+.95,s*5.0,0,o+5,(s>0?-H:H)+(s>0?.6:-.6),'stand',{pose:i%2?'bag':'none'});}}
[[140,3],[350,9],[560,6],[770,1],[1050,12],[1260,4]].forEach(function(p){K.person(p[0]+.4,5.62,0,p[1],H,'sit',{seated:true});});
});
