/* Counter app: staff scan and redeem, managers see numbers and set limits, the owner does everything.
   The server checks every role again; hiding a tab here is only tidiness. */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);},main=$('main'),ME=null,PLACES=[],MODE='demo',tab='scan',stopCam=function(){};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
var SAY={bad_login:'Wrong username or password.',too_many:'Too many tries. Wait a few minutes.',not_configured:'The server is not set up yet. Add DATABASE_URL, BOOZ_SECRET and SETUP_KEY in Vercel, then open First-time setup.',bad_key:'That setup key is not right.',already_set_up:'Already set up. To reset a forgotten password, enter the existing owner username.',
 bad_username:'Username: 3 to 30 letters, numbers, dots or dashes.',bad_password:'Password needs at least 10 characters.',signed_out:'You were signed out. Sign in again.',forbidden:'Your role cannot do this.',no_coupon:'No coupon has this code. Check it letter by letter.',bad_code:'A code looks like BOOZ-7K4P9X.',bad_qr:'This QR code was not made by Booz.',
 location_off:'Coupons are switched off at this location.',pick_location:'Choose your location first.',not_active:'This coupon is already used or cancelled.',missing_text:'Fill in every field.',bad_number:'Check the numbers.',bad_date:'Check the dates.',username_taken:'That username is taken.',not_yourself:'You cannot remove your own owner access.',offline:'No connection. Nothing was changed. Try again.',server:'Something went wrong on the server. Try again.'};
function say(e){return SAY[e&&e.error]||SAY.server;}
function api(path,body){
  return fetch('/api/'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json','x-booz':'1'}:{},body:body?JSON.stringify(body):undefined})
    .catch(function(){throw {error:'offline'};}).then(function(r){return r.json().catch(function(){return {};}).then(function(d){
      if(r.ok)return d;if(r.status===404&&!d.error)d={error:'not_configured'};
      if(d.error==='signed_out'&&ME){ME=null;signIn();toast(SAY.signed_out);}throw d.error?d:{error:'server'};});});
}
function toast(t){var e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(function(){e.classList.remove('on');},2800);}
function fmt(d){return d?new Date(d).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}):'';}
function N(n){return Number(n||0).toLocaleString('en-IN');}
function form(f){var o={};[].forEach.call(f.elements,function(e){if(!e.name)return;o[e.name]=e.type==='checkbox'?e.checked:e.type==='number'?(e.value===''?null:Number(e.value)):e.value;});return o;}
/* one submit at a time, with its error under the form */
function onSubmit(f,go){f.addEventListener('submit',function(e){e.preventDefault();var b=f.querySelector('[type=submit]'),x=f.querySelector('.err');if(b.disabled)return;b.disabled=true;x.textContent='';
  go(form(f)).catch(function(er){x.textContent=er.message&&!er.error?er.message:say(er);}).then(function(){b.disabled=false;});});}
function qrSvg(q){return '<svg class="qr" viewBox="-2 -2 '+(q.n+4)+' '+(q.n+4)+'" shape-rendering="crispEdges" role="img" aria-label="QR code"><path d="'+esc(q.d)+'"/></svg>';}
function dialog(html){var d=document.createElement('dialog');d.innerHTML=html;document.body.appendChild(d);d.addEventListener('close',function(){d.remove();});d.addEventListener('click',function(e){if(e.target.closest('[data-close]'))d.close();});d.showModal();return d;}
function field(label,name,value,extra,hint){return '<label class="f">'+label+(hint?' <small>'+hint+'</small>':'')+'<input class="in" name="'+name+'" value="'+esc(value)+'" '+(extra||'')+'></label>';}
function sw(name,label,on,extra){return '<label class="sw"><input type="checkbox" role="switch" name="'+name+'"'+(on?' checked':'')+' '+(extra||'')+'><span>'+label+'</span></label>';}

