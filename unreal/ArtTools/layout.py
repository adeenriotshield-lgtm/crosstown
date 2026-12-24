"""Places everything in Downtown. Metres, seen from above, X east and Y north. Blender previews it and Unreal builds it."""
import json, math, struct
import numpy as np
from kit import KIT, STYLE, BX, BY, RW, CURB
rng = np.random.default_rng(21)
NX, NY = 7, 7; PX, PY = BX + RW, BY + RW
INST = {}; SPOTS = []; LAMPS = []
def put(name, x, y, z=0., yaw=0., s=(1, 1, 1), tint=(1, 1, 1)): assert name in KIT or name == 'SM_Wheel' or name.startswith('SM_Car'), name; INST.setdefault(name, []).append((x, y, z, yaw, *s, *tint))
cx = lambda i: (i - (NX - 1) / 2) * PX
cy = lambda j: (j - (NY - 1) / 2) * PY
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def ngon(x, y, r, n=8): return [(x + r * math.cos(math.tau * (k + .5) / n), y + r * math.sin(math.tau * (k + .5) / n)) for k in range(n)]
def tier(poly, z, floors, style, tint, ground=False, top=True, post=True):
    st = STYLE[style]; n = len(poly); H = st['H']; z0 = z
    for k in range(n):
        (ax, ay), (bx, by) = poly[k], poly[(k + 1) % n]; L = math.hypot(bx - ax, by - ay); c = max(1, round(L / st['W'])); s = L / c / st['W']; yaw = math.atan2(by - ay, bx - ax)
        for i in range(c):
            x, y = ax + (bx - ax) * i / c, ay + (by - ay) * i / c; zz = z0
            if ground: put(f'SM_{style}_G', x, y, zz, yaw, (s, 1, 1), tint); zz += st['G']
            for f in range(floors - 1): put(f'SM_{style}_M', x, y, zz, yaw, (s, 1, 1), tint); zz += H
            put(f'SM_{style}_{"T" if top else "M"}', x, y, zz, yaw, (s, 1, 1), tint)
        if post:
            zz = z0; h = (st['G'] if ground else 0) + floors * H; put(f'SM_{style}_P', ax, ay, zz, yaw, (1, 1, h / H), tint)
    zt = z0 + (st['G'] if ground else 0) + floors * H; X = [p[0] for p in poly]; Y = [p[1] for p in poly]
    if n == 4: put('SM_Roof', min(X), min(Y), zt + .1, 0, (max(X) - min(X), max(Y) - min(Y), 1))
    else:
        r = (max(X) - min(X)) * .7071 / 2 * 1.04; mx, my = (max(X) + min(X)) / 2, (max(Y) + min(Y)) / 2; put('SM_Roof', mx - r, my - r, zt + .1, 0, (2 * r, 2 * r, 1))
        put('SM_Roof', min(X) + .3, my - r * .58, zt + .08, 0, (2 * (mx - min(X)) - .6, 1.16 * r, 1)); put('SM_Roof', mx - r * .58, min(Y) + .3, zt + .08, 0, (1.16 * r, 2 * (my - min(Y)) - .6, 1))
    return zt
def clutter(x0, y0, x1, y1, z, old):
    w, d = x1 - x0, y1 - y0
    if min(w, d) < 9: return
    put('SM_RoofHut', x0 + w * rng.uniform(.35, .65), y0 + d * rng.uniform(.4, .6), z + .1, 0)
    for _ in range(int(w * d / 130)): put('SM_AC', x0 + rng.uniform(2.5, w - 2.5), y0 + rng.uniform(2.5, d - 2.5), z + .1, rng.integers(4) * math.pi / 2)
    if old and rng.random() < .55: put('SM_WaterTank', x0 + w * .25, y0 + d * .72, z + .1)
    elif rng.random() < .25: put('SM_Billboard', x0 + w / 2, y0 + 2, z + .1, 0)
