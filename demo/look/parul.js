/* BOOZ look kit: Parul University, Limda, Waghodia (Vadodara). Compressed
   ride from the colonnaded main gate past the administrative block and
   library, PU Circle, academic blocks, temple, food court and courts to the
   hostels and the campus hospital. Morning, between lectures. */
BoozLook.addPlace('parul',function(K){
'use strict';
var M=K.M,T=K.T,L=K.L,PI=Math.PI,H=PI/2,rnd=K.rnd,d,i,k,A;
var PEACH=0xf8d9bb,CREAM=0xf7ecd9,WHITE=0xf4f1ea,BRICK=0xc9775a,STEEL=0x3b4046;

/* ground, path, service roads behind the lawns */
K.run(M.soil,[[-420,-.35],[-70,-.12],[70,-.12],[420,-.35]],-240,2100,30,0xe6d2ae);
K.run(M.grass,[[-24,-.03],[-6.02,-.03]],-60,1544,8,0xb9d88c);K.run(M.grass,[[6.02,-.03],[24,-.03]],-60,1544,8,0xb9d88c);
/* interlocking concrete pavers, joints fading out with distance */
var paver=K.scan('lane',2.4,.09,7.4,{macro:.6,normal:.7,env:.8,key2:'paver',extra:['vec2 pv=vec2(vPath.x/0.56,vPath.z/0.28);pv.x+=0.5*mod(floor(pv.y),2.0);vec2 pw=max(fwidth(pv),vec2(0.001));vec2 pf=0.5-abs(fract(pv)-0.5);',
  'float pj=1.0-min(smoothstep(0.012,0.012+pw.x*1.2+0.01,pf.x),smoothstep(0.024,0.024+pw.y*1.2+0.02,pf.y));float pk=1.0-smoothstep(0.25,0.9,pw.y);',
  'diffuseColor.rgb*=1.0-0.42*pj*pk;diffuseColor.rgb*=1.0+pk*0.16*(fract(sin(dot(floor(pv),vec2(12.9898,78.233)))*43758.5)-0.5);'].join('')});
K.path({mat:paver,slab:0xd9cfc6,band:0xb9543c,kerb:0xf2ece0,kerb2:0xd9a184,h:.22});K.run(paver,[[-.9,.02],[.9,.02]],-60,1544,4,0xc47a60);
K.dock();K.lamps(44,1490,32,-5.95,true);
for(d=62;d<1480;d+=64){K.bench(d,5.62,-H);K.bin(d+3,5.75);K.bench(d+34,-5.62,H);}

/* main gate: 52 m of cream columns with a pediment over the road */
(function(){A=K.at(24,0,0);var x;
  [-1,1].forEach(function(s){
    for(k=0;k<8;k++){x=s*(7.7+k*2.62);A.box(M.stone,x,0,0,1.15,.7,1.5,CREAM).lathe(M.matte,x,.7,0,[[.5,0],[.5,.2],[.40,.34],[.33,5.9],[.48,6.2],[.56,6.35],[.56,6.6]],WHITE,20);}
    A.box(M.stone,s*16.9,0,-1.1,20.4,.7,.7,CREAM).box(M.matte,s*16.9,7.3,0,20.6,.9,1.7,CREAM).box(M.matte,s*16.9,8.2,0,21.0,.25,2.1,WHITE).box(M.matte,s*8.0,.7,-1.0,1.6,6.6,.5,PEACH);
    A.box(M.matte,s*24.6,0,0,3.4,8.6,3.2,PEACH).box(M.matte,s*24.6,8.6,0,3.9,.35,3.7,WHITE);});
  A.box(M.matte,0,7.3,0,16.6,1.5,2.0,CREAM).box(M.matte,0,8.8,0,17.2,.25,2.5,WHITE).shape(M.matte,0,9.05,-1.0,[[-8.4,0],[8.4,0],[0,2.0]],2.0,PEACH).box(M.matte,-4.3,10.0,0,8.9,.24,2.5,WHITE,[0,0,.234]).box(M.matte,4.3,10.0,0,8.9,.24,2.5,WHITE,[0,0,-.234]);
  A.cyl(M.paint,0,9.75,1.02,.72,.72,.08,0x9c2f35,28,[H,0,0]).cyl(M.paint,0,9.75,1.08,.56,.56,.06,0xf6e6c4,28,[H,0,0]);
  var t=K.canvas(1024,104,function(g){g.fillStyle='#f3e4cb';g.fillRect(0,0,1024,104);g.fillStyle='#8c262e';g.textAlign='center';g.font='900 78px Archivo, Arial';g.fillText('PARUL UNIVERSITY',512,80);});
  K.panel(24,0,8.05,11,1.12,t,{dz:1.03,glow:.18});
  [-1,1].forEach(function(s){for(k=0;k<4;k++)K.planter(19,s*(7.4+k*2.6),0xe0a98a,0xe0407a);});})();
/* college buses waiting inside the gate */
for(k=0;k<4;k++)K.bus(52+k*13,29,0,0xf4c534,k%2?0x9c2f35:0xffffff);
K.run(M.lane,[[24.5,.0],[33,.0]],36,112,8,0xd9d4cc);

/* administrative block and central library: peach, columned, facing the lawn */
K.block(150,-36,H,64,17.5,18,PEACH,{porch:15,name:'ADMINISTRATIVE BLOCK',tank:1,bg:'#8c262e'});
K.run(M.lane,[[-22,.0],[-6.1,.0]],144,156,4,0xf0e2cc);
K.block(238,-38,H,44,14,20,0xf0b98e,{porch:12,name:'CENTRAL LIBRARY',tank:1,bg:'#8c262e'});K.run(M.lane,[[-23,.0],[-6.1,.0]],233,243,5,0xf0e2cc);
A=K.at(196,-19,0);A.cyl(M.stone,0,0,0,2.4,2.6,.3,CREAM,28).cyl(M.metal,0,.3,0,.07,.16,16,0xe8eaec,14).ball(M.metal,0,16.4,0,.16,.16,.16,0xd2b25a);K.flag(196,-19,13.6,5.4,3.6,K.tricolour(),.3);

/* academic blocks */
[[190,34,-H,52,17.5,18,CREAM,'ENGINEERING & TECHNOLOGY'],[262,36,-H,46,21,18,0xe9d3bd,'COMPUTER SCIENCE'],[330,-35,H,54,17.5,18,0xf4dcc0,'PHARMACY'],[566,36,-H,58,21,20,CREAM,'MANAGEMENT STUDIES'],[540,-36,H,50,17.5,18,0xe8b796,'DESIGN & ARCHITECTURE'],[742,-36,H,60,21,18,0xf1dfc6,'APPLIED SCIENCES'],[826,-37,H,48,17.5,18,PEACH,'AGRICULTURE'],[690,38,-H,44,17.5,18,0xecc3a0,'NURSING']].forEach(function(b,n){
  K.block(b[0],b[1],b[2],b[3],b[4],b[5],b[6],{porch:n%2?0:11,name:b[7],tank:1,bg:n%3?'#8c262e':'#23415c'});K.run(M.lane,b[1]<0?[[b[1]+b[5]/2+5,.0],[-6.1,.0]]:[[6.1,.0],[b[1]-b[5]/2-5,.0]],b[0]-3,b[0]+3,6,0xeee4d4);});
/* further blocks close the view */
for(d=60;d<1480;d+=74){K.block(d+rnd()*20,-(86+rnd()*26),H,42+rnd()*18,14+rnd()*12,16,[CREAM,PEACH,0xe3d3c0][(rnd()*3)|0]);K.block(d+30+rnd()*20,84+rnd()*28,-H,42+rnd()*18,14+rnd()*12,16,[CREAM,0xe9c3a2,0xe3d3c0][(rnd()*3)|0]);}

/* PU Circle: the round garden at the centre of campus */
(function(){A=K.at(440,24,0);A.cyl(M.stone,0,-.05,0,15.6,15.7,.45,CREAM,56).cyl(M.grass,0,.36,0,15,15,.08,0xa9d07c,56).cyl(M.stone,0,.4,0,5.4,5.5,.4,0xe0a98a,40).cyl(M.glass,0,.75,0,4.9,4.9,.08,0x5f93a5,40).cyl(M.stone,0,.4,0,1.5,1.8,2.2,CREAM,24);
  for(k=0;k<48;k++){var a=k*PI/24;for(i=0;i<2;i++)A.ball(M.cloth,Math.cos(a)*(13.6-i*1.1),.55,Math.sin(a)*(13.6-i*1.1),.62,.34,.62,[0xd8327a,0xf2b544,0xf6efe4,0xe06a2c][(k/6|0)%4]);}
  /* the letters P and U */
  [[-1.9,2.6,.55,4.2],[-1.05,6.25,1.3,.55],[-1.05,4.55,1.3,.55],[-.4,4.55,.55,2.25],[.75,2.6,.55,4.2],[1.5,2.6,1.4,.55],[2.25,2.6,.55,4.2]].forEach(function(q){A.box(M.paint,q[0],q[1],0,q[2],q[3],.9,0x9c2f35);});
  K.sign(422,8.6,1.2,2.8,'PU CIRCLE','CENTRE OF CAMPUS','#8c262e','#fff3e0',-.2);})();

/* campus temple */
(function(){A=K.at(632,-24,0,H);var s;A.box(M.stone,0,0,0,15,.7,13,CREAM).box(M.stone,0,.7,0,14,.25,12,WHITE);for(k=0;k<4;k++)A.box(M.stone,0,0,6.6+k*.4,4.4,.7-k*.17,.42,WHITE);
  for(k=0;k<3;k++)for(s=0;s<2;s++)A.lathe(M.stone,-2.8+k*2.8,.95,1.4+s*2.8,[[.28,0],[.28,.25],[.18,.36],[.18,2.2],[.3,2.4],[.36,2.7]],WHITE,14);
  A.box(M.stone,0,3.65,2.8,7.4,.3,4.6,CREAM).lathe(M.stone,0,3.95,2.8,[[2.1,0],[2.15,.2],[1.8,.9],[1.1,1.5],[.3,1.9],[.1,2.4],[0,2.5]],WHITE,26).box(M.stone,0,.95,-2.6,4.8,3.0,4.8,WHITE).box(M.stone,0,3.95,-2.6,5.2,.3,5.2,CREAM);
  for(k=0;k<9;k++){var f=k/9,w=4.4*(1-Math.pow(f,1.9)*.80);A.box(M.stone,0,4.25+k*.72,-2.6,w,.64,w,WHITE).box(M.stone,0,4.89+k*.72,-2.6,w+.16,.08,w+.16,CREAM).box(M.stone,0,4.25+k*.72,-2.6,w*.4,.64,w+.4,CREAM).box(M.stone,0,4.25+k*.72,-2.6,w+.4,.64,w*.4,CREAM);}
  A.lathe(M.stone,0,10.7,-2.6,[[.8,0],[1.0,.18],[.7,.4],[.4,.7],[.06,1.3],[0,1.4]],0xe8c070,20);
  K.flag(632,-26.6,12.6,1.7,.9,K.canvas(64,32,function(g){g.fillStyle='#f07a1c';g.fillRect(0,0,64,32);}),.4);K.run(M.lane,[[-17,.0],[-6.1,.0]],629,635,6,WHITE);
  K.person(633,-14,0,8,H,'stand');K.person(630.6,-12,0,4,H,'stand');})();

/* food court: stalls, umbrellas, students at tables */
[[768,'JUICE & SHAKES',0xe09a28],[781,'CHAI · MASKA BUN',0xb8452e],[794,'SOUTH INDIAN',0x2f7a4a],[807,'VADA PAV · DABELI',0x2f6da6]].forEach(function(q,n){A=K.at(q[0],23,0,-H);
  A.box(M.stone,0,0,0,11,.16,5.4,CREAM).box(M.plaster,0,.16,-1.6,10.6,3.1,.2,0xf3e4cc).box(M.plaster,-5.2,.16,0,.2,3.1,3.4,0xf3e4cc).box(M.plaster,5.2,.16,0,.2,3.1,3.4,0xf3e4cc).box(M.paint,0,.16,1.6,10.2,.98,.55,q[2]).box(M.stone,0,1.14,1.6,10.4,.08,.8,WHITE).box(M.plaster,0,3.26,-.1,11,.2,4.4,0xe2cba8).box(M.glow,0,3.1,.7,8,.06,.16,0xfff0d0);
  for(k=0;k<11;k++)A.box(M.cloth,-5+k,3.02,2.3,1,.04,2.4,k%2?0xfff4e4:q[2],[.28,0,0]);
  var t=K.canvas(512,64,function(g){g.fillStyle='#'+(0x1000000+q[2]).toString(16).slice(1);g.fillRect(0,0,512,64);g.fillStyle='#fff6e6';g.textAlign='center';g.font='900 40px Archivo, Arial';g.fillText(q[1],256,46);});K.panel(q[0],23-2.5,3.78,7.4,.92,t,{ry:-H,glow:.4});
  K.person(q[0]+1.5,23.6,.16,n*3+2,H,'stand');K.person(q[0]-1.4,19.4,0,n*5+1,-H,'stand',{pose:'cup'});K.person(q[0]+.6,19.2,0,n*5+6,-H,'stand',{pose:'phone'});
  A=K.at(q[0],12.6,0);A.cyl(M.metal,0,0,0,.03,.04,2.7,0xe8eaec,8).lathe(M.cloth,0,2.35,0,[[1.75,0],[1.0,.32],[0,.62]],q[2],8).cyl(M.paint,0,.70,0,.62,.62,.05,WHITE,22).cyl(M.metal,0,0,0,.28,.32,.05,STEEL,16);
  [0,2.1,4.2].slice(0,n%2?3:2).forEach(function(a){K.at(q[0]+Math.cos(a)*1.15,12.6+Math.sin(a)*1.15,0).cyl(M.paint,0,.02,0,.21,.17,.46,q[2],14);K.person(q[0]+Math.cos(a)*1.15,12.6+Math.sin(a)*1.15,0,(n*4+a*3|0)%14,a-H+PI,'sit',{seated:true});});});

/* courts and ground */
(function(){A=K.at(938,30,0);A.box(M.paint,0,-.02,0,30,.05,17,0x2f6f8f).box(M.paint,0,.03,0,28,.012,15,0xb5563a);
  [[0,7.5,28,.08],[0,-7.5,28,.08],[14,0,.08,15],[-14,0,.08,15],[0,0,.08,15],[8.2,2.45,5.8,.08],[8.2,-2.45,5.8,.08],[-8.2,2.45,5.8,.08],[-8.2,-2.45,5.8,.08]].forEach(function(q){A.box(M.paint,q[0]+(q[0]===8.2?2.9:q[0]===-8.2?-2.9:0),.045,q[1],q[2],.008,q[3],0xffffff);});
  [-1,1].forEach(function(s){A.cyl(M.metal,s*14.8,0,0,.09,.11,3.3,STEEL,10).box(M.metal,s*14.3,3.2,0,1.3,.10,.10,STEEL).box(M.paint,s*13.65,2.8,0,.05,1.05,1.8,0xf4f4f0).geo(M.metal,new T.TorusGeometry(.23,.02,6,20),s*13.35,3.02,0,0xe05a20,[H,0,0]);});
  for(k=-8;k<=8;k++)K.at(938+k*2.4,13.2,0).cyl(M.metal,0,0,0,.035,.035,3.2,0x4d6b58,8);[1.0,2.1,3.2].forEach(function(y){K.at(938,13.2,0).box(M.metal,0,y,0,.05,.05,38.4,0x4d6b58);});
  [[934,24,7],[938,29,11],[941,33,6],[936,36,13],[943,27,0]].forEach(function(p){K.person(p[0],p[1],.03,p[2],rnd()*6,'stand',{pose:'point'});});
  K.run(M.grass,[[-78,-.02],[-24,-.02]],900,1040,10,0xc6da90);A=K.at(970,-50,0);A.box(M.soil,0,0,0,3.2,.03,20,0xe8cfa2);[-1,1].forEach(function(s){for(k=-1;k<2;k++)A.cyl(M.paint,k*.12,.03,s*9.5,.018,.018,.72,0xe8c890,8);});
  [900,1040].forEach(function(d){A=K.at(d,-26,0);A.cyl(M.metal,0,0,0,.14,.24,15,0xc9ccd0,12).box(M.metal,0,14.6,0,2.8,1.4,.2,0xc9ccd0);for(k=0;k<6;k++)A.box(M.lamp,-1+k%3,14.75+(k>2?.65:0),.14,.6,.45,.1,0xffffff);});
  [[958,-49,5],[979,-51,2],[966,-40,8],[984,-62,10]].forEach(function(p){K.person(p[0],p[1],0,p[2],rnd()*6,'stand');});K.sign(912,-8.6,1.2,2.8,'SPORTS GROUND','CRICKET · FOOTBALL · COURTS','#23415c','#ffffff',.2);})();

/* hostels: tall, with laundry-hung galleries; then the campus hospital */
[[1092,-37,H,'BOYS HOSTEL'],[1160,37,-H,'GIRLS HOSTEL'],[1176,-37,H,'ATAL BHAVAN'],[1246,38,-H,'TEACHERS HOSTEL']].forEach(function(b,n){A=K.block(b[0],b[1],b[2],58,24.5,17,n%2?0xf0c7a2:0xf3e6d2,{name:b[3],tank:1,bg:'#23415c'});
  for(k=1;k<7;k++){A.box(M.stone,0,k*3.5+.3,9.5,56,.16,1.9,CREAM).box(M.metal,0,k*3.5+1.4,10.4,56,.06,.06,STEEL).box(M.metal,0,k*3.5+.95,10.4,56,.04,.04,STEEL);for(i=0;i<9;i++)if(rnd()<.6)A.box(M.cloth,-26+i*6.3+rnd()*2,k*3.5+.75,10.45,.7+rnd()*.5,.62,.03,[0xd8542a,0x2e8a8a,0xf2b544,0x3a4a7a,0xf3ead8,0xb8325a][(rnd()*6)|0]);}});
K.block(1372,-40,H,76,21,22,WHITE,{porch:18,name:'PARUL SEVASHRAM HOSPITAL',tank:1,bg:'#1f6d72'});K.run(M.lane,[[-24,.0],[-6.1,.0]],1362,1382,5,0xf0ece4);
A=K.at(1352,-20,0);A.box(M.paint,0,.45,0,2.0,1.9,5.0,0xffffff).box(M.glass,0,1.5,-1.9,2.03,.7,1.1,0x22303a).box(M.paint,0,1.1,.3,2.04,.22,3.6,0xc0281e).box(M.glow,0,2.35,-1.2,1.3,.16,.3,0x5aa0ff);[-1,1].forEach(function(s){[-1.6,1.5].forEach(function(z){A.cyl(M.paint,s*.82,.38,z,.38,.38,.24,0x1c1d1f,18,[0,0,-s*H]);});});
K.block(1400,38,-H,60,17.5,18,PEACH,{porch:12,name:'CONVENTION CENTRE',tank:1,bg:'#8c262e'});

/* planting: royal avenue near the gate, shade trees after it */
var tr=[],busy=[[36,112,1],[138,162,-1],[228,248,-1],[420,460,1],[622,644,-1],[760,816,1],[914,962,1],[1345,1390,-1]];
for(d=38;d<1490;d+=13)[-1,1].forEach(function(s){var q=d+(s>0?6:0);if(busy.some(function(b){return b[2]===s&&q>b[0]&&q<b[1];}))return;tr.push([d<330?'palm':['neem','gulmohar','peepal','young'][(rnd()*4)|0],q+rnd()*3,s*(10.5+rnd()*3),d<330?.95:.68+rnd()*.24]);if(rnd()<.35)tr.push([['neem','peepal'][(rnd()*2)|0],q,s*(56+rnd()*16),.95+rnd()*.3]);});
K.trees(tr);
for(d=40;d<1480;d+=26){K.planter(d,-7.2,0xe0a98a,[0xe0407a,0xf2b544,0xffffff][(d/26|0)%3]);if(d%52<26)K.planter(d+13,7.2,0xe0a98a,[0xf2b544,0xe0407a][(d/52|0)%2]);}
for(d=118;d<1460;d+=112){K.sign(d,d/112%2<1?8.4:-8.4,1.2,2.5,['WELCOME WEEK','TECH FEST','INNOVATION DAY','CAREER FAIR'][(d/112|0)%4],['MAIN LAWN','HALL 2','LIBRARY','AUDITORIUM'][(d/112|0)%4],['#23415c','#b8452e','#2f7a4a'][(d/112|0)%3],'#ffffff',d/112%2<1?-.2:.2);}

/* students: pairs and threes at the edges, some walking to class */
for(i=0,d=40;d<1470;d+=25+rnd()*8,i++){var s=i%2?1:-1,o=[7,11,3,13,6,10,2,1,12,0][i%10];
  if(i%3===0)K.person(d,s*4.75,0,o,0,'walk',{pose:['bag','none','phone'][i%4%3]},i%4<2?1:-1);
  else{K.person(d,s*4.85,0,o,s>0?-H:H,'stand',{pose:['phone','bag','none','cup'][i%4]});K.person(d+.95,s*5.0,0,o+4,(s>0?-H:H)+(s>0?.6:-.6),'stand',{pose:i%2?'bag':'none'});if(i%4===1)K.person(d+.4,s*5.9+s*.35,0,o+9,s>0?-H:H,'stand');}}
[[62,5.62,3],[126,5.62,11],[254,5.62,7],[382,5.62,6],[510,5.62,1],[1022,5.62,12],[1214,5.62,10]].forEach(function(p){K.person(p[0]+.4,p[1],0,p[2],H,'sit',{seated:true});});
});