/* ================= signing in ================= */
function chrome(on){$('top').hidden=$('tabs').hidden=!on;if(!on)$('mode').hidden=true;}
function signIn(){
  stopCam();chrome(false);
  main.innerHTML='<form class="card narrow" style="margin-top:8vh"><div class="brand" style="font-size:28px"><span style="color:var(--orange)">booz</span> COUNTER</div>'+field('Username','username','','autocomplete="username" autocapitalize="none" spellcheck="false" required')+field('Password','password','','type="password" autocomplete="current-password" required')+
    '<p class="err" role="alert"></p><button class="btn main big" type="submit">Sign in</button><p style="text-align:center;margin:14px 0 0"><button class="btn small" type="button" id="first">First-time setup</button></p></form>';
  onSubmit(main.querySelector('form'),function(v){return api('staff?do=login',v).then(start);});
  $('first').onclick=setup;main.querySelector('input').focus();
}
function setup(){
  main.innerHTML='<form class="card narrow" style="margin-top:5vh"><h1>First-time setup</h1><p class="hint">Creates the tables and the owner account. You need the SETUP_KEY saved in Vercel. With an existing owner username this sets a new password.</p>'+
    field('Setup key','key','','type="password" autocomplete="off" required')+field('Your name','name','','autocomplete="name" required')+field('Username','username','','autocomplete="username" autocapitalize="none" spellcheck="false" required')+field('Password','password','','type="password" autocomplete="new-password" minlength="10" required','at least 10 characters')+
    '<p class="err" role="alert"></p><button class="btn main big" type="submit">Create owner account</button><p style="text-align:center;margin:14px 0 0"><button class="btn small" type="button" id="back">Back to sign in</button></p></form>';
  onSubmit(main.querySelector('form'),function(v){return api('staff?do=setup',v).then(start);});$('back').onclick=signIn;
}
function start(){return api('staff?do=me').then(function(d){
  ME=d.me;PLACES=d.locations;setMode(d.mode);chrome(true);
  $('who').innerHTML='<button>'+esc(ME.name)+'</button>';$('who').firstChild.onclick=account;
  var t=[['scan','Scan']];if(ME.role!=='staff')t.push(['report','Report'],['offers','Offers'],['places','Places'],['find','Find coupon'],['game','Play as admin']);if(ME.role==='owner')t.push(['team','Team']);if(ME.role!=='staff')t.push(['log','History']);
  $('tabs').hidden=t.length<2;$('tabs').innerHTML=t.map(function(x){return '<button data-t="'+x[0]+'">'+x[1]+'</button>';}).join('');go('scan');
});}
function setMode(m){MODE=m;var e=$('mode');e.hidden=m==='live';e.textContent='Demo mode: new coupons are not worth a real ride.'+(ME&&ME.role==='owner'?' Switch to live under Offers.':'');}
$('tabs').addEventListener('click',function(e){var b=e.target.closest('[data-t]');if(b)go(b.dataset.t);});
var VIEWS={};
function go(t){stopCam();tab=t;[].forEach.call($('tabs').children,function(b){if(b.dataset.t===t){b.setAttribute('aria-current','page');b.scrollIntoView({block:'nearest',inline:'nearest'});}else b.removeAttribute('aria-current');});
  main.innerHTML='<p class="wait">Loading…</p>';VIEWS[t]();scrollTo(0,0);}
function fail(t){return function(e){if(ME&&tab===t){main.innerHTML='<div class="card narrow"><p class="err">'+esc(say(e))+'</p><button class="btn">Try again</button></div>';main.querySelector('button').onclick=function(){go(t);};}};}
function account(){
  var d=dialog('<h2>'+esc(ME.name)+'</h2><p class="hint">'+esc(ME.username)+' · '+ME.role+'</p><form>'+field('Current password','old','','type="password" autocomplete="current-password" required')+field('New password','password','','type="password" autocomplete="new-password" minlength="10" required','at least 10 characters')+'<p class="err" role="alert"></p><div class="row spread"><button class="btn bad" type="button" id="out">Sign out</button><span class="row"><button class="btn" type="button" data-close>Close</button><button class="btn main" type="submit">Change password</button></span></div></form>');
  d.querySelector('#out').onclick=function(){api('staff?do=logout',{}).then(function(){d.close();ME=null;signIn();},function(e){d.querySelector('.err').textContent=say(e);});};
  onSubmit(d.querySelector('form'),function(v){return api('staff?do=password',v).then(function(){d.close();toast('Password changed');});});
}

