"""Places everything in all eight neighborhoods. Metres, seen from above, X east and Y north. Blender previews it and Unreal builds it."""
import json, math, os, struct
import numpy as np
from kit import KIT, STYLE, BX, BY, RW, CURB
from places import HILL
import stores; H = os.path.dirname(os.path.abspath(__file__)) + '/..'
for _n, _c in json.load(open(H + '/ArtTools/props.json')).items(): KIT[_n] = (stores.model(_n), _c)   # the scans
for _n in ('SM_CarHatch', 'SM_CarPolice', 'SM_WheelHatch'): KIT[_n] = (stores.model(_n), 0 if 'Wheel' in _n else 1)
CARS = json.load(open(H + '/Content/Data/cars.json'))
rng = None; PLACE = 3
NX, NY = 7, 7; PX, PY = BX + RW, BY + RW
INST = {}; SPOTS = []; LAMPS = []; WALLS = []; EXITS = []; GOODS = []; WANT = []; SHOPS = []; DOORS = []
NAMES = ['Boyle Heights', 'Hollywood', 'Griffith Park', 'Downtown', 'Santa Monica', 'Venice', 'Westwood', 'Long Beach']
def put(name, x, y, z=0., yaw=0., s=(1, 1, 1), tint=(1, 1, 1)): assert name in KIT, name; INST.setdefault(name, []).append((x, y, z, yaw, *s, *tint))
cx = lambda i: (i - (NX - 1) / 2) * PX
cy = lambda j: (j - (NY - 1) / 2) * PY
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def ngon(x, y, r, n=8): return [(x + r * math.cos(math.tau * (k + .5) / n), y + r * math.sin(math.tau * (k + .5) / n)) for k in range(n)]
def split(L, gaps):   # what is left of an edge once the shops are cut out
    out, at = [], 0.
    for a, b in sorted(gaps):
        if a - at > .3: out.append((at, a))
        at = b
    if L - at > .3: out.append((at, L))
    return out
def tier(poly, z, floors, style, tint, ground=False, top=True, post=True, gap=()):
    st = STYLE[style]; n = len(poly); H = st['H']; z0 = z
    for k in range(n):
        (ax, ay), (bx, by) = poly[k], poly[(k + 1) % n]; L = math.hypot(bx - ax, by - ay); c = max(1, round(L / st['W'])); s = L / c / st['W']; yaw = math.atan2(by - ay, bx - ax)
        for t0, t1 in split(L, [g[1:] for g in gap if g[0] == k]) if ground else ():
            q = max(1, round((t1 - t0) / st['W'])); [put(f'SM_{style}_' + ('D' if f'SM_{style}_D' in KIT and i % 3 == 1 else 'G'), ax + (bx - ax) * (t0 + (t1 - t0) * i / q) / L, ay + (by - ay) * (t0 + (t1 - t0) * i / q) / L, z0, yaw, ((t1 - t0) / q / st['W'], 1, 1), tint) for i in range(q)]
        for i in range(c):
            x, y = ax + (bx - ax) * i / c, ay + (by - ay) * i / c; zz = z0 + (st['G'] if ground else 0)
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
# shops people can walk into: what for, block, face, how far along it, name
# Everything a run needs is on one street: these stand in a row across from the Metro, so a day of trading is a short walk
SLOT = (18.75, 6.25, 31.25, -6.25, -18.75, -31.25)   # nearest the Metro first
_row = lambda *shops: [(kind, 3, 2, 'N', SLOT[k], name, model) for k, (kind, name, model) in enumerate(shops)]
_smoke = ('dealer', 'Smoke shop', 'smoke')
TO_OPEN = {0: _row(_smoke, ('shark', 'Quick Loans', 'shark'), ('bank', 'Bank', 'bank'), ('stash', 'U-Store', 'stash')), 1: _row(_smoke, ('bags', 'Luggage', 'bags'), ('pub', 'The pub', 'pub')), 2: _row(_smoke, ('shop', 'Garden center', 'garden'), ('kitchen', 'Soup kitchen', 'kitchen')),
    3: _row(_smoke, ('shop', 'Corner store', 'corner'), ('doctor', 'Doctor', 'doctor')), 4: _row(_smoke), 5: _row(_smoke, ('guns', 'Gun shop', 'guns')), 6: _row(_smoke, ('shop', 'Pharmacy', 'pharmacy'), ('doctor', 'Doctor', 'doctor')), 7: _row(_smoke)}
def wanted(x0, y0, x1, y1):
    out = []
    for q in WANT:
        X, Y, S = cx(q[1]) + q[4], cy(q[2]), q[3] == 'S'; f = y0 if S else y1; e = Y - BY / 2 if S else Y + BY / 2
        if x0 <= X < x1 and abs(f - e) < 11 and x1 - x0 > 11: out.append(q)
    return out
def open_shop(q, x0, y0, x1, y1, style, tint):   # the shell in the gap, wall above it, and where to stand
    kind, i, j, face, t, name, model = q; WANT.remove(q); X = min(max(cx(i) + t, x0 + 5.2), x1 - 5.2); S = face == 'S'; s = 1 if S else -1; y = y0 if S else y1; yaw = 0 if S else math.pi; G = STYLE[style]['G']; at = lambda u, v: (X + s * u, y + s * v)
    put('SM_Store_' + model, X, y, CURB, yaw); put('SM_StoreGlass', X, y, CURB, yaw)
    if G > 4.21: put('SM_Box' + {'Brick': 'Brick', 'Stucco': 'Stucco'}.get(style, 'Concrete'), X, y + s * .15, CURB + 4.2, 0, (9.4, .3, G - 4.2), tint)
    SPOTS.append((kind, *at(0, stores.DESK.get(model, 3.8)), name)); SHOPS.append((len(SPOTS) - 1, *at(*stores.KEEPER.get(model, (0, 6.0))), math.degrees(-math.atan2(-s, 0)), *at(0, 3.2)))
    if model == 'smoke': [(put('SM_Good_%d' % g, *at(3.37 * (1 if u > 0 else -1), v), CURB + .96, yaw + (math.pi / 2 if u < 0 else -math.pi / 2)), GOODS.append((g, *at(u, v), *at(3.37 * (1 if u > 0 else -1), v)))) for g, (u, v) in enumerate(stores.GOODS)]
    if model in ('pub', 'corner'): [put('SM_Cafe', *at(u, -1.3), CURB, u) for u in (-3.3, 3.3)]
    elif model != 'garden': [put('SM_PlanterBox', *at(u, -.5), CURB, yaw) for u in (-3.2, 3.2)]
    DOORS.append((X, y, s)); return X, S
