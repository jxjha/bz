#!/usr/bin/env python3
"""Paint the skyline facade atlas used by demo/look/skyline.js.

Everything here is drawn from code (no photos, no third-party textures).
Output: demo/look/img/sky_bld_color.webp (2048x2048, albedo with baked AO)
        demo/look/img/sky_bld_aux.webp   (1024x1024, R = lit window mask,
                                          G = roughness, B = lamp coolness)
Layout: 8 strips of 256 px. Strips 0-6 are facades: 16 bays of 3.3 m wide and
two 3.1 m floors high, wrapping in both directions (8 px wrapped gutter).
Details vary per 2-bay module so any even bay offset keeps columns aligned.
Strip 7 holds eight 256 px cells: see CELLS in skyline.js.
"""
import pathlib, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = random.Random(41); NR = np.random.default_rng(41)
OUT = pathlib.Path(__file__).resolve().parent.parent / 'demo/look/img'
S = 2; W = 2048 * S; H = 256 * S; PAD = 8 * S; FL = 3.1; BAY = 3.3
PX = W / (16 * BAY); PY = (H - 2 * PAD) / (2 * FL)

def smooth(w, h, cx, cy):
    """tileable-in-x soft noise 0..1"""
    n = NR.random((cy + 1, cx)); n = np.hstack([n[:, -2:], n, n[:, :2]])
    im = Image.fromarray((n * 255).astype('uint8')).resize((int(w * (cx + 4) / cx), h), Image.BICUBIC)
    o = int(w * 2 / cx); return np.asarray(im)[:, o:o + w].astype('f4') / 255