/* ================= scan and redeem ================= */
VIEWS.scan=function(){
  var saved='';try{saved=localStorage.getItem('booz-place')||'';}catch(e){}
  var open=PLACES.filter(function(p){return p.participating;}),fixed=ME.location_id,sel=fixed||(open.some(function(p){return p.id===saved;})?saved:open.length===1?open[0].id:'');
  main.innerHTML='<div class="narrow"><div id="out"></div><div id="scanner"><label class="f" style="margin:0 0 12px">Your location<select class="in" id="place"'+(fixed?' disabled':'')+'><option value="">Choose…</option>'+(fixed?PLACES.filter(function(p){return p.id===fixed;}):open).map(function(p){return '<option value="'+p.id+'"'+(p.id===sel?' selected':'')+'>'+esc(p.name)+'</option>';}).join('')+'</select></label>'+
    '<div id="cam"><button class="btn main" id="camOn">Open camera</button></div><p class="hint" id="camMsg" style="text-align:center">Point it at the QR code on the customer\'s phone.</p>'+
    '<form class="card" id="typed"><label class="f" style="margin:0">Or type the code<input class="in code" name="code" placeholder="BOOZ-" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14"></label><p class="err" role="alert"></p><button class="btn" type="submit" style="width:100%">Check code</button></form></div>'+
    '<div class="card"><h2>Your redemptions today</h2><div id="recent" class="hint">Loading…</div></div></div>';
  $('place').onchange=function(){try{localStorage.setItem('booz-place',this.value);}catch(e){}};
  $('camOn').onclick=camera;
  onSubmit($('typed'),function(v){return check(v.code);});recent();
};
function recent(){api('staff?do=recent').then(function(d){var e=$('recent');if(!e)return;
  e.innerHTML=d.rows.length?d.rows.map(function(r){return '<div class="place info"><div><b>'+esc(r.code)+'</b>'+(r.source==='live'?'':' <span class="tag">'+r.source+'</span>')+'<p>'+deal(r)+'</p></div><span>'+new Date(r.redeemed_at).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'})+'</span></div>';}).join(''):'None yet.';},function(){var e=$('recent');if(e)e.textContent='Could not load.';});}
function deal(c){return c.paid?c.paid+' paid + '+c.free+' free':c.free+' min free';}
function camera(){
  var msg=$('camMsg'),box=$('cam');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg.textContent='This browser cannot use the camera. Type the code instead.';return;}
  $('camOn').disabled=true;
  /* Android reads QR codes by itself; iPhones use the small library */
  var native=window.BarcodeDetector?BarcodeDetector.getSupportedFormats().then(function(f){return f.indexOf('qr_code')>=0?new BarcodeDetector({formats:['qr_code']}):null;}).catch(function(){return null;}):Promise.resolve(null);
  var ready=native.then(function(d){return d||window.jsQR?d:new Promise(function(ok,no){var s=document.createElement('script');s.src='/admin/jsqr.js';s.onload=function(){ok(null);};s.onerror=no;document.head.appendChild(s);});});
  Promise.all([navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280}},audio:false}),ready]).then(function(a){
    var stream=a[0],det=a[1],on=true,v=document.createElement('video'),cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true});
    stopCam=function(){on=false;stream.getTracks().forEach(function(t){t.stop();});stopCam=function(){};};
    if(!$('cam'))return stopCam();
    v.setAttribute('playsinline','');v.muted=true;v.srcObject=stream;box.innerHTML='';box.appendChild(v);box.insertAdjacentHTML('beforeend','<div class="frame"></div>');v.play();
    (function look(){
      if(!on)return;var next=function(){setTimeout(look,160);};
      if(v.readyState<2)return next();
      var found;
      if(det)found=det.detect(v).then(function(r){return r[0]&&r[0].rawValue;});
      else{var k=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight));cv.width=v.videoWidth*k;cv.height=v.videoHeight*k;g.drawImage(v,0,0,cv.width,cv.height);var r=jsQR(g.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height,{inversionAttempts:'dontInvert'});found=Promise.resolve(r&&r.data);}
      found.catch(function(){}).then(function(t){if(!on)return;if(!t)return next();stopCam();if(navigator.vibrate)navigator.vibrate(60);
        check(t).catch(function(e){result(null,e);});});
    })();
  }).catch(function(e){var b=$('camOn');if(b)b.disabled=false;msg.textContent=e&&e.name==='NotAllowedError'?'Camera access is blocked. Allow it in the browser settings, or type the code.':'The camera did not start. Type the code instead.';});
}
function check(code){return api('staff?do=lookup',{code:code}).then(function(d){result(d.coupon);});}
function facts(c){return '<div class="card"><dl class="facts"><dt>Code</dt><dd>'+esc(c.code)+'</dd><dt>Mobile</dt><dd>'+esc(c.mobile)+'</dd><dt>Won at</dt><dd>'+esc(c.won_at)+'</dd><dt>Valid until</dt><dd>'+fmt(c.expires)+'</dd>'+(c.redeemed_at?'<dt>Redeemed</dt><dd>'+fmt(c.redeemed_at)+'<br>'+esc(c.redeemed_location)+' · '+esc(c.redeemed_by)+'</dd>':'')+(c.cancel_reason?'<dt>Reason</dt><dd>'+esc(c.cancel_reason)+'</dd>':'')+'</dl></div>';}
function result(c,err,done){
  stopCam();var out=$('out');if(!out)return;$('scanner').hidden=true;var test=c&&c.source!=='live',h='';
  if(!c)h='<div class="verdict bad"><div class="mark">✕</div><h1>Not valid</h1><p>'+esc(say(err))+'</p></div>';
  else if(done)h='<div class="verdict '+(test?'test':'good')+'"><div class="mark">✓</div><h1>'+(test?'Test redeemed':'Redeemed')+'</h1><p class="deal">'+(test?'Do not give a free ride':c.paid?'Ride time: '+(c.paid+c.free)+' minutes':'Free ride: '+c.free+' minutes')+'</p>'+(test||!c.paid?'':'<p>Customer pays for '+c.paid+' minutes.</p>')+'</div>'+facts(c);
  else if(c.state==='active')h='<div class="verdict '+(test?'test':'good')+'"><h1>'+(test?'Test coupon':c.kind==='golden'?'Golden coupon':'Valid coupon')+'</h1><p class="deal">'+(c.paid?'Pay '+c.paid+' min, ride '+(c.paid+c.free)+' min':c.free+' min ride free')+'</p>'+(test?'<p>Practice only. Do not give a free ride.</p>':'')+'</div>'+facts(c)+'<p class="err" role="alert"></p><button class="btn main big" id="redeem">Redeem now</button>';
  else h='<div class="verdict bad"><div class="mark">✕</div><h1>'+({redeemed:'Already used',expired:'Expired',cancelled:'Cancelled'})[c.state]+'</h1><p>Do not give the offer.</p></div>'+facts(c);
  out.innerHTML=h+'<button class="btn" id="again" style="width:100%;margin:12px 0 18px">'+(done||!c||c.state!=='active'?'Scan next':'Back')+'</button>';
  $('again').onclick=function(){go('scan');};scrollTo(0,0);
  var b=$('redeem');if(b)b.onclick=function(){
    var at=$('place').value;if(!at){out.querySelector('.err').textContent=say({error:'pick_location'});$('scanner').hidden=false;$('place').focus();return;}
    b.disabled=true;b.textContent='Redeeming…';
    api('staff?do=redeem',{code:c.code,location:at}).then(function(d){if(navigator.vibrate)navigator.vibrate([40,40,90]);result(d.coupon,null,true);recent();},function(e){
      if(e.error==='not_valid')return result(e.coupon);b.disabled=false;b.textContent='Redeem now';
      out.querySelector('.err').textContent=e.error==='offline'?'No connection. Check the code again before giving the ride.':say(e);});
  };
}

