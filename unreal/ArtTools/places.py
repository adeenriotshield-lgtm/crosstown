"""Models that only some neighborhoods use: beaches, the port, the observatory, the hills, courts and the service signs."""
import math
import numpy as np
from meshlib import Mesh
from kit import KIT, put, CURB
rng = np.random.default_rng(8); V = np.array
# unit boxes, stretched into walls, decks and sheds. Their pattern comes from the world position, so it never stretches
for n in ('Concrete', 'Stucco', 'Iron', 'Planks', 'Brick'): put('SM_Box' + n, Mesh().box('Wall' + n, -.5, .5, -.5, .5, 0, 1), 2)
put('SM_Tar', Mesh().quad('Asphalt', (-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)), 2)   # fills the corners of a crossing
put('SM_Water', Mesh().quad('Sea', (-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)), 0)
# beach: runs west from the kerb, 95 m deep, stretched along Y
m = Mesh(); X = [0, -4, -14, -30, -46, -60, -72, -84, -95]; Z = [CURB, CURB, .3, .35, .18, -.15, -.6, -1.3, -2.2]
for a, b, c, d in zip(X, X[1:], Z, Z[1:]): m.quad('Sand', (b, -.5, d), (a, -.5, c), (a, .5, c), (b, .5, d))
m.quad('Concrete', (0, -.5, -.05), (0, .5, -.05), (0, .5, CURB), (0, -.5, CURB)); put('SM_Beach', m, 2)
# a dry hill, radius 1, height 1
m = Mesh(); R, S = 26, 72; P = np.zeros((R + 1, S + 1, 3))
for i in range(R + 1):
    for j in range(S + 1):
        r, t = i / R, math.tau * (j % S) / S; ridge = 1 + .16 * math.sin(3 * t + 1) + .1 * math.sin(7 * t + 2 * r * 3) + .05 * math.sin(13 * t + 4); z = max(0, (1 - r ** 1.5)) ** 1.25 * (1 + .22 * r * (1 - r) * 4 * (math.sin(5 * t + 5 * r) + .5 * math.sin(11 * t))); P[i, j] = (r * math.cos(t) * (ridge if i else 0), r * math.sin(t) * (ridge if i else 0), z - .02 * (i == R))
du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); dv[:, 0] = dv[:, -1] = (P[:, 1] - P[:, -2]) / 2; N = np.cross(du, dv * [1, 1, 1]); N[0] = (0, 0, 1); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12; N[N[:, :, 2] < 0] *= -1; q = S + 1; f = []
for i in range(R):
    for j in range(S): k = i * q + j; f += [[k, k + q, k + q + 1], [k, k + q + 1, k + 1]]
HILL = P; m.raw('Hill', P.reshape(-1, 3), N.reshape(-1, 3), P.reshape(-1, 3)[:, :2], f); put('SM_Hill', m, 2); put('SM_Dirt', Mesh().quad('Hill', (-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)), 2)
# the famous sign: white letters 13.7 m tall on posts, 9 of them
STROKES = {'H': [((0, 0), (0, 7)), ((5, 0), (5, 7)), ((0, 3.5), (5, 3.5))], 'O': [((0, 0), (0, 7)), ((5, 0), (5, 7)), ((0, 0), (5, 0)), ((0, 7), (5, 7))], 'L': [((0, 0), (0, 7)), ((0, 0), (5, 0))], 'Y': [((0, 7), (2.5, 3.5)), ((5, 7), (2.5, 3.5)), ((2.5, 3.5), (2.5, 0))], 'W': [((0, 7), (1.2, 0)), ((1.2, 0), (2.5, 5)), ((2.5, 5), (3.8, 0)), ((3.8, 0), (5, 7))], 'D': [((0, 0), (0, 7)), ((0, 7), (3.4, 7)), ((3.4, 7), (5, 5.3)), ((5, 5.3), (5, 1.7)), ((5, 1.7), (3.4, 0)), ((3.4, 0), (0, 0))]}
m = Mesh(); s = 13.7 / 7
for k, c in enumerate('HOLLYWOOD'):
    x0, dz = (k - 4.5) * 12.6, 1.6 * math.sin(k * 1.9)
    for n, (a, b) in enumerate(STROKES[c]):   # each stroke a hair thicker, so no two faces share a plane
        a, b = V(a, float) * s, V(b, float) * s; d = (b - a) / np.linalg.norm(b - a); w = V([-d[1], d[0]]) * 1.15; a = a - d * 1.15; b = b + d * 1.15; p = [a - w, b - w, b + w, a + w]
        F = [(x0 + u[0], -.35 - n * .02, 4 + dz + u[1]) for u in p]; B = [(x0 + u[0], .35 + n * .02, 4 + dz + u[1]) for u in p]
        m.poly('SignWhite', F); m.poly('SignWhite', B[::-1])
        for i in range(4): j = (i + 1) % 4; m.quad('SignWhite', F[j], F[i], B[i], B[j])
    for x in (0, 9.8): m.box('DarkMetal', x0 + x - .2, x0 + x + .2, .35, .7, -34, 4 + dz + 12)
