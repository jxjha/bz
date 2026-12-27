#!/usr/bin/env python3
"""Run after any change in demo/ and before committing.

Players' phones keep every game file for good, by its ?v= address. This gives each
changed file a new address (a hash of its content) in demo/index.html and in the
offline list demo/sw.js. Files that did not change keep theirs.

  python3 tools/stamp-demo.py           write
  python3 tools/stamp-demo.py --check   only report, exit 1 if something is out of date
"""
import hashlib, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
DEMO = ROOT / 'demo'
digest = lambda p: hashlib.sha1(p.read_bytes()).hexdigest()[:8]
files = {p.relative_to(DEMO).as_posix(): digest(p) for d in ('look', 'play') for p in sorted((DEMO / d).rglob('*')) if p.is_file()}

page = (DEMO / 'index.html').read_text(encoding='utf-8')
def link(m):
    if m[1] not in files: raise SystemExit(f'demo/index.html uses a missing file: {m[1]}')
    return f'{m[1]}?v={files[m[1]]}'
new = re.sub(r'((?:look|play)/[\w./-]+)\?v=\w+', link, page)
def table(m):
    v = json.loads(m[1])
    for k in v:
        if 'look/' + k not in files: raise SystemExit(f'window.BOOZ_V lists a missing file: {k}')
        v[k] = files['look/' + k]
    return 'window.BOOZ_V=' + json.dumps(v, separators=(',', ':')) + ';'
new, n = re.subn(r'window\.BOOZ_V=(\{[^}]*\});', table, new)
if n != 1: raise SystemExit(f'window.BOOZ_V found {n}x in demo/index.html')

three = 'three.min.js?v=' + digest(ROOT / 'assets/three.min.js')
new = re.sub(r'three\.min\.js\?v=\w+', three, new)
offline = ['./', 'manifest.webmanifest', '/assets/' + three] + [f'{k}?v={v}' for k, v in files.items()]
sw = (DEMO / 'sw.js').read_text(encoding='utf-8')
logic = re.sub(r"var VERSION='.*?';", '', sw)
logic = re.sub(r'var FILES=\[.*?\];', '', logic)
name = 'booz-preview-' + hashlib.sha1((new + json.dumps(offline) + logic).encode()).hexdigest()[:8]
sw2 = re.sub(r"var VERSION='.*?';", f"var VERSION='{name}';", sw)
sw2 = re.sub(r'var FILES=\[.*?\];', lambda m: 'var FILES=' + json.dumps(offline, separators=(',', ':')) + ';', sw2)
changed = [f for f, a, b in (('demo/index.html', page, new), ('demo/sw.js', sw, sw2)) if a != b]
if '--check' in sys.argv:
    print('out of date: ' + ', '.join(changed) if changed else 'up to date'); sys.exit(1 if changed else 0)
(DEMO / 'index.html').write_text(new, encoding='utf-8'); (DEMO / 'sw.js').write_text(sw2, encoding='utf-8')
print(name, '·', 'updated ' + ', '.join(changed) if changed else 'nothing to do')
