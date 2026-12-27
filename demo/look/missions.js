/* Missions are the main loop. A round is exactly three objectives,
   one per category — Bell, Overtake, Rings (never two of a kind, no
   3-bell + 9-bell in the same set). Objectives stay for the whole
   round: finished ones stay ticked across rides until all three are
   done. That completes the round, unlocks the next group of spots
   (Round 1: Expo + Parul, Round 2: Nadabet + Devka, Round 3: Atal
   Sarovar) and brings in the next tier of each category. The round
   card is not on the start screen: it fills the briefing sheet shown
   when a round starts (RIDE at its bottom, then the countdown); the
   HUD button opens the full list and
   pauses the ride. Stars never change score or ghosts; a finished
   round is what wins a coupon (demo/play/rewards.js).
   Cost: DOM only, no draw calls. */
BoozLook.add('missions',function(L){
'use strict';
var KEY='booz-missions-v1',S={stars:0,active:[],next:{},round:1,unlocks:0,doneIds:[]};
var saved={};
try{saved=JSON.parse(localStorage.getItem(KEY)||'{}');Object.assign(S,saved);}catch(e){}
/* saves from before rounds: stars meant everything was open — keep it */
if(saved.unlocks==null&&S.stars>0){S.unlocks=3;S.round=Math.max(S.round||1,4);}
if(!Array.isArray(S.doneIds))S.doneIds=[];
var UNLOCK_GROUPS=[['Expo','Parul'],['Nadabet','Devka'],['Atal Sarovar']];
function keep(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
/* cat: bell | over | rings — one active mission per category, always.
   n: target, get: progress this ride. Tiers cycle within a category. */
var M=[
 {id:'bell3',cat:'bell',t:'Ring the bell for 3 people',n:3,s:1,get:function(P){return P.rung?P.rung.size:0;}},
 {id:'bell6',cat:'bell',t:'Ring the bell for 6 people',n:6,s:2,get:function(P){return P.rung?P.rung.size:0;}},
 {id:'bell9',cat:'bell',t:'Ring the bell for 9 people',n:9,s:3,get:function(P){return P.rung?P.rung.size:0;}},
 {id:'over1',cat:'over',t:'Make 1 clean overtake',n:1,s:1,get:function(P){return P.overtakes;}},
 {id:'over2',cat:'over',t:'Make 2 clean overtakes',n:2,s:2,get:function(P){return P.overtakes;}},
 {id:'over3',cat:'over',t:'Make 3 clean overtakes',n:3,s:3,get:function(P){return P.overtakes;}},
 {id:'rings3',cat:'rings',t:'Ride through 3 photo rings',n:3,s:1,get:function(P){return P.rings;}},
 {id:'rings5',cat:'rings',t:'Ride through 5 photo rings',n:5,s:2,get:function(P){return P.rings;}},
 {id:'rings8',cat:'rings',t:'Ride through all 8 photo rings',n:8,s:3,get:function(P){return P.rings;}}];
var CATS=['bell','over','rings'];
var by={};M.forEach(function(m){by[m.id]=m;});
var RANK=[[0,'Learner'],[5,'City Rider'],[15,'Smooth Rider'],[30,'Street Star'],[60,'Booz Legend']];
function rank(){var r=RANK[0];RANK.forEach(function(q){if(S.stars>=q[0])r=q;});return r[1];}
var R={P:null,done:{},list:[],ended:false,round:S.round||1};
/* exactly one Bell, one Overtake, one Rings — in that order. An old
   saved set (any other mix) is rebuilt category by category. */
function fill(){
  if(!S.next||typeof S.next!=='object')S.next={};
  var kept=Array.isArray(S.active)?S.active:[];
  S.active=CATS.map(function(cat){
    var cur=kept.filter(function(i){return by[i]&&by[i].cat===cat;})[0];
    if(cur)return cur;
    var tiers=M.filter(function(m){return m.cat===cat;});
    var idx=(S.next[cat]>=0?S.next[cat]:0)%tiers.length;
    S.next[cat]=idx+1;
    return tiers[idx].id;
  });
}
function list(){return S.active.map(function(i){return by[i];});}

/* ---- UI ---- */
var css=document.createElement('style');
css.textContent='#missPill{position:absolute;left:50%;top:calc(var(--safe-t) + 96px);transform:translateX(-50%);opacity:0;transition:opacity .3s;pointer-events:none;'+
 'background:rgba(24,14,34,.72);border:1px solid var(--line);color:#fff}'+
 '#missPill{border-radius:99px;padding:9px 16px;font-weight:800;font-size:14px;white-space:nowrap;border-color:var(--orange2)}'+
 '#missPill.on{opacity:1}#missBtn{pointer-events:auto;height:46px;padding:0 10px;border-radius:14px;background:rgba(24,14,34,.55);border:1px solid var(--line);color:#fff;font-family:inherit;font-weight:800;font-size:15px;line-height:1.15;text-align:center;cursor:pointer}#missBtn small{display:block;font:700 10px "Archivo Narrow",sans-serif;letter-spacing:.12em;color:var(--muted)}#missSheet{position:fixed;inset:0;z-index:16;display:grid;place-items:center;padding:20px;background:rgba(14,8,22,.5)}#missSheet.hidden{display:none}#missSheet .card{position:relative;width:min(360px,100%);max-height:calc(100dvh - 40px);overflow-y:auto;background:rgba(28,17,40,.96);border:1px solid var(--line);border-radius:20px;padding:18px 18px 16px;color:#fff}#missSheet h2{margin:0 48px 10px 0;font-size:22px;font-weight:900;font-style:italic}#missSheet .miss{padding:9px 0;font-size:15px}#missClose{position:absolute;top:8px;right:8px;width:46px;height:46px;border:0;border-radius:14px;background:rgba(255,255,255,.1);color:#fff;font-size:26px;line-height:1;cursor:pointer}'+
 '.miss{display:flex;justify-content:space-between;gap:12px;padding:4px 0;font-size:14px;line-height:1.3;font-weight:600}.miss i{font-style:normal;color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}'+
 '.miss.ok,.miss.ok i{color:var(--orange2)}#missPill b,.miss-rank b{color:var(--orange2)}.miss-rank{font-size:13px;color:var(--muted);margin-top:5px}'+
 '@media (max-height:480px){#missPill{top:calc(var(--safe-t) + 88px)}}';
document.head.appendChild(css);
function el(id,parent){var e=document.createElement('div');e.id=id;parent.appendChild(e);return e;}
var hud=document.getElementById('hud'),pill=el('missPill',hud);
pill.setAttribute('role','status');
var btn=document.createElement('button');btn.id='missBtn';btn.setAttribute('aria-label','Mission round: pause and show the 3 objectives');
var pb=document.getElementById('pauseBtn');pb.parentNode.insertBefore(btn,pb);
var sheet=el('missSheet',document.body);sheet.className='hidden';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Mission round objectives');
sheet.innerHTML='<div class="card"><h2 id="missTitle">Round 1 missions</h2><button id="missClose" aria-label="Close and keep riding">×</button><div id="missList"></div></div>';
var open=false;
function count(){var n=R.list.filter(function(m){return R.done[m.id];}).length,h='<small>ROUND '+R.round+'</small>'+n+'/3';if(btn.innerHTML!==h)btn.innerHTML=h;}
function allOpen(){return S.unlocks>=3||!!(window.boozAdmin&&boozAdmin());}
/* the last place is earned by riding clean, not by rounds */
function openFoot(s){return boozLocOpen('resort')?'All spots unlocked'+s+'finish all 3 for the next round':
  'Ride all 8 places without a hit'+s+'unlock <b>Resort Escape</b> ('+boozClean()+'/8)';}
function unlockLine(){
  if(allOpen())return '<div class="miss-rank">'+openFoot(' — ')+'</div>';
  return '<div class="miss-rank">Finish all 3 → unlock <b>'+UNLOCK_GROUPS[S.unlocks].join(' + ')+'</b></div>';
}
/* the round card in the briefing sheet: full objective lines */
function renderHome(){
  var card=document.getElementById('missionCard');if(!card)return;
  var done={};S.doneIds.forEach(function(id){done[id]=1;});
  var objs=list().map(function(m){
    var ok=done[m.id];
    return '<div class="mc-obj'+(ok?' done':'')+'"><span>'+(ok?'✓ ':'○ ')+m.t+'</span><i>'+stars(m.s)+'</i></div>';
  }).join('');
  var foot=allOpen()?openFoot(' · '):
    'Finish all 3 → unlock <b>'+UNLOCK_GROUPS[S.unlocks].join(' + ')+'</b>';
  card.innerHTML='<div class="mc-head"><b>ROUND '+S.round+' · FINISH ALL 3</b><span>★ '+S.stars+'</span></div>'+
    '<div class="mc-row">'+objs+'</div><div class="mc-foot">'+foot+'</div>';
}
function show(){var st=L.state();if(open||(st!=='ride'&&st!=='count'))return;open=true;
  document.getElementById('missTitle').textContent='Round '+R.round+' missions';
  document.getElementById('missList').innerHTML=rows()+unlockLine()+rankLine();sheet.classList.remove('hidden');hold();document.getElementById('missClose').focus({preventScroll:true});}
/* opened in the countdown: the ride is held the moment it would start */
function hold(){if(L.state()==='ride'){L.setPaused(true);document.getElementById('pauseMenu').classList.add('hidden');}}
function hide(){if(!open)return;open=false;sheet.classList.add('hidden');if(L.state()==='pause')L.setPaused(false);}
btn.addEventListener('click',show);document.getElementById('missClose').addEventListener('click',hide);
function stars(n){return '★★★'.slice(0,n);}
function rows(){var P=L.P();
  return R.list.map(function(m){var ok=R.done[m.id],v=Math.max(0,Math.min(m.n,m.get(P)));
    return '<div class="miss'+(ok?' ok':'')+'"><span>'+(ok?'✓ ':'')+m.t+'</span><i>'+(ok||m.n===1?stars(m.s):v+'/'+m.n+(m.unit||''))+'</i></div>';}).join('');}
function rankLine(){var nx=RANK.filter(function(q){return q[0]>S.stars;})[0];
  return '<div class="miss-rank"><b>★ '+S.stars+' · '+rank()+'</b>'+(nx?' · '+(nx[0]-S.stars)+' more for '+nx[1]:'')+'</div>';}
var q=[],busy=false;
function say(h){q.push(h);if(!busy)pump();}
function pump(){if(!q.length){busy=false;return;}busy=true;pill.innerHTML=q.shift();pill.classList.add('on');
  setTimeout(function(){pill.classList.remove('on');setTimeout(pump,320);},2100);}
function win(m){
  if(R.done[m.id])return;
  var was=rank();
  R.done[m.id]=1;S.stars+=m.s;
  if(S.doneIds.indexOf(m.id)<0)S.doneIds.push(m.id);
  say('Objective done <b>'+stars(m.s)+'</b>');
  if(R.list.every(function(x){return R.done[x.id];})){
    /* all 3 done: round complete, next group of spots unlocks,
       next tier of each category becomes the new round */
    var doneRound=R.round,group=UNLOCK_GROUPS[doneRound-1];
    S.unlocks=Math.max(S.unlocks,Math.min(3,doneRound));
    S.round=doneRound+1;S.doneIds=[];S.active=[];fill();
    say('<b>Round '+doneRound+' complete</b>');
    if(group)say('Unlocked <b>'+group.join(' + ')+'</b>');
    try{document.dispatchEvent(new Event('booz-round-done'));}catch(e){}
  }
  keep();renderHome();count();
  try{document.dispatchEvent(new Event('booz-mission-done'));}catch(e){}
  if(rank()!==was)say('New rank: <b>'+rank()+'</b>');
  L.sfx.combo();
}
function begin(P){
  fill();keep();
  R.P=P;R.ended=false;R.list=list();R.round=S.round;
  R.done={};S.doneIds.forEach(function(id){R.done[id]=1;});
  q.length=0;count();renderHome();
}
function end(){
  R.ended=true;
  var crashed=L.crashed(),b=document.getElementById(crashed?'crashBreakdown':'breakdown');
  var allDone=R.list.length&&R.list.every(function(m){return R.done[m.id];});
  var w=document.createElement('section');w.style.paddingTop='10px';
  w.innerHTML='<div class="pause-label" style="display:block;border:0;margin:0;padding:0 0 2px">ROUND '+R.round+
    (allDone?' COMPLETE':' · OBJECTIVES')+'</div>'+rows()+unlockLine()+rankLine();
  [].forEach.call(w.querySelectorAll('div'),function(d){d.style.borderBottom='0';});
  b.appendChild(w);
}
fill();keep();
R.list=list();R.round=S.round;
S.doneIds.forEach(function(id){R.done[id]=1;});
count();renderHome();
var last='';
return {update:function(dt,t){
  var P=L.P(),st=L.state();
  if(st!==last){
    if(open){if(st==='ride'&&last==='count')hold();else if(st!=='pause')hide();}
    if(st==='home'||st==='brief')renderHome();
    last=L.state();
  }
  if(st==='count'&&P!==R.P)begin(P);
  if(P!==R.P)return;
  if(st==='ride'){
    for(var i=0;i<R.list.length;i++){var m=R.list[i];if(!R.done[m.id]&&m.get(P)>=m.n)win(m);}
    count();
  }
  if(st==='finish'&&!R.ended)end();
}};
});
