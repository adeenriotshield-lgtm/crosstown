"""Shops you can walk into. Front at y = 0 facing -Y, 9.4 m wide, 7 m deep, floor at pavement height. One shell, then fittings per kind."""
import math, os, json
import numpy as np
from meshlib import Mesh, read
from kit import put, KIT
H = os.path.dirname(os.path.abspath(__file__)) + '/..'; rng = np.random.default_rng(12)
W, D, TOP = 9.4, 7.0, 4.2; w = W / 2
def model(n):   # a finished scan, as a Mesh
    m = Mesh(); [m.raw(k, *p) for k, p in read(f'{H}/Art/Meshes/{n}.ctm')[0].items()]; return m
# kind: board text, board colours, inside wall, floor, awning colour
STORES = {'shark': ('QUICK LOANS', (150, 26, 26), 'white'), 'bank': ('CITY BANK', (14, 60, 46), 'white'), 'stash': ('U-STORE', (222, 120, 24), 'white'), 'smoke': ('SMOKE SHOP', (22, 92, 48), (240, 236, 200)), 'pub': ('THE PUB', (42, 26, 20), (240, 196, 96)), 'bags': ('LUGGAGE', (96, 52, 28), 'white'),
          'kitchen': ('SOUP KITCHEN', (236, 228, 208), (120, 36, 24)), 'garden': ('GARDEN CENTER', (32, 104, 52), 'white'), 'corner': ('CORNER STORE', (240, 188, 40), (30, 30, 30)), 'doctor': ('WALK-IN DOCTOR', (244, 246, 246), (190, 24, 30)), 'guns': ('GUN SHOP', (58, 62, 54), 'white'), 'pharmacy': ('PHARMACY', (238, 246, 240), (16, 120, 66))}
COLS, ROWS = 8, 8
def pack(m, x, y, z, a, b, h, k=None, back=False, turn=0):   # a printed box standing at x, y with its label on the front
    k = int(rng.integers(COLS * ROWS)) if k is None else k; u, v = k % COLS / COLS, k // COLS / ROWS; U = [[u + .003, v + 1 / ROWS - .003], [u + 1 / COLS - .003, v + 1 / ROWS - .003], [u + 1 / COLS - .003, v + .003], [u + .003, v + .003]]; q = Mesh(); a /= 2; b /= 2
    for p in (((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b))): q.quad('Products', (*p[0], 0), (*p[1], 0), (*p[1], h), (*p[0], h), uv=U)
    q.quad('Products', (-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h), uv=[U[3]] * 4); m.add(q, (x, y, z), turn)
def can(m, x, y, z, r, h, k):   # a tin with its label wrapped round it
    u, v = k % COLS / COLS, k // COLS / ROWS; n = 14; a = np.linspace(0, math.tau, n + 1) - math.pi / 2; P = np.stack([np.cos(a), np.sin(a), a * 0], 1); s = (np.arange(n + 1) / n * 2 + .5) % 1
    for i in range(n): e, f = s[i], s[i + 1] or 1.; m.raw('Products', [P[i] * r + (x, y, z + .004), P[i + 1] * r + (x, y, z + .004), P[i + 1] * r + (x, y, z + h - .004), P[i] * r + (x, y, z + h - .004)], P[[i, i + 1, i + 1, i]], [[u + (.02 + .96 * q) / COLS, v + p / ROWS] for q, p in ((e, .97), (f if f > e else 1, .97), (f if f > e else 1, .03), (e, .03))], [[0, 1, 2], [0, 2, 3]])
    m.cyl('Metal', x, y, z, z + h, r * .985, seg=14)