put('SM_HillSign', m, 0)
def dome(m, mat, x, y, z, r, seg=40, flat=1.): t = np.linspace(0, math.pi / 2, 12); return m.tube(mat, [(x, y, z + r * flat * math.sin(a)) for a in t], [max(.002, r * math.cos(a)) for a in t], seg, False)
# the observatory: white wings, a big copper dome and two small ones
m = Mesh(); m.box('Stucco', -30, 30, -8, 8, 0, 7); m.box('Limestone', -30.4, 30.4, -8.4, 8.4, 7, 7.7); m.box('Limestone', -30.3, 30.3, -8.3, 8.3, 0, .8); m.cyl('Stucco', 0, 0, 0, 10, 12, seg=48); m.cyl('Limestone', 0, 0, 10, 11, 12.6, seg=48); dome(m, 'Dome', 0, 0, 11, 11.4)
for s in (-1, 1): m.cyl('Stucco', s * 27, 0, 0, 9, 6.6, seg=32); m.cyl('Limestone', s * 27, 0, 9, 9.7, 7, seg=32); dome(m, 'Dome', s * 27, 0, 9.7, 6.3, 32)
for x in np.arange(-22, 23, 4.):
    if abs(x) > 12: m.box('Window', x - .7, x + .7, -8.05, -8, 1.4, 5.4, 'Y'); m.box('Limestone', x - 1, x - .7, -8.25, -8, .8, 6); m.box('Limestone', x + .7, x + 1, -8.25, -8, .8, 6)
m.box('Stucco', -5, 5, -14, -10, 0, 9); m.box('Limestone', -5.4, 5.4, -14.4, -10, 9, 9.8); m.box('DarkMetal', -1.6, 1.6, -14.06, -14, 0, 4.6); [m.box('Limestone', x - .4, x + .4, -14.5, -14, 0, 8.6) for x in (-4, -2.4, 2.4, 4)]; put('SM_Observatory', m, 2)
# the pier's big wheel
m = Mesh(); A = np.linspace(0, math.tau, 61)
for y in (-1.6, 1.6):
    for r, w in ((14, .16), (12.6, .1)): m.tube('SignWhite', [(r * math.cos(t), y, 17 + r * math.sin(t)) for t in A], w, 8, False)
    for t in np.linspace(0, math.tau, 21)[:-1]: m.tube('SignWhite', [(.5 * math.cos(t), y, 17 + .5 * math.sin(t)), (14 * math.cos(t), y, 17 + 14 * math.sin(t))], .06, 6, False); m.cyl('NeonPink' if int(t * 10) % 2 else 'NeonBlue', 13.3 * math.cos(t), y * 1.05, 16.85 + 13.3 * math.sin(t), 17.15 + 13.3 * math.sin(t), .16, seg=8)
    [m.tube('BluePaint', [(x, y * 1.5, 0), (0, y * 1.15, 17)], .3, 10) for x in (-7, 7)]
