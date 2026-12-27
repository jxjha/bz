#!/usr/bin/env python3
"""Bake demo/look/img/tree_atlas.webp from Poly Haven CC0 leaf and bark scans.

  pip install pillow numpy scipy
  python3 tools/bake-tree-atlas.py [cache_dir]

Single leaves are cut out of the scans and arranged into foliage sprays that
grow from the bottom centre of each cell. Atlas is 1024x1024, y down:
  0,0     512x512  neem spray      (shrub_02 leaflets)
  512,0   512x512  peepal spray    (shrub_01 leaves)
  0,512   512x512  gulmohar spray  (jacaranda_tree fronds)
  512,512 512x256  palm frond, stem at left (shrub_02 leaflets)
  512,768 256x256  tree bark       (jacaranda_tree branches)
  768,768 256x256  palm bark       (tree_small_02 branch)
"""
import json, math, random, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/booz-tree-src')
CACHE.mkdir(parents=True, exist_ok=True)
SS = 2                                    # supersampling of the composite
R = random.Random(7)


def fetch(model, key):
    for old in CACHE.glob(f'{model}__{key}.*'):
        return Image.open(old)
    files = json.loads(subprocess.check_output(['curl', '-sf', f'https://api.polyhaven.com/files/{model}']))
    f = files[key]['2k']
    url = (f['png'] if 'lpha' in key else f['jpg'])['url']
    out = CACHE / f"{model}__{key}.{url.split('.')[-1]}"
    subprocess.check_call(['curl', '-sf', '-o', str(out), url])
    return Image.open(out)


def grey(im):
    a = np.asarray(im).astype(np.float32)
    if a.ndim == 3: a = a[..., 0]
    return a / (65535. if a.max() > 255 else 255.)


def dilate_rgb(rgb, mask):
    """fill colour outside the mask with the nearest inside colour"""
    i = ndi.distance_transform_edt(~mask, return_distances=False, return_indices=True)
    return rgb[i[0], i[1]]


def cut(diff, alpha, box, up):
    """largest connected shape inside box (2048 space), stem turned to the bottom"""
    s = diff.size[0] / 2048.
    b = [int(v * s) for v in box]
    rgb = np.asarray(diff.convert('RGB').crop(b)).astype(np.float32)
    m = grey(alpha.crop(b)) > .5
    m = ndi.binary_opening(m, iterations=2) if up != 'raw' else m
    lab, n = ndi.label(m)
    big = 1 + int(np.argmax(ndi.sum(m, lab, range(1, n + 1))))
    m = lab == big
    ys, xs = np.where(m)
    sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    m = m[sl]
    rgb = dilate_rgb(rgb[sl], ndi.binary_erosion(m, iterations=2) if up != 'raw' else m)
    a = (m * 255).astype(np.uint8)
    im = Image.fromarray(np.dstack([rgb.astype(np.uint8), a]), 'RGBA')
    return im


def tint(im, target, keep, gain=1.):
    """pull mean leaf colour to target, keep the scan's own variation"""
    a = np.asarray(im).astype(np.float32)
    m = a[..., 3] > 128
    mean = a[..., :3][m].mean(0)
    rgb = (a[..., :3] - mean) * keep + np.array(target, np.float32) * gain
    a[..., :3] = np.clip(rgb, 4, 250)
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def shade(im, k, warm=0.):
    a = np.asarray(im).astype(np.float32)
    a[..., 0] *= k * (1 + warm); a[..., 1] *= k; a[..., 2] *= k * (1 - warm)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