/* ================= report ================= */
var days=14,source='';
VIEWS.report=function(){api('admin?do=summary&days='+days+(source?'&source='+source:'')).then(function(d){
  if(tab!=='report')return;
  var t=d.totals,c=d.counts,fun=[['Game opened',c.open],['Rides started',c.ride],['Missions finished',c.mission],['Coupons issued',t.issued],['Coupons redeemed',t.redeemed]],top=Math.max.apply(null,fun.map(function(f){return f[1]||0;}).concat(1));
  main.innerHTML='<div class="row spread" style="margin-bottom:14px"><h1>Report</h1><div class="row"><select class="in" id="days" style="width:auto;margin:0" aria-label="Period">'+[[1,'Today'],[7,'7 days'],[14,'14 days'],[30,'30 days'],[90,'90 days']].map(function(x){return '<option value="'+x[0]+'"'+(x[0]===days?' selected':'')+'>'+x[1]+'</option>';}).join('')+'</select><select class="in" id="src" style="width:auto;margin:0" aria-label="Coupons counted">'+[['live','Live coupons'],['demo','Demo coupons'],['admin','Admin tests']].map(function(x){return '<option value="'+x[0]+'"'+(x[0]===d.source?' selected':'')+'>'+x[1]+'</option>';}).join('')+'</select></div></div>'+
    '<div class="tiles">'+tile('Issued',t.issued,N(t.expired)+' expired unused')+tile('Redeemed',t.redeemed,t.issued?Math.round(t.redeemed/t.issued*100)+'% of issued':'')+tile('Paid bookings',t.paid_bookings,'from coupons')+tile('Free minutes given',t.free_minutes,t.paid_bookings?(t.free_minutes/t.paid_bookings).toFixed(1)+' per paid booking':'')+'</div>'+
    '<div class="card"><h2>Coupons by day</h2><div class="legend"><span><i style="background:var(--issued)"></i>Issued</span><span><i style="background:var(--redeemed)"></i>Redeemed</span></div><div class="chart" id="chart"></div><details><summary>Show as table</summary><div class="scroll"><table><tr><th>Day</th><th class="n">Issued</th><th class="n">Redeemed</th></tr>'+d.byDay.slice().reverse().map(function(r){return '<tr><td>'+day(r.day)+'</td><td class="n">'+N(r.issued)+'</td><td class="n">'+N(r.redeemed)+'</td></tr>';}).join('')+'</table></div></details></div>'+
    '<div class="cols"><div class="card"><h2>From game to counter</h2><div class="fun">'+fun.map(function(f){return '<span>'+f[0]+'</span><div class="bar" style="width:'+Math.max(.5,(f[1]||0)/top*100)+'%"></div><b>'+N(f[1])+'</b>';}).join('')+'</div><p class="hint">Game counts come from players\' phones, so treat them as close, not exact.</p></div>'+
    '<div class="card"><h2>Golden today</h2><table><tr><th>Location</th><th class="n">Given</th><th class="n">Left</th></tr>'+(d.golden.map(function(g){return '<tr><td>'+esc(g.name)+'</td><td class="n">'+g.used+'</td><td class="n">'+Math.max(0,g.cap-g.used)+'</td></tr>';}).join('')||'<tr><td colspan="3">No location is taking part.</td></tr>')+'</table><p class="hint">'+N(t.golden_issued)+' issued and '+N(t.golden_redeemed)+' redeemed in this period.</p><button class="btn '+(d.golden_paused?'main':'bad')+'" id="gp">'+(d.golden_paused?'Start Golden again':'Pause Golden now')+'</button></div></div>'+
    '<div class="cols"><div class="card"><h2>By location</h2><div class="scroll"><table><tr><th>Location</th><th class="n">Won</th><th class="n">Redeemed</th></tr>'+d.byPlace.map(function(p){return '<tr><td>'+esc(p.name)+'</td><td class="n">'+N(p.issued)+'</td><td class="n">'+N(p.redeemed)+'</td></tr>';}).join('')+'</table></div></div>'+
    '<div class="card"><h2>Sharing and return visits</h2><table><tr><td>Race links made</td><td class="n">'+N(d.shares.made)+'</td></tr><tr><td>Race links opened</td><td class="n">'+N(d.shares.opens)+'</td></tr><tr><td>New players from links</td><td class="n">'+N(c.share_new)+'</td></tr><tr><td>Customers who redeemed (all time)</td><td class="n">'+N(d.repeat.customers)+'</td></tr><tr><td>… and came back with another coupon</td><td class="n">'+N(d.repeat.again)+'</td></tr></table></div></div>'+
    '<div class="card"><h2>Export</h2><div class="row">'+(ME.role==='owner'?[['coupons','Coupons'],['players','Players'],['log','History']]:[]).concat([['daily','Game counts']]).map(function(x){return '<a class="btn small" style="display:inline-flex;align-items:center;text-decoration:none" href="/api/admin?do=export&what='+x[0]+'">'+x[1]+' (CSV)</a>';}).join('')+'</div>'+(ME.role==='owner'?'<p class="hint">Coupons and Players contain full mobile numbers. Keep the files private.</p>':'')+'</div>';
  $('days').onchange=function(){days=+this.value;VIEWS.report();};$('src').onchange=function(){source=this.value;VIEWS.report();};
  $('gp').onclick=function(){this.disabled=true;api('admin?do=settings',{golden_paused:!d.golden_paused}).then(function(){toast(d.golden_paused?'Golden is running':'Golden is paused');VIEWS.report();},function(e){toast(say(e));$('gp').disabled=false;});};
  chart($('chart'),d.byDay);
},fail('report'));};
function tile(l,v,s){return '<div class="tile"><span>'+l+'</span><b>'+N(v)+'</b><small>'+(s||'&nbsp;')+'</small></div>';}
function day(d){return new Date(d+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});}
function chart(el,rows){
  var W=Math.max(300,el.clientWidth),H=210,L=34,B=24,T=8,max=Math.max.apply(null,rows.map(function(r){return Math.max(r.issued,r.redeemed);}).concat(1));
  var raw=max/4,p=Math.pow(10,Math.floor(Math.log10(raw))),step=Math.max(1,[1,2,5,10].map(function(m){return m*p;}).filter(function(s){return s>=raw;})[0]),hi=Math.ceil(max/step)*step;
  var y=function(v){return T+(H-T-B)*(1-v/hi);},w=(W-L)/rows.length,bw=Math.max(1.5,Math.min(20,(w-2)*.36)),every=Math.ceil(rows.length/(W/64)),s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Coupons issued and redeemed for each day. The same numbers are in the table below.">';
  for(var v=0;v<=hi;v+=step)s+='<line x1="'+L+'" x2="'+W+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="'+(v?'#ece5e8':'#b9adb2')+'"/><text x="'+(L-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+N(v)+'</text>';
  function bar(x,v,c){if(!v)return '';var h=y(0)-y(v),r=Math.min(4,bw/2,h);return '<path fill="var(--'+c+')" d="M'+x+' '+y(0)+'v'+-(h-r)+'q0 '+-r+' '+r+' '+-r+'h'+(bw-2*r)+'q'+r+' 0 '+r+' '+r+'v'+(h-r)+'z"/>';}
  rows.forEach(function(r,i){var x=L+i*w,m=x+w/2;s+='<g class="g" data-i="'+i+'"><rect class="band" x="'+x+'" y="'+T+'" width="'+w+'" height="'+(H-T-B)+'"/>'+bar(m-bw-1,r.issued,'issued')+bar(m+1,r.redeemed,'redeemed')+'<rect x="'+x+'" y="0" width="'+w+'" height="'+H+'" fill="transparent"/></g>';
    if((rows.length-1-i)%every===0)s+='<text x="'+m+'" y="'+(H-6)+'" text-anchor="'+(i===rows.length-1&&rows.length>7?'end':'middle')+'"'+(i===rows.length-1&&rows.length>7?' dx="'+w/2+'"':'')+'>'+day(r.day)+'</text>';});
  el.innerHTML=s+'</svg><div class="tip" hidden></div>';var tip=el.querySelector('.tip');
  function show(e){var g=e.target.closest('.g');if(!g){tip.hidden=true;return;}var i=+g.dataset.i,r=rows[i];tip.innerHTML='<b>'+day(r.day)+'</b><br>Issued '+N(r.issued)+'<br>Redeemed '+N(r.redeemed);tip.hidden=false;
    tip.style.left=Math.max(60,Math.min(W-60,L+(i+.5)*w))+'px';tip.style.top=Math.max(64,y(Math.max(r.issued,r.redeemed))-6)+'px';}
  el.onpointermove=show;el.onpointerdown=show;el.onpointerleave=function(){tip.hidden=true;};
}