m.tube('DarkMetal', [(0, -2.6, 17), (0, 2.6, 17)], .5, 16)
for k, t in enumerate(np.linspace(0, math.tau, 21)[:-1]):
    x, z = 14 * math.cos(t), 17 + 14 * math.sin(t); c = ('RedPaint', 'YellowPaint', 'BluePaint')[k % 3]; m.box(c, x - 1, x + 1, -1.1, 1.1, z - 2.4, z - 1.5); m.cyl(c, x, 0, z - .5, z + .1, 1.3, .1, 12); m.cyl('DarkMetal', x, 0, z - 1.6, z - .4, .05, seg=6)
put('SM_Ferris', m, 1)
m = Mesh(); m.cyl('Planks', 0, 0, -6, 0, .28, seg=10); put('SM_Pile', m, 0)
m = Mesh(); m.box('SkyPaint', -1.6, 1.6, -1.4, 1.4, 1.9, 4); m.box('SkyPaint', -2.3, 2.3, -2.2, 2, 4, 4.18); m.box('Window', -1.2, 1.2, -1.44, -1.4, 2.7, 3.7, 'Y'); m.box('Planks', -2.2, 2.2, -2.3, 1.6, 1.74, 1.9)
for x in (-1.9, 1.9): [m.box('Planks', x - .09, x + .09, y - .09, y + .09, -.3, 1.8) for y in (-2, 1.4)]; m.box('SkyPaint', x * 1.12 - .03, x * 1.12 + .03, -2.3, 1.6, 2.7, 2.78)
m.quad('Planks', (.4, -4.8, 0), (1.6, -4.8, 0), (1.6, -2.3, 1.85), (.4, -2.3, 1.85)); m.quad('Planks', (1.6, -4.8, -.04), (.4, -4.8, -.04), (.4, -2.3, 1.8), (1.6, -2.3, 1.8)); put('SM_Lifeguard', m, 1)
m = Mesh(); m.cyl('SignWhite', 0, 0, 0, 2.3, .03, seg=8); K = np.linspace(0, math.tau, 9)
for a, b in zip(K, K[1:]): p, q1 = (1.5 * math.cos(a), 1.5 * math.sin(a), 1.95), (1.5 * math.cos(b), 1.5 * math.sin(b), 1.95); m.poly('Fabric', [(0, 0, 2.35), p, q1]); m.poly('Fabric', [(0, 0, 2.33), q1, p])
m.box('Fabric', .5, 1.2, -.9, .9, .02, .05); put('SM_Umbrella', m, 0)
# the port
m = Mesh(); L, W, H = 6.1, 1.22, 2.6
for x in np.arange(-L + .15, L - .1, .3): m.box('WallMetal', x, x + .16, -W - .03, W + .03, .12, H - .1, 'z')
m.box('WallMetal', -L, L, -W, W, .05, H - .02); [m.box('WallMetal', x - .08, x + .08, y - .08, y + .08, 0, H) for x in (-L, L) for y in (-W, W)]; [m.box('DarkMetal', L + .05, L + .09, y - .03, y + .03, .2, H - .2) for y in (-.6, -.25, .25, .6)]; put('SM_Container', m, 1)
m = Mesh(); C = 'SkyPaint'
for x in (-9, 9):
    for y in (-10, 10): m.box(C, x - .7, x + .7, y - .7, y + .7, 0, 38); m.box('DarkMetal', x - 1.6, x + 1.6, y - .5, y + .5, 0, 1.3)
    m.box(C, x - .5, x + .5, -10, 10, 13, 14.2); m.box(C, x - .5, x + .5, -10, 10, 36, 37.4); m.tube(C, [(x, -10, 14), (x, 10, 36)], .3, 8)
