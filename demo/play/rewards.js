/* Rewards, coupons, sharing and admin mode.
   The game never waits for any of this. The server is asked only when a mission
   is won, a share is made or opened, or the player opens Coupons; ride counts are
   sent once as the page closes. If the server is down, the game plays as before.
   Server side: /api/play.js */
(function(){
'use strict';
var T=window.BoozT||function(s){return s;},gu=function(){return window.BoozLang&&BoozLang()==='gu';};
var $=function(id){return document.getElementById(id);};
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
function store(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function uuid(){
  if(crypto.randomUUID)return crypto.randomUUID();
  var b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;
  return [].map.call(b,function(x,i){return (i===4||i===6||i===8||i===10?'-':'')+(x+256).toString(16).slice(1);}).join('');
}
var DEVICE=load('booz-device-v1');if(!DEVICE){DEVICE=uuid();store('booz-device-v1',DEVICE);}
var ADMIN=load('booz-admin-v1'),admin=!!(window.boozAdmin&&boozAdmin());
var query=new URLSearchParams(location.search),SHARE=/^\w{8}$/.test(query.get('s')||'')?query.get('s'):null;
var newPlayer=!localStorage.getItem('booz-ride-v1');
if(SHARE)store('booz-from-v1',SHARE);

var SAY={
  not_configured:'Coupons are not switched on yet. Your win is saved on this phone.',
  offline:'No connection. Your win is saved on this phone, try again.',
  server:'Something went wrong. Your win is saved on this phone, try again.',
  too_many:'Too many tries. Please wait a little and try again.',
  bad_mobile:'Enter a 10-digit Indian mobile number.',
  bad_run:'This ride could not be checked. Play one more round.',
  mobile_used_today:'This number already has a coupon today. Come back tomorrow.',
  phone_used_today:'This phone has reached its coupons for today. Come back tomorrow.',
  offers_paused:'No offer is running right now. Your win is saved on this phone.',
  pass_ended:'Admin mode has ended. Open a new link from the admin app.'};
function say(code){return T(SAY[code]||SAY.server);}
function api(what,body){
  var ctl=window.AbortController?new AbortController():null,timer=ctl&&setTimeout(function(){ctl.abort();},12000);
  return fetch('/api/play?do='+what,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:ctl?ctl.signal:undefined,cache:'no-store'})
    .then(function(r){return r.json().catch(function(){return {error:r.status===404?'not_configured':'server'};}).then(function(d){if(!r.ok)throw d&&d.error?d:{error:'server'};return d;});},
      function(){throw {error:'offline'};})
    .finally(function(){clearTimeout(timer);});
}

/* ================= looks ================= */
var css=document.createElement('style');
css.textContent=
'.rw{margin-top:12px;border:2px dashed rgba(255,176,32,.65);border-radius:18px;padding:14px 15px;background:rgba(255,150,20,.1)}.rw.plain{border:1px solid var(--line);background:rgba(255,255,255,.05);font-size:13.5px;line-height:1.45;color:var(--muted)}.rw.plain b{color:#fff}'+
'.rw h3{margin:0;font-size:22px;font-weight:900;font-style:italic;line-height:1.15;color:#ffe1a8}.rw p{margin:6px 0 0;font-size:13.5px;line-height:1.45;color:var(--muted)}.rw p b{color:#fff}'+
'.rw-num{display:flex;align-items:center;margin-top:12px;height:50px;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.08);padding:0 14px;font-weight:800;font-size:17px;gap:8px}'+
'.rw-num input{flex:1;min-width:0;border:0;outline:0;background:none;color:#fff;font:800 17px Archivo,sans-serif;letter-spacing:.06em;user-select:text;-webkit-user-select:text}.rw-num:focus-within{border-color:var(--orange2);box-shadow:0 0 0 1px var(--orange2)}.rw-num input::placeholder{color:rgba(243,217,189,.6);font-weight:600;letter-spacing:0}'+
'.rw-check{display:flex;gap:10px;align-items:flex-start;margin-top:11px;font-size:13px;line-height:1.4;color:var(--muted)}.rw-check input{flex:none;width:20px;height:20px;margin:0;accent-color:var(--orange)}'+
'.rw-go{display:block;width:100%;min-height:52px;margin-top:12px;border-radius:14px;font-weight:900;font-size:16.5px;color:#fff;background:linear-gradient(180deg,#ff8a2a,#f04e12)}.rw-go:disabled{opacity:.6}'+
'.rw-link{padding:8px 0;font-weight:800;font-size:13px;color:#bfeaff;text-decoration:underline;text-underline-offset:3px}.rw-err{min-height:18px;margin-top:8px;font-size:13px;line-height:1.4;font-weight:700;color:#ffb4a0}'+
'.cp{margin-top:12px;border-radius:20px;overflow:hidden;background:#fff8ee;color:#24121f;text-align:center;user-select:text;-webkit-user-select:text}.cp-top{padding:12px 16px 11px;background:linear-gradient(180deg,#ff8a2a,#f04e12);color:#fff;font-weight:900;font-size:18px;line-height:1.25}.cp.gold .cp-top{background:linear-gradient(180deg,#ffe27a,#e0a100);color:#3d2600}'+
'.cp-body{padding:14px 16px 15px}.cp svg{display:block;width:min(196px,56vw);margin:0 auto;background:#fff;padding:10px;border-radius:12px;box-sizing:border-box}.cp-code{margin-top:9px;font-size:27px;font-weight:900;letter-spacing:.06em}.cp-meta{margin-top:5px;font-size:13px;line-height:1.5;color:#6b5360}.cp-meta b{color:#24121f}'+
'.cp-tag{display:inline-block;margin-top:9px;padding:5px 10px;border-radius:8px;background:#24121f;color:#ffb020;font-size:12px;font-weight:800}.cp.off{opacity:.62}.cp.off svg{display:none}'+
'.rw-over{position:fixed;inset:0;z-index:20;background:rgba(16,8,26,.72);backdrop-filter:blur(8px);display:grid;place-items:end center;padding:12px;padding-bottom:calc(var(--safe-b) + 12px)}.rw-over.hidden{display:none}.rw-over h2{margin:2px 0 0;font-size:28px;font-weight:900;font-style:italic;line-height:1.05}.rw-x{width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.09);font-size:18px;flex:none;color:var(--ink)}'+
'.rw-over ul{margin:12px 0 0;padding-left:19px;font-size:14px;line-height:1.5;color:var(--muted)}.rw-over li{margin:5px 0}.rw-over h4{margin:16px 0 0;font-size:15px}'+
'.rw-row{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:52px;margin-top:8px;padding:9px 14px;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.07);font-weight:800;font-size:14.5px;text-align:left;text-decoration:none;color:var(--ink)}.rw-row small{display:block;margin-top:2px;font-weight:600;font-size:12px;line-height:1.35;color:var(--muted)}.rw-row i{font-style:normal;color:var(--orange2)}.rw-row.wa{background:#1fa855;border-color:#1fa855;color:#fff;justify-content:center;font-size:16px}'+
'#adminChip{position:fixed;z-index:11;right:14px;top:calc(var(--safe-t) + 58px);min-height:36px;padding:0 13px;border-radius:99px;background:#ffb020;color:#2b1600;font-weight:900;font-size:12.5px;letter-spacing:.06em}#couponBtn i{font-style:normal;margin-left:6px;color:var(--orange2)}';
document.head.appendChild(css);

/* ================= the win and the coupons kept on this phone ================= */
var win=load('booz-win-v1'),mine=load('booz-coupons-v1',[]),box=document.createElement('div'),offer=null,L=null,after=null;
if(!Array.isArray(mine))mine=[];
function remember(c){mine=[c].concat(mine.filter(function(x){return x.code!==c.code;})).slice(0,20);store('booz-coupons-v1',mine);badge();}
function stateOf(c){return c.state==='active'&&new Date(c.expires)<new Date()?'expired':c.state;}
function live(){return mine.filter(function(c){return stateOf(c)==='active';});}
function badge(){var b=$('couponBtn'),n=live().length+(win?1:0);if(b)b.innerHTML='<span>Coupons</span>'+(n?'<i>'+n+'</i>':'');}
function when(d){return new Date(d).toLocaleDateString(gu()?'gu-IN':'en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'});}
function couponHtml(c){
  var s=stateOf(c),ok=s==='active',where=gu()?c.where_gu:c.where;
  return '<div class="cp'+(c.kind==='golden'?' gold':'')+(ok?'':' off')+'"><div class="cp-top" data-keep>'+esc(gu()&&c.title_gu||c.title)+'</div><div class="cp-body">'+
    '<svg viewBox="0 0 '+(+c.qr.n)+' '+(+c.qr.n)+'" role="img" aria-label="Coupon QR code" shape-rendering="crispEdges"><path d="'+esc(c.qr.d)+'"/></svg>'+
    '<div class="cp-code" data-keep>'+esc(c.code)+'</div><div class="cp-meta">'+(ok?
      '<span>Valid until</span> <b data-keep>'+when(c.expires)+'</b>'+(where&&where.length?'<br><span>At:</span> <b data-keep>'+esc(where.join(', '))+'</b>':'')+'<br><span>Show this to Booz staff before you book.</span>':
      '<b>'+(s==='redeemed'?'Used':s==='expired'?'Expired':'Cancelled')+'</b>')+'</div>'+
    (c.source==='live'?'':'<div class="cp-tag">'+(c.source==='admin'?'TEST coupon · no real ride':'DEMO coupon · not valid for a real ride yet')+'</div>')+'</div></div>';
}
function formHtml(){
  return '<div class="rw"><h3>'+(win.golden?'Mission complete + Golden find!':'You won free minutes!')+'</h3>'+
    '<p data-keep>'+(offer?esc(gu()&&offer.title_gu||offer.title)+' '+esc(T('Valid '+offer.days+' days.')):'')+'</p>'+
    (win.golden&&(admin||offer&&(offer.golden||[]).indexOf(win.level)>=0)?'<p>You found the Golden Scooter, so this coupon enters the lucky draw. Limited number every day.</p>':'')+
    (offer&&offer.demo||admin?'<div class="cp-tag">'+(admin?'TEST coupon · no real ride':'DEMO coupon · not valid for a real ride yet')+'</div>':'')+
    '<form novalidate><label class="rw-num"><span>+91</span><input name="m" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="16" placeholder="Mobile number" aria-label="Mobile number" value="'+esc(load('booz-mobile-v1',''))+'"></label>'+
    '<label class="rw-check"><input type="checkbox" name="ok"><span>Send me Booz offers on this number (optional)</span></label>'+
    '<button class="rw-go">Save my coupon</button><div class="rw-err" role="alert"></div></form>'+
    '<p style="margin:0">One coupon per person per day. Your number is used only for this coupon unless you tick the box.</p><button type="button" class="rw-link" data-terms>Offer terms</button></div>';
}
/* one card, shown under the result of a ride or inside the Coupons sheet */
function draw(into,fresh){
  if(into)into.appendChild(box);
  if(fresh)box.innerHTML=couponHtml(fresh);
  else if(win){
    box.innerHTML=formHtml();
    if(!offer)api('offer').then(function(o){offer=o;store('booz-golden-at-v1',{day:new Date().toDateString(),at:o.golden||[]});if(win&&!busy&&!typed())draw();},function(e){
      var x=box.querySelector('.rw-err');if(!x||admin&&e.error==='offers_paused')return;x.textContent=say(e.error);
      if(e.error==='not_configured'||e.error==='offers_paused')box.querySelector('.rw-go').disabled=true;});
  }else box.innerHTML='';
}
function typed(){var i=box.querySelector('input[name=m]');return i&&document.activeElement===i;}
var busy=false;
box.addEventListener('submit',function(e){
  e.preventDefault();if(busy||!win)return;
  var f=e.target,go=f.querySelector('.rw-go'),err=f.querySelector('.rw-err'),m=f.m.value.replace(/\D/g,'').replace(/^0+/,'').replace(/^91(?=\d{10}$)/,'');
  if(!/^[6-9]\d{9}$/.test(m)){err.textContent=say('bad_mobile');f.m.focus();return;}
  busy=true;go.disabled=true;go.textContent=T('Saving…');err.textContent='';
  api('claim',{claim:win.claim,device:DEVICE,mobile:m,level:win.level,golden:!!win.golden,run:win.run,lang:gu()?'gu':'en',marketing:f.ok.checked,share:load('booz-from-v1'),pass:admin?ADMIN.pass:undefined}).then(function(d){
    busy=false;store('booz-mobile-v1',m);win=null;store('booz-win-v1',null);remember(d.coupon);draw(null,d.coupon);
    if(d.already)box.insertAdjacentHTML('afterbegin','<div class="rw plain">You already have a coupon today. Here it is again.</div>');
    if(L){if(d.coupon.kind==='golden')L.sfx.golden();else L.sfx.combo();}
    if(after)after(); /* the Coupons sheet redraws its list */
  },function(x){busy=false;go.disabled=false;go.textContent=T('Save my coupon');err.textContent=say(x.error);if(x.error==='pass_ended')leave(true);});
});
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-terms]'))terms();});