class Strip:
    def __init__(s, wall, rough=.92):
        s.a = Image.new('RGB', (W, H), wall); s.d = ImageDraw.Draw(s.a)
        s.sh = Image.new('L', (W, H), 255); s.sd = ImageDraw.Draw(s.sh)    # soft shadow
        s.st = Image.new('L', (W, H), 255); s.td = ImageDraw.Draw(s.st)    # rain stains
        s.x = Image.new('RGB', (W, H), (0, int(rough * 255), 0)); s.xd = ImageDraw.Draw(s.x)
    def box(s, x, y, w, h):
        return [round(x * PX), round(PAD + (2 * FL - y - h) * PY), round((x + w) * PX) - 1, round(PAD + (2 * FL - y) * PY) - 1]
    def r(s, x, y, w, h, c, rough=.9):
        b = s.box(x, y, w, h)
        if b[2] < b[0]: b[2] = b[0]
        if b[3] < b[1]: b[3] = b[1]
        s.d.rectangle(b, c); s.xd.rectangle(b, (0, int(rough * 255), 0))
    def shade(s, x, y, w, h, v, vb=None):
        b = s.box(x, y, w, h)
        if vb is None: s.sd.rectangle(b, int(v * 255)); return
        for j in range(b[1], b[3] + 1):
            t = (j - b[1]) / max(1, b[3] - b[1])
            s.sd.line([b[0], j, b[2], j], int(255 * (v + (vb - v) * t)))
    def streak(s, x, y, w, l, k=.8):
        b = s.box(x, y - l, w, l)
        for _ in range(max(2, int(w * 7))):
            sx = R.uniform(b[0], b[2]); ln = (b[3] - b[1]) * R.uniform(.25, 1); ww = R.uniform(1, 5)
            for q in range(6):
                s.td.rectangle([sx, b[1] + ln * q / 6, sx + ww, b[1] + ln * (q + 1) / 6], int(255 * (k + (1 - k) * q / 6)))
    def glass(s, x, y, w, h, lit=None, base=None, curtain=.45, rough=.2):
        """one pane: dark room, faint sky at the top, maybe a curtain, maybe a lamp"""
        b = s.box(x, y, w, h); lit = R.random() < .25 if lit is None else lit
        base = base or R.choice([(50, 55, 58), (58, 60, 60), (44, 50, 56), (64, 64, 60)])
        for j in range(b[1], b[3] + 1):
            t = 1 - (j - b[1]) / max(1, b[3] - b[1])
            s.d.line([b[0], j, b[2], j], tuple(int(c * (.72 + .5 * t)) for c in base))
        s.xd.rectangle(b, (0, int(rough * 255), 0))
        cu = R.random() < curtain; cx = None
        if cu:
            col = R.choice([(150, 138, 120), (128, 116, 106), (140, 118, 98), (116, 122, 122), (160, 152, 138)])
            f = R.uniform(.3, .95); cx = [b[0], b[1], int(b[0] + (b[2] - b[0]) * f), b[3]]
            if R.random() < .5: cx[0], cx[2] = b[2] - (cx[2] - cx[0]), b[2]
            for i in range(cx[0], cx[2] + 1):
                m = .82 + .18 * np.sin(i * .9); s.d.line([i, b[1], i, b[3]], tuple(int(c * m * .8) for c in col))
        if lit:
            p = R.uniform(.45, 1); cool = 255 if R.random() < .3 else R.randrange(0, 50)
            for j in range(b[1], b[3] + 1):
                t = 1 - (j - b[1]) / max(1, b[3] - b[1])
                s.xd.line([b[0], j, b[2], j], (int(255 * p * (.5 + .5 * t)), int(rough * 255), cool))
            if cx: s.xd.rectangle(cx, (int(255 * p * .62), int(rough * 255), 20))
    def window(s, x, y, w, h, n=2, frame=(112, 104, 94), grill=True, chajja=True, sill=True, lit=None, reveal=.55):
        s.r(x - .06, y - .06, w + .12, h + .12, tuple(int(c * .8) for c in frame))
        pw = w / n; lit = R.random() < .25 if lit is None else lit
        for i in range(n): s.glass(x + i * pw + .035, y + .035, pw - .07, h - .07, lit=lit)
        if h > 1.2: s.r(x, y + h * .72, w, .045, frame)
        if grill:
            for i in range(1, int(h / .17)): s.r(x, y + i * .17, w, .016, (84, 80, 76))
        s.shade(x, y + h - .5, w, .5, reveal, .97)
        if sill:
            s.r(x - .1, y - .13, w + .2, .08, (222, 216, 206)); s.shade(x - .1, y - .3, w + .2, .17, .74, 1)
            s.streak(x - .12, y - .14, .22, .8); s.streak(x + w - .1, y - .14, .22, .8)
        if chajja:
            s.r(x - .22, y + h + .1, w + .44, .12, (226, 220, 210)); s.shade(x - .22, y + h - .34, w + .44, .44, .5, .96)
    def ac(s, x, y):
        s.shade(x - .04, y - .34, .92, .36, .62, .95)
        s.r(x, y, .82, .56, (196, 194, 186), .6); b = s.box(x + .1, y + .06, .44, .44)
        s.d.ellipse(b, (92, 92, 90)); s.d.ellipse([b[0] + 6, b[1] + 6, b[2] - 6, b[3] - 6], (118, 118, 114))
        s.r(x, y - .05, .82, .05, (110, 106, 100)); s.r(x + .85, y - .9, .035, 1.1, (168, 160, 148)); s.streak(x + .1, y - .05, .5, 1.1, .74)
    def pipe(s, x, c=(176, 168, 154)):
        s.r(x, 0, .1, 2 * FL, c); s.shade(x + .1, 0, .09, 2 * FL, .78)
        for f in (0, 1): s.r(x - .03, f * FL + 1.2, .16, .07, tuple(int(q * .85) for q in c))
    def slab(s, y, c=(214, 207, 195), h=.2):
        s.r(0, y, W / PX, h, c); s.shade(0, y - .26, W / PX, .26, .7, 1); s.streak(0, y, W / PX, .7, .88)
    def laundry(s, x, y, w):
        s.r(x, y, w, .012, (90, 86, 80)); q = x + .05
        while q < x + w - .35:
            ww = R.uniform(.22, .5); hh = R.uniform(.4, .85)
            s.r(q, y - hh, ww, hh, R.choice([(156, 98, 84), (188, 170, 140), (104, 118, 134), (200, 196, 186), (166, 142, 100), (118, 128, 114), (142, 106, 114)]))
            s.shade(q + ww * .55, y - hh, ww * .2, hh, .86); q += ww + R.uniform(.03, .2)
    def recess(s, x, y, w, h, lit=None):
        """open balcony void: dim back wall, door, ceiling shadow"""
        g = R.uniform(.9, 1.06); lit = R.random() < .22 if lit is None else lit
        s.r(x, y, w, h, tuple(int(c * g) for c in (134, 124, 111)))
        dh = min(2.08, h - .3); dx = x + R.choice([.25, w - 1.25]); s.r(dx - .05, y, 1.0, dh + .06, (96, 78, 62)); s.glass(dx, y, .9, dh, lit=lit, curtain=.6)
        wx = x + w - 1.05 if dx < x + w / 2 else x + .22
        s.r(wx - .04, y + dh - 1.14, .92, 1.12, (100, 92, 82)); s.glass(wx, y + dh - 1.1, .84, 1.04, lit=lit)
        s.shade(x, y + h - 1.0, w, 1.0, .36, .86); s.shade(x, y, .28, h, .6)
        if lit:
            b = s.box(x, y + 1.0, w, h - 1.0); m = Image.new('L', (b[2] - b[0], b[3] - b[1]), 54); bg = s.x.getchannel('R').crop((b[0], b[1], b[2], b[3]))
            rr = np.maximum(np.asarray(bg), np.asarray(m)); full = np.asarray(s.x).copy(); full[b[1]:b[3], b[0]:b[2], 0] = rr
            s.x = Image.fromarray(full); s.xd = ImageDraw.Draw(s.x)
    def finish(s, grime=1.0):
        a = np.asarray(s.a).astype('f4')
        sh = np.asarray(s.sh.filter(ImageFilter.GaussianBlur(3.2 * S / 2))).astype('f4') / 255
        st = np.asarray(s.st.filter(ImageFilter.GaussianBlur(2.2))).astype('f4') / 255
        n = .6 * smooth(W, H, 18, 2) + .4 * smooth(W, H, 60, 6); st = 1 - (1 - st) * grime
        a = a * sh[..., None] * (1 - (1 - st[..., None]) * np.array([.85, .95, 1.1])) * (.95 + .09 * n[..., None] * grime + (1 - grime) * .04)
        out = np.dstack([a.clip(0, 255), np.asarray(s.x).astype('f4')])
        c = out[PAD:H - PAD]; out[:PAD] = c[-PAD:]; out[-PAD:] = c[:PAD]; return out