def lot(x0, y0, x1, y1, floors, style):
    X0, Y0, X1, Y1 = x0, y0, x1, y1
    t = TINT[style][rng.integers(len(TINT[style]))]; shops = [open_shop(q, x0, y0, x1, y1, style, t) for q in wanted(x0, y0, x1, y1)]
    g = tier(rect(x0, y0, x1, y1), CURB, floors, style, t, True, gap=[(0, X - x0 - 4.7, X - x0 + 4.7) if S else (2, x1 - X - 4.7, x1 - X + 4.7) for X, S in shops]); free = lambda x, S: all(S != s or abs(x - X) > 6.4 for X, s in shops)
    if style == 'Deco' and floors > 9:
        i = 3.; g = tier(rect(x0 + i, y0 + i, x1 - i, y1 - i), g, int(floors * .4), style, t); x0 += i; y0 += i; x1 -= i; y1 -= i
    clutter(x0, y0, x1, y1, g, style in ('Brick', 'Deco'))
    st = STYLE[style]; L = X1 - X0; c = max(1, round(L / st['W'])); W = L / c   # what hangs on the street fronts
    for S, y, yaw in ((1, Y0, 0), (0, Y1, math.pi)):
        x = lambda u: X0 + u if S else X1 - u; out = -1 if S else 1; z = lambda f: CURB + st['G'] + f * st['H']
        if style == 'Brick' and floors > 1:
            for i in range(1 + int(rng.integers(3)), c - 1, 5 + int(rng.integers(3))): [put('SM_FireEscape', x(i * W), y, z(f), yaw, (W / st['W'], 1, st['H'] / 3.6)) for f in range(floors - 1)]
        if style in ('Brick', 'Stucco', 'Slab'): [put('SM_Pipe', x(i * W), y, z(0) - .4, yaw, (1, 1, floors * st['H'] + .2), (.45, .42, .4)) for i in range(int(rng.integers(2, 5)), c, 6)]
        if style == 'Brick': [put('SM_WindowAC', x((i + .5) * W), y - out * .1, z(f) + .87, yaw) for i in range(c) for f in range(floors) if rng.random() < .11]
        if style == 'Stucco': [put('SM_PotPlant' if rng.random() < .7 else 'SM_AirUnit', x((i + rng.uniform(.25, .75)) * W), y + out * .8, z(f) + .06, yaw) for i in range(c) for f in range(floors) if rng.random() < .16]
    if style in ('Brick', 'Stucco'):
        W = STYLE[style]['W']
        for i in range(int((x1 - x0) / 3.2)):
            if rng.random() < .55 and free(x0 + 1.6 + i * 3.2, 1): put('SM_Awning', x0 + .1 + i * 3.2, y0 - .02, CURB + 3.35, 0, (.95, 1, 1), [(.55, .1, .08), (.08, .25, .16), (.1, .16, .34), (.75, .7, .6)][rng.integers(4)])
            if rng.random() < .55 and free(x1 - 1.6 - i * 3.2, 0): put('SM_Awning', x1 - .1 - i * 3.2, y1 + .02, CURB + 3.35, math.pi, (.95, 1, 1), [(.55, .1, .08), (.08, .25, .16), (.1, .16, .34), (.75, .7, .6)][rng.integers(4)])

def block(i, j):
    X, Y = cx(i), cy(j); put('SM_Block', X, Y); a, b = BX / 2 - 4.4, BY / 2 - 4.4; core = math.hypot((i - 3.6) / 1.5, (j - 3.6) / 1.4)
    if (i, j) == (3, 3): return park(X, Y)
    if (i, j) == (3, 2): return main(X, Y, ['Deco', 'Slab', 'Brick'], 11)
    if (i, j) == (2, 3):    # the civic tower on its plaza
        put('SM_Path', X, Y, CURB + .02, 0, (2 * a, 2 * b, 1)); g = tier(rect(X - 30, Y - 17, X + 30, Y + 17), CURB, 3, 'Deco', (1, 1, 1), True); g = tier(rect(X - 15, Y - 13, X + 15, Y + 13), g, 5, 'Deco', (1, 1, 1)); g = tier(rect(X - 10, Y - 10, X + 10, Y + 10), g, 15, 'Deco', (1, 1, 1)); put('SM_CivicCrown', X, Y, g)
        for sx in (-1, 1):
            for k in range(6): put('SM_PalmTall', X + sx * (6 + k * 6), Y - 23.5, CURB, rng.uniform(0, 6.28), (rng.uniform(.9, 1.15),) * 3)
            for k in range(5): put('SM_Planter', X + sx * (8 + k * 6), Y - 20.5, CURB)
        return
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
            if rng.random() < .07 and not wanted(X + x0, Y + y0, X + x1, Y + y1): put('SM_Lawn', X + (x0 + x1) / 2, Y + (y0 + y1) / 2, CURB + .02, 0, (x1 - x0, y1 - y0, 1)); [put('SM_PalmTall', X + rng.uniform(x0 + 2, x1 - 2), Y + rng.uniform(y0 + 2, y1 - 2), CURB, k) for k in range(4)]; [bush(X + rng.uniform(x0 + 1.5, x1 - 1.5), Y + rng.uniform(y0 + 1.5, y1 - 1.5)) for _ in range(7)]; continue
            lot(X + x0, Y + y0, X + x1, Y + y1, max(2, int(rng.normal(hi, 1.8))), s)
def main(X, Y, styles, hi):   # the street of shops across from the Metro: three buildings a side, two shop fronts each
    a, b = BX / 2 - 4.4, BY / 2 - 4.4; xs = np.linspace(-a, a, 4)
    for x0, x1 in zip(xs, xs[1:]):
        for y0, y1 in ((-b, -1.5), (1.5, b)): lot(X + x0, Y + y0, X + x1, Y + y1, max(2, int(round(rng.normal(hi, .8)))), styles[rng.integers(len(styles))])
YARDS = []
def yard(x0, y0, x1, y1): YARDS.append((x0, y0, x1, y1))   # nothing grows here
def corners():   # the places on the Metro's own pavement: a dealer and the crew, a few steps from where you arrive
    spot('dealer', 3, 3, 'S', 4, 'Dealer'); spot('crew', 3, 3, 'S', -6, 'Crew')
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
    [put('SM_Jacaranda', X + a, Y + b, CURB, a, (1, 1, 1)) for a, b in ((-24, 17), (24, 17))]; station(X, Y)
    for s in (-1, 1):
        [hedge(X + s * 10, Y + t * 3.9, X + s * 35, Y + t * 3.9) for t in (-1, 1)]; [put('SM_Flowers', X + 10.2 * math.cos(a), Y + 10.2 * math.sin(a), CURB, a) for a in np.linspace(.35, 1.2, 5) + (0 if s > 0 else math.pi)]
    for _ in range(34):
        x, y = rng.uniform(-34, 34), rng.choice([-1, 1]) * rng.uniform(11, 25)
        if abs(x) > 6 and not (x > 8 and x < 32 and y < -10): bush(X + x, Y + y, dry=.1)
def station(X, Y):
    put('SM_Metro', X + 20, Y - 23.5, CURB, 0); put('SM_Path', X + 20, Y - 21, CURB + .03, 0, (9, 13, 1)); SPOTS.append(('metro', X + 20, Y - 29.2, 'Metro')); SPOTS.append(('start', X + 12, Y - 29.5, ''))

