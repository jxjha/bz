/* Small missions: three goals per ride. Finishing one earns stars and brings
   in the next. Stars never change score, demo minutes or ghost races, so
   every ride stays comparable. Shown only at the start, when one is done, in
   the pause menu and on the end sheets; the riding view stays clear.
   Cost: DOM only, no draw calls. */
BoozLook.add('missions',function(L){
'use strict';
var KEY='booz-missions-v1',S={stars:0,active:[],next:0,festDay:''};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
function keep(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
/* n: target, get: progress this ride. end:true is judged at the dock only. */
var M=[
 {id:'bell5',t:'Ring the bell for 5 people',n:5,s:1,get:function(P){return P.rung?P.rung.size:0;}},
 {id:'rings4',t:'Ride through 4 photo rings',n:4,s:1,get:function(P){return P.rings;}},
 {id:'over2',t:'Make 2 clean overtakes',n:2,s:1,get:function(P){return P.overtakes;}},
 {id:'combo5',t:'Reach combo ×5',n:5,s:1,get:function(P){return P.combo;}},
 {id:'far700',t:'Ride 700 m without hitting anything',n:700,s:1,unit:' m',get:function(P){return Math.floor(P.d-R.lastHit);}},
 {id:'dock',t:'Finish the ride',n:1,s:1,end:true,get:function(){return 1;}},
 {id:'rings6',t:'Ride through 6 photo rings',n:6,s:2,get:function(P){return P.rings;}},
 {id:'bell9',t:'Ring the bell for 9 people',n:9,s:2,get:function(P){return P.rung?P.rung.size:0;}},
 {id:'gold',t:'Find the golden scooter',n:1,s:2,get:function(P){return P.golden?1:0;}},
 {id:'over3',t:'Make 3 clean overtakes',n:3,s:2,get:function(P){return P.overtakes;}},
 {id:'clean',t:'Finish without hitting anything',n:1,s:2,end:true,get:function(P){return P.objectHits?0:1;}},
 {id:'eco',t:'Finish a whole ride in Eco',n:1,s:2,end:true,get:function(){return R.mode===0?1:0;}},
 {id:'combo8',t:'Reach combo ×8',n:8,s:3,get:function(P){return P.combo;}},
 {id:'park',t:'Dock with 85% precision',n:1,s:3,end:true,get:function(){var l=window._lastRun;return l&&l.dock>=85?1:0;}},
 {id:'rings8',t:'Ride through all 8 photo rings',n:8,s:3,get:function(P){return P.rings;}}];
var by={};M.forEach(function(m){by[m.id]=m;});
var RANK=[[0,'Learner'],[5,'City Rider'],[15,'Smooth Rider'],[30,'Street Star'],[60,'Booz Legend']];
function rank(){var r=RANK[0];RANK.forEach(function(q){if(S.stars>=q[0])r=q;});return r[1];}
var R={P:null,lastHit:0,hits:0,mode:null,done:{},list:[],ended:false};
function fill(){
  S.active=(Array.isArray(S.active)?S.active:[]).filter(function(i,k,a){return by[i]&&a.indexOf(i)===k;}).slice(0,3);
  if(!(S.next>=0))S.next=0;
  while(S.active.length<3){var m=M[S.next%M.length];S.next++;if(S.active.indexOf(m.id)<0)S.active.push(m.id);}
}
function dayKey(){var d=new Date();return L.fest.id+d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate();}
function list(){
  var l=S.active.map(function(i){return by[i];});
  if(L.fest&&(S.festDay!==dayKey()||R.done.fest))l.push({id:'fest',f:L.fest.id,t:'Collect 6 '+L.fest.item,n:6,s:2,get:function(){return L.fest?L.fest.got:0;}});
  return l;
}

/* ---- UI ---- */
var css=document.createElement('style');
css.textContent='#missCard,#missPill{position:absolute;left:50%;top:calc(var(--safe-t) + 96px);transform:translateX(-50%);opacity:0;transition:opacity .3s;pointer-events:none;'+
 'background:rgba(24,14,34,.72);border:1px solid var(--line);color:#fff}'+
 '#missCard{width:min(330px,calc(100vw - 32px));border-radius:16px;padding:11px 14px}#missPill{border-radius:99px;padding:9px 16px;font-weight:800;font-size:14px;white-space:nowrap;border-color:var(--orange2)}'+
 '#missCard.on,#missPill.on{opacity:1}#missCard h3{margin:0 0 5px;font:700 11.5px "Archivo Narrow",sans-serif;letter-spacing:.2em;color:var(--muted)}'+
 '.miss{display:flex;justify-content:space-between;gap:12px;padding:4px 0;font-size:14px;line-height:1.3;font-weight:600}.miss i{font-style:normal;color:var(--muted);white-space:nowrap;font-variant-numeric:tabular-nums}'+
 '.miss.ok,.miss.ok i{color:var(--orange2)}#missPill b,.miss-rank b{color:var(--orange2)}.miss-rank{font-size:13px;color:var(--muted);margin-top:5px}'+
 '@media (max-height:480px){#missCard,#missPill{top:calc(var(--safe-t) + 88px)}#missCard{left:16px;transform:none;width:300px}#missCard .miss{padding:1px 0;font-size:13px}}';
document.head.appendChild(css);
function el(id,parent){var e=document.createElement('div');e.id=id;parent.appendChild(e);return e;}
var hud=document.getElementById('hud'),card=el('missCard',hud),pill=el('missPill',hud);
pill.setAttribute('role','status');
var rule=document.querySelector('#pauseMenu .crash-rule'),lab=document.createElement('div'),box=document.createElement('div');
lab.className='pause-label';lab.textContent='MISSIONS';
var before=document.getElementById('festRow');before=before?before.previousSibling:rule;
before.parentNode.insertBefore(lab,before);before.parentNode.insertBefore(box,before);
function stars(n){return '★★★'.slice(0,n);}
function prune(){R.list=R.list.filter(function(m){return !m.f||R.done.fest||(L.fest&&L.fest.id===m.f);});}
function rows(){var P=L.P();prune();
  return R.list.map(function(m){var ok=R.done[m.id],v=Math.max(0,Math.min(m.n,m.end?0:m.get(P)));
    return '<div class="miss'+(ok?' ok':'')+'"><span>'+(ok?'✓ ':'')+m.t+'</span><i>'+(ok||m.n===1?stars(m.s):v+'/'+m.n+(m.unit||''))+'</i></div>';}).join('');}
function rankLine(){var nx=RANK.filter(function(q){return q[0]>S.stars;})[0];
  return '<div class="miss-rank"><b>★ '+S.stars+' · '+rank()+'</b>'+(nx?' · '+(nx[0]-S.stars)+' more for '+nx[1]:'')+'</div>';}
var q=[],busy=false;
function say(h){q.push(h);if(!busy)pump();}
function pump(){if(!q.length){busy=false;return;}busy=true;card.classList.remove('on');pill.innerHTML=q.shift();pill.classList.add('on');
  setTimeout(function(){pill.classList.remove('on');setTimeout(pump,320);},2100);}
function win(m){
  if(R.done[m.id])return;
  var was=rank();R.done[m.id]=1;S.stars+=m.s;
  if(m.id==='fest')S.festDay=dayKey();else S.active.splice(S.active.indexOf(m.id),1);
  keep();
  if(m.end)return; /* shown on the finish sheet instead */
  say('Mission done <b>'+stars(m.s)+'</b>');if(rank()!==was)say('New rank: <b>'+rank()+'</b>');
  L.sfx.combo();
}
function begin(P){
  fill();keep();
  R.P=P;R.lastHit=0;R.hits=0;R.mode=P.modeIdx;R.done={};R.ended=false;R.list=list();
  q.length=0;card.innerHTML='<h3>MISSIONS</h3>'+rows();card.classList.add('on');R.hideAt=null;
}
function end(){
  R.ended=true;prune();
  var crashed=L.crashed(),b=document.getElementById(crashed?'crashBreakdown':'breakdown');
  if(!crashed)R.list.forEach(function(m){if(m.end&&m.get(L.P())>=m.n)win(m);});
  var w=document.createElement('section');w.style.paddingTop='10px';w.innerHTML='<div class="pause-label" style="display:block;border:0;margin:0;padding:0 0 2px">MISSIONS</div>'+rows()+rankLine();
  [].forEach.call(w.querySelectorAll('div'),function(d){d.style.borderBottom='0';});
  b.appendChild(w);
}
var last='';
return {update:function(dt,t){
  var P=L.P(),st=L.state();
  if(st!==last){
    if(st==='pause')box.innerHTML=rows()+rankLine();
    if(st==='ride'&&last==='count')R.hideAt=t+2.6;
    if(st==='home')card.classList.remove('on');
    last=st;
  }
  if(st==='count'&&P!==R.P)begin(P);
  if(P!==R.P)return;
  if(R.hideAt!=null&&t>R.hideAt){card.classList.remove('on');R.hideAt=null;}
  if(st==='ride'){
    if(P.objectHits>R.hits){R.hits=P.objectHits;R.lastHit=P.d;}
    if(P.modeIdx!==R.mode)R.mode=null; /* mode changed mid-ride */
    prune();
    for(var i=0;i<R.list.length;i++){var m=R.list[i];if(!m.end&&!R.done[m.id]&&m.get(P)>=m.n)win(m);}
  }
  if(st==='finish'&&!R.ended)end();
}};
});