TINT = {'Brick': [(1, .95, .9), (.85, .78, .74), (1.15, 1.05, .9), (.95, .75, .66)], 'Deco': [(1, 1, 1), (1, .93, .84), (.9, .9, .92)], 'Glass': [(.55, .62, .7), (.8, .82, .85), (.35, .37, .4), (.75, .66, .55)], 'Slab': [(1, 1, 1), (.85, .82, .78), (1, .92, .82)], 'Stucco': [(1, .92, .78), (.98, .8, .7), (.82, .92, .95), (1, 1, 1)]}
def lot(x0, y0, x1, y1, floors, style):
    t = TINT[style][rng.integers(len(TINT[style]))]; g = tier(rect(x0, y0, x1, y1), CURB, floors, style, t, True)
    if style == 'Deco' and floors > 9:
        i = 3.; g = tier(rect(x0 + i, y0 + i, x1 - i, y1 - i), g, int(floors * .4), style, t); x0 += i; y0 += i; x1 -= i; y1 -= i
    clutter(x0, y0, x1, y1, g, style in ('Brick', 'Deco'))
    if style in ('Brick', 'Stucco'):
        W = STYLE[style]['W']
        for i in range(int((x1 - x0) / 3.2)):
            if rng.random() < .55: put('SM_Awning', x0 + .1 + i * 3.2, y0 - .02, CURB + 3.35, 0, (.95, 1, 1), [(.55, .1, .08), (.08, .25, .16), (.1, .16, .34), (.75, .7, .6)][rng.integers(4)])
            if rng.random() < .55: put('SM_Awning', x1 - .1 - i * 3.2, y1 + .02, CURB + 3.35, math.pi, (.95, 1, 1), [(.55, .1, .08), (.08, .25, .16), (.1, .16, .34), (.75, .7, .6)][rng.integers(4)])

def block(i, j):
    X, Y = cx(i), cy(j); put('SM_Block', X, Y); a, b = BX / 2 - 4.4, BY / 2 - 4.4; core = math.hypot((i - 3.6) / 1.5, (j - 3.6) / 1.4)
    if (i, j) == (3, 3): return park(X, Y)
    if (i, j) == (2, 3):    # the civic tower on its plaza
        put('SM_Path', X, Y, CURB + .02, 0, (2 * a, 2 * b, 1)); g = tier(rect(X - 30, Y - 17, X + 30, Y + 17), CURB, 3, 'Deco', (1, 1, 1), True); g = tier(rect(X - 15, Y - 13, X + 15, Y + 13), g, 5, 'Deco', (1, 1, 1)); g = tier(rect(X - 10, Y - 10, X + 10, Y + 10), g, 15, 'Deco', (1, 1, 1)); put('SM_CivicCrown', X, Y, g)
        for sx in (-1, 1):
            for k in range(6): put('SM_PalmTall', X + sx * (6 + k * 6), Y - 23.5, CURB, rng.uniform(0, 6.28), (rng.uniform(.9, 1.15),) * 3)
            for k in range(5): put('SM_Planter', X + sx * (8 + k * 6), Y - 20.5, CURB)
        SPOTS.append(('office', X, Y - 19, 'City office')); return
    if (i, j) == (4, 3):    # round crown tower
        put('SM_Path', X, Y, CURB + .02, 0, (2 * a, 2 * b, 1)); t = (.95, .92, .88); z = CURB
        for r, f in ((22, 18), (19.5, 16), (17, 14), (14, 7)): z = tier(ngon(X, Y, r), z, f, 'Deco' if False else 'Slab', t, z < 1, post=False)
        put('SM_CrownRing', X, Y, z, 0, (14.4, 14.4, 11)); put('SM_Mast', X, Y, z)
        for k in range(8): put('SM_Planter', X - 34 + k * 9.7, Y - 25.5, CURB); put('SM_Tree', X - 34 + k * 9.7, Y + 25, CURB, k)
        return
    if (i, j) == (4, 4):    # tallest: glass, stepping in, with a spire
        t = (.5, .6, .72); z = tier(rect(X - 24, Y - 18, X + 24, Y + 18), CURB, 30, 'Glass', t, True); z = tier(rect(X - 24, Y - 14, X + 14, Y + 14), z, 16, 'Glass', t); z = tier(rect(X - 24, Y - 10, X + 2, Y + 10), z, 10, 'Glass', t); put('SM_Mast', X - 10, Y, z, 0, (2.2, 2.2, 2)); put('SM_Path', X, Y, CURB + .02, 0, (2 * a, 2 * b, 1))
        for k in range(9): put('SM_PalmMid', X - 36 + k * 9, Y - 25, CURB, k * 1.7)
        return
    if core < 1.25:         # towers
        w = rng.uniform(.3, .7); cut = -a + 2 * a * (.4 + .2 * rng.random())
        for x0, x1 in ((X - a, X + cut), (X + cut + 5, X + a)):
            s = ['Glass', 'Slab', 'Glass', 'Deco'][rng.integers(4)]; lot(x0, Y - b + rng.choice([0, 5]), x1, Y + b - rng.choice([0, 6]), int(rng.integers(12, 17) if s == 'Deco' else rng.integers(16, 36)), s)
        return
    hi = max(2, 12 - core * 2.6); xs = np.linspace(-a, a, 1 + int(rng.integers(2, 5)))   # ordinary streets
    for x0, x1 in zip(xs, xs[1:]):
        for y0, y1 in ((-b, -1.5), (1.5, b)):
            s = ['Brick', 'Brick', 'Deco', 'Slab', 'Stucco'][rng.integers(5)]
            if rng.random() < .07: put('SM_Lawn', X + (x0 + x1) / 2, Y + (y0 + y1) / 2, CURB + .02, 0, (x1 - x0, y1 - y0, 1)); [put('SM_PalmTall', X + rng.uniform(x0 + 2, x1 - 2), Y + rng.uniform(y0 + 2, y1 - 2), CURB, k) for k in range(4)]; continue
            lot(X + x0, Y + y0, X + x1, Y + y1, max(2, int(rng.normal(hi, 1.8))), s)