PAINT = [(.82, .82, .8), (.03, .03, .035), (.35, .36, .38), (.5, .03, .03), (.04, .09, .25), (.12, .2, .15), (.3, .27, .22), (.1, .1, .11)]
def light(x, y, z, yaw, nx=0, ny=1):   # old lanterns in Downtown, Venice and Westwood, tall lights elsewhere
    if PLACE in (3, 5, 6): put('SM_StreetLantern', x, y, z, yaw + math.pi / 2); LAMPS.append((x + nx * .55, y + ny * .55, z + 4.7))
    else: put('SM_StreetLamp', x, y, z, yaw); LAMPS.append((x + nx * 2.55, y + ny * 2.55, z + 8.3))
def well(x, y):
    put('SM_TreeWell', x, y, CURB); r = rng.random()
    if r < .45: put('SM_Flowers', x, y, CURB, rng.uniform(0, 6.3), (rng.uniform(.6, .8),) * 3)
    elif r < .62: put('SM_BushSmall', x, y, CURB, rng.uniform(0, 6.3), (rng.uniform(.55, .75),) * 3)
def bush(x, y, z=CURB, dry=.25):
    k = ['SM_BushBig', 'SM_BushMid', 'SM_BushSmall', 'SM_BushSmall'][rng.integers(4)] if rng.random() > dry else ['SM_BushDry', 'SM_HillShrub'][rng.integers(2)]
    s = rng.uniform(.8, 1.25) * (.6 if k == 'SM_HillShrub' else 1); put(k, x, y, z, rng.uniform(0, 6.3), (s, s, s * rng.uniform(.9, 1.1)))
def hedge(x0, y0, x1, y1):
    n = max(1, int(math.hypot(x1 - x0, y1 - y0) / .85)); [put('SM_BushSmall', x0 + (x1 - x0) * (k + .5) / n, y0 + (y1 - y0) * (k + .5) / n, CURB, rng.uniform(0, 6.3), (rng.uniform(.85, 1.05),) * 3) for k in range(n)]
def side(x, y, dx, dy, L):   # one kerb: (x, y) start, direction, length; the road is on the right
    yaw = math.atan2(dy, dx); nx, ny = dy, -dx; at = lambda t, o: (x + dx * t + nx * o, y + dy * t + ny * o)
    palms = rng.random() < .5; bloom = rng.random() < .55; o = -.75
    for t in np.arange(9, L - 6, 23.): p = at(t, o); light(*p, CURB, yaw, nx, ny)
    for t in np.arange(16, L - 9, 11.5): p = at(t, o - .25); k = 'SM_PalmTall' if palms else 'SM_Jacaranda' if bloom else 'SM_Tree'; well(*p); put(k, *p, CURB, rng.uniform(0, 6.28), (rng.uniform(.85, 1.05) * (.8 if bloom and not palms else 1),) * 3)
    for n, c in (('SM_Bin' if rng.random() < .6 else 'SM_BinRust', 2), ('SM_Hydrant', 1), ('SM_NewsBox', 1), ('SM_UtilityBox', 1), ('SM_UtilityBox2', 1)):
        for _ in range(c): put(n, *at(rng.uniform(11, L - 9), o + .05), CURB, yaw)
    put('SM_Manhole', *at(rng.uniform(14, L - 12), 4.6), .012, rng.uniform(0, 6)); taken = (-9, -9)
    if rng.random() < .35:
        put('SM_BusStop', *at(L * .5 + 3, o - .9), CURB, yaw)
        taken = (L * .5 - 8.5, L * .5 + 10.5)
    for t in np.arange(12.5, L - 10, 6.):
        if rng.random() < .4:
            k = 'SM_CoveredCar' if rng.random() < .07 else 'SM_CarHatch'; u = t + rng.uniform(-.3, .3); c = at(u, 1.15); p = PAINT[rng.integers(8)]
            if taken[0] < u < taken[1]: continue
            put(k, *c, 0, yaw, tint=(1, 1, 1) if k == 'SM_CoveredCar' else p); k in CARS and wheels(k, c[0], c[1], yaw)
def wheels(k, x, y, yaw):
    d = CARS[k]; b, w = d['base'] / 100, d['track'] / 100; c, s = math.cos(yaw), math.sin(yaw)
    for u in (b, -b):
        for v in (w, -w): put(d['wheel'], x + c * u - s * v, y + s * u + c * v, d['radius'] / 100, yaw + (0 if v > 0 else math.pi))
LX, LY = 2 * PX + BX / 2 + RW, 2 * PY + BY / 2 + RW   # the playable area is the middle 5 x 5 blocks and the streets around them
def spot(kind, i, j, face, t, name, sign=None):   # on the pavement at the south or north face of a block
    x = cx(i) + t; s = 1 if face == 'S' else -1; y = cy(j) - s * (BY / 2 - 2.6); SPOTS.append((kind, x, y, name))
    if sign: put('SM_Sign_' + sign, x, y + s, CURB)
def covers(X, Y, dx, dy, L):   # iron covers in both lanes, never quite in line
    for s in (-1, 1):
        for t in np.arange(-L / 2 + 20, L / 2, 40): e = s * 1.7 + .25 * math.sin(t + X + Y); put('SM_Manhole', X + dx * t - dy * e, Y + dy * t + dx * e, .012, t * 1.7 + s)
def streets(beach=False, port=False):
    for i in range(NX):
        for j in range(NY):
            X, Y = cx(i), cy(j); hx, hy = BX / 2, BY / 2; sand, quay = beach and i == 0, port and j == 0
            if not (sand or quay): side(X - hx, Y - hy, 1, 0, BX)
            if not quay: side(X + hx, Y - hy, 0, 1, BY)
            if not sand: side(X + hx, Y + hy, -1, 0, BX)
            if not (sand or quay): side(X - hx, Y + hy, 0, -1, BY)
            if j < NY - 1 and not sand: put('SM_RoadX', X, Y + PY / 2); covers(X, Y + PY / 2, 1, 0, BX)
            if i < NX - 1 and not quay: put('SM_RoadY', X + PX / 2, Y, 0, math.pi / 2); covers(X + PX / 2, Y, 0, 1, BY)
            if i < NX - 1 and j < NY - 1:
                x, y = X + PX / 2, Y + PY / 2; put('SM_Cross', x, y); put('SM_Manhole', x + 1.8, y + 1.2, .012, .7 + i + j * 2); put('SM_Tar', x, y, -.012, 0, (RW + 9, RW + 9, 1)); e = RW / 2 + .9
                for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))): put('SM_Signal', x + sx * e, y + sy * e, CURB, k * math.pi / 2)
    ends = {(0, 1): [], (0, -1): [], (1, 0): [], (-1, 0): []}   # which way is out: where along that edge the roads leave
    for i in range(NX - 1):
        for s in (-1, 1):
            if not (port and s < 0) and not (beach and i == 0): ends[0, s].append(cx(i) + PX / 2)
    for j in range(NY - 1):
        for s in (-1, 1):
            if not (beach and s < 0) and not (port and j == 0): ends[s, 0].append(cy(j) + PY / 2)
    w = -SHORE if beach else LX + 3; b = 277 if port else LY + 3; F = 46.   # invisible edges: x0, y0, x1, y1. Each road runs on for F metres past them, under a sign
    lo, hi = {0: -b - 1, 1: -w - 1}, {0: LY + 4, 1: LX + 4}
    for (dx, dy), roads in ends.items():
        E = LX if dx else LY; s = dx or dy; ax = 0 if dx else 1; wall = lambda u0, u1, v0, v1: WALLS.append((min(s * v0, s * v1), u0, max(s * v0, s * v1), u1) if dx else (u0, min(s * v0, s * v1), u1, max(s * v0, s * v1)))
        if not roads: continue
        at = lo[ax]
        for r in sorted(roads): wall(at, r - 9.4, E + 2, E + 4); at = r + 9.4; [wall(r + q * 9.4 - .5, r + q * 9.4 + .5, E + 3, E + F) for q in (-1, 1)]; wall(r - 9.4, r + 9.4, E + F, E + F + 2)
        wall(at, hi[ax], E + 2, E + 4)
        for r in roads:
            p = lambda v, u=0.: (s * v, r + u) if dx else (r + u, s * v); turn = math.atan2(dy, dx) - math.pi / 2; put('SM_Exit', *p(E + 14), 0, turn); EXITS.append((*p(E + 24), dx, dy)); [put('SM_Barrier', *p(E + F + 1, u), 0, math.pi / 2 if dx else 0) for u in (-7.4, -4.4, -1.4, 1.6, 4.6, 7.6)]
    if port: WALLS.append((-w - 2, -b - 1, LX + 4, -b + 1))
    if beach: WALLS.extend([(SHORE - 2, LY + 2, cx(0) + PX / 2 - 9.4, LY + 4), (SHORE - 2, -LY - 4, cx(0) + PX / 2 - 9.4, -LY - 2)])