[m.box(C, -9, 9, y - .5, y + .5, z, z + 1.2) for y in (-10, 10) for z in (13, 36)]
for x in (-3, 3): m.box(C, x - .5, x + .5, -58, 26, 37.5, 39.3); m.tube(C, [(x, -56, 39.3), (x, -10, 54)], .22, 8); m.tube(C, [(x, 24, 39.3), (x, -10, 54)], .22, 8); m.box(C, x - .5, x + .5, -10.6, -9.4, 38, 54.5)
m.box('SignWhite', -3, 3, 12, 19, 39.3, 43); m.box('Window', -1.5, 1.5, -21, -18, 34.6, 37); m.cyl('Beacon', 0, -10, 54.5, 55, .3, seg=10); put('SM_Crane', m, 2)
m = Mesh(); P = [(-62, 0), (-58, -10), (50, -10), (64, 0), (50, 10), (-58, 10)]
for i in range(6): a, b = P[i], P[(i + 1) % 6]; m.quad('HullRed', (*a, -3), (*b, -3), (*b, 1), (*a, 1)); m.quad('HullBlue', (*a, 1), (*b, 1), (*b, 8), (*a, 8))
m.poly('DarkMetal', [(*p, 7.4) for p in P]); m.box('SignWhite', -54, -42, -9, 9, 7.4, 24); m.box('Window', -42.05, -41.95, -8, 8, 20, 22.6); m.cyl('HullRed', -50, 0, 24, 30, 2, seg=20)
for x in range(-34, 46, 13): [m.box(('HullRed', 'HullBlue', 'YellowPaint', 'SkyPaint', 'SignWhite')[(x + 40 + r * 3 + z) % 5], x, x + 12.2, y, y + 2.4, 7.4 + z * 2.6, 9.95 + z * 2.6) for r, y in enumerate(np.arange(-9, 8, 2.6)) for z in range(1 + (x * 7 + r * 5) % 4)]
put('SM_Ship', m, 1)
# sports
m = Mesh(); m.cyl('DarkMetal', 0, 0, 0, 3.6, .09, seg=10); m.tube('DarkMetal', [(0, 0, 3.4), (.9, 0, 3.6)], .07, 8); m.box('SignWhite', .9, .95, -.9, .9, 2.9, 4); m.tube('RedPaint', [(1.2 + .23 * math.cos(t), .23 * math.sin(t), 3.05) for t in np.linspace(0, math.tau, 17)], .012, 6, False); put('SM_Hoop', m, 3)
m = Mesh(); m.box('Black', -.6, .6, -.15, .15, .42, .5); [m.box('DarkMetal', x - .03, x + .03, -.13, .13, 0, .42) for x in (-.5, .5)]; [m.box('DarkMetal', -.75, -.69, y - .03, y + .03, 0, 1.05) for y in (-.45, .45)]; m.tube('Chrome', [(-.72, -1.05, 1.08), (-.72, 1.05, 1.08)], .015, 8); [m.tube('Black', [(-.72, s * .8, 1.08), (-.72, s * .95, 1.08)], .22, 20) for s in (-1, 1)]; put('SM_Bench2', m, 1)
m = Mesh(); m.box('SignWhite', -3, 3, -2, 2, 0, 1.05); m.box('SignWhite', -3, 3, 1.8, 2, 1.05, 3); [m.box('SignWhite', x - .1, x + .1, -2, 2, 1.05, 3) for x in (-2.9, 2.9)]; m.box('Metal', -3.2, 3.2, -2.3, -1.4, 1.05, 1.12); m.box('Metal', -3.3, 3.3, -2.4, 2.3, 3, 3.2)
for i in range(12): m.quad('RedPaint' if i % 2 else 'SignWhite', (-3.3 + i * .55, -3.5, 2.5), (-2.75 + i * .55, -3.5, 2.5), (-2.75 + i * .55, -2.4, 3.1), (-3.3 + i * .55, -2.4, 3.1)); m.quad('SignWhite', (-2.75 + i * .55, -3.5, 2.48), (-3.3 + i * .55, -3.5, 2.48), (-3.3 + i * .55, -2.4, 3.08), (-2.75 + i * .55, -2.4, 3.08))
m.quad('LampGlow', (-2.6, 1.6, 2.98), (2.6, 1.6, 2.98), (2.6, -1.6, 2.98), (-2.6, -1.6, 2.98)); m.cyl('RedPaint', 0, 0, 3.2, 3.6, 1.1, 1.1, 20); m.cyl('YellowPaint', 0, 0, 3.6, 3.8, 1.2, 1.2, 20); dome(m, 'BunBrown', 0, 0, 3.8, 1.15, 24, .6); put('SM_Stand', m, 1)
# service signs: one board on two posts, words on both sides. SIGNS is also used to draw the picture they share
SIGNS = [('bank', 'CITY BANK', (14, 60, 46), 'white'), ('shark', 'QUICK LOANS', (150, 26, 26), 'white'), ('stash', 'U-STORE', (222, 120, 24), 'white'), ('courts', 'HANDBALL COURTS', (24, 78, 140), 'white'), ('pub', 'THE PUB', (42, 26, 20), (240, 196, 96)), ('bags', 'LUGGAGE', (96, 52, 28), 'white'), ('track', 'HIKING TRAIL', (52, 74, 38), (240, 232, 200)),
         ('kitchen', 'SOUP KITCHEN', (236, 228, 208), (120, 36, 24)), ('garden', 'GARDEN CENTER', (32, 104, 52), 'white'), ('office', 'CITY OFFICES', (30, 34, 44), 'white'), ('doctor', 'DOCTOR', (244, 246, 246), (190, 24, 30)), ('corner', 'CORNER STORE', (240, 188, 40), (30, 30, 30)), ('casino', 'CASINO', (90, 10, 36), (255, 214, 110)),
         ('burgers', 'BURGERS', (214, 40, 30), (255, 232, 150)), ('gym', 'GYM', (16, 16, 18), (250, 220, 60)), ('guns', 'GUN SHOP', (58, 62, 54), 'white'), ('college', 'COLLEGE', (20, 44, 92), (246, 206, 90)), ('pharmacy', 'PHARMACY', (238, 246, 240), (16, 120, 66)), ('homes', 'APARTMENTS', (70, 90, 110), 'white'), ('lab', 'IMPORT EXPORT', (72, 66, 58), (230, 224, 210))]