/* ================= offers and limits ================= */
VIEWS.offers=function(){api('admin?do=config').then(function(d){
  if(tab!=='offers')return;var s=d.settings,owner=ME.role==='owner',live=s.mode==='live';setMode(s.mode);
  main.innerHTML='<h1 style="margin-bottom:14px">Offers</h1><div class="card row spread"><div class="grow"><h2>'+(live?'Live':'Demo mode')+'</h2><p class="hint">'+(live?'New coupons are worth real rides.':'Everything works, but coupons say DEMO and are not worth a ride. Go live once Booz has approved the offer.')+'</p></div>'+(owner?'<button class="btn '+(live?'':'main')+'" id="live">'+(live?'Back to demo':'Go live')+'</button>':'')+'</div>'+
    d.offers.map(function(o){var now=o.active;return '<div class="card"><div class="row spread"><span class="row"><span class="tag '+(o.kind==='golden'?'gold':'')+'">'+(o.kind==='golden'?'Golden':'Mission')+'</span><span class="tag '+(now?'on':'')+'">'+(now?'On':'Paused')+'</span></span><button class="btn small" data-edit="'+o.id+'">Edit</button></div><h2 style="margin:10px 0 2px">'+esc(o.title)+'</h2><p class="hint" lang="gu">'+esc(o.title_gu)+'</p><p class="hint">'+deal({paid:o.paid_minutes,free:o.free_minutes})+' · valid '+o.valid_days+' days'+(o.kind==='golden'?' · '+Math.round(o.chance*1000)/10+'% of finds win':'')+(o.starts_on?' · from '+day(o.starts_on):'')+(o.ends_on?' · until '+day(o.ends_on):'')+'</p></div>';}).join('')+
    '<p class="hint">If two offers of one type are on, the newest one is used. Changes never affect coupons already won.</p><div class="row" style="margin:12px 0 18px"><button class="btn" data-new="normal">New mission offer</button><button class="btn" data-new="golden">New Golden offer</button></div>'+
    '<form class="card"><h2>Limits</h2>'+sw('golden_paused','Pause Golden everywhere',s.golden_paused===true)+'<div class="two">'+field('Days before the same number can win Golden again','golden_days',s.golden_days,'type="number" min="1" max="365" required')+field('Coupons per phone per day','device_daily_max',s.device_daily_max,'type="number" min="1" max="50" required')+'</div><p class="hint">Each mobile number always gets one coupon a day at most. Golden per location is set under Places.</p><p class="err" role="alert"></p><button class="btn main" type="submit">Save limits</button></form>';
  if(owner)$('live').onclick=function(){
    var x=dialog(live?'<h2>Go back to demo mode?</h2><p>New coupons will say DEMO. Live coupons already won stay valid.</p><p class="err"></p><div class="row end"><button class="btn" data-close>Keep live</button><button class="btn main" id="yes">Back to demo</button></div>':'<h2>Go live?</h2><p>From now on, coupons won in the game are worth real rides at: <b>'+(esc(d.locations.filter(function(l){return l.participating;}).map(function(l){return l.name;}).join(', '))||'no location yet')+'</b>.</p><p>Demo coupons stay demo.</p><p class="err"></p><div class="row end"><button class="btn" data-close>Stay in demo</button><button class="btn main" id="yes">Go live</button></div>');
    x.querySelector('#yes').onclick=function(){api('admin?do=settings',{mode:live?'demo':'live'}).then(function(){x.close();go('offers');},function(e){x.querySelector('.err').textContent=say(e);});};};
  onSubmit(main.querySelector('form'),function(v){return api('admin?do=settings',v).then(function(){toast('Limits saved');});});
  main.onclick=function(e){var b=e.target.closest('[data-edit],[data-new]');if(!b||tab!=='offers')return;
    offerForm(b.dataset.edit?d.offers.filter(function(o){return o.id===+b.dataset.edit;})[0]:{kind:b.dataset.new,title:'',title_gu:'',paid_minutes:b.dataset.new==='golden'?0:30,free_minutes:b.dataset.new==='golden'?30:10,valid_days:7,chance:.1,active:true});};
},fail('offers'));};
function offerForm(o){
  var g=o.kind==='golden',x=dialog('<h2>'+(o.id?'Edit':'New')+' '+(g?'Golden':'mission')+' offer</h2><form>'+field('Text in English','title',o.title,'maxlength="160" required')+field('Text in Gujarati','title_gu',o.title_gu,'maxlength="200" lang="gu"')+'<div class="two">'+field('Paid minutes','paid_minutes',o.paid_minutes,'type="number" min="0" max="600" required')+field('Free minutes','free_minutes',o.free_minutes,'type="number" min="1" max="600" required')+field('Valid for days','valid_days',o.valid_days,'type="number" min="1" max="90" required')+(g?field('Finds that win, %','pct',Math.round(o.chance*1000)/10,'type="number" min="0" max="100" step="0.1" required','never shown to players'):'<span></span>')+field('Starts','starts_on',o.starts_on||'','type="date"','optional')+field('Ends','ends_on',o.ends_on||'','type="date"','optional')+'</div><div style="margin-top:16px">'+sw('active','Offer is on',o.active)+'</div><p class="err" role="alert"></p><div class="row end"><button class="btn" type="button" data-close>Cancel</button><button class="btn main" type="submit">Save offer</button></div></form>');
  onSubmit(x.querySelector('form'),function(v){v.kind=o.kind;v.id=o.id;if(g)v.chance=Math.round(v.pct*10)/1000;return api('admin?do=offer',v).then(function(){x.close();toast('Offer saved');go('offers');});});
}

