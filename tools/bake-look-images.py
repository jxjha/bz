#!/usr/bin/env python3
"""Bake CC0 Poly Haven sources into the small web images in demo/look/img.
usage: bake-look-images.py <dir with downloaded sources>   (see docs/ASSETS.md)
Sky: upper hemisphere + 6 deg below horizon, stored as sqrt(radiance / 6).
"""
import sys, pathlib, numpy as np
from PIL import Image
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).resolve().parent.parent/'demo/look/img'
def hdr(p):
    b = p.read_bytes(); i = b.index(b'\n\n')+2; j = b.index(b'\n', i)
    _, h, _, w = b[i:j].split(); h, w = int(h), int(w); d = np.frombuffer(b, np.uint8); k = j+1
    im = np.empty((h, w, 4), np.uint8)
    for y in range(h):
        k += 4
        for c in range(4):
            x = 0
            while x < w:
                n = int(d[k]); k += 1
                if n > 128: im[y, x:x+n-128, c] = d[k]; k += 1; x += n-128
                else: im[y, x:x+n, c] = d[k:k+n]; k += n; x += n
    return im[..., :3].astype(np.float32)*np.ldexp(1.0, im[..., 3].astype(int)-136)[..., None].astype(np.float32)
for hd, name in (('sky.hdr', 'sky_evening'), ('sky_morning.hdr', 'sky_morning')):
    if not (src/hd).exists(): continue
    a = hdr(src/hd); H, W, _ = a.shape
    lum = a @ [.2126, .7152, .0722]
    y, x = np.unravel_index(np.argmax(lum), lum.shape)
    print('sun u', x/W, 'elev', 90-180*y/H, 'peak', lum.max(), 'median', np.median(lum[:H//2]))
    a = a[:H//2+int(H*6/180)]
    a = a*(.42/np.median(lum[:H//2]))
    a = np.sqrt(np.clip(a/6, 0, 1))
    a = a + (np.random.default_rng(1).random(a.shape[:2])[..., None]-.5)*1.4/255   # dither: no banding or codec blocks
    im = Image.fromarray((np.clip(a, 0, 1)*255+.5).astype(np.uint8)); print(im.size)
    im.save(out/f'{name}.webp', quality=95, method=6)
    im.resize((1024, 1024*im.size[1]//W), Image.LANCZOS).save(out/f'{name}_s.webp', quality=88)
def tex(name, dst, size, q=80):
    for m, qq in (('diff', q), ('nor_gl', 86), ('arm', q-6)):
        p = src/f'{name}_{m}.jpg'
        if p.exists():
            s = size if m != 'arm' else size//2
            Image.open(p).convert('RGB').resize((s, s), Image.LANCZOS).save(out/f'{dst}_{m[:3]}.webp', quality=qq, method=6)
tex('granite_tile_04', 'pave', 1024, 78)
tex('concrete_floor_worn_001', 'lane', 512)
tex('concrete_wall_008', 'wall', 512)
tex('leafy_grass', 'grass', 512, 70)
tex('damp_beach_sand', 'sand', 512, 72)
tex('thatch_roof_angled', 'thatch', 512, 72)
tex('palm_tree_bark', 'palmbark', 256, 72)
tex('white_plaster_02', 'plaster', 512, 72)