for k, (n, *_) in enumerate(SIGNS):
    u, v = k % 4 / 4, k // 4 / 5; U = [[u, v + .2], [u + .25, v + .2], [u + .25, v], [u, v]]; m = Mesh(); m.box('DarkMetal', -1.42, 1.42, -.05, .05, 2.36, 3.54); [m.box('DarkMetal', x - .05, x + .05, -.05, .05, 0, 2.4) for x in (-1.25, 1.25)]
    m.quad('ServiceSign', (-1.35, -.056, 2.42), (1.35, -.056, 2.42), (1.35, -.056, 3.48), (-1.35, -.056, 3.48), uv=U); m.quad('ServiceSign', (1.35, .056, 2.42), (-1.35, .056, 2.42), (-1.35, .056, 3.48), (1.35, .056, 3.48), uv=U); put('SM_Sign_' + n, m, 3)
def picture(path):
    from PIL import Image, ImageDraw, ImageFont
    font = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', s); A = Image.new('RGB', (2048, 1000)); d = ImageDraw.Draw(A)
    for k, (_, t, bg, fg) in enumerate(SIGNS):
        x, y, s = k % 4 * 512, k // 4 * 200, 110; d.rectangle((x, y, x + 511, y + 199), bg); d.rectangle((x + 10, y + 10, x + 501, y + 189), outline=fg, width=5)
        while d.textlength(t, font(s)) > 440: s -= 2
        d.text((x + 256, y + 100), t, fg, font(s), anchor='mm')
    A.save(path, quality=94)