/* ================= sheets ================= */
function sheet(id,label){
  var o=document.createElement('div');o.id=id;o.className='rw-over hidden';o.setAttribute('role','dialog');o.setAttribute('aria-label',label);
  o.innerHTML='<div class="pass-card"><div class="pass-head"><div><div class="eyebrow">BOOZ</div><h2>'+label+'</h2></div><button class="rw-x" aria-label="Close">✕</button></div><div class="rw-in"></div></div>';
  document.body.appendChild(o);
  var inner=o.querySelector('.rw-in'),api={el:o,body:inner,open:function(){o.classList.remove('hidden');o.querySelector('.rw-x').focus({preventScroll:true});},close:function(){o.classList.add('hidden');if(api.onclose)api.onclose();}};
  o.addEventListener('click',function(e){if(e.target===o||e.target.closest('.rw-x'))api.close();});
  o.addEventListener('keydown',function(e){e.stopPropagation();if(e.key==='Escape')api.close();}); /* typing here never steers */
  if(window.BoozWatch)BoozWatch(o);
  return api;
}
var CS=sheet('couponSheet','My coupons'),TS=sheet('termsSheet','Offer terms'),SS=sheet('shareSheet','Challenge a friend');
TS.el.style.zIndex=22;
function listCoupons(){
  var order=live().concat(mine.filter(function(c){return stateOf(c)!=='active';}).slice(0,5));
  CS.body.innerHTML='<div class="rw-win"></div>'+order.map(couponHtml).join('')+
    (!order.length&&!win?'<div class="rw plain" style="margin-top:14px">No coupons yet. Finish all 3 mission objectives to win free ride minutes.</div>':'')+
    '<button class="rw-link" data-terms>Offer terms</button>';
  if(win)draw(CS.body.querySelector('.rw-win'));
}
function openCoupons(){
  offer=null;after=listCoupons;listCoupons();CS.open();
  if(mine.length)api('coupons',{device:DEVICE,codes:mine.map(function(c){return c.code;})}).then(function(d){
    d.coupons.forEach(function(c){mine=mine.map(function(x){return x.code===c.code?c:x;});});store('booz-coupons-v1',mine);badge();if(!typed()&&!busy)listCoupons();},function(){});
}
CS.onclose=function(){after=null;};
function terms(){
  TS.body.innerHTML='<h4>Extra minutes coupon</h4><ul><li>Book at least the paid minutes on the coupon. The free minutes are added to the same ride.</li><li>One coupon per person per day, one per booking.</li></ul>'+
    '<h4>Golden Scooter coupon</h4><ul><li>The Golden Scooter appears randomly. Limited number every day.</li><li>No purchase needed. One per person in 30 days.</li></ul>'+
    '<h4>All coupons</h4><ul><li>Valid until the date shown, at participating Booz locations, if a scooter is available.</li><li>Cannot be combined with another offer, discount or membership.</li><li>No cash, refund, exchange or transfer. Unused free minutes expire.</li><li>Booz may cancel coupons from cheating or duplicate accounts.</li></ul>'+
    '<h4>Your number</h4><ul><li>We keep your mobile number to give you the coupon and stop misuse. Booz sends offers only if you agree.</li><li>To have your number removed, ask at any Booz location.</li></ul>';
  TS.open();
}