def flats_a():
    """2-bay module: window bay + open balcony bay (1980s RCC flats)"""
    s = Strip((228, 222, 210)); s.slab(0); s.slab(FL)
    for m in range(8):
        x = m * 2 * BAY
        for f in (0, 1):
            y = f * FL
            s.window(x + .75, y + 1.0, 1.7, 1.3, n=R.choice([2, 3]))
            if R.random() < .5: s.ac(x + R.choice([.12, 2.3]), y + .28)
            s.recess(x + BAY + .2, y + .2, 2.9, 2.62)
            if R.random() < .5: s.laundry(x + BAY + .4, y + 2.25, 2.4)
            s.r(x + BAY + .2, y + .2, 2.9, .85, (206, 198, 184)); s.r(x + BAY + .15, y + 1.03, 3.0, .07, (226, 220, 210))
            s.streak(x + BAY + .2, y + 1.0, 2.8, .7, .84)
        s.pipe(x + 3.08)
    return s.finish()

def flats_b():
    """paired bedroom windows under a continuous chajja, bathroom vents, pipes"""
    s = Strip((230, 226, 218)); s.slab(0, h=.14); s.slab(FL, h=.14)
    for f in (0, 1):
        s.r(0, f * FL + 2.5, W / PX, .13, (224, 218, 208)); s.shade(0, f * FL + 2.0, W / PX, .5, .56, .98)
    for m in range(8):
        x = m * 2 * BAY
        for f in (0, 1):
            y = f * FL
            s.window(x + .55, y + 1.0, 1.95, 1.4, n=3, chajja=False)
            s.window(x + 3.75, y + 1.0, 1.35, 1.4, n=2, chajja=False)
            s.r(x + 5.62, y + 1.55, .5, .62, (150, 142, 130))
            for k in range(4): s.r(x + 5.65, y + 1.6 + k * .14, .44, .08, (92, 90, 86))
            if R.random() < .55: s.ac(x + 2.72, y + .3)
            if R.random() < .3: s.ac(x + 4.1, y + .28)
        s.pipe(x + 6.28); s.pipe(x + 5.4, (150, 142, 130))
    return s.finish()

def flats_c():
    """newer flats: balconies closed in with sliding aluminium glazing, jaali strip"""
    s = Strip((226, 220, 210)); s.slab(0, (204, 198, 188)); s.slab(FL, (204, 198, 188))
    for m in range(8):
        x = m * 2 * BAY
        for f in (0, 1):
            y = f * FL
            s.r(x + .2, y + .2, 3.7, 2.7, (190, 170, 146))
            mode = R.random()
            if mode < .62:
                s.r(x + .3, y + 1.05, 3.5, 1.72, (150, 148, 142)); l = R.random() < .27
                for k in range(4): s.glass(x + .34 + k * .87, y + 1.1, .82, 1.62, lit=l, curtain=.5, rough=.16)
                s.shade(x + .3, y + 2.3, 3.5, .5, .5, .95)
            else:
                s.recess(x + .3, y + 1.0, 3.5, 1.78); s.r(x + .3, y + 1.0, 3.5, .06, (96, 94, 92))
                if R.random() < .6: s.laundry(x + .5, y + 2.4, 2.9)
            s.r(x + .2, y + 1.0, 3.7, .07, (222, 216, 206)); s.shade(x + .2, y + .74, 3.7, .24, .78, 1)
            s.window(x + 4.55, y + 1.0, 1.3, 1.35, n=2)
            if R.random() < .4: s.ac(x + 4.75, y + .22)
        s.r(x + 6.12, 0, .4, 2 * FL, (188, 180, 166))
        for k in range(22): s.r(x + 6.17, k * .28 + .05, .3, .16, (104, 98, 90))
    return s.finish()

