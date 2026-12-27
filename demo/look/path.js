/* Routes that turn, climb, split and jump. A place listed here replaces the
   gentle default line: the game still thinks in d (metres along) and lat
   (metres right of centre), this file turns that into a real road with
   bends, a flyover, forks and ramps. Only Resort Escape uses it so far.
   Loaded up front (about 9 KB) because rings, riders and the camera need the
   line before the place itself has arrived. Plain numbers, no Three.js. */
(function(){
'use strict';
function smooth(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
function lerp(a,b,t){return a+(b-a)*t;}
function make(o){
  /* ---- centre line: curvature per metre, softened, then integrated ---- */
  var A=-120,B=1700,N=B-A+1,k=new Float64Array(N),ks=new Float64Array(N),X=new Float64Array(N),Z=new Float64Array(N),W=new Float64Array(N),i,j,s;
  o.bends.forEach(function(b){for(i=b[0]-A;i<b[1]-A;i++)k[i]=b[2];});
  for(i=0;i<N;i++){for(s=0,j=-14;j<=14;j++)s+=k[Math.max(0,Math.min(N-1,i+j))];ks[i]=s/29;}
  X[-A]=0;Z[-A]=0;W[-A]=0;
  for(i=-A;i<N-1;i++){W[i+1]=W[i]+(ks[i]+ks[i+1])/2;var m=(W[i]+W[i+1])/2;X[i+1]=X[i]-Math.sin(m);Z[i+1]=Z[i]-Math.cos(m);}
  for(i=-A;i>0;i--){X[i-1]=X[i]+Math.sin(W[i]);Z[i-1]=Z[i]+Math.cos(W[i]);W[i-1]=W[i];}
  function at(a,d){var q=Math.max(0,Math.min(N-1.001,d-A)),n=Math.floor(q);return a[n]+(a[n+1]-a[n])*(q-n);}
  var HW=o.hw,F=o.forks;
  F.forEach(function(f){f.e=function(d){return smooth((d-f.d0)/f.ease)*smooth((f.d1-d)/f.ease);};
    f.s0=f.d0;while(!open(f,f.s0))f.s0++;f.s1=f.d1;while(!open(f,f.s1))f.s1--;});      /* where the branches part and meet */
  function half(f,e){return lerp(HW,f.hw,e);}
  function open(f,d){var e=f.e(d),gap=Math.abs(f.b[1].off-f.b[0].off)*e;return gap>2*half(f,e);}
  function fork(d){for(var i=0;i<F.length;i++)if(d>F[i].d0&&d<F[i].d1)return F[i];return null;}
  function near(f,d,lat){var e=f.e(d),b=0,m=1e9;for(var i=0;i<f.b.length;i++){var q=Math.abs(lat-f.b[i].off*e);if(q<m){m=q;b=i;}}return b;}
  function parted(f,d){return d>=f.s0&&d<=f.s1;}
  /* road height; off the road it is the ground, so scenery stands on it */
  function height(d,lat){lat=lat||0;var f=fork(d),h=o.rise(d);
    if(!f)return Math.abs(lat)<=HW+.8?h:0;
    var e=f.e(d),w=half(f,e)+.8,b=near(f,d,lat);
    if(!parted(f,d))return h;
    return Math.abs(lat-f.b[b].off*e)<=w?h+(f.b[b].h?f.b[b].h(d):0):0;}
  function set(p,d,lat,y){lat=lat||0;var w=at(W,d),x=at(X,d),z=at(Z,d);
    if(d<A||d>B-1){var q=d<A?d-A:d-B+1;x-=Math.sin(w)*q;z-=Math.cos(w)*q;}
    p.x=x+Math.cos(w)*lat;p.z=z-Math.sin(w)*lat;p.y=y||0;return p;}
  function lane(f,i,d){return f.b[i].off*f.e(d);}
  var M={id:o.id,HW:HW,forks:F,ramps:o.ramps,boosts:o.boosts,gaps:o.gaps,fork:fork,parted:parted,near:near,lane:lane,half:half,smooth:smooth,rise:o.rise,height:height,
    raw:set,pos:function(p,d,lat,y){return set(p,d,lat,(y||0)+height(d,lat));},yaw:function(d){return at(W,d);},curve:function(d){return at(ks,d);},
    /* rideable limits at this spot, for the branch you are on */
    bounds:function(d,lat){var f=fork(d),m=o.margin,r={minLabel:o.label,maxLabel:o.label};
      if(!f){r.min=-HW+m;r.max=HW-m;return r;}
      var e=f.e(d),w=half(f,e),n=f.b.length;
      if(!parted(f,d)){r.min=f.b[0].off*e-w+m;r.max=f.b[n-1].off*e+w-m;return r;}
      var c=lane(f,near(f,d,lat),d);r.min=c-w+m;r.max=c+w-m;return r;},
    hold:function(d,lat,ref,rl){var f=fork(ref);if(!f||!fork(d))return lat;var c=lane(f,near(f,ref,rl),d),w=half(f,f.e(d))-.4;return parted(f,ref)?Math.max(c-w,Math.min(c+w,lat)):lat;},
    /* where shared things go: rings and the golden scooter on one branch, other riders on the calm one */
    seat:function(d,lat){var f=fork(d);if(!f)return lat;var i=f.seat(lat);return lane(f,i,d)+lat*.5;},
    carry:function(d,lat){var f=fork(d);return f?lane(f,f.calm,d)+lat*lerp(1,.52,f.e(d)):lat;},
    quiet:function(d){return o.quiet.some(function(q){return d>q[0]&&d<q[1];});},      /* no strollers or cones here */
    /* distance to the nearest road surface edge; low = only stretches on the ground */
    away:function(x,z,low,d0,d1){var m=1e9;for(var d=d0==null?-60:d0;d<=(d1==null?1520:d1);d+=6){if(low&&height(d,0)>1&&!fork(d))continue;
        var f=fork(d),w=HW;if(f){var e=f.e(d);w=Math.abs(f.b[0].off)*e+half(f,e);}
        var q=d-A,n=Math.floor(q),a=x-X[n],b=z-Z[n];q=Math.sqrt(a*a+b*b)-w;if(q<m)m=q;}return m;}
  };
  M.ride=rider(M);
  return M;
}
/* ---- ramps, air and tricks. IO: score, toast, sound and hit from the game ---- */
function rider(M){
  var G=9.4;
  return function(P,dt,IO){
    var f=M.fork(P.d),i,r,on=null;
    /* long bends push outwards: lean and steer against them */
    var push=M.curve(P.d)*P.speed*P.speed*.17;
    if(!P.fly)P.lat+=push*dt;
    P.bank=(P.bank||0)+(Math.max(-.34,Math.min(.34,M.curve(P.d)*P.speed*P.speed*.045))-(P.bank||0))*Math.min(1,dt*4);
    /* which way at the forks */
    M.forks.forEach(function(q){if(P.d>q.d0-46&&P.d<q.d0&&P._fk!==q){P._fk=q;IO.toast('PICK A ROUTE',q.hint);IO.sfx.tick();}});
    if(f&&M.parted(f,P.d)){P._br=f.b[M.near(f,P.d,P.lat)];P._bf=f;}
    else if(P._br&&P.d>P._bf.s1){IO.score(P._br.pts,P._br.name);P._br=null;}
    for(i=0;i<M.boosts.length;i++){r=M.boosts[i];if(P.d>=r.d&&P.d<r.d+5&&Math.abs(P.lat-r.lat)<r.w/2&&P._bo!==r){P._bo=r;P.boost=1.5;P.speed=Math.max(P.speed,16);IO.sfx.near();IO.burst(P,14,0x35c4f2);}}
    if(P.boost>0){P.boost-=dt;P.slowT=0;P.speed+=(Math.max(P.speed,18.5)-P.speed)*Math.min(1,dt*3);}
    if(!P.fly){
      for(i=0;i<M.ramps.length;i++){r=M.ramps[i];if(P.d>=r.d&&P.d<r.d+r.len&&Math.abs(P.lat-r.lat)<r.w/2)on=r;}
      if(on){var t=(P.d-on.d)/on.len;P.speed=Math.max(P.speed,14.5);P.air=on.h*Math.pow(t,1.6);P.pitch=Math.atan(on.h*1.6*Math.pow(t,.6)/on.len);P._ramp=on;}
      else if(P._ramp){                                                     /* over the lip, or off its side */
        var lip=P.d>=P._ramp.d+P._ramp.len;P.fly=true;P.vy=lip?P._ramp.vy:0;if(lip){P.air=P._ramp.h;P.speed=Math.min(P.speed,22);}P.airT=0;P.tricks=0;P.trick=null;P.steerWas=IO.steer;P.brakeWas=IO.brake;P._ramp=null;
        if(lip){IO.sfx.ring(P.combo);if(!P._told){P._told=1;IO.toast('IN THE AIR','STEER = 360 SPIN · BRAKE = BACKFLIP');}}
      }else{P.pitch=(P.pitch||0)*Math.pow(.001,dt);P.air=0;}
      return;
    }
    /* flying: speed is kept, every press starts one trick */
    P.airT+=dt;P.vy-=G*dt;P.air+=P.vy*dt;P.pitch+=(-.10-P.pitch)*Math.min(1,dt*1.6);
    var st=Math.abs(IO.steer)>.45,was=Math.abs(P.steerWas)>.45;
    if(P.trick){P.trick.t+=dt/P.trick.T;
      if(P.trick.t>=1){P.tricks++;IO.score(P.trick.flip?500:300,P.trick.flip?'BACKFLIP':'360 SPIN');IO.sfx.combo();P.trick=null;}}
    if(!P.trick&&P.air>.35){
      if(IO.brake&&!P.brakeWas)P.trick={flip:1,t:0,T:.82};
      else if(st&&(!was||P.airT>.22&&!P.tricks))P.trick={dir:IO.steer>0?-1:1,t:0,T:.68};}
    P.steerWas=IO.steer;P.brakeWas=IO.brake;
    var a=P.trick?M.smooth(P.trick.t)*Math.PI*2:0;P.flip=P.trick&&P.trick.flip?a:0;P.spin=P.trick&&P.trick.dir?a*P.trick.dir:0;
    if(P.air<=0&&P.vy<0){
      var bad=P.trick&&P.trick.t<.80,late=P.trick&&!bad;
      if(late){P.tricks++;IO.score(P.trick.flip?500:300,P.trick.flip?'BACKFLIP':'360 SPIN');}
      P.fly=false;P.air=0;P.vy=0;P.flip=P.spin=0;P.trick=null;P.pitch=0;P.stunts=(P.stunts||0)+(P.tricks||0);P.jumps=(P.jumps||0)+1;
      IO.thump(.2);IO.burst(P,18,0xd8b48e);
      if(bad)IO.hit('ROUGH LANDING · FINISH THE TRICK');
      else if(!P.tricks&&P.airT>.9)IO.score(100,'BIG AIR');
    }
  };
}
/* ---- Resort Escape: 1500 m, about 460 degrees of turning, one spiral flyover
   that crosses its own road, a two-way and a three-way split, four ramps ---- */
var S=smooth;
window.BOOZ_PATHS={resort:make({id:'resort',hw:5.5,margin:.62,label:'RAIL HIT · SLOWED DOWN',
  bends:[[110,251,-1/90],[491,727,1/50],[897,1023,1/80],[1363,1468,1/55]],
  rise:function(d){return d<505||d>905?0:6.5*S((d-505)/215)*S((905-d)/108);},
  quiet:[[250,410],[486,912],[1024,1360]],
  forks:[
    {d0:262,d1:402,ease:44,hw:3.6,calm:0,seat:function(){return 0;},hint:'LEFT: POOL BRIDGE · RIGHT: JUMP GARDEN',
      b:[{off:-8.6,name:'POOL BRIDGE',pts:150,h:function(d){return 3.5*S((d-294)/34)*S((370-d)/34);}},{off:8.6,name:'JUMP GARDEN',pts:200}]},
    {d0:1036,d1:1256,ease:46,hw:3.3,calm:2,seat:function(l){return l<0?0:2;},hint:'LEFT: SKYWAY · MIDDLE: STUNTS · RIGHT: PALM WALK',
      b:[{off:-12.6,name:'SKYWAY',pts:200,h:function(d){return 5.2*S((d-1068)/56)*S((1224-d)/56);}},{off:0,name:'STUNT LINE',pts:300},{off:12.6,name:'PALM WALK',pts:100,h:function(d){return 1.25*S((d-1122)/18)*S((1170-d)/18);}}]}],
  ramps:[{d:316,len:6,h:1.15,vy:5.7,lat:8.6,w:4.4},{d:1092,len:5,h:.95,vy:5.0,lat:0,w:5.4},{d:1131,len:8,h:1.65,vy:6.6,lat:0,w:6.7},{d:1282,len:9,h:2.1,vy:7.6,lat:0,w:4.6}],
  boosts:[{d:300,lat:8.6,w:4},{d:1078,lat:0,w:5},{d:1123,lat:0,w:6},{d:1266,lat:0,w:4}],
  gaps:[{d0:1140,d1:1152,branch:1}]
})};
})();