/* ================= challenge a friend: one short link ================= */
function share(run){
  var P=L.P(),ghost=P.record.map(function(s){return [Math.round(s.lat*100/(L.path()?3:1)),Math.round(s.d)];}),out=SS.body;
  out.innerHTML='<div class="rw plain" style="margin-top:14px">Making your link…</div>';SS.open();
  function show(link,text){
    out.innerHTML='<p style="font-size:14.5px;line-height:1.5;color:var(--muted)">Your friend rides the same place against your ghost.</p>'+
      '<a class="rw-row wa" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(text+'\n'+link)+'">Send on WhatsApp</a>'+
      '<button class="rw-row" data-a="copy"><span>Copy link</span></button>'+(navigator.share?'<button class="rw-row" data-a="more"><span>More apps</span></button>':'');
    out.onclick=function(e){var b=e.target.closest('[data-a]');if(!b)return;
      if(b.dataset.a==='more')navigator.share({title:'BOOZ Ride the City',text:text,url:link}).catch(function(){});
      else navigator.clipboard.writeText(link).then(function(){b.firstChild.textContent=T('Copied');},function(){b.firstChild.textContent=link;});};
  }
  var score=run.score.toLocaleString('en-IN'),text=gu()?'BOOZ Ride the City: '+L.levelName()+' પર મારો સ્કોર '+score+'. મને હરાવી બતાવો!':'BOOZ Ride the City: I scored '+score+' at '+L.levelName()+'. Beat me!';
  api('share',{level:L.level(),model:L.model().id,name:L.riderName(),score:run.score,time:run.time,ghost:ghost})
    .then(function(d){show(location.origin+'/demo/?s='+d.id+'&level='+L.level(),text);},
      function(){out.innerHTML='<div class="rw plain" style="margin-top:14px">Could not make a race link. You can still share the game.</div>';var note=out.innerHTML;show(location.origin+'/demo/?level='+L.level(),text);out.querySelector('p').outerHTML=note;});
}
function openShared(){
  api('ghost&s='+SHARE).then(function(g){
    L.loadGhost({name:g.name,model:g.model,score:g.score,time:g.seconds,samples:g.ghost.map(function(p){return {lat:p[0]/100,d:p[1]};})},false);
    note('<b data-keep>'+esc(g.name)+'</b> <span>challenged you. Score to beat:</span> <b data-keep>'+g.score.toLocaleString('en-IN')+'</b>',7000);
  },function(){note('<span>This race link has ended. Enjoy the ride!</span>',4000);});
}
function note(html,ms){var m=$('lockMsg');m.innerHTML=html;m.classList.add('on');setTimeout(function(){m.classList.remove('on');},ms);}