/* ================= places ================= */
VIEWS.places=function(){api('admin?do=config').then(function(d){
  if(tab!=='places')return;
  main.innerHTML='<h1>Places</h1><p class="hint" style="margin-bottom:14px">Coupons can be redeemed at every place that is on. Golden can be won only in the game version of those places, up to the daily number.</p><div class="card">'+d.locations.map(function(l){return '<form class="place" data-id="'+l.id+'">'+sw('participating',esc(l.name),l.participating)+'<label style="font-size:14px;color:var(--soft)">Golden a day <input class="in" type="number" name="golden_cap" min="0" max="1000" value="'+l.golden_cap+'" required></label></form>';}).join('')+'</div>';
  main.querySelectorAll('.place').forEach(function(f){f.onsubmit=function(e){e.preventDefault();};f.onchange=function(){if(!f.reportValidity())return;var v=form(f);v.id=f.dataset.id;
    api('admin?do=location',v).then(function(){PLACES.forEach(function(p){if(p.id===v.id)p.participating=v.participating;});toast('Saved');},function(e){toast(say(e));go('places');});};});
},fail('places'));};

/* ================= find and cancel ================= */
VIEWS.find=function(){
  main.innerHTML='<h1 style="margin-bottom:14px">Find coupon</h1><form class="card row"><input class="in grow" name="q" style="margin:0" placeholder="Code or mobile number" aria-label="Code or mobile number" autocomplete="off" required><button class="btn main" type="submit">Search</button><p class="err" role="alert" style="width:100%;margin:0"></p></form><div id="hits"></div>';
  var f=main.querySelector('form'),last;function run(v){last=v;return api('admin?do=search',v).then(function(d){
    $('hits').innerHTML=d.rows.length?'<div class="card" style="padding:4px 16px">'+d.rows.map(function(r){return '<div class="place info"><div><b>'+esc(r.code)+'</b> <span class="tag '+r.status+'">'+r.status+'</span>'+(r.source==='live'?'':' <span class="tag">'+r.source+'</span>')+(r.kind==='golden'?' <span class="tag gold">Golden</span>':'')+
      '<p>'+esc(r.mobile)+' · won '+fmt(r.issued_at)+' at '+esc(r.won_at)+'</p>'+(r.redeemed_at?'<p>Used '+fmt(r.redeemed_at)+' at '+esc(r.redeemed_location)+' by '+esc(r.redeemed_by)+'</p>':'')+(r.cancel_reason?'<p>Reason: '+esc(r.cancel_reason)+'</p>':'')+'</div>'+(r.status==='active'?'<button class="btn small bad" data-c="'+esc(r.code)+'">Cancel</button>':'')+'</div>';}).join('')+'</div>':'<p class="wait">Nothing found.</p>';});}
  onSubmit(f,run);f.q.focus();
  $('hits').onclick=function(e){var b=e.target.closest('[data-c]');if(!b)return;
    var x=dialog('<h2>Cancel '+esc(b.dataset.c)+'?</h2><p>The customer can no longer use it. This cannot be undone.</p><form>'+field('Reason','reason','','maxlength="200" required')+'<p class="err" role="alert"></p><div class="row end"><button class="btn" type="button" data-close>Keep coupon</button><button class="btn bad" type="submit">Cancel coupon</button></div></form>');
    onSubmit(x.querySelector('form'),function(v){return api('admin?do=cancel',{code:b.dataset.c,reason:v.reason}).then(function(){x.close();toast('Coupon cancelled');return run(last);});});};
};