class Cell:
    def __init__(s, w, h):
        s.w, s.h = w * SS, h * SS
        s.im = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0))

    def leaf(s, src, x, y, ang, length, k=1., warm=0., squash=1.):
        """stem at x,y, tip towards ang (0 = up, clockwise), pixels before SS"""
        L = max(4, int(length * SS)); W = max(3, int(src.width * L / src.height * squash))
        l = shade(src.resize((W, L), Image.LANCZOS), k, warm)
        pad = Image.new('RGBA', (2 * L + 2, 2 * L + 2), (0, 0, 0, 0))
        pad.paste(l, (L + 1 - W // 2, 1))
        pad = pad.rotate(-ang, Image.BICUBIC)
        X, Y = int(x * SS - L - 1), int(y * SS - L - 1)
        # composite with clipping
        full = Image.new('RGBA', s.im.size, (0, 0, 0, 0)); full.paste(pad, (X, Y))
        s.im = Image.alpha_composite(s.im, full)

    def twig(s, pts, w0, w1, col):
        d = ImageDraw.Draw(s.im)
        for i in range(len(pts) - 1):
            t = i / max(1, len(pts) - 2); w = max(1, int((w0 + (w1 - w0) * t) * SS))
            d.line([pts[i][0] * SS, pts[i][1] * SS, pts[i + 1][0] * SS, pts[i + 1][1] * SS], fill=col + (255,), width=w)


def path(x, y, ang, length, bend, n=10):
    """polyline that starts at ang and turns by bend degrees"""
    p = [(x, y, ang)]
    for i in range(n):
        a = ang + bend * (i + 1) / n
        x += math.sin(math.radians(a)) * length / n; y -= math.cos(math.radians(a)) * length / n
        p.append((x, y, a))
    return p


WOOD = (74, 60, 42)
print('leaves')
s2d, s2a = fetch('shrub_02', 'Diffuse'), fetch('shrub_02', 'Alpha')
lance = [cut(s2d, s2a, b, 1) for b in ([345, 590, 630, 1770], [1050, 630, 1275, 1710], [1400, 810, 1630, 1680], [1705, 715, 1930, 1680])]
s1d, s1a = fetch('shrub_01', 'Diffuse'), fetch('shrub_01', 'Alpha')
heart = [cut(s1d, s1a, b, 1) for b in ([890, 20, 1420, 700], [420, 810, 980, 1640], [1440, 790, 1830, 1480], [1500, 250, 1820, 640])]
jd, ja = fetch('jacaranda_tree', 'leaves_diff'), fetch('jacaranda_tree', 'leaves_alpha')
fr = cut(jd, ja, [310, 40, 2048, 1010], 'raw').rotate(90, expand=True)          # stem was at left
fr2 = cut(jd, ja, [500, 1190, 2048, 2048], 'raw').rotate(-90, expand=True)      # stem was at right
frond = [fr, fr2]
for i, l in enumerate(lance + heart + frond): print(i, l.size)

lance = [tint(l, (92, 118, 50), .75) for l in lance]
heart = [tint(l, (84, 112, 48), .55) for l in heart]
frond = [tint(l, (96, 122, 48), .8) for l in frond]
palml = [tint(l, (104, 118, 58), .5) for l in lance]


def pinnate(c, p, src, leaf_len, k, every=1, squash=1., droop=0.):
    """leaflets in pairs along path p"""
    n = len(p)
    for i in range(2, n, every):
        x, y, a = p[i]; t = i / (n - 1)
        ln = leaf_len * (1.0 - .45 * abs(t - .45) / .55) * R.uniform(.85, 1.12)
        for sd in (-1, 1):
            c.leaf(R.choice(src), x, y, a + sd * R.uniform(48, 70) * (1 - .35 * t) + droop, ln,
                   k * R.uniform(.82, 1.16), R.uniform(-.05, .09), squash)
    c.leaf(R.choice(src), *p[-1][:2], p[-1][2] + R.uniform(-8, 8), leaf_len * .8, k)


def neem():
    c = Cell(512, 512)
    for layer, k in ((0, .52), (1, .78), (2, 1.)):
        stems = [path(256, 508, R.uniform(-8, 8), 330, R.uniform(-25, 25), 14)]
        for i in range(3):
            stems.append(path(256, 500, (-1) ** i * R.uniform(24, 50), R.uniform(230, 300), R.uniform(-22, 22), 12))
        for st in stems:
            c.twig(st, 5, 2, tuple(int(v * k) for v in WOOD))
            for i in range(3, len(st), 2):
                x, y, a = st[i]
                for sd in (-1, 1):
                    if R.random() < .22: continue
                    q = path(x, y, a + sd * R.uniform(32, 74), R.uniform(80, 122), sd * R.uniform(5, 45), 9)
                    if not all(22 < px < 490 and 22 < py < 505 for px, py, _ in q): continue
                    c.twig(q, 2, 1, tuple(int(v * k) for v in (96, 104, 50)))
                    pinnate(c, q, lance, R.uniform(30, 40), k, 1, 1.35)
    return c.im


def peepal():
    c = Cell(512, 512)
    for layer, k in ((0, .5), (1, .76), (2, 1.)):
        stems = [path(256, 508, R.uniform(-52, 52), R.uniform(300, 400), R.uniform(-30, 30), 12) for _ in range(4)]
        stems.append(path(256, 508, R.uniform(-8, 8), 390, 0, 12))
        for st in stems:
            c.twig(st, 5, 2, tuple(int(v * k) for v in WOOD))
            for i in range(3, len(st)):
                x, y, a = st[i]
                for sd in (-1, 1):
                    if R.random() < .3: continue
                    ln = R.uniform(50, 78); an = a + sd * R.uniform(35, 105)
                    pe = path(x, y, an, 16, 0, 2)
                    ex, ey = pe[-1][0] + math.sin(math.radians(an)) * ln, pe[-1][1] - math.cos(math.radians(an)) * ln
                    if not (14 < ex < 498 and 14 < ey < 500): continue
                    c.twig(pe, 1.5, 1, (100, 104, 52))
                    c.leaf(R.choice(heart), pe[-1][0], pe[-1][1], an, ln, k * R.uniform(.8, 1.18), R.uniform(-.05, .1), R.uniform(.6, 1.))
    return c.im


def gulmohar():
    c = Cell(512, 512)
    for layer, k, n in ((0, .54, 5), (1, .8, 5), (2, 1.02, 5)):
        for i in range(n):
            a = -64 + 128 * (i + R.uniform(.2, .8)) / n
            st = path(256, 508, a * .5, R.uniform(60, 190), a * .4, 6)
            c.twig(st, 4, 2, tuple(int(v * k) for v in WOOD))
            x, y, _ = st[-1]
            reach = min(290, (y - 16) / max(.25, math.cos(math.radians(a))), (240 - abs(x - 256)) / max(.12, abs(math.sin(math.radians(a)))))
            c.leaf(R.choice(frond), x, y, a, max(110, reach * R.uniform(.86, 1)), k * R.uniform(.88, 1.12), R.uniform(-.04, .08), R.uniform(.8, 1.05))
    return c.im


def palm():
    c = Cell(512, 256)
    n = 38
    for k in (.6, 1.):
        for i in range(n):
            t = i / (n - 1); x = 26 + 440 * t; ln = (112 * math.sin(math.pi * min(1, .16 + t * .8)) ** .7 + 8)
            for sd in (-1, 1):
                a = 90 + sd * (66 - 40 * t) + R.uniform(-6, 6)
                ex = x + math.sin(math.radians(a)) * ln
                if ex > 502: ln *= max(.3, (502 - x) / (ex - x))
                c.leaf(R.choice(palml), x, 128, a, ln, k * R.uniform(.82, 1.15), R.uniform(-.02, .1), .5)
    c.twig([(4, 128), (180, 128), (330, 128), (490, 128)], 8, 2, (132, 124, 72))
    return c.im


print('sprays')
S = 1024
atlas = np.zeros((S, S, 4), np.float32)


def put(im, x, y, w, h):
    im = np.asarray(im).astype(np.float32)
    a = im[..., 3] / 255.
    rgb = dilate_rgb(im[..., :3], a > .5)
    rgb = np.asarray(Image.fromarray(rgb.astype(np.uint8)).resize((w, h), Image.BOX))
    al = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((w, h), Image.BOX)).copy()
    al[:4] = 0; al[:, :4] = 0; al[:, -4:] = 0
    # far outside the leaves settle on the mean colour so low mips stay clean
    d = ndi.distance_transform_edt(al < 128); mean = rgb[al > 128].mean(0)
    f = np.clip(d / 24., 0, 1)[..., None]
    atlas[y:y + h, x:x + w, :3] = rgb * (1 - f) + mean * f
    atlas[y:y + h, x:x + w, 3] = al
    print('coverage', (x, y), round(float((al > 128).mean()), 3))


put(neem(), 0, 0, 512, 512); put(peepal(), 512, 0, 512, 512)
put(gulmohar(), 0, 512, 512, 512); put(palm(), 512, 512, 512, 256)


def bark(im, x, y, target, keep):
    a = np.asarray(im.convert('RGB').resize((256, 256), Image.LANCZOS)).astype(np.float32)
    low = np.dstack([ndi.gaussian_filter(a[..., i], 40, mode='wrap') for i in range(3)])
    a = np.clip((a - low) * keep + np.array(target, np.float32), 8, 245)
    atlas[y:y + 256, x:x + 256, :3] = a; atlas[y:y + 256, x:x + 256, 3] = 255


b = fetch('jacaranda_tree', 'branches_diff'); bark(b.crop((0, 0, b.width // 2, b.height // 2)), 512, 768, (112, 94, 76), 1.0)
b = fetch('tree_small_02', 'branch_diff'); bark(b.crop((0, 0, b.width // 2, b.height // 2)), 768, 768, (136, 122, 104), .9)
out = ROOT / 'demo/look/img/tree_atlas.webp'
im = Image.fromarray(np.clip(atlas, 0, 255).astype(np.uint8), 'RGBA')
im.save(out, quality=78, alpha_quality=70, method=6, exact=True)
print(out, out.stat().st_size // 1024, 'KB')