def shelf(m, x, y, L, yaw=0., high=2.1, step=.42, fill=True):   # against a wall, front facing -Y before turning
    q = Mesh(); q.box('DarkMetal', -L / 2, L / 2, .38, .42, 0, high)
    for s in (-L / 2, L / 2): q.box('DarkMetal', s - .02, s + .02, 0, .42, 0, high)
    for z in np.arange(.12, high - .2, step):
        q.box('SignWhite', -L / 2, L / 2, 0, .4, z, z + .03); q.box('Metal', -L / 2, L / 2, -.012, 0, z - .012, z + .034, 'Y'); [q.box(('SignWhite', 'SignWhite', 'YellowPaint')[rng.integers(3)], p - .034, p + .034, -.015, -.012, z - .008, z + .03, 'Y') for p in np.arange(-L / 2 + .16, L / 2 - .1, .3)]; t = -L / 2 + .08
        while fill and t < L / 2 - .3:
            k = int(rng.integers(COLS * ROWS)); a = rng.uniform(.12, .24); h = rng.uniform(.16, step - .12); n = int(rng.integers(2, 5))
            if rng.random() < .3:
                for _ in range(n + 1):
                    if t + .09 > L / 2 - .05: break
                    [can(q, t + .042, .07 + .09 * j, z + .03 + e, .04, .115, k) for j in range(2) for e in ((0, .118) if step > .4 and j == 0 else (0,))]; t += .09
                continue
            for _ in range(n):
                if t + a > L / 2 - .05: break
                pack(q, t + a / 2, .14, z + .03, a, .2, h, k); t += a + .012
    m.add(q, (x, y, 0), yaw)
def counter(m, x0, x1, y, mat='Wood', deep=.7): m.box(mat, x0, x1, y, y + deep, .1, .95); m.box('Black', x0 + .03, x1 - .03, y + .05, y + deep, 0, .1); n = max(1, round((x1 - x0) / .8)); [m.box(mat, x0 + (x1 - x0) * (i + q) / n - (.05 if q else 0), x0 + (x1 - x0) * (i + q) / n + (0 if q else .05), y - .018, y, .2, .85, 'zZY') for i in range(n) for q in (0, 1)]; [m.box(mat, x0, x1, y - .018, y, a, b, 'Y') for a, b in ((.1, .2), (.85, .95))]; m.box('Limestone', x0 - .04, x1 + .04, y - .05, y + deep + .04, .95, 1.0)
def shell(kind, wall='Stucco', floor='Limestone', open_front=False):
    m = Mesh(); f = .025; m.quad(floor, (-w, 0, f), (w, 0, f), (w, D, f), (-w, D, f)); m.quad('Stucco', (-w, D, TOP - .6), (w, D, TOP - .6), (w, 0, TOP - .6), (-w, 0, TOP - .6))
    m.quad(wall, (-w + .15, 0, 0), (-w + .15, D, 0), (-w + .15, D, TOP), (-w + .15, 0, TOP)); m.quad(wall, (w - .15, D, 0), (w - .15, 0, 0), (w - .15, 0, TOP), (w - .15, D, TOP)); m.quad(wall, (-w, D - .1, 0), (w, D - .1, 0), (w, D - .1, TOP), (-w, D - .1, TOP)); m.box('Concrete', -w, w, D, D + .1, 0, TOP)
    for s in (-1, 1): a, b = sorted((s * w, s * (w - .3))); m.box('Concrete', a, b, -.1, .3, 0, TOP); a, b = sorted((s * (w - .3), s * 1.35)); m.box('Limestone', a, b, 0, .22, 0, .5); m.box('DarkMetal', a, b, .06, .14, .5, .56); m.box('DarkMetal', a, b, .06, .14, 2.86, 2.95); m.box('DarkMetal', s * 1.35 - .05, s * 1.35 + .05, .02, .2, 0, 3); m.box('DarkMetal', s * 2.85 - .03, s * 2.85 + .03, .06, .14, .5, 2.9)
    m.box('Concrete', -w, w, -.1, .3, 2.95, TOP); k = list(STORES).index(kind) / len(STORES); e = 1 / len(STORES); m.box('DarkMetal', -w + .35, w - .35, -.24, -.1, 3.08, 4.1); m.quad('StoreSign', (-w + .42, -.25, 3.13), (w - .42, -.25, 3.13), (w - .42, -.25, 4.05), (-w + .42, -.25, 4.05), uv=[[0, k + e], [1, k + e], [1, k], [0, k]])
    [m.box('Metal', x - .012, x + .012, .3, D - .1, TOP - .606, TOP - .598, 'Z') for x in np.arange(-w + .5, w - .2, .6)]; [m.box('Metal', -w + .15, w - .15, y - .012, y + .012, TOP - .606, TOP - .598, 'Z') for y in np.arange(.6, D - .1, .6)]
    for s, k2 in ((-1, k * 12 % 8), (1, (k * 12 + 3) % 8)):   # framed posters over the shelves
        for i, y in enumerate((1.7, 4.2)): j = int(k2 + i * 5) % 8; u, v = j % 2 / 2, j // 2 / 4; x = s * (w - .19); a, b = (y - .75, y + .75) if s < 0 else (y + .75, y - .75); m.box('DarkMetal', *sorted((s * (w - .15), s * (w - .185))), y - .78, y + .78, 2.77, 3.38); m.quad('Poster', (x, a, 2.8), (x, b, 2.8), (x, b, 3.35), (x, a, 3.35), uv=[[u, v + .25], [u + .5, v + .25], [u + .5, v], [u, v]])
    for x in (-2.6, 0, 2.6):
        for y in (1.9, 4.9): m.box('ShopLight', x - .6, x + .6, y - .14, y + .14, TOP - .66, TOP - .62)
    m.add(model('SM_Camera'), (w - .5, -.12, 2.72)); m.box('Black', -1.2, 1.2, .3, 1.5, .03, .045); return m