/* ================= the game in admin mode ================= */
VIEWS.game=function(){
  main.innerHTML='<div class="narrow"><h1>Play as admin</h1><div class="card" style="margin-top:14px"><p style="margin-top:0">Opens the game with every place unlocked. In the game, the ADMIN button adds instant wins, Golden coupons and a no-crash ride.</p><p class="hint">Coupons made this way say TEST, have no daily limit and never count in reports.</p><form><label class="f">Link works for<select class="in" name="hours"><option value="1">1 hour</option><option value="24">1 day</option><option value="168">7 days</option></select></label><p class="hint">Anyone with the link can open admin mode in the game until it ends. It gives no access to this app. A phone that opened it stays in admin mode for 30 days.</p><p class="err" role="alert"></p><button class="btn main big" type="submit">Make link</button></form></div><div id="link"></div></div>';
  onSubmit(main.querySelector('form'),function(v){return api('admin?do=link',{hours:+v.hours}).then(function(d){
    $('link').innerHTML='<div class="card" style="text-align:center"><a class="btn main big" style="display:grid;place-items:center;text-decoration:none" target="_blank" rel="noopener" href="'+esc(d.link)+'">Open on this device</a>'+qrSvg(d.qr)+'<p class="hint">Or scan with another phone.</p><button class="btn" id="cp" style="margin-top:10px">Copy link</button></div>';
    $('cp').onclick=function(){navigator.clipboard.writeText(d.link).then(function(){toast('Link copied');},function(){toast('Could not copy');});};$('link').scrollIntoView({behavior:'smooth'});});});
};