/* ================= counts, sent once as the page closes ================= */
var tally={};
function count(m){if(admin)return;var k=m+'|'+(L?L.level():'');tally[k]=(tally[k]||0)+1;}
function flush(){
  var ev=Object.keys(tally).map(function(k){var p=k.split('|');return {m:p[0],l:p[1],n:tally[k]};});
  if(!ev.length||!navigator.sendBeacon)return;tally={};navigator.sendBeacon('/api/play?do=stats',JSON.stringify({ev:ev}));
}
document.addEventListener('visibilitychange',function(){if(document.hidden)flush();});
window.addEventListener('pagehide',flush);
count('open');if(SHARE&&newPlayer)count('share_new');

/* ================= admin mode =================
   A manager opens a signed link from the admin app. The server turns it into a pass
   for this phone. Every place opens, and coupons are TEST coupons without limits.
   The pass is what the server trusts; unlocking places on the phone is worth nothing. */
/* A branch preview on Vercel (or this computer) can open admin mode without the
   database: places, Night Glow and "no crashes" only, no coupons. The public
   site has a different address, so ?admin=preview does nothing there. */
var PREVIEW=/^(localhost|127\.0\.0\.1)$|^booz-game-.+\.vercel\.app$/.test(location.hostname);
function enter(link){
  if(link==='preview'&&PREVIEW){store('booz-admin-v1',{name:'Preview',until:Date.now()+30*864e5});query.delete('admin');location.replace('/demo/'+(query.toString()?'?'+query:''));return;}
  history.replaceState(null,'','/demo/');note('<span>Opening admin mode…</span>',9000);
  api('pass',{link:link}).then(function(d){store('booz-admin-v1',{pass:d.pass,name:d.name,until:Date.now()+d.days*864e5});location.replace('/demo/');},
    function(e){note('<span>'+(e.error==='link_ended'?'This admin link has ended. Make a new one in the admin app.':say(e.error))+'</span>',6000);});
}
function leave(stay){store('booz-admin-v1',null);if(!stay)location.replace('/demo/');}
var opt=load('booz-admin-opt-v1',{crash:false,golden:false});
window.boozNoCrash=function(){return admin&&opt.crash;};
function adminPanel(){
  var AS=sheet('adminSheet','Admin mode'),chip=document.createElement('button');
  chip.id='adminChip';chip.textContent='ADMIN';chip.setAttribute('aria-label','Admin mode');document.body.appendChild(chip);
  function row(a,t,s,v){return '<button class="rw-row" data-a="'+a+'"><span>'+t+'<small>'+s+'</small></span>'+(v==null?'':'<i>'+(v?'ON':'OFF')+'</i>')+'</button>';}
  function render(){
    AS.body.innerHTML='<p style="margin:12px 0 4px;font-size:14px;line-height:1.5;color:var(--muted)">Every place is open. '+(ADMIN.pass?'Coupons made here are test coupons: no daily limit, no real ride, not counted in reports.':'This is a preview, so there are no coupons.')+'</p>'+
      (ADMIN.pass?row('win','Win a mission now','Opens the reward step without riding')+
      row('golden','Golden coupon','Every win gives the Golden coupon',opt.golden):'')+
      row('crash','No crashes','Ride through people without ending the ride',opt.crash)+
      row('reset','Start as a new player','Clears missions, stamps and best score on this phone')+
      row('leave','Leave admin mode','Back to the normal game');
  }
  var sure=false;
  AS.body.addEventListener('click',function(e){
    var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;
    if(a==='golden'||a==='crash'){opt[a]=!opt[a];store('booz-admin-opt-v1',opt);render();}
    else if(a==='win'){won({time:90,d:1500,rings:3,over:1,bell:3,score:4000,model:L?L.model().id:''});AS.close();openCoupons();}
    else if(a==='reset'){if(!sure){sure=true;b.querySelector('small').textContent=T('Tap again to clear');return;}['booz-missions-v1','booz-ride-v1','booz-win-v1','booz-coupons-v1'].forEach(function(k){store(k,null);});location.replace('/demo/');}
    else leave();
  });
  chip.addEventListener('click',function(){sure=false;render();AS.open();});
  return chip;
}
var chip=admin?adminPanel():null;