SHORE = -328.
def downtown():
    for i in range(NX):
        for j in range(NY): block(i, j)
    streets()
    corners(); spot('dealer', 5, 4, 'S', -20, 'Dealer'); spot('dealer', 1, 1, 'N', 22, 'Dealer'); spot('office', 3, 2, 'N', SLOT[3], 'City office', 'office')

# ---------- the other seven ----------
def lots(X, Y, styles, hi, spread=.8, gap=.06, deep=True, tall=None):
    """An ordinary block: two rows of buildings, about hi floors high."""
    a, b = BX / 2 - 4.4, BY / 2 - 4.4; xs = np.linspace(-a, a, 1 + int(rng.integers(3, 6)))
    for x0, x1 in zip(xs, xs[1:]):
        for y0, y1 in ((-b, -1.5), (1.5, b)):
            if rng.random() < gap and not wanted(X + x0, Y + y0, X + x1, Y + y1):
                put('SM_Lawn', X + (x0 + x1) / 2, Y + (y0 + y1) / 2, CURB + .02, 0, (x1 - x0, y1 - y0, 1)); [put('SM_PalmMid', X + rng.uniform(x0 + 2, x1 - 2), Y + rng.uniform(y0 + 2, y1 - 2), CURB, k) for k in range(3)]; [bush(X + rng.uniform(x0 + 1.5, x1 - 1.5), Y + rng.uniform(y0 + 1.5, y1 - 1.5)) for _ in range(7)]; continue
            lot(X + x0, Y + y0, X + x1, Y + y1, max(1, int(round(rng.normal(hi, spread)))), styles[rng.integers(len(styles))])
    if hi < 3.5: wires(X, Y)
def wires(X, Y):   # the alley between the two rows
    P = np.linspace(-BX / 2 + 5, BX / 2 - 5, 3); [put('SM_PowerPole', X + p, Y, CURB) for p in P]; [put('SM_Wire', X + a, Y, CURB, 0, (b - a, 1, 1)) for a, b in zip(P, P[1:])]
def grove(X, Y, n, palms=0., hole=None):
    k = 0
    while k < n:
        x, y = rng.uniform(-36, 36), rng.uniform(-26, 26); k += 1
        if hole and hole(x, y): continue
        put('SM_PalmTall' if rng.random() < palms else 'SM_Tree', X + x, Y + y, CURB, rng.uniform(0, 6.28), (rng.uniform(.9, 1.5),) * 3); bush(X + x + rng.uniform(-3, 3), Y + y + rng.uniform(-3, 3), dry=.5)
def ground(x0, y0, x1, y1, z=-.06): put('SM_Dirt', (x0 + x1) / 2, (y0 + y1) / 2, z, 0, (x1 - x0, y1 - y0, 1))
def hills(sides, big=1.):
    for s in sides:
        for k in range(7):
            t = (k - 3) * 210 + rng.uniform(-30, 30); d = rng.uniform(500, 560); r = rng.uniform(150, 175); h = rng.uniform(45, 95) * big; x, y = {'N': (t, d), 'S': (t, -d), 'W': (-d, t), 'E': (d, t)}[s]; hill(x, y, r, r, h, 60)
_f = None
def height(x, y, hx, hy, sx, sy, sz):   # of a hill placed without turning
    global _f
    from scipy.interpolate import LinearNDInterpolator
    if _f is None: p = HILL[:, :-1].reshape(-1, 3); _f = LinearNDInterpolator(p[:, :2], p[:, 2], 0)
    return _f((np.asarray(x) - hx) / sx, (np.asarray(y) - hy) / sy) * sz
def hill(x, y, sx, sy, sz, n, clear=None):   # with scrub and trees on the side that can be seen
    put('SM_Hill', x, y, -2, 0, (sx, sy, sz)); a = rng.uniform(0, 6.28, n * 3); r = rng.uniform(.25, .97, n * 3) ** .5; X, Y = x + sx * r * np.cos(a), y + sy * r * np.sin(a); Z = height(X, Y, x, y, sx, sy, sz) - 2.3; k = 0
    for px, py, pz in zip(X, Y, Z):
        if k < n and pz > -1.5 and px * px + py * py < x * x + y * y + 900 and max(abs(px) / (LX + 45), abs(py) / (LY + 45)) > 1 and not (clear and clear(px, py)): k += 1; put('SM_HillShrub' if rng.random() < .85 else 'SM_Tree', px, py, pz, rng.uniform(0, 6.28), (rng.uniform(1, 2.1),) * 2 + (rng.uniform(.6, 1.4),), (.8, .9, .7))
def famous():   # the big hill to the north with the big white letters
    H = (-51, 540, 430, 215, 155); hill(*H, 420, lambda x, y: abs(x + 51) < 66 and 392 < y < 446); y = 438; put('SM_HillSign', -51, y, height(np.linspace(-107, 5, 25), y, *H).max() - 3)