def oldcity():
    """old-city fabric: uneven openings, timber shutters, patched plaster, brick"""
    s = Strip((222, 212, 194)); s.slab(0, (196, 186, 170), .16); s.slab(FL, (196, 186, 170), .16)
    for m in range(8):
        x = m * 2 * BAY
        if m % 2: s.r(x, 0, 6.6, 2 * FL, R.choice([(214, 200, 180), (226, 218, 206), (208, 204, 194)])); s.r(x, FL, 6.6, .16, (190, 180, 164)); s.r(x, 0, 6.6, .16, (190, 180, 164))
        if m in (2, 5):
            bx = s.box(x + .1, .3, 2.6, 1.0)
            for j in range(bx[1], bx[3], 7):
                for i in range(bx[0], bx[2], 18):
                    if R.random() < .85: g = R.uniform(.85, 1.1); s.d.rectangle([i + (j // 7 % 2) * 9, j, i + (j // 7 % 2) * 9 + 15, j + 5], tuple(int(c * g) for c in (160, 112, 88)))
        for f in (0, 1):
            y = f * FL
            for k in range(2):
                xx = x + .55 + k * 3.3 + R.uniform(-.12, .2); w = R.choice([1.0, 1.15, 1.4]); h = R.choice([1.35, 1.5, 2.1]); yy = y + (2.45 - h)
                if R.random() < .55:
                    c = R.choice([(128, 138, 128), (138, 114, 92), (130, 140, 146), (148, 130, 108)])
                    s.window(xx, yy, w, h, n=2, frame=c, sill=h < 2)
                    for q in (-.44, w + .04): s.r(xx + q, yy, .4, h, c); s.shade(xx + q + .06, yy + .1, .28, h - .2, .82)
                else: s.window(xx, yy, w, h, n=2, frame=(110, 96, 82))
                if h > 2: s.r(xx - .3, yy - .02, w + .6, .1, (176, 168, 154)); [s.r(xx - .28 + q * .13, yy + .05, .025, .85, (72, 68, 66)) for q in range(int((w + .6) / .13))]
            if R.random() < .35: s.ac(x + 2.35, y + .6)
            if R.random() < .3: s.laundry(x + 1.9, y + 1.7, 1.7)
        s.pipe(x + R.choice([3.1, 6.3]), (140, 132, 120))
    return s.finish(1.3)

def office():
    """1970s-80s Ashram Road office slab: ribbon glazing, fins, spandrels"""
    s = Strip((208, 203, 194))
    for f in (0, 1):
        y = f * FL
        for b in range(16):
            x = b * BAY; l = R.random() < .22
            for k in range(3): s.glass(x + .15 + k * 1.0, y + 1.0, .95, 1.62, lit=l, curtain=.3, base=R.choice([(48, 56, 60), (56, 62, 64), (66, 70, 70)]), rough=.14)
            if R.random() < .3: s.r(x + .15 + R.randrange(3), y + 1.0, .95, R.uniform(.4, .9), (150, 148, 140))
            if R.random() < .28: s.ac(x + .4 + R.random(), y + .3)
        s.r(0, y + 2.62, W / PX, .14, (222, 216, 206)); s.shade(0, y + 2.02, W / PX, .6, .42, .92); s.r(0, y + .92, W / PX, .08, (224, 218, 208)); s.streak(0, y + .92, W / PX, .8, .86)
    for b in range(16): s.r(b * BAY - .02, 0, .22, 2 * FL, (218, 212, 202)); s.shade(b * BAY + .2, 0, .16, 2 * FL, .74)
    return s.finish()

def glasswall():
    """curtain wall: muted grey-blue glass, spandrels, thin mullions"""
    s = Strip((120, 128, 130), .3)
    for f in (0, 1):
        y = f * FL
        for p in range(32):
            x = p * BAY / 2; g = R.uniform(.9, 1.1); l = R.random() < .2
            s.glass(x + .03, y + .75, BAY / 2 - .06, 2.32, lit=l, curtain=.12, base=tuple(int(c * g) for c in (74, 90, 98)), rough=.1)
            s.r(x + .03, y + .03, BAY / 2 - .06, .68, tuple(int(c * g) for c in (90, 102, 108)), .25)
        s.r(0, y + .7, W / PX, .05, (164, 164, 160), .5); s.r(0, y - .02, W / PX, .06, (164, 164, 160), .5)
    for p in range(32): s.r(p * BAY / 2 - .03, 0, .06, 2 * FL, (158, 158, 156), .5)
    return s.finish(.25)

def brick():
    """exposed concrete frame with brick infill and deep openings"""
    s = Strip((160, 122, 102))
    for j in range(0, H, 6): s.d.line([0, j, W, j], (148, 114, 96))
    for f in (0, 1): s.r(0, f * FL, W / PX, .42, (190, 184, 174)); s.shade(0, f * FL - .3, W / PX, .3, .62, 1); s.streak(0, f * FL + .4, W / PX, .4, .8)
    for m in range(8):
        x = m * 2 * BAY
        for f in (0, 1):
            y = f * FL
            s.recess(x + .55, y + .42, 2.6, 2.38); s.r(x + .55, y + .42, 2.6, .8, (186, 180, 170))
            if R.random() < .4: s.laundry(x + .7, y + 2.3, 2.2)
            s.window(x + 4.2, y + 1.05, 1.5, 1.4, n=2, sill=True)
        for q in (0, BAY): s.r(x + q - .02, 0, .38, 2 * FL, (188, 182, 172)); s.shade(x + q + .36, 0, .16, 2 * FL, .72)
    return s.finish()

def cells():
    """0 plaster 1 plaster with stains 2 balcony rail 3 solid parapet front
       4 jaali stair wall 5 plain white 6 corrugated/louvre 7 blank hoarding"""
    s = Strip((226, 220, 210)); c = W / PX / 8; T = 2 * FL
    s.slab(0, h=.12); s.slab(FL, h=.12); s.streak(c, T, c * .4, 4, .86); s.streak(c * 1.5, FL, c * .4, 2.2, .88)
    x = 2 * c; s.r(x, 0, c, T, (74, 70, 66))
    for k in range(24): s.r(x + k * c / 24, 0, .07, T, (176, 170, 160))
    s.r(x, T - .08, c, .08, (120, 114, 106)); s.r(x, T - 1.25, c, .3, (214, 208, 198)); s.r(x, 0, c, T - 1.25, (214, 208, 198))
    x = 3 * c; s.r(x, 0, c, T, (222, 216, 204)); s.r(x, T - .6, c, .6, (232, 227, 218)); s.shade(x, T - 1.1, c, .5, .74, 1); s.streak(x, T - .6, c, 5, .76)
    x = 4 * c; s.r(x, 0, c, T, (214, 208, 196))
    for j in range(15):
        for i in range(8): s.r(x + 1.0 + i * .58, .3 + j * .4, .42, .26, (88, 84, 78))
    for f in (0, 1): s.r(x, f * FL, c, .24, (222, 216, 206)); s.shade(x, f * FL - .25, c, .25, .7, 1)
    x = 5 * c; s.r(x, 0, c, T, (236, 234, 230))
    x = 6 * c; s.r(x, 0, c, T, (188, 188, 184), .6)
    for k in range(26): s.shade(x, k * T / 26, c, T / 52, .78)
    x = 7 * c; s.r(x, 0, c, T, (96, 92, 88)); s.r(x + .12, .12, c - .24, T - .24, (206, 178, 130), .7); s.r(x + .12, .12, c - .24, 2.0, (150, 88, 66), .7); s.r(x + .6, 3.6, 3.6, .5, (232, 226, 212), .7); s.r(x + .6, 2.7, 2.4, .35, (232, 226, 212), .7)
    return s.finish(.8)

full = np.vstack([f() for f in (flats_a, flats_b, flats_c, oldcity, office, glasswall, brick, cells)])
col = Image.fromarray(full[..., :3].astype('uint8')).resize((2048, 2048), Image.LANCZOS)
aux = Image.fromarray(full[..., 3:].clip(0, 255).astype('uint8')).resize((1024, 1024), Image.BOX)
OUT.mkdir(parents=True, exist_ok=True)
col.save(OUT / 'sky_bld_color.webp', quality=74, method=6); aux.save(OUT / 'sky_bld_aux.webp', quality=62, method=6)
for f in ('color', 'aux'): print(f, round((OUT / f'sky_bld_{f}.webp').stat().st_size / 1024), 'KB')