def park(X, Y):
    put('SM_Lawn', X, Y, CURB + .02, 0, (72, 52, 1)); put('SM_Path', X, Y, CURB + .03, 0, (72, 5, 1)); put('SM_Path', X, Y, CURB + .035, 0, (5, 52, 1)); put('SM_Path', X, Y, CURB + .04, 0, (17, 17, 1)); put('SM_Fountain', X, Y, CURB + .04)
    for k in range(8):
        for s in (-1, 1):
            x = X + (k - 3.5) * 9.4
            if abs(x - X) > 9: put('SM_PalmTall', x, Y + s * 5, CURB, rng.uniform(0, 6.28), (rng.uniform(.8, 1.1),) * 3)
            if k % 2 and abs(x - X) > 9: put('SM_Bench', x + 4, Y + s * 3.2, CURB, 0 if s > 0 else math.pi)
    for _ in range(26):
        x, y = rng.uniform(-33, 33), rng.choice([-1, 1]) * rng.uniform(9, 23)
        if abs(x) > 5 and not (x > 12 and x < 28 and y < -12): put('SM_Tree', X + x, Y + y, CURB, rng.uniform(0, 6.28), (rng.uniform(.9, 1.5),) * 3)
    put('SM_Metro', X + 20, Y - 23.5, CURB, 0); put('SM_Path', X + 20, Y - 21, CURB + .03, 0, (9, 13, 1)); SPOTS.append(('metro', X + 20, Y - 29.2, 'Metro')); SPOTS.append(('start', X + 12, Y - 29.5, ''))

inner = lambda i, j: 0 < i < NX - 1 and 0 < j < NY - 1
for i in range(NX):
    for j in range(NY): block(i, j)
PAINT = [(.82, .82, .8), (.03, .03, .035), (.35, .36, .38), (.5, .03, .03), (.04, .09, .25), (.12, .2, .15), (.6, .5, .32), (.75, .32, .05)]
def side(x, y, dx, dy, L):   # one kerb: (x, y) start, direction, length; the road is on the right
    yaw = math.atan2(dy, dx); nx, ny = dy, -dx; at = lambda t, o: (x + dx * t + nx * o, y + dy * t + ny * o)
    palms = rng.random() < .5; o = -.75
    for t in np.arange(9, L - 6, 23.): p = at(t, o); put('SM_StreetLamp', *p, CURB, yaw); LAMPS.append((p[0] + nx * 2.5, p[1] + ny * 2.5, 8.1))
    for t in np.arange(16, L - 9, 11.5): p = at(t, o - .25); put('SM_PalmTall' if palms else 'SM_Tree', *p, CURB, rng.uniform(0, 6.28), (rng.uniform(.8, 1.05) if palms else rng.uniform(.8, 1.05),) * 3)
    for n, c in (('SM_Bin', 2), ('SM_Hydrant', 1), ('SM_NewsBox', 2)):
        for _ in range(c): put(n, *at(rng.uniform(11, L - 9), o + .05), CURB, yaw)
    if rng.random() < .35: put('SM_BusStop', *at(L * .5 + 3, o - .9), CURB, yaw)
    for t in np.arange(12.5, L - 10, 6.):
        if rng.random() < .52: k = ['SM_CarSedan', 'SM_CarSUV', 'SM_CarSedan', 'SM_CarSport'][rng.integers(4)]; c = at(t + rng.uniform(-.3, .3), 1.12); f = yaw; put(k, *c, 0, f, tint=PAINT[rng.integers(8)]); wheels(k, c[0], c[1], f)