def boyle():
    for i in range(NX):
        for j in range(NY):
            X, Y = cx(i), cy(j); put('SM_Block', X, Y)
            if (i, j) == (3, 3): park(X, Y)
            elif (i, j) == (2, 3): courts(X, Y)
            elif (i, j) == (3, 2): main(X, Y, ['Brick', 'Stucco', 'Brick'], 2.6)
            elif i == 0: lots(X, Y, ['Glass', 'Slab', 'Deco'], 24, 8, 0)      # Downtown's towers, close by to the west
            elif i == 1 and j in (1, 5): lots(X, Y, ['Brick', 'Slab'], 5)
            else: lots(X, Y, ['Brick', 'Stucco', 'Brick'], 2.2, .7, .1)
    streets(); hills('E', .6)
    x, y = cx(3) - 23, cy(3) - 15; yard(x - 11, y - 11, x + 11, y + 8)   # a handball wall in the park
    put('SM_BoxConcrete', x, y, CURB - .1, 0, (20, 14, .15), (.8, .86, .92)); put('SM_BoxConcrete', x, y + 6, CURB, 0, (9, .4, 4.6), (.62, .78, .9)); [put('SM_BoxStucco', x + s * 4.5, y - .3, CURB + .052, 0, (.08, 12, .006)) for s in (-1, 1)]; put('SM_BoxStucco', x, y - 1, CURB + .052, 0, (9, .08, .006))
    SPOTS.append(('courts', x, cy(3) - 25, 'Handball courts')); put('SM_Sign_courts', x + 4, cy(3) - 23.6, CURB)
    corners(); spot('dealer', 1, 2, 'N', 20, 'Dealer'); spot('dealer', 5, 5, 'S', -18, 'Dealer')
def courts(X, Y):
    put('SM_Lawn', X, Y, CURB + .02, 0, (75, 55, 1))
    for k in (-1, 0, 1):
        x = X + k * 24; put('SM_BoxConcrete', x, Y + 4, CURB - .1, 0, (20, 34, .15), (.8, .86, .92)); put('SM_BoxConcrete', x, Y + 20.5, CURB, 0, (9, .4, 5.2), [(.62, .78, .9), (.95, .7, .5), (.7, .88, .72)][k + 1])
        for y, w in ((Y + 11, .08), (Y + 4, .08)): put('SM_BoxStucco', x, y, CURB + .052, 0, (9, w, .006))
        [put('SM_BoxStucco', x + s * 4.5, Y + 12.2, CURB + .052, 0, (.08, 16.4, .006)) for s in (-1, 1)]
        put('SM_Hoop', x - 9, Y - 8, CURB + .05); put('SM_Hoop', x + 9, Y - 8, CURB + .05, math.pi)
    put('SM_Path', X, Y - 20, CURB + .03, 0, (75, 9, 1)); [put('SM_Bench', X + k * 12 - 24, Y - 17, CURB, 0) for k in range(4)]; [put('SM_Tree', X + k * 9 - 34, Y + 25.5, CURB, k) for k in range(8)]
def hollywood():
    for i in range(NX):
        for j in range(NY):
            X, Y = cx(i), cy(j); put('SM_Block', X, Y)
            if (i, j) == (3, 3): park(X, Y)
            elif (i, j) == (2, 3):   # the picture palace, with neon up the front
                put('SM_Path', X, Y, CURB + .02, 0, (75, 55, 1)); g = tier(rect(X - 26, Y - 18, X + 26, Y + 20), CURB, 3, 'Deco', (1, .86, .72), True); g = tier(rect(X - 9, Y - 16, X + 9, Y + 2), g, 6, 'Deco', (1, .9, .78)); put('SM_CrownRing', X, Y - 7, g, 0, (7, 7, 5)); put('SM_Mast', X, Y - 7, g, 0, (.6, .6, .6))
                for k in range(8): put('SM_PalmTall', X - 35 + k * 10, Y - 24, CURB, k * 1.3, (rng.uniform(.95, 1.2),) * 3)
            elif (i, j) == (3, 2): main(X, Y, ['Deco', 'Brick', 'Deco'], 5)
            else:
                lots(X, Y, ['Deco', 'Stucco', 'Deco', 'Brick', 'Slab'], 6.5 - 1.4 * abs(j - 3), 1.8, .05)
    streets(); ground(-1500, 279, 1500, 1500); famous()
    corners(); spot('dealer', 5, 3, 'S', -10, 'Dealer'); spot('dealer', 1, 5, 'S', 20, 'Dealer')
def griffith():
    for i in range(NX):
        for j in range(NY):
            X, Y = cx(i), cy(j); put('SM_Block', X, Y)
            if (i, j) == (3, 2): main(X, Y, ['Stucco', 'Brick'], 2); continue
            if (i, j) in ((4, 2), (2, 2)): lots(X, Y, ['Stucco', 'Brick'], 1.6, .5, .3); continue
            put('SM_Lawn', X, Y, CURB + .02, 0, (75, 55, 1))
            if (i, j) == (3, 3):
                put('SM_Observatory', X, Y + 8, CURB); put('SM_Path', X, Y - 12, CURB + .03, 0, (72, 14, 1)); put('SM_Path', X, Y - 23, CURB + .032, 0, (8, 10, 1)); station(X, Y)
                for s in (-1, 1): [put('SM_Tree', X + s * (12 + k * 8), Y - 27, CURB, k) for k in range(4) if not (s > 0 and k < 3)]; [put('SM_Bench', X + s * (10 + 9 * k), Y - 17, CURB, 0) for k in range(3) if s < 0 or k > 1]
                continue
            r = rng.random()
            if i in (0, 6) or j in (0, 6) or r < .3: h = rng.uniform(5, 11); put('SM_Hill', X, Y, CURB - .05, rng.uniform(0, 6.28), (19, 19, h)); grove(X, Y, 16, .1, lambda x, y: math.hypot(x, y) < 25)
            else:
                put('SM_Path', X, Y, CURB + .03, 0, (75, 3, 1)); put('SM_Path', X, Y, CURB + .034, 0, (3, 55, 1)); grove(X, Y, 20, .12, lambda x, y: abs(x) < 3 or abs(y) < 3)
                for k in range(3): put('SM_Bench', X - 20 + 18 * k, Y + 2.4, CURB, 0)
    streets(); ground(-1500, -1500, 1500, 1500); hills('SEW'); famous()
    spot('track', 3, 2, 'N', SLOT[3], 'Hiking trail', 'track')
    corners(); spot('dealer', 5, 3, 'S', -12, 'Dealer'); spot('dealer', 1, 1, 'N', 10, 'Dealer')
def shore(pier=None):
    n = 2 * LY + 700; x = cx(0) + BX / 2; put('SM_Beach', x, 0, 0, 0, (1, n, 1)); put('SM_Water', x - 45 - 1500, 0, -.35, 0, (3000, 4000, 1)); put('SM_Path', x - 2.2, 0, CURB + .02, 0, (4.4, 2 * LY + 60, 1)); ground(x + 1, -1500, 1500, 1500)
    if pier is None: WALLS.append((SHORE - 1, -LY - 5, SHORE + 1, LY + 5))
    else: WALLS.extend([(SHORE - 1, -LY - 5, SHORE + 1, pier[0]), (SHORE - 1, pier[1], SHORE + 1, LY + 5)])
    for k in range(40):
        u, y = rng.uniform(18, 52), rng.uniform(-LY + 6, LY - 6)
        if not (pier and pier[0] - 4 < y < pier[1] + 4) and abs(abs(y) - 60) > 7: put('SM_Umbrella', x - u, y, .28, rng.uniform(0, 6.28), tint=[(1, .25, .2), (.2, .5, 1), (1, .85, .2), (1, 1, 1), (.2, .75, .5)][rng.integers(5)])
    for y in (-60, 60): put('SM_Lifeguard', x - 48, y, .15, -math.pi / 2)
    for k in range(30):
        y = -LY + 8 + k * 14.6
        if not (pier and pier[0] - 4 < y < pier[1] + 4): put('SM_PalmTall', x - 7 - rng.uniform(0, 2), y, .1, rng.uniform(0, 6.28), (rng.uniform(.8, 1.1),) * 3)