STROKES = dict(S=[[(1, .85), (.75, 1), (.25, 1), (0, .8), (.1, .6), (.9, .4), (1, .2), (.75, 0), (.25, 0), (0, .15)]], M=[[(0, 0), (0, 1), (.5, .35), (1, 1), (1, 0)]], O=[[(.3, 0), (0, .25), (0, .75), (.3, 1), (.7, 1), (1, .75), (1, .25), (.7, 0), (.3, 0)]],
    K=[[(0, 0), (0, 1)], [(1, 1), (.06, .48), (1, 0)]], E=[[(1, 1), (0, 1), (0, 0), (1, 0)], [(.06, .52), (.8, .52)]], P=[[(0, 0), (0, 1), (.7, 1), (1, .85), (1, .6), (.7, .45), (.06, .45)]], U=[[(0, 1), (0, .25), (.3, 0), (.7, 0), (1, .25), (1, 1)]], B=[[(0, 0), (0, 1), (.65, 1), (.9, .87), (.9, .65), (.65, .52), (.06, .52)], [(.65, .52), (1, .38), (1, .15), (.7, 0), (.06, 0)]])
def neon(m, word, c, c2, x, y, z, h=.34):   # x, z the middle; y the wall behind it
    wide, step = h * .56, h * .86; L = step * (len(word) - 1) + wide; m.box('Black', x - L / 2 - .16, x + L / 2 + .16, y - .025, y, z - h / 2 - .13, z + h / 2 + .13)
    def bent(p, c): p = np.array(p, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; t = np.unique(np.r_[d, np.arange(0, d[-1], .03)]); q = np.c_[np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])]; q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4; m.tube(c, [(a, y - .055, b) for a, b in q], .0105, 8)
    for i, k in enumerate(word): [bent([(x - L / 2 + i * step + a * wide, z - h / 2 + b * h) for a, b in s], c) for s in STROKES[k]]
    a, b = L / 2 + .1, h / 2 + .075; bent([(x + u * a, z + v * b) for u, v in ((-.9, -1), (.9, -1), (1, -.7), (1, .7), (.9, 1), (-.9, 1), (-1, .7), (-1, -.7), (-.9, -1))], c2)