WB = {'SM_CarSedan': (2.8, .82), 'SM_CarPolice': (2.8, .82), 'SM_CarSport': (2.65, .83), 'SM_CarSUV': (2.9, .88)}
def wheels(k, x, y, yaw):
    b, w = WB[k]; c, s = math.cos(yaw), math.sin(yaw)
    for u in (b / 2, -b / 2):
        for v in (w, -w): put('SM_Wheel', x + c * u - s * v, y + s * u + c * v, .335, yaw + (0 if v > 0 else math.pi))
for i in range(NX):
    for j in range(NY):
        X, Y = cx(i), cy(j); hx, hy = BX / 2, BY / 2
        side(X - hx, Y - hy, 1, 0, BX); side(X + hx, Y - hy, 0, 1, BY); side(X + hx, Y + hy, -1, 0, BX); side(X - hx, Y + hy, 0, -1, BY)
        if j < NY - 1: put('SM_RoadX', X, Y + PY / 2)
        if i < NX - 1: put('SM_RoadY', X + PX / 2, Y, 0, math.pi / 2)
        if i < NX - 1 and j < NY - 1:
            x, y = X + PX / 2, Y + PY / 2; put('SM_Cross', x, y); e = RW / 2 + .9
            for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))): put('SM_Signal', x + sx * e, y + sy * e, CURB, k * math.pi / 2 + (0 if k % 2 == 0 else 0))
# the playable area is the middle 5 x 5 blocks; barriers close the streets beyond it
for i in range(1, NX - 2 + 1):
    for s, j in ((-1, 0), (1, NY - 2)):
        pass
LX, LY = 2 * PX + BX / 2 + RW, 2 * PY + BY / 2 + RW
for i in range(NX - 1):
    for s in (-1, 1): [put('SM_Barrier', cx(i) + PX / 2 + k * 3.1, s * (LY + 1.5), 0, 0) for k in (-2.4, -1.4, -.4, .6, 1.6, 2.5)]
for j in range(NY - 1):
    for s in (-1, 1): [put('SM_Barrier', s * (LX + 1.5), cy(j) + PY / 2 + k * 3.1, 0, math.pi / 2) for k in (-2.4, -1.4, -.4, .6, 1.6, 2.5)]
SPOTS += [('dealer', cx(3) - 30, cy(2) + BY / 2 - 2.6, 'Dealer'), ('dealer', cx(5) - 20, cy(4) - BY / 2 + 2.6, 'Dealer'), ('dealer', cx(1) + 22, cy(1) + BY / 2 - 2.6, 'Dealer'),
          ('doctor', cx(4) + 25, cy(2) + BY / 2 - 2.6, 'Doctor'), ('shop', cx(2) - 20, cy(2) + BY / 2 - 2.6, 'Corner store'), ('guns', cx(1) - 25, cy(4) - BY / 2 + 2.6, 'Back room')]
def write(folder):
    f = open(folder + '/downtown.bin', 'wb'); f.write(struct.pack('<4si', b'CTL1', len(INST)))
    for n, L in sorted(INST.items()):
        a = np.array(L, '<f4'); a[:, :3] *= [100, -100, 100]; a[:, 3] = np.degrees(-a[:, 3]); b = n.encode(); f.write(struct.pack('<i', len(b)) + b + struct.pack('<ii', len(a), KIT[n][1]) + a.tobytes())
    f.close(); U = lambda x, y: [round(x * 100), round(-y * 100)]
    json.dump({'nx': NX, 'ny': NY, 'blockX': BX * 100, 'blockY': BY * 100, 'road': RW * 100, 'curb': CURB * 100, 'limitX': LX * 100, 'limitY': LY * 100, 'spots': [{'kind': k, 'x': U(x, y)[0], 'y': U(x, y)[1], 'name': n} for k, x, y, n in SPOTS], 'lamps': [[*U(x, y), round(z * 100)] for x, y, z in LAMPS]}, open(folder + '/downtown.json', 'w'))
