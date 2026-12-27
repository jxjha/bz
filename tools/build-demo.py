#!/usr/bin/env python3
"""Build demo/index.html = current game + look kit hooks.

index.html stays the single source of truth: re-run this after every game
update and the look kit is re-applied. Fails loudly if a hook point moved.
"""
import hashlib, json, pathlib, re, subprocess, sys
# demo/index.html has been edited by hand since this script last ran (mission rounds,
# briefing, locked places, coupons). Building again would throw all of that away.
if '--overwrite-hand-edits' not in sys.argv:
    raise SystemExit('Stopped: demo/index.html is now edited directly, and this would overwrite it.\nEdit demo/ and run tools/stamp-demo.py instead.')
MODULES = ['look', 'light', 'surfaces', 'water', 'trees', 'skyline', 'bridge', 'landmarks', 'rider', 'fuse', 'nagoa', 'route', 'festival', 'missions']
LATE = ['crowd']  # fetched after the first picture is up
DEMAND = ['kit']  # with <place>.js, fetched when somebody first opens that place
ROOT = pathlib.Path(__file__).resolve().parent.parent
s = (ROOT / 'index.html').read_text(encoding='utf-8')

# published look files (tracked ones, so none can be missing) and their content
# hashes: the address changes with the content, so browsers may keep each file
LOOK = subprocess.run(['git', 'ls-files', 'demo/look'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
def digest(path):
    return hashlib.sha1((ROOT / path).read_bytes()).hexdigest()[:8]
V = {f[len('demo/look/'):]: digest(f) for f in LOOK}
THREE = '/assets/three.min.js?v=' + digest('assets/three.min.js')

# locations that exist only in the look kit: words, music and limits here, the
# world itself in demo/look/<id>.js
PLACES = json.loads((ROOT / 'tools/places.json').read_text(encoding='utf-8'))

def sub(old, new):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'hook point found {n}x, expected 1: {old[:70]!r}')
    s = s.replace(old, new)

sub('<script defer src="/assets/three.min.js"></script>',
    '<script>window.BOOZ_V=' + json.dumps({k: v for k, v in V.items() if k.startswith('img/') or k[:-3] in LATE + DEMAND + list(PLACES)}, separators=(',', ':'))
        + ';window.BOOZ_LATE=' + json.dumps([m + '.js' for m in LATE]) + ';</script>\n'
        + f'<script defer src="{THREE}"></script>\n'
        + '\n'.join(f'<script defer src="look/{m}.js?v={V[m + ".js"]}"></script>' for m in MODULES))
# no loading screen: the menu opens at once over a still of the place, and the
# live scene fades in over it with its first drawn frame
i = s.index('<div id="gl"'); j = s.index('</div>', i) + 6
STILLS = {k[len('img/still_'):-5]: f'look/{k}?v={v}' for k, v in V.items() if k.startswith('img/still_')}
s = s[:j] + '''
<style>#gl{background:#c98d76 center/cover no-repeat}#gl canvas{opacity:0;transition:opacity .45s}#gl.on canvas{opacity:1}#locRow{min-height:62px}#modelRow{min-height:74px}</style>
<script>(function(){var S=''' + json.dumps(STILLS, separators=(',', ':')) + ''',l=(/[?&]level=(\\w+)/.exec(location.search)||[])[1];
window.BOOZ_STILL=S;try{l=l||JSON.parse(localStorage.getItem('booz-ride-v1')||'{}').level;}catch(e){}
document.getElementById('gl').style.backgroundImage='url('+(S[l]||S.sabarmati)+')';})();</script>''' + s[j:]
# ---- extra locations (tools/places.json). XL = the open one, or null ----
sub("var LEVEL='sabarmati';\n", "var LEVEL='sabarmati',XL=null,XP=[],XLS=" + json.dumps(PLACES, ensure_ascii=False, separators=(',', ':')) + ";\n")
for k in PLACES:
    s, n = re.subn(r"(\{id:'" + k + r"',[^}]*playable:)false", r"\1true", s)
    if n != 1: raise SystemExit(f'passport entry for {k} found {n}x')
for old, new in (
    ("function landmarkD(){return ", "function landmarkD(){return XL?XL.lm:"),
    ("var lm=landmarkD(),lmName=", "var lm=landmarkD(),lmName=XL?XL.lmName:"),
    ("  if(isKankaria()||isAtal()||isNagoa()||isDevka())riverMist.visible=false;", "  if(XL||isKankaria()||isAtal()||isNagoa()||isDevka())riverMist.visible=false;"),
    ("  var stops=isUnity()?", "  var stops=XL?XL.air:isUnity()?"),
    ("function levelName(){return ", "function levelName(){return XL?XL.name:"),
    ("  LEVEL=(id==='kankaria'", "  XL=XLS.hasOwnProperty(id)?XLS[id]:null;LEVEL=(XL||id==='kankaria'"),
    ("o.visible=!k&&!u&&!dv&&!at&&!ng;", "o.visible=!XL&&!k&&!u&&!dv&&!at&&!ng;"),
    ("  riverMist.visible=!k&&", "  riverMist.visible=!XL&&!k&&"),
    ("  document.title='BOOZ — Ride the City · '+levelName();\n", "  document.title='BOOZ — Ride the City · '+levelName();\n"
     "  if(XL){$('mastLoc').textContent=XL.mast;$('liveTag').innerHTML=XL.tag;$('finishEyebrow').textContent='DOCKED · BOOZ SPOT · '+XL.eyebrow;\n"
     "    $('finishSeal').innerHTML=XL.seal;$('gl').setAttribute('aria-label',XL.aria);}\n"),
    ("  if(announce){toast(u?", "  if(announce&&XL){toast(XL.toast[0],XL.toast[1]);tone(940,.16,'triangle',.14);}\n  else if(announce){toast(u?"),
    ("['nagoa','NAGOA','BEACH · DIU']].forEach(function(cfg){", "['nagoa','NAGOA','BEACH · DIU']].concat(Object.keys(XLS).map(function(k){return [k,XLS[k].btn[0],XLS[k].btn[1]];})).forEach(function(cfg){"),
    ("  var list=LEVEL==='kankaria'?kankariaPeople:", "  var list=XL?XP:LEVEL==='kankaria'?kankariaPeople:"),
    ("function wallBounds(){return ", "Object.keys(XLS).forEach(function(k){WALL_BOUNDS[k]=XLS[k].bounds;sceneryColliders[k]=[];MUSIC_TRACKS[k]=XLS[k].music;});\nfunction wallBounds(){return "),
    ("  var stampId=", "  var stampId=XL?LEVEL:"),
    ("<div><span>Time · '+(isUnity()", "<div><span>Time · '+(XL?XL.finish:isUnity()"),
    ("  var stampName=", "  var stampName=XL?XL.stamp:"),
    ("Sabarmati, Kankaria, Devka Beach, Atal Sarovar + Nagoa Beach are live now — the rest open as Booz worlds launch.'",
     "'+LOCATIONS.filter(function(l){return l.playable;}).length+' of them are live now — the rest open as Booz worlds launch.'"),
    ("  g.fillText(isUnity()?'S T A T U E", "  g.fillText(XL?XL.poster:isUnity()?'S T A T U E"),
    ("  if(isKankaria()||isUnity()||isDevka()||isAtal()||isNagoa()){ /*", "  if(XL||isKankaria()||isUnity()||isDevka()||isAtal()||isNagoa()){ /*"),
    ("      if(isUnity())toast(['VALLEY", "      if(XL)toast(XL.gates[gate],XL.eyebrow+' · '+(gate+1)+'/6');\n      else if(isUnity())toast(['VALLEY"),
    ("    if(isUnity())toast('NARMADA BRIDGE'", "    if(XL)toast(XL.lmToast[0],XL.lmToast[1]);\n    else if(isUnity())toast('NARMADA BRIDGE'"),
):
    sub(old, new)
# names so modules can find what they replace
sub("(function atalBridge(){\n  var g=new THREE.Group();","(function atalBridge(){\n  var g=new THREE.Group();g.name='atalBridge';")
# ?hq=1 keeps full quality on a software renderer (screenshots only)
sub("SOFTWARE_GL=/swiftshader|software|llvmpipe/i.test(rname);}catch(e){}",
    "SOFTWARE_GL=/swiftshader|software|llvmpipe/i.test(rname)&&!/[?&]hq=1/.test(location.search);}catch(e){}")
sub("/* ================= main loop ================= */", """/* ---- look kit hook ---- */
var LOOK={THREE:THREE,scene:scene,camera:camera,renderer:renderer,MAT:MAT,SURF:SURF,TRACK:TRACK,BRIDGE_D:BRIDGE_D,
  SUN_DIR:SUN_DIR,FOG_COLOR:FOG_COLOR,skyDome:skyDome,river:river,sunLight:sunLight,riverFill:riverFill,
  trackPos:trackPos,trackYaw:trackYaw,MAX_ANISO:MAX_ANISO,SOFTWARE_GL:SOFTWARE_GL,
  sunHalo:sunHalo,dust:dust,sabarmatiRoots:sabarmatiRoots,treePositions:treePositions,lampPositions:lampPositions,
  extra:function(){return XL?LEVEL:null;},people:function(a){XP=a;},colliders:sceneryColliders,setLevel:setLevel,toast:toast,
  makePerson:makePerson,outfitPerson:outfitPerson,animatePerson:animatePerson,
  level:function(){return LEVEL;},tier:function(){return qualityTier;},progress:function(){return P.d/TRACK;},
  playerMesh:function(){return playerMesh;},
  P:function(){return P;},state:function(){return state;},crashed:function(){return gameOver;},setPaused:setPaused,bounds:wallBounds,
  addScore:addScore,sfx:sfx,burst:burstXYZ,obstacles:obstacles,rings:rings,GOLDEN:GOLDEN,reduced:reduced,nagoaGroup:nagoaGroup,PATH:PATH,nagoaCamels:[[315,15],[1190,14]]};
if(/[?&]qa=1/.test(location.search))window.__booz={look:LOOK,shot:function(d,lat,first){
  $('homeSheet').classList.add('hidden');$('masthead').style.display='none';$('hud').classList.add('on');
  fpv=!!first;state='count';P.d=d;P.lat=lat||0;P.speed=0;updateHUD();placePlayer(1);
  trackPosInto(_v1,d-7,P.lat,3.28);camera.position.copy(_v1);
  trackPosInto(_v2,d+13.5,P.lat,1.18);camera.lookAt(_v2);camera.fov=58;camera.updateProjectionMatrix();}};
if(window.BoozLook&&!/[?&]look=classic/.test(location.search))BoozLook.install(LOOK);
/* ================= main loop ================= */""")
sub("    updateCulling();\n    if(goldenMesh.visible){",
    "    updateCulling();\n    if(window.BoozLook&&BoozLook.update)BoozLook.update(animDt,tAnim);\n    if(goldenMesh.visible){")
# hold drawing while the look kit prepares its materials
sub("      renderer.render(scene,camera);\n      renderErrors=0;", "      if(!(window.BoozLook&&BoozLook.hold)){renderer.render(scene,camera);$('gl').classList.add('on');}\n      renderErrors=0;")
# bell mission: count each person or rider who hears the bell once per ride
sub("if(o.person&&o.d>P.d&&o.d<P.d+42){o.yieldT=2.6;o.alert=1;}",
    "if(o.person&&o.d>P.d&&o.d<P.d+42){o.yieldT=2.6;o.alert=1;(P.rung=P.rung||new Set()).add(o);}")
sub("r.yieldT=2.8;r.yieldSide=r.lat>=P.lat?1:-1;\n    }",
    "r.yieldT=2.8;r.yieldSide=r.lat>=P.lat?1:-1;(P.rung=P.rung||new Set()).add(r);\n    }")
# first person: the dashboard screen was mounted upside down
sub("screen.rotation.set(-Math.PI/2+0.5,0,Math.PI);","screen.rotation.set(-Math.PI/2+0.5,0,0);")
# scooter in true proportions: the live model is 2.7 m long with its pole
# leaning away from the rider. Here the pole leans back, the wheels clear a
# shorter deck, and the whole vehicle is scaled to a 1.5 m shared scooter.
for old, new in (
    ("var deckLen=model.slim?1.72:1.95,", "var SC=.58,RK=1/SC,deckLen=model.slim?1.12:1.2,"),
    ("var deckY=W+0.13,frontZ=-deckLen/2-0.06,rearZ=deckLen/2+0.02;", "var deckY=W+0.04,frontZ=-deckLen/2-0.40,rearZ=deckLen/2+0.50;"),
    ("[[-0.17,-0.72],[0.17,-0.12]].forEach(function(p){\n      var wear", "[[-0.12,-0.17],[0.12,0.34]].forEach(function(p){\n      var wear"),
    ("[[-1,-0.55],[1,-0.55],[-1,0.78],[1,0.78]]", "[[-1,-0.44],[1,-0.44],[-1,0.60],[1,0.60]]"),
    ("new THREE.PlaneGeometry(0.24,0.24),\n      new THREE.MeshBasicMaterial({map:qrTexture()}));\n    deckQr", "new THREE.PlaneGeometry(0.17,0.17),\n      new THREE.MeshBasicMaterial({map:qrTexture()}));\n    deckQr"),
    ("deckY+0.079,-deckLen/2+0.24)", "deckY+0.079,-deckLen/2+0.045)"),
    ("new THREE.PlaneGeometry(1.05,0.26)", "new THREE.PlaneGeometry(0.72,0.18)"),
    ("deckY,-deckLen/2+0.3);g.add(amber);", "deckY,-deckLen/2+0.13);g.add(amber);"),
    ("red.position.z=deckLen/2-0.18;", "red.position.z=deckLen/2+0.02;"),
    ("deckY+0.01,0.28);", "deckY+0.004,0.10);"),
    ("new THREE.Vector3(s2*0.13,deckY-0.02,rearZ+0.18)", "new THREE.Vector3(s2*0.11,W,rearZ)"),
    ("new THREE.Vector3(0,deckY+0.05,-deckLen/2+0.12);", "new THREE.Vector3(0,W+0.45,frontZ+0.086),stemAt=function(y){return frontZ+(y-W)*0.19;};"),
    ("new THREE.Vector3(0,deckY+1.28,-deckLen/2-0.22);", "new THREE.Vector3(0,W+1.83,frontZ+1.83*0.19);\n  tubeBetween(new THREE.Vector3(0,deckY+0.05,-deckLen/2+0.10),stemBase.clone().add(new THREE.Vector3(0,.04,.02)),0.078,stemPaint);\n  ball(g,stemPaint,.095,.075,.13,0,deckY+.07,-deckLen/2+.10,true);"),
    ("box(0.2,0.26,0.24,black,stemBase.x,stemBase.y+0.1,stemBase.z+0.02,g);\n  clamp.rotation.x=0.24;", "box(0.15,0.2,0.16,black,stemBase.x,stemBase.y+0.1,stemBase.z+0.02,g);\n  clamp.rotation.x=0.19;"),
    ("0.125,stemBase.y+0.16,stemBase.z+0.05,g);clampLever.rotation.x=0.5;", "0.098,stemBase.y+0.13,stemBase.z+0.05,g);clampLever.rotation.x=0.19;"),
    ("new THREE.CylinderGeometry(0.035,0.035,0.26,6)", "new THREE.CylinderGeometry(0.03,0.03,0.2,6)"),
    ("new THREE.Vector3(0,deckY+0.02,-deckLen/2+0.62);", "new THREE.Vector3(0,deckY+0.06,-deckLen/2+0.26);"),
    ("new THREE.Vector3(0,deckY+0.78,-deckLen/2-0.1);", "new THREE.Vector3(0,W+0.95,stemAt(W+0.95));"),
    ("sd.position.set(0,deckY+0.68,-deckLen/2-0.155);sd.rotation.x=0.24;", "sd.position.set(0,W+1.15,stemAt(W+1.15)-0.062);sd.rotation.x=0.19;"),
    ("clip.rotation.x=Math.PI/2+0.24;", "clip.rotation.x=Math.PI/2+0.19;"),
    ("new THREE.CylinderGeometry(0.032,0.032,0.98,14)", "new THREE.CylinderGeometry(0.036,0.036,0.98,14)"),
    ("new THREE.CylinderGeometry(0.052,0.052,0.24,16)", "new THREE.CylinderGeometry(0.066,0.066,0.24,16)"),
    ("new THREE.TorusGeometry(0.053,0.008,7,20)", "new THREE.TorusGeometry(0.067,0.008,7,20)"),
    ("new THREE.CylinderGeometry(0.072,0.072,0.018,16)", "new THREE.CylinderGeometry(0.086,0.086,0.018,16)"),
    ("display.rotation.x=-0.5;", "display.rotation.x=0.5;"),
    ("screen.position.set(0,barY+0.062,barZ+0.045);", "screen.position.set(0,barY+0.057,barZ+0.065);"),
    ("[0.1,deckY+0.72,-deckLen/2-0.14],[0.05,deckY+0.3,-deckLen/2-0.02],\n         [0.03,deckY+0.14,-deckLen/2+0.08]]", "[0.09,W+1.1,stemAt(W+1.1)-.06],[0.05,W+.72,stemAt(W+.72)-.07],\n         [0.03,W+.5,stemAt(W+.5)-.05]]"),
    ("[-0.09,deckY+0.66,-deckLen/2-0.12],[-0.04,deckY+0.26,-deckLen/2-0.01],\n         [-0.03,deckY+0.14,-deckLen/2+0.08]]", "[-0.09,W+1.05,stemAt(W+1.05)-.05],[-0.04,W+.7,stemAt(W+.7)-.07],\n         [-0.03,W+.5,stemAt(W+.5)-.05]]"),
    ("[[0.05,deckY+0.22,-deckLen/2+0.02],[0.11,deckY+0.02,frontZ+0.14],", "[[0.05,W+.6,stemAt(W+.6)-.05],[0.12,W+.36,frontZ+0.03],"),
    ("new THREE.Vector3(s*0.095,deckY+0.3,frontZ+0.12)", "new THREE.Vector3(s*0.095,W+.44,stemAt(W+.44))"),
    ("box(0.17,0.62,0.3,forkPaint,0,W+0.24,frontZ+0.03,steerInner);shroud.rotation.x=0.18;", "box(0.22,0.09,0.13,forkPaint,0,W+0.42,stemAt(W+.42),steerInner);shroud.rotation.x=0.19;"),
    # other riders and the ghost keep the old body: fit it to the new deck
    ("var rider=new THREE.Group();g.add(rider);", "var rider=new THREE.Group();g.add(rider);rider.scale.setScalar(RK);rider.position.set(0,(deckY+.1)*(1-RK),.09+.42*RK);"),
    ("var hand=new THREE.Vector3(s*0.42,barY,barZ);\n", "var hand=new THREE.Vector3(s*0.42,barY,barZ),shoulderB=shoulder;\n    shoulder=shoulder.clone().multiplyScalar(RK).add(rider.position);\n    elbow.copy(shoulder).add(hand).multiplyScalar(.5);elbow.x+=s*.16;elbow.y-=.16;elbow.z+=.05;\n"),
    ("shoulder.x+s*.015,shoulder.y+.01,shoulder.z,true);       /* deltoid", "shoulderB.x+s*.015,shoulderB.y+.01,shoulderB.z,true);       /* deltoid"),
    ("dynLimb(founder?0.106:0.10,", "dynLimb(RK*(founder?0.106:0.10),"),
    ("dynLimb(founder?0.073:0.079,", "dynLimb(RK*(founder?0.073:0.079),"),
    ("dynLimb(founder?0.096:0.088,", "dynLimb(RK*(founder?0.096:0.088),"),
    ("ball(armGroup,jacketMat,.082,.085,.082,", "ball(armGroup,jacketMat,.082*RK,.085*RK,.082*RK,"),
    ("handG.position.copy(hand);steerInner.add(handG);", "handG.position.copy(hand);handG.scale.setScalar(1.35);steerInner.add(handG);"),
    ("new THREE.Vector3(s*0.24,deckY+0.52,footZ-0.10)", "new THREE.Vector3(s*0.17,deckY+0.52,footZ-0.10)"),
    ("new THREE.Vector3(s*0.17,deckY+0.24,footZ)", "new THREE.Vector3(s*0.09,deckY+0.24,footZ)"),
    ("shoe.position.set(s*0.17,deckY+0.12,footZ-0.02);", "shoe.position.set(s*0.09,deckY+0.12,footZ-0.02);"),
    ("var footZ=s<0?-0.72:-0.12;", "var footZ=s<0?-0.59:-0.27;"),
    ("  freezeLeaves(g);\n  return g;\n}\n\n/* parked row", "  var out=new THREE.Group(),ud=out.userData=g.userData;g.userData={};g.scale.setScalar(SC);out.add(g);\n  ud.scale=SC;ud.deckTop=(deckY+.118)*SC;['wheelR','barY','barZ','deckY'].forEach(function(k){ud[k]*=SC;});\n  freezeLeaves(out);\n  return out;\n}\n\n/* parked row"),
    ("_v1.set(0,playerMesh.userData.barY+0.34,playerMesh.userData.barZ+0.42)", "_v1.set(0,playerMesh.userData.barY+0.25,playerMesh.userData.barZ+0.43)"),
):
    sub(old, new)
sub("(innerWidth<560?7.0:6.6)","(innerWidth<560?6.0:5.7)") # the smaller scooter keeps its size in frame
# picker: every card is at least as wide as its own name
sub("  flex:0 0 calc((100% - 3*var(--carousel-gap,8px))/3.5)}\n.carousel.dragging{", "  flex:0 0 calc((100% - 3*var(--carousel-gap,8px))/3.5)}\n#locRow>.loc-btn{flex:0 0 auto;min-width:calc((100% - 3*var(--carousel-gap,6px))/3.5);padding:0 13px}\n.carousel.dragging{")
# Nagoa faces a sunrise in the brief, never a sunset over the sea
for old, new in (("['SUNSET HEADLAND','ARABIAN SEA']", "['SUNRISE HEADLAND','ARABIAN SEA']"),
                 ("'SUNSET HEADLAND','DOCK AHEAD'", "'SUNRISE HEADLAND','DOCK AHEAD'"),
                 ("'SUN LOUNGERS','SUNSET HEADLAND'][gate]", "'SUN LOUNGERS','SUNRISE HEADLAND'][gate]"),
                 ("'WATER SPORTS · SUNSET OVER THE SEA'", "'WATER SPORTS · MORNING ON THE BAY'"),
                 ("'Headland to Sunset Headland'", "'Headland to Sunrise Headland'"),
                 ("'NAGOA BEACH · DIU':k?'KANKARIA LAKEFRONT · SUNSET LOOP'", "'NAGOA BEACH · SUNRISE':k?'KANKARIA LAKEFRONT · SUNSET LOOP'")):
    sub(old, new)
# the demo is its own installable app, never touching the live game's cache
# the offline copy is made once the game is up, so it never competes with loading
sub("    window.addEventListener('load',function(){\n      navigator.serviceWorker", "    window.addEventListener('load',function(){setTimeout(function(){\n      navigator.serviceWorker")
sub("{scope:'/'}).catch(function(){});\n    });", "{scope:'/'}).catch(function(){});},6000);\n    });")
s, n = re.subn(r"(register\()'/sw\.js'(,\s*\{scope:)'/'", r"\1'sw.js'\2'./'", s)
if n != 1: raise SystemExit(f'service worker registration found {n}x')
sub("},6000);", "navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(function(){});},6000);")
sub('href="/manifest.webmanifest"', 'href="manifest.webmanifest"')
(ROOT / 'demo').mkdir(exist_ok=True)
(ROOT / 'demo' / 'index.html').write_text(s, encoding='utf-8')
# offline list; the cache name follows the content, so every build is a new version
files = ['./', 'manifest.webmanifest', THREE] + sorted(f'look/{k}?v={v}' for k, v in V.items())
name = 'booz-preview-' + hashlib.sha1((s + json.dumps(files)).encode()).hexdigest()[:8]
sw = ROOT / 'demo' / 'sw.js'
t = sw.read_text(encoding='utf-8')
for pat, new in ((r'var FILES=\[.*?\];', 'var FILES=' + json.dumps(files, separators=(',', ':')) + ';'),
                 (r"var VERSION='.*?';", f"var VERSION='{name}';")):
    t, n = re.subn(pat, lambda m: new, t)
    if n != 1: raise SystemExit(f'demo/sw.js: {pat} not found')
sw.write_text(t, encoding='utf-8')
print('demo/index.html written,', name)