if __name__ == '__main__': import sys; picture(sys.argv[1] + '/T_Signs.jpg')
# what lies past the streets you can drive: nobody gets there, so it is all one mesh with no collision
def far_city(towers):   # goes out along +Y from 0; about 1.8 km deep
    m = Mesh(); r = np.random.default_rng(5 + towers); box = {k: [] for k in ('FarA', 'FarB', 'FarC')}
    m.quad('Asphalt', (-430, 0, .02), (430, 0, .02), (2300, 1900, .02), (-2300, 1900, .02))
    for j in range(22):
        y0 = 14 + j * 84.
        for i in range(-24, 25):
            x0 = i * 104. + 9
            if abs(x0 + 42) > 400 + y0: continue
            m.quad('Mountain' if r.random() < .3 else 'Concrete', (x0, y0, .12), (x0 + 86, y0, .12), (x0 + 86, y0 + 66, .12), (x0, y0 + 66, .12)); n = int(r.integers(2, 5)) if y0 < 900 else 2
            for a, b in zip(np.linspace(0, 86, n + 1), np.linspace(0, 86, n + 1)[1:]):
                for c, d in ((3, 30), (36, 63)):
                    if r.random() < .12: continue
                    h = 3.2 * max(1, int(r.gamma(3.2, .75))); hub = math.exp(-((x0 - 250) ** 2 + (y0 - 900) ** 2) / 2 / 170 ** 2)
                    if towers and r.random() < hub * .8: h = 3.2 * int(r.uniform(14, 30 + 45 * hub))
                    k = 'FarC' if h > 45 and r.random() < .7 else ['FarA', 'FarA', 'FarB', 'FarC'][r.integers(4)]; e = r.uniform(.5, 5); w = (x0 + a + e * .4, x0 + b - e * .4, y0 + c + e * .5, y0 + d - e * .5)
                    if h > 60: q = (b - a) * .12; w = (w[0] + q, w[1] - q, w[2], w[3])
                    m.box(k, *w, .1, h + .1, skip='zZ'); m.box('Roof', *w, h + .05, h + .1, skip='xXyYz')
                    if r.random() < .5: u, v = r.uniform(w[0] + 2, w[1] - 5), r.uniform(w[2] + 2, w[3] - 5); m.box('Concrete', u, u + 3, v, v + 3, h, h + r.uniform(1.5, 3), skip='z')
    return m
put('SM_FarCity', far_city(0), 0); put('SM_FarTowers', far_city(1), 0)
def mountains():   # a range along the north and east, 2 to 7 km out
    from scipy.ndimage import zoom
    A, D = 420, 90; r = np.random.default_rng(3); h = np.zeros((D, A)); amp = 1.
    for o in range(7): k = 2 ** o; g = r.random((3 * k + 2, 9 * k + 2)); z = zoom(g, (D / g.shape[0], A / g.shape[1]), order=3)[:D, :A].clip(0, 1); h += amp * (1 - np.abs(2 * z - 1)) ** 1.6 * (1 if o == 0 else np.clip(h / 1.4, .25, 1)); amp *= .6
    h /= h.max(); u = np.linspace(0, 1, D)[:, None]; t = np.linspace(0, 1, A)[None]; h = h * np.clip(u / .75, 0, 1) ** 1.15 * np.minimum(1, np.minimum(t, 1 - t) * 7) ** .8 * 860
    ang = math.radians(-35) + t * math.radians(205); R = 2100 + u * 5200; P = np.stack([R * np.cos(ang), R * np.sin(ang), h - 3], -1); P = np.concatenate([np.stack([450 * np.cos(ang), 450 * np.sin(ang), 0 * ang - 4], -1), P]); D += 1; N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); N *= np.sign(N[..., 2:]); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9; f = []
    i, j = np.mgrid[0:D - 1, 0:A - 1]; k = (i * A + j).ravel(); f = np.concatenate([np.stack([k, k + A, k + A + 1], 1), np.stack([k, k + A + 1, k + 1], 1)]); q = P.reshape(-1, 3); g = np.cross(q[f[:, 1]] - q[f[:, 0]], q[f[:, 2]] - q[f[:, 0]])
    f[g[:, 2] < 0] = f[g[:, 2] < 0][:, ::-1]; m = Mesh(); m.raw('Mountain', q, N.reshape(-1, 3), q[:, :2], f); return m
put('SM_Mountains', mountains(), 0)
# a square of soil in the pavement for a street tree
m = Mesh(); m.quad('Soil', (-.7, -.7, .012), (.7, -.7, .012), (.7, .7, .012), (-.7, .7, .012)); [m.box('Galvanised', *b, 0, .022, skip='z') for b in ((-.75, .75, -.75, -.7), (-.75, .75, .7, .75), (-.75, -.7, -.7, .7), (.7, .75, -.7, .7))]; put('SM_TreeWell', m, 0)