def rail(x0, y0, x1, y1, z):
    L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    for h in (.45, .95): put('SM_BoxPlanks', mx, my, z + h, a, (L, .09, .09))
    for k in range(int(L / 3) + 1): put('SM_BoxPlanks', x0 + (x1 - x0) * k * 3 / L, y0 + (y1 - y0) * k * 3 / L, z, a, (.13, .13, 1.05))
def pier():
    y0, y1, x1, x0, z = -9., 17., -300., -412., 2.08; my = (y0 + y1) / 2
    put('SM_BoxPlanks', (x0 + x1) / 2, my, z - .35, 0, (x1 - x0, y1 - y0, .35))
    for k in range(5): put('SM_BoxPlanks', x1 + 4.5 - k * .9 - .45, my, 0, 0, (.9, 12, .33 + .35 * k + .35))
    for x in np.arange(x0 + 2, x1, 9): [put('SM_Pile', x, y, z - .3) for y in (y0 + 1, my, y1 - 1)]
    rail(x0, y0, x1, y0, z); rail(x0, y1, x1, y1, z); rail(x0, y0, x0, y1, z); rail(x1, y0, x1, my - 6, z); rail(x1, my + 6, x1, y1, z)
    WALLS.extend([(x0 - 1, y0 - 1, x1, y0), (x0 - 1, y1, x1, y1 + 1), (x0 - 1, y0, x0, y1)])
    put('SM_Ferris', -384, 6, z); put('SM_Stand', -322, y1 - 4.5, z)
    for k, x in enumerate((-338, -348, -358)): h = 4 + k % 2; put('SM_BoxStucco', x, y1 - 4, z, 0, (8.4, 6, h), [(1, .55, .45), (.5, .85, .95), (1, .85, .45)][k]); put('SM_BoxStucco', x, y1 - 4, z + h, 0, (8.9, 6.6, .3), (1, 1, 1)); [put('SM_Awning', x - 4.2 + u * 2.8, y1 - 7.02, z + 2.6, 0, (.93, 1, 1), [(.75, .1, .08), (.1, .3, .6), (.85, .6, .1)][k]) for u in range(3)]
    for x in np.arange(x0 + 8, x1 - 3, 15):
        light(x, y0 + 1, z, math.pi); put('SM_Bench', x + 6, y0 + 1.4, z, math.pi)
    return y0, y1
def santamonica():
    for i in range(1, NX):
        for j in range(NY):
            X, Y = cx(i), cy(j); put('SM_Block', X, Y)
            if (i, j) == (3, 3): park(X, Y)
            elif (i, j) == (2, 3):
                put('SM_Path', X, Y, CURB + .02, 0, (75, 55, 1)); g = tier(rect(X - 28, Y - 16, X + 28, Y + 20), CURB, 7, 'Glass', (.85, .7, .4), True); g = tier(rect(X - 20, Y - 10, X + 20, Y + 14), g, 5, 'Glass', (.85, .7, .4))
                for k in range(8): put('SM_PalmTall', X - 35 + k * 10, Y - 23.5, CURB, k * 1.3, (rng.uniform(.95, 1.2),) * 3)
            elif (i, j) == (3, 2): main(X, Y, ['Stucco', 'Deco', 'Slab'], 4.5)
            else: lots(X, Y, ['Stucco', 'Stucco', 'Deco', 'Slab', 'Glass'] if j in (2, 3, 4) else ['Stucco'], 4.5 if j in (2, 3, 4) else 2.6, 1.1, .1)
    streets(beach=True); shore(pier())
    x, y = cx(3) - 22, cy(3); yard(x - 9, y - 27, x + 9, y - 12); put('SM_Stand', x, y - 19, CURB); put('SM_BoxConcrete', x, y - 21, CURB - .1, 0, (12, 9, .15), (.9, .86, .8)); SPOTS.append(('burgers', x, y - 24.1, 'Burger stand')); put('SM_Sign_burgers', x - 5.5, y - 20.5, CURB)
    spot('casino', 3, 2, 'N', SLOT[1], 'Casino', 'casino'); corners(); spot('dealer', 1, 4, 'S', -20, 'Dealer'); spot('dealer', 5, 2, 'N', 10, 'Dealer')