/* ================= team ================= */
VIEWS.team=function(){api('admin?do=config').then(function(d){
  if(tab!=='team')return;
  main.innerHTML='<div class="row spread" style="margin-bottom:14px"><h1>Team</h1><button class="btn main" data-s="0">Add person</button></div><div class="card" style="padding:4px 16px">'+d.staff.map(function(s){var l=PLACES.filter(function(p){return p.id===s.location_id;})[0];return '<div class="place info"><div><b>'+esc(s.name)+'</b> <span class="tag">'+s.role+'</span>'+(s.active?'':' <span class="tag cancelled">off</span>')+'<p>'+esc(s.username)+' · '+(l?esc(l.name):'Any location')+'</p><p>Last sign-in: '+(fmt(s.last_login)||'never')+'</p></div><button class="btn small" data-s="'+s.id+'">Edit</button></div>';}).join('')+'</div><p class="hint" style="margin-top:14px">Staff scan and redeem. Managers also see reports and change offers, limits and places. Owners also manage the team, go live and export numbers.</p>';
  main.onclick=function(e){var b=e.target.closest('[data-s]');if(b&&tab==='team')person(d.staff.filter(function(s){return s.id===+b.dataset.s;})[0]||{role:'staff',active:true});};
},fail('team'));};
function person(s){
  var x=dialog('<h2>'+(s.id?'Edit '+esc(s.name):'Add person')+'</h2><form>'+field('Name','name',s.name||'','maxlength="40" required')+(s.id?'':field('Username','username','','autocapitalize="none" spellcheck="false" autocomplete="off" required'))+field(s.id?'New password':'Password','password','','type="text" autocomplete="off" minlength="10"'+(s.id?'':' required'),s.id?'leave empty to keep':'at least 10 characters; they can change it')+
    '<div class="two"><label class="f">Role<select class="in" name="role">'+['staff','manager','owner'].map(function(r){return '<option'+(r===s.role?' selected':'')+'>'+r+'</option>';}).join('')+'</select></label><label class="f">Works at<select class="in" name="location_id"><option value="">Any location</option>'+PLACES.map(function(p){return '<option value="'+p.id+'"'+(p.id===s.location_id?' selected':'')+'>'+esc(p.name)+'</option>';}).join('')+'</select></label></div>'+(s.id?'<div style="margin-top:16px">'+sw('active','Can sign in',s.active)+'</div>':'')+'<p class="err" role="alert"></p><div class="row end"><button class="btn" type="button" data-close>Cancel</button><button class="btn main" type="submit">Save</button></div></form>');
  onSubmit(x.querySelector('form'),function(v){v.id=s.id;return api('admin?do=staff',v).then(function(){x.close();toast('Saved');go('team');});});
}

/* ================= history ================= */
var WORD={issue:'Coupon won',redeem:'Redeemed',cancel:'Cancelled',unknown_code:'Unknown code tried',settings:'Settings changed',location:'Place changed',offer_edit:'Offer edited',offer_new:'Offer added',staff_new:'Person added',staff_edit:'Person edited',game_link:'Admin game link made',export:'Export',setup:'System set up',owner_password_reset:'Owner password reset',password_changed:'Password changed'};
VIEWS.log=function(){
  main.innerHTML='<h1 style="margin-bottom:14px">History</h1><div class="card scroll" style="margin:0;padding:6px 16px"><table id="lg"><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></table></div><p style="text-align:center"><button class="btn" id="more">Show older</button></p>';var before='';
  function more(){$('more').disabled=true;api('admin?do=log'+(before?'&before='+before:'')).then(function(d){if(tab!=='log')return;$('lg').insertAdjacentHTML('beforeend',d.rows.map(function(r){var x=Object.keys(r.detail).map(function(k){return k.replace(/_/g,' ')+': '+r.detail[k];});return '<tr><td>'+fmt(r.at)+'</td><td>'+esc(r.who)+'</td><td>'+esc(WORD[r.action]||r.action)+'</td><td>'+esc([r.coupon,r.location].filter(Boolean).concat(x).join(' · '))+'</td></tr>';}).join(''));
    if(d.rows.length)before=d.rows[d.rows.length-1].id;$('more').hidden=d.rows.length<100;$('more').disabled=false;},fail('log'));}
  $('more').onclick=more;more();
};

start().catch(function(e){if(e.error==='signed_out'||e.error==='not_configured'||e.error==='forbidden')signIn();else{chrome(false);main.innerHTML='<div class="card narrow"><p class="err">'+esc(say(e))+'</p><button class="btn">Try again</button></div>';main.querySelector('button').onclick=function(){location.reload();};}});
})();