def store(kind, m): put('SM_Store_' + kind, m, 2)
WINDOW = Mesh()
for s in (-1, 1): a, b = sorted((s * (w - .3), s * 1.4)); WINDOW.quad('ClearGlass', (a, .1, .56), (b, .1, .56), (b, .1, 2.86), (a, .1, 2.86))
put('SM_StoreGlass', WINDOW, 2)
reg = lambda m, x, y: m.add(model('SM_Register'), (x, y + .3, 1.0), math.pi)
def sides(m, L=4.6, y=3.2, **k): shelf(m, -w + .6, y, L, math.pi / 2, **k); shelf(m, w - .6, y, L, -math.pi / 2, **k)
if os.path.isfile(H + '/Art/Meshes/SM_Register.ctm'):
    plant = lambda m, x, y: m.add(model('SM_Pachira'), (x, y, .03)); KEEP = {}
    for k in ('corner', 'pharmacy'):
        m = shell(k, 'Stucco'); sides(m); shelf(m, -1.9, D - .55, 3.2); shelf(m, 1.9, D - .55, 3.2); counter(m, -1.6, 1.6, 4.9); reg(m, .9, 5.2); m.add(model('SM_Carton'), (-3.4, .9, .03), .4)
        for x in (-2.35, 2.35): shelf(m, x, 2.4, 1.6, 0, 1.35); shelf(m, x, 2.4, 1.6, math.pi, 1.35)
        for i in range(4): pack(m, -1.2 + i * .17, 5.05, 1.0, .13, .1, .2)
        store(k, m)
    m = shell('garden', 'Stucco', 'Planks'); rows = [(x, y) for x in (-3.6, -2.7, 2.7, 3.6) for y in (1.3, 2.6, 3.9)]
    for i, (x, y) in enumerate(rows): m.box('Wood', x - .4, x + .4, y - .4, y + .4, 0, .35 + .25 * (abs(x) > 3)); [m.add(model('SM_PotPlant'), (x + a, y + b, .35 + .25 * (abs(x) > 3)), i + a, 1.7) for a, b in ((-.18, -.15), (.18, .15))]
    plant(m, -3.7, 5.4); plant(m, 3.7, 5.4); shelf(m, 0, D - .55, 5); counter(m, -1.6, 1.6, 4.9); reg(m, .9, 5.2); store('garden', m)
    m = shell('guns', 'Brick', 'Planks'); m.box('Planks', -3.6, 3.6, D - .16, D - .1, .9, 3.1)
    for r in range(3):
        for i in range(8): x, z = -3.15 + i * .9, 1.2 + r * .62; m.box('DarkMetal', x - .22, x + .2, D - .24, D - .19, z + .1, z + .17); m.box('Black', x - .2, x - .09, D - .235, D - .195, z - .1, z + .1); m.tube('Metal', [(x - .1, D - .215, z + .02), (x - .04, D - .215, z), (x, D - .215, z + .1)], .012, 6, False)
    counter(m, -3.4, 3.4, 4.7, 'DarkMetal'); m.box('Wood', -3.38, 3.38, 4.66, 4.7, .5, .9); reg(m, 2.6, 5.0); [m.add(model('SM_Crate'), (-3.6, 1.2 + i * 1.3, .03 + z)) for i in range(2) for z in (0, .46)]; shelf(m, w - .6, 2.6, 3.4, -math.pi / 2); store('guns', m)
    m = shell('bags', 'Stucco', 'Planks'); C = ('Wood', 'RedPaint', 'BluePaint', 'Black', 'Metal')
    def case(x, y, z, k, s=1.): m.box(C[k % 5], x - .22 * s, x + .22 * s, y - .13 * s, y + .13 * s, z + .05, z + .62 * s); m.box('Black', x - .225 * s, x + .225 * s, y - .01, y + .01, z + .04, z + .625 * s); m.tube('DarkMetal', [(x - .1 * s, y, z + .6 * s), (x - .1 * s, y, z + .75 * s), (x + .1 * s, y, z + .75 * s), (x + .1 * s, y, z + .6 * s)], .012, 6, False)
    for s in (-1, 1):
        for z in (.4, 1.2, 2.0): m.box('Wood', *sorted((s * (w - .15), s * (w - .75))), 1, 5.4, z - .04, z); [case(s * (w - .45), 1.35 + i * .72, z, i + int(z * 3), .85) for i in range(6)]
    m.box('Limestone', -2.6, -1.7, 1.5, 3.2, 0, .3); m.box('Limestone', 1.7, 2.6, 1.5, 3.2, 0, .3); [case(s * 2.15, 1.8 + i * .55, .3, i + 1) for s in (-1, 1) for i in range(3)]; counter(m, -1.6, 1.6, 4.9); reg(m, .9, 5.2); store('bags', m)
    m = shell('pub', 'Brick', 'Planks'); counter(m, -3.6, 3.6, 4.7, 'Wood'); m.tube('Chrome', [(-3.6, 4.6, .22), (3.6, 4.6, .22)], .025, 8); reg(m, 2.9, 5.0)
    for z in (1.15, 1.65, 2.15):
        m.box('Wood', -3.2, 3.2, D - .42, D - .1, z - .04, z)
        for x in np.arange(-3.1, 3.1, .13): c = ('JarGlass', 'Wood', 'Bark', 'RedPaint', 'SignWhite')[rng.integers(5)]; m.tube(c, [(x, D - .27, z), (x, D - .27, z + .2), (x, D - .27, z + .25), (x, D - .27, z + .33)], [.036, .036, .014, .014], 8)
    for x in np.arange(-3, 2.4, 1.0): m.cyl('DarkMetal', x, 4.2, 0, .72, .03, seg=8); m.cyl('Black', x, 4.2, .72, .79, .19, seg=16); m.cyl('DarkMetal', x, 4.2, 0, .03, .2, seg=16)
    for s in (-1, 1): m.add(model('SM_Cafe'), (s * 3.2, 1.9, .03), .3)
    neon(m, 'PUB', 'TubePink', 'TubeBlue', 0, D - .1, 2.86); store('pub', m)
    m = shell('bank', 'Limestone'); counter(m, -3.8, 3.8, 4.7, 'Limestone'); [m.box('DarkMetal', x - .03, x + .03, 4.75, 4.8, 1, 2.3) for x in np.arange(-3.8, 3.9, 1.27)]; m.box('DarkMetal', -3.8, 3.8, 4.75, 4.8, 2.26, 2.32); m.tube('Metal', [(1.2, D - .1, 1.6), (1.2, D - .5, 1.6)], 1.15, 40); m.tube('Chrome', [(1.2, D - .5, 1.6), (1.2, D - .62, 1.6)], .3, 24); [m.tube('Chrome', [(1.2, D - .6, 1.6), (1.2 + .5 * math.cos(a), D - .6, 1.6 + .5 * math.sin(a))], .025, 8) for a in np.linspace(0, math.tau, 6)[:-1]]; plant(m, -3.8, 1.2); plant(m, 3.8, 1.2)
    for s in (-1, 1): [m.cyl('Chrome', s * 1.5, y, 0, 1, .03, seg=10) for y in (2, 3.3)]; m.tube('RedPaint', [(s * 1.5, 2, .95), (s * 1.5, 2.65, .8), (s * 1.5, 3.3, .95)], .02, 8)
    store('bank', m)
    m = shell('shark', 'Planks', 'Planks'); counter(m, -1.4, 1.4, 4.6, 'Wood', .9); m.box('DarkMetal', 2.6, 3.7, D - .9, D - .1, 0, 1.3); m.tube('Chrome', [(3.15, D - .9, .8), (3.15, D - .96, .8)], .12, 16); m.add(model('SM_Boombox'), (3.15, D - .5, 1.3)); m.add(model('SM_Bat'), (-3.9, D - .5, .03)); [m.add(model('SM_Carton'), (-3.4 + i * .5, D - .6, .03 + z), i * .2) for i in range(3) for z in ((0, .34) if i < 2 else (0,))]; shelf(m, -w + .6, 2.8, 3.4, math.pi / 2); m.add(model('SM_Cafe'), (3.1, 2.2, .03), 1.2); store('shark', m)
    m = shell('stash', 'Concrete', 'Concrete'); [m.add(model('SM_Shutter'), (x, D - .1, .03), 0, 1.1) for x in (-3.3, -2.0, 2.0, 3.3)]
    for s in (-1, 1): [m.add(model('SM_Shutter'), (s * (w - .15), y, .03), -s * math.pi / 2, 1.1) for y in (1.4, 2.9, 4.4)]
    counter(m, -1.2, 1.2, 4.9, 'DarkMetal'); [m.add(model('SM_Crate'), (-2.9, 1.2, .03 + i * .46), i * .1) for i in range(3)]; [m.add(model('SM_Carton'), (2.9 + .1 * i, 1.2, .03 + i * .34), i * .3) for i in range(4)]; store('stash', m)
    m = shell('kitchen', 'Stucco'); counter(m, -3.4, 3.4, 4.7, 'Metal')
    for x in (-2.4, -1.2, 0, 1.2, 2.4): m.cyl('Chrome', x, 5.05, 1.0, 1.34, .24, seg=24); m.cyl('BunBrown', x, 5.05, 1.3, 1.35, .22, seg=24)
    for s in (-1, 1): m.box('Wood', s * 2.7 - .4, s * 2.7 + .4, 1, 4, .7, .76); [m.box('DarkMetal', s * 2.7 - .03, s * 2.7 + .03, y - .03, y + .03, 0, .7) for y in (1.3, 3.7)]; [m.box('Wood', s * 2.7 + d - .14, s * 2.7 + d + .14, 1, 4, .42, .46) for d in (-.7, .7)]
    shelf(m, 0, D - .55, 6); store('kitchen', m)
    m = shell('doctor', 'Stucco'); counter(m, -1.8, 1.8, 4.8, 'SignWhite'); reg(m, 1.2, 5.1); shelf(m, 0, D - .55, 4.4); plant(m, 3.7, 1.1); m.box('SignWhite', -3.9, -3.1, 3.4, 5.4, .35, .75); m.box('SkyPaint', -3.9, -3.1, 3.4, 5.4, .75, .86); [m.box('DarkMetal', x - .03, x + .03, y - .03, y + .03, 0, .35) for x in (-3.8, -3.2) for y in (3.5, 5.3)]
    for i in range(4): x = w - .75; y = 2.1 + i * .7; m.box('SkyPaint', x - .25, x + .25, y - .25, y + .25, .42, .5); m.box('SkyPaint', x + .2, x + .26, y - .25, y + .25, .5, .95); [m.box('Chrome', x + a - .015, x + a + .015, y + b - .015, y + b + .015, 0, .42) for a in (-.2, .2) for b in (-.2, .2)]
    m.box('RedPaint', -.12, .12, D - .14, D - .11, 2.35, 3.15); [m.box('RedPaint', *sorted((s * .12, s * .4)), D - .14, D - .11, 2.63, 2.87) for s in (-1, 1)]
    store('doctor', m)
    # the smoke shop has a glass-topped case for each of the 12 goods, six down each side
    m = shell('smoke', 'Brick', 'Planks'); GOODS = []
    for s in (-1, 1):
        m.box('Wood', *sorted((s * 3.0, s * 3.75)), .9, 5.9, 0, .92); m.box('SignWhite', *sorted((s * 2.97, s * 3.78)), .87, 5.93, .92, .96); m.box('ShopLight', *sorted((s * 2.96, s * 2.99)), .9, 5.9, .84, .88)
        for i in range(6): GOODS.append((s * 2.35, 1.3 + i * .84))
        shelf(m, s * (w - .6), 3.4, 4.8, -s * math.pi / 2, 2.6, .5)
    counter(m, -1.5, 1.5, 5.2); reg(m, .8, 5.45); shelf(m, 0, D - .5, 5.2, 0, 2.6); m.add(model('SM_Boombox'), (-1, 5.55, 1.0), 0, .7); neon(m, 'SMOKE', 'TubeBlue', 'TubePink', 0, D - .1, 2.9); store('smoke', m)
    J = lambda q, x, y, r, h, c: (q.cyl(c, x, y, 0, h * .8, r * .9, seg=16), q.tube('JarGlass', [(x, y, h * .8), (x, y, h), (x, y, h + .01)], [r, r * .8, r * .8], 16), q.cyl('Metal', x, y, h, h + .03, r * .85, seg=16))
    def brick(q, c, n, a=.16, b=.1, h=.05): [q.box(c, x - a / 2, x + a / 2, y - b / 2, y + b / 2, z, z + h) for x, y, z in [(-.1 + .2 * (i % 2), -.06 + .12 * (i // 2 % 2), (i // 4) * (h + .003)) for i in range(n)]]
    for g in range(12):
        q = Mesh()
        if g in (0, 1, 6, 7): brick(q, ('SignWhite', 'BunBrown', 'Bark', 'Wood')[(0, 1, 6, 7).index(g)], 7 + g % 3)
        elif g in (5, 8, 9): [J(q, x, y, .075, .2, {5: 'BunBrown', 8: 'Grass', 9: 'DryLeaf'}[g]) for x, y in ((-.12, .05), (.08, .07), (0, -.1))]
        else: [(q.cyl(('Black', 'YellowPaint', 'SkyPaint', 'BluePaint', 'RedPaint')[g % 5], x, y, 0, .1, .034, seg=12), q.cyl('SignWhite', x, y, .1, .125, .036, seg=12)) for x in (-.14, -.05, .05, .14) for y in (-.08, .02, .12)]
        q.box('SignWhite', -.13, .13, -.235, -.225, 0, .09); put('SM_Good_%d' % g, q, 0)
    KEEPER = {'smoke': (0, 6.05), 'shark': (0, 6.0), 'guns': (0, 5.8), 'pub': (0, 5.8), 'bank': (0, 5.8), 'kitchen': (0, 5.8)}; DESK = {'smoke': 4.2, 'guns': 3.4, 'pub': 2.9, 'bank': 3.6, 'shark': 3.3, 'kitchen': 3.6}
def pictures(folder):
    from PIL import Image, ImageDraw, ImageFont
    big = lambda s: ImageFont.truetype(H + '/Content/Fonts/BebasNeue-Regular.ttf', s); R = 170; A = Image.new('RGB', (2048, R * len(STORES))); d = ImageDraw.Draw(A)
    for k, (t, bg, fg) in enumerate(STORES.values()): y = k * R; d.rectangle((0, y, 2048, y + R - 1), bg); d.rectangle((14, y + 12, 2033, y + R - 13), outline=fg, width=5); d.text((1024, y + R / 2 + 6), '   '.join(''.join(t).split(' ')), fg, big(136), anchor='mm')
    B = Image.new('RGB', (4096, 2048)); q = ImageDraw.Draw(B); hues = [((20, 20, 22), (240, 214, 150)), ((150, 24, 20), (255, 244, 224)), ((238, 230, 210), (30, 60, 44)), ((16, 62, 52), (246, 226, 170)), ((22, 38, 84), (250, 250, 250)), ((232, 168, 40), (30, 22, 16)), ((245, 245, 240), (170, 30, 26)), ((90, 34, 60), (255, 214, 196))]
    for k, t in enumerate('LA REINA BAKERY,TACOS EL SOL,VINYL REVIVAL,COIN LAUNDRY,FLORES,KIM NAILS,PAWN & LOAN,BARBER,DONUTS,BOTANICA LUZ,SUNSET BOOKS,LIQUOR,CHECKS CASHED,NOODLE HOUSE,TATTOO,PHO 88,PANADERIA,THRIFT,OPTICAL,CAFE MIRA,SHOE REPAIR,DISCOUNT 99,GUITARS,HAIR SALON,PIZZA SLICE,PHONES FIXED,MARISCOS,TAILOR,JUICE BAR,FOR LEASE,CAMERAS,GYM'.split(',')):
        x, y = k % 4 * 1024, k // 4 * 256; bg, fg = hues[(k * 5 + k // 8) % 8]; q.rectangle((x, y, x + 1023, y + 255), bg); s = 210
        while q.textlength(t, big(s)) > 900: s -= 6
        q.text((x + 512, y + 134), t, fg, big(s), anchor='mm'); k % 3 == 0 and q.rectangle((x + 12, y + 12, x + 1011, y + 243), outline=fg, width=6)
    B.save(folder + '/T_ShopNames.jpg', quality=92); A.save(folder + '/T_Stores.jpg', quality=93)
    G = (0, 104, 66); A = Image.new('RGB', (2048, 640), G); d = ImageDraw.Draw(A); d.rounded_rectangle((14, 14, 2033, 625), 40, outline='white', width=10)
    d.text((1024, 190), 'FREEWAY   ALL AREAS', 'white', big(220), anchor='mm'); d.text((1024, 420), 'DRIVE THROUGH TO CHOOSE WHERE TO GO', 'white', big(112), anchor='mm'); [d.polygon([(x, 500), (x - 46, 550), (x - 16, 550), (x - 16, 604), (x + 16, 604), (x + 16, 550), (x + 46, 550)], 'white') for x in (400, 1024, 1648)]; A.save(folder + '/T_Exit.jpg', quality=93)
# the sign over every road out of a neighborhood: drive under it. Centre of the road at x = 0, read from -Y
m = Mesh()
for x in (-10.4, 10.4): m.cyl('Metal', x, 0, 0, 8.6, .22, seg=16); m.box('Concrete', x - .45, x + .45, -.45, .45, 0, .9)
for z in (6.2, 8.2): m.tube('Metal', [(-10.4, 0, z), (10.4, 0, z)], .09, 10)
for x in np.arange(-10, 10, 1.6): m.tube('Metal', [(x, 0, 6.2), (x + .8, 0, 8.2), (x + 1.6, 0, 6.2)], .045, 6)
m.box('Metal', -5.7, 5.7, -.3, -.2, 5.5, 9.1); m.quad('ExitSign', (-5.6, -.31, 5.55), (5.6, -.31, 5.55), (5.6, -.31, 9.05), (-5.6, -.31, 9.05), uv=[[0, 1], [1, 1], [1, 0], [0, 0]]); put('SM_Exit', m, 0)
# a wooden power pole with its crossarms, and one span of wire (1 m long, stretched to fit, sagging)
m = Mesh(); m.cyl('Bark', 0, 0, 0, 11, .17, .12, 12); [m.box('Bark', -.06, .06, -1.2, 1.2, z, z + .12) for z in (9.4, 10.3)]; [m.cyl('SignWhite', 0, y, z + .12, z + .26, .045, seg=8) for z in (9.4, 10.3) for y in (-1.05, -.45, .45, 1.05)]; m.cyl('Metal', .34, 0, 7.9, 8.9, .22, seg=16); put('SM_PowerPole', m, 3)
m = Mesh(); t = np.linspace(0, 1, 13)
for z in (9.66, 10.56):
    for y in (-1.05, -.45, .45, 1.05): p = np.stack([t, t * 0 + y, z - 3.2 * t * (1 - t)], 1); e = .014; [m.quad('Black', (*p[i][:2], p[i][2] - e), (*p[i + 1][:2], p[i + 1][2] - e), (*p[i + 1][:2], p[i + 1][2] + e), (*p[i][:2], p[i][2] + e)) for i in range(12)]; [m.quad('Black', (*p[i + 1][:2], p[i + 1][2] - e), (*p[i][:2], p[i][2] - e), (*p[i][:2], p[i][2] + e), (*p[i + 1][:2], p[i + 1][2] + e)) for i in range(12)]
put('SM_Wire', m, 0)
