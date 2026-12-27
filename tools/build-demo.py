#!/usr/bin/env python3
"""Build demo/index.html = current game + look kit hooks.

index.html stays the single source of truth: re-run this after every game
update and the look kit is re-applied. Fails loudly if a hook point moved.
"""
import pathlib
MODULES = ['look', 'light', 'surfaces', 'water', 'trees', 'skyline', 'bridge', 'landmarks', 'rider', 'crowd', 'festival', 'missions']
ROOT = pathlib.Path(__file__).resolve().parent.parent
s = (ROOT / 'index.html').read_text(encoding='utf-8')

def sub(old, new):
    global s
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'hook point found {n}x, expected 1: {old[:70]!r}')
    s = s.replace(old, new)

sub('<script defer src="/assets/three.min.js"></script>',
    '<script defer src="/assets/three.min.js"></script>\n'
        + '\n'.join(f'<script defer src="look/{m}.js"></script>' for m in MODULES))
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
  level:function(){return LEVEL;},tier:function(){return qualityTier;},progress:function(){return P.d/TRACK;},
  playerMesh:function(){return playerMesh;},
  P:function(){return P;},state:function(){return state;},crashed:function(){return gameOver;},bounds:wallBounds,
  addScore:addScore,sfx:sfx,burst:burstXYZ,obstacles:obstacles,rings:rings,GOLDEN:GOLDEN,reduced:reduced};
if(/[?&]qa=1/.test(location.search))window.__booz={look:LOOK,shot:function(d,lat,first){
  $('homeSheet').classList.add('hidden');$('masthead').style.display='none';$('hud').classList.add('on');
  fpv=!!first;state='count';P.d=d;P.lat=lat||0;P.speed=0;updateHUD();placePlayer(1);
  trackPosInto(_v1,d-7,P.lat,3.28);camera.position.copy(_v1);
  trackPosInto(_v2,d+13.5,P.lat,1.18);camera.lookAt(_v2);camera.fov=58;camera.updateProjectionMatrix();}};
if(window.BoozLook&&!/[?&]look=classic/.test(location.search))BoozLook.install(LOOK);
/* ================= main loop ================= */""")
sub("    updateCulling();\n    if(goldenMesh.visible){",
    "    updateCulling();\n    if(window.BoozLook&&BoozLook.update)BoozLook.update(animDt,tAnim);\n    if(goldenMesh.visible){")
# bell mission: count each person or rider who hears the bell once per ride
sub("if(o.person&&o.d>P.d&&o.d<P.d+42){o.yieldT=2.6;o.alert=1;}",
    "if(o.person&&o.d>P.d&&o.d<P.d+42){o.yieldT=2.6;o.alert=1;(P.rung=P.rung||new Set()).add(o);}")
sub("r.yieldT=2.8;r.yieldSide=r.lat>=P.lat?1:-1;\n    }",
    "r.yieldT=2.8;r.yieldSide=r.lat>=P.lat?1:-1;(P.rung=P.rung||new Set()).add(r);\n    }")
# first person: the dashboard screen was mounted upside down
sub("screen.rotation.set(-Math.PI/2+0.5,0,Math.PI);","screen.rotation.set(-Math.PI/2+0.5,0,0);")
# the demo is its own installable app, never touching the live game's cache
import re
s, n = re.subn(r"(register\()'/sw\.js'(,\s*\{scope:)'/'", r"\1'sw.js'\2'./'", s)
if n != 1: raise SystemExit(f'service worker registration found {n}x')
sub('href="/manifest.webmanifest"', 'href="manifest.webmanifest"')
(ROOT / 'demo').mkdir(exist_ok=True)
(ROOT / 'demo' / 'index.html').write_text(s, encoding='utf-8')
print('demo/index.html written')