def venice():
    for i in range(1, NX):
        for j in range(NY):
            X, Y = cx(i), cy(j); put('SM_Block', X, Y); park(X, Y) if (i, j) == (3, 3) else main(X, Y, ['Stucco', 'Brick', 'Stucco'], 2.2) if (i, j) == (3, 2) else lots(X, Y, ['Stucco', 'Stucco', 'Brick'], 1.9, .7, .16)
    streets(beach=True); shore(); x = cx(0) + BX / 2
    put('SM_BoxConcrete', x - 14, 20, .1, 0, (16, 22, .3), (.85, .82, .78)); [put('SM_Bench2', x - 19 + 5 * (k % 3), 13 + 6 * (k // 3), .4, k * .4) for k in range(9) if k != 2]   # the outdoor gym on the sand, and the one in the park where people train
    u, v = cx(3) - 22, cy(3) - 16; yard(u - 10, v - 10, u + 10, v + 7); put('SM_BoxConcrete', u, v, CURB - .1, 0, (17, 12, .15), (.85, .82, .78)); [put('SM_Bench2', u - 5 + 5 * (k % 3), v - 3 + 6 * (k // 3), CURB + .05, k * .4) for k in range(6)]; SPOTS.append(('gym', u, cy(3) - 25, 'Muscle gym')); put('SM_Sign_gym', u + 3, cy(3) - 24, CURB)
    put('SM_BoxConcrete', x - 20, -20, .1, 0, (28, 15, .3), (.5, .62, .75)); put('SM_Hoop', x - 33, -20, .4); put('SM_Hoop', x - 7, -20, .4, math.pi)
    corners(); spot('dealer', 1, 1, 'N', -12, 'Dealer'); spot('dealer', 5, 4, 'S', 0, 'Dealer')
def westwood():
    for i in range(NX):
        for j in range(NY):
            X, Y = cx(i), cy(j); put('SM_Block', X, Y)
            if (i, j) == (3, 2): main(X, Y, ['Stucco', 'Brick', 'Slab'], 3.2); continue
            if not (2 <= i <= 4 and 3 <= j <= 5): lots(X, Y, ['Stucco', 'Brick', 'Slab', 'Stucco'], 9 if i == 6 else 3.2, 1.2, .1); continue
            put('SM_Lawn', X, Y, CURB + .02, 0, (75, 55, 1)); t = [(1.15, .95, .82), (1.05, .85, .74), (1.2, 1.02, .86)][(i + j) % 3]
            if (i, j) == (3, 3):   # the main hall with its two towers, and the lawn in front
                g = tier(rect(X - 30, Y + 4, X + 30, Y + 22), CURB, 3, 'Brick', t, True); put('SM_Path', X, Y - 12, CURB + .03, 0, (6, 32, 1)); put('SM_Path', X, Y - 1, CURB + .034, 0, (70, 5, 1)); station(X, Y)
                for s in (-1, 1): tier(rect(X + s * 9 - 4, Y - .5, X + s * 9 + 4, Y + 7.5), CURB, 7, 'Brick', t, True)
                for s in (-1, 1): [put('SM_Tree', X + s * 9 if k else X - 9, Y - 6 - k * 6.5, CURB, k + s) for k in range(3) if s < 0]
                grove(X - 26, Y - 14, 5, 0, lambda x, y: abs(x) > 11 or abs(y) > 10); continue
            g = tier(rect(X - 28, Y + 2, X + 28, Y + 20), CURB, 3 + (i + j) % 2, 'Brick', t, True); clutter(X - 28, Y + 2, X + 28, Y + 20, g, False); put('SM_Path', X, Y - 14, CURB + .03, 0, (5, 30, 1)); put('SM_Path', X, Y - 8, CURB + .034, 0, (74, 4, 1))
            for s in (-1, 1): [put('SM_Tree', X + s * (9 + k * 8), Y - 17 + 3 * (k % 2), CURB, k * 2 + s, (rng.uniform(1, 1.5),) * 3) for k in range(4)]; put('SM_Bench', X + s * 7, Y - 11, CURB, 0)
    streets(); hills('N', .8); ground(-1500, 279, 1500, 1500)
    SPOTS.append(('college', cx(3) - 9, cy(3) - 23, 'College')); put('SM_Sign_college', cx(3) - 11.5, cy(3) - 21, CURB)
    corners(); spot('dealer', 5, 3, 'S', 8, 'Dealer'); spot('dealer', 1, 2, 'N', 14, 'Dealer')
def shed(x0, y0, x1, y1, h, tint):   # a warehouse
    X, Y, w, d = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0; put('SM_BoxIron', X, Y, CURB, 0, (w, d, h), tint); put('SM_BoxConcrete', X, Y, CURB, 0, (w + .16, d + .16, 1.1)); put('SM_BoxConcrete', X, Y, CURB + h, 0, (w + .5, d + .5, .35), (.7, .7, .7))
    for f in (y0, y1):
        for x in np.arange(x0 + 5, x1 - 3, 7.): put('SM_BoxStucco', x, f, CURB, 0, (4.2, .3, 4), (.42, .45, .48)); [put('SM_BoxStucco', x, f, CURB + z, 0, (4.2, .36, .05), (.25, .27, .3)) for z in (.8, 1.6, 2.4, 3.2)]
    for x in np.arange(x0 + 6, x1 - 4, 10): put('SM_AC', x, Y, CURB + h + .35, 0)
BOXES = [(.55, .08, .05), (.05, .16, .35), (.75, .4, .06), (.1, .32, .22), (.7, .7, .68), (.35, .1, .12)]
def stack(x, y, n, yaw=0., z=CURB): [put('SM_Container', x, y, z + k * 2.6, yaw, tint=BOXES[rng.integers(6)]) for k in range(n)]
def longbeach():
    for i in range(NX):
        for j in range(1, NY):
            X, Y = cx(i), cy(j); put('SM_Block', X, Y)
            if (i, j) == (3, 3): park(X, Y)
            elif (i, j) == (3, 2): main(X, Y, ['Brick', 'Stucco', 'Slab'], 3)
            elif j >= 4 or (i, j) in ((4, 3), (4, 2)): lots(X, Y, ['Stucco', 'Brick', 'Slab'], 3 if j < 5 else 5, 1.2, .1)
            elif (i + j) % 3 == 0:   # a container yard
                put('SM_BoxConcrete', X, Y, CURB - .1, 0, (75, 55, .13), (.75, .74, .72)); [stack(X + a, Y + b, int(rng.integers(0, 5))) for a in (-24, -8, 8, 24) for b in (-19, -15.5, -2, 1.5, 15, 18.5)]
            else: c = [(.8, .82, .85), (.7, .82, .75), (.95, .82, .68), (.62, .72, .85)]; m = rng.uniform(-6, 6); shed(X - 37, Y - 27, X + m - 3, Y + 27, rng.uniform(7, 10), c[rng.integers(4)]); shed(X + m + 3, Y - 27, X + 37, Y + 27, rng.uniform(6, 9), c[rng.integers(4)])
    streets(port=True); y0, y1 = -278., cy(0) + BY / 2; put('SM_BoxConcrete', 0, (y0 + y1) / 2, -5, 0, (1000, y1 - y0, 5 + CURB), (.9, .88, .84)); put('SM_Water', 0, y0 - 1500 + 1, -2.6, 0, (4000, 3000, 1)); ground(-1500, y1 + 1, 1500, 1500)
    for x in np.arange(-330, 331, 110): put('SM_Crane', x + 20, y0 + 13, CURB)
    put('SM_Ship', -95, y0 - 14, -2.4); put('SM_Ship', 150, y0 - 14, -2.4)
    for x in np.arange(-250, 250, 17):
        if abs((x - 51) % PX - PX / 2) < 12 or rng.random() < .15: continue
        [stack(x, y, int(rng.integers(1, 5))) for y in (-243, -239.5, -229, -225.5)]
    for x in np.arange(-240, 241, 40.): light(x, -249, CURB, math.pi)
    spot('homes', 3, 2, 'N', SLOT[2], 'Apartments', 'homes'); spot('lab', 3, 2, 'N', SLOT[1], 'Import Export', 'lab'); SPOTS.append(('alley', cx(3) + BX / 2 - 2.6, cy(2), 'Dark alley')); corners(); spot('dealer', 5, 4, 'S', 5, 'Dealer'); SPOTS.append(('dealer', 48, -221, 'Dealer'))
def far():   # which sides are city, open sea or hills: 0 Boyle Heights ... 7 Long Beach
    city = {0: 'NSW', 1: 'SEW', 2: 'S', 3: 'NSEW', 4: 'NSE', 5: 'NSE', 6: 'SEW', 7: 'NEW'}[PLACE]; tall = {0: 'W', 1: 'E', 4: 'E', 5: 'E', 6: 'E', 7: 'N'}.get(PLACE, '')   # Downtown's towers seen from the other places
    for s in city:
        a, d = {'N': (0, 292), 'W': (math.pi / 2, 362), 'S': (math.pi, 292), 'E': (-math.pi / 2, 362)}[s]; put('SM_FarTowers' if s == tall else 'SM_FarCity', -math.sin(a) * d, math.cos(a) * d, 0, a)
    put('SM_Mountains', 0, 0, 0)
def build(place):
    global rng, PLACE
    PLACE = place; rng = np.random.default_rng(21 if place == 3 else 100 + place); INST.clear(); SPOTS.clear(); LAMPS.clear(); WALLS.clear(); EXITS.clear(); GOODS.clear(); SHOPS.clear(); DOORS.clear(); YARDS.clear(); WANT[:] = TO_OPEN[place]
    [boyle, hollywood, griffith, downtown, santamonica, venice, westwood, longbeach][place](); assert not WANT, WANT; far()
    for n in [n for n in INST if n.startswith(('SM_Bin', 'SM_Hydrant', 'SM_News', 'SM_Utility', 'SM_Bench', 'SM_Bus', 'SM_Tree', 'SM_Palm', 'SM_Jacaranda', 'SM_Flowers', 'SM_HillShrub')) or n == 'SM_Planter']:   # nothing in front of a shop door
        room = 7 if n in ('SM_BusStop', 'SM_Bus', 'SM_Truck') else 3.4; INST[n] = [p for p in INST[n] if not any(abs(p[0] - X) < room and .1 < (y - p[1]) * s < 9 for X, y, s in DOORS)]
        if not INST[n]: del INST[n]
    for n in INST:
        if n.startswith(('SM_Tree', 'SM_Palm', 'SM_Jacaranda', 'SM_Bush', 'SM_Flowers')): INST[n] = [p for p in INST[n] if not any(a < p[0] < c and b < p[1] < d for a, b, c, d in YARDS)]
    for n in INST:   # nothing grows or stands where people have to stop
        if n == 'SM_BusStop': INST[n] = [r for r in INST[n] if all(math.hypot(r[0] - s[1], r[1] - s[2]) > 4.6 for s in SPOTS)]
        if n.startswith(('SM_Tree', 'SM_Palm', 'SM_Bin', 'SM_Bench', 'SM_Hydrant', 'SM_News', 'SM_Utility', 'SM_Jacaranda', 'SM_HillShrub', 'SM_Bush', 'SM_Flowers', 'SM_StreetL')): INST[n] = [r for r in INST[n] if all(math.hypot(r[0] - s[1], r[1] - s[2]) > 2.7 for s in SPOTS)]
def write(folder):
    for p in range(8): build(p); save(folder)
    build(3)
THIN = ('SM_Lawn', 'SM_Block', 'SM_Tree', 'SM_Palm', 'SM_Jacaranda', 'SM_Bush', 'SM_Flowers', 'SM_Shrub', 'SM_HillShrub', 'SM_Road', 'SM_Cross', 'SM_Tar', 'SM_Far', 'SM_Mountains', 'SM_StreetLamp', 'SM_Signal', 'SM_Ground')   # grass may grow under these
def turf():   # real blades on every lawn, except where a path, a building or a court lies on it
    lawns = np.array(INST.get('SM_Lawn', []), float).reshape(-1, 10); hard = []
    if not len(lawns): return []
    for n, L in INST.items():
        if n.startswith(THIN): continue
        V = np.concatenate([v for P in KIT[n][0].parts.values() for v, *_ in P]); A = np.array(L, float); x0, y0, x1, y1 = V[:, 0].min(), V[:, 1].min(), V[:, 0].max(), V[:, 1].max()
        C = np.stack([np.stack([A[:, 0] + np.cos(A[:, 3]) * a * A[:, 4] - np.sin(A[:, 3]) * b * A[:, 5], A[:, 1] + np.sin(A[:, 3]) * a * A[:, 4] + np.cos(A[:, 3]) * b * A[:, 5]], 1) for a in (x0, x1) for b in (y0, y1)], 1)
        hard.append(np.hstack([C.min(1), C.max(1)])[(A[:, 2] < 1.5) | (n == 'SM_Roof')])
    hard = np.concatenate(hard); hard = hard[(hard[:, 2] - hard[:, 0] < 90) & (hard[:, 3] - hard[:, 1] < 90)]; out = []; r = np.random.default_rng(4)
    for l in lawns:
        X, Y, w, d = l[0], l[1], l[4], l[5]; H_ = hard[(hard[:, 0] < X + w / 2) & (hard[:, 2] > X - w / 2) & (hard[:, 1] < Y + d / 2) & (hard[:, 3] > Y - d / 2)]
        free = lambda x, y, h: ~((H_[:, 0] < x[:, None] + h) & (H_[:, 2] > x[:, None] - h) & (H_[:, 1] < y[:, None] + h) & (H_[:, 3] > y[:, None] - h)).any(1) & (abs(x - X) + h <= w / 2 + .01) & (abs(y - Y) + h <= d / 2 + .01)
        x, y = [q.ravel() for q in np.meshgrid(np.arange(X - w / 2 + 1, X + w / 2 + 1, 2), np.arange(Y - d / 2 + 1, Y + d / 2 + 1, 2))]; ok = free(x, y, 1.)
        sx = (x[~ok][:, None] + [-.5, .5, -.5, .5]).ravel(); sy = (y[~ok][:, None] + [-.5, -.5, .5, .5]).ravel(); k = free(sx, sy, .5); sx, sy = sx[k], sy[k]
        for a, b, s in ((x[ok], y[ok], 1.), (sx, sy, .5)): out += [(p, q, l[2], r.integers(4) * math.pi / 2, s, s, 1., 1., 1., 1.) for p, q in zip(a, b)]
    return out
def save(folder):
    INST['SM_Turf'] = turf()
    if not INST['SM_Turf']: del INST['SM_Turf']
    os.makedirs(folder, exist_ok=True); f = open(f'{folder}/place{PLACE}.bin', 'wb'); f.write(struct.pack('<4si', b'CTL1', len(INST)))
    for n, L in sorted(INST.items()):
        a = np.array(L, '<f4'); a[:, :3] *= [100, -100, 100]; a[:, 3] = np.degrees(-a[:, 3]); b = n.encode(); f.write(struct.pack('<i', len(b)) + b + struct.pack('<ii', len(a), KIT[n][1]) + a.tobytes())
    f.close(); U = lambda x, y: [round(x * 100), round(-y * 100)]
    inside = {k: dict(kx=U(a, b)[0], ky=U(a, b)[1], kyaw=round(w), lx=U(c, d)[0], ly=U(c, d)[1]) for k, a, b, w, c, d in SHOPS}
    json.dump({'name': NAMES[PLACE], 'exits': [[*U(x, y), dx, -dy] for x, y, dx, dy in EXITS], 'goods': [[g, *U(x, y), *U(a, b)] for g, x, y, a, b in GOODS], 'walls': [[round(v * 100) for v in (a, -d, c, -b)] for a, b, c, d in WALLS], 'nx': NX, 'ny': NY, 'blockX': BX * 100, 'blockY': BY * 100, 'road': RW * 100, 'curb': CURB * 100, 'limitX': LX * 100, 'limitY': LY * 100, 'spots': [{'kind': k, 'x': U(x, y)[0], 'y': U(x, y)[1], 'name': n, **({'z': round(z[0] * 100)} if z else {}), **inside.get(i, {})} for i, (k, x, y, n, *z) in enumerate(SPOTS)], 'lamps': [[*U(x, y), round(z * 100)] for x, y, z in LAMPS]}, open(f'{folder}/place{PLACE}.json', 'w'))