/* ================= into the game ================= */
function won(run){
  if(!win)win={claim:uuid(),golden:false};
  win.run=run;win.level=L?L.level():'sabarmati';win.golden=win.golden||found||(admin&&opt.golden);
  if(admin)win.golden=opt.golden;
  if(found){found=false;store('booz-golden-find-v1',null);}store('booz-win-v1',win);offer=null;badge();
}
var found=!!load('booz-golden-find-v1'),pending=false;
function runNow(){var P=L.P();return {time:P.time,d:P.d,rings:P.rings,over:P.overtakes,bell:P.rung?P.rung.size:0,score:Math.max(0,Math.round(P.score)),model:L.model().id};}
/* saved at once, so leaving the ride early never loses a win */
document.addEventListener('booz-round-done',function(){pending=true;count('mission');won(runNow());});
window.BoozPlay={share:function(run){if(!L)return false;share(run);return true;}};
document.addEventListener('booz-lang',function(){badge();if(!CS.el.classList.contains('hidden'))listCoupons();else if(win&&box.isConnected)draw();});
if(query.get('admin'))enter(query.get('admin'));

BoozLook.add('rewards',function(look){
  L=look;badge();
  $('couponBtn').addEventListener('click',openCoupons);
  if(SHARE)openShared();
  var last='',ride=null,foundIn=null;
  function result(crashed){
    var into=$(crashed?'rewardCrash':'rewardBox');
    if(pending){pending=false;won(runNow());}
    if(win)draw(into);
    else{box.innerHTML='<div class="rw plain"><b>Finish all 3 objectives</b> <span>to win free ride minutes at Booz.</span></div>';into.appendChild(box);}
  }
  return {update:function(){
    var s=L.state(),P=L.P();
    if(P.golden&&P!==foundIn){foundIn=P;found=true;store('booz-golden-find-v1',1);}
    if(s===last)return;last=s;
    if(chip)chip.style.display=s==='home'?'':'none';
    if(s==='ride'&&P!==ride){ride=P;count('ride');}
    if(s==='finish'){var c=L.crashed();count(c?'crash':'finish');setTimeout(function(){result(c);},60);}
  }};
});
})();
