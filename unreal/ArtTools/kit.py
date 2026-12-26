"""Every model in Downtown, built in code. KIT maps a mesh name to (Mesh, collision): 0 none, 1 box, 2 exact, 3 a thin post."""
import math
import numpy as np
from meshlib import Mesh
rng = np.random.default_rng(3)
KIT = {}
def put(name, m, col=2): KIT[name] = (m, col); return m

# ---------------------------------------------------------------- facades
# Each style has a bay width W, floor height H, a street level bay, a typical bay, a top bay and a corner post.
STYLE = {}
def pane(m, x0, x1, z0, z1, y, frame='DarkMetal', rows=2, cols=1, f=.05, glass='Window', of=None):
    """A glazed opening with real frames. Each pane's glass UV covers one room picture (0..1)."""
    m.quad(glass, (x0, y + .05, z0), (x1, y + .05, z0), (x1, y + .05, z1), (x0, y + .05, z1), uv=[[0, 1], [1, 1], [1, 0], [0, 0]] if not of else [[2 + (x - of[0]) / (of[1] - of[0]), (of[3] - z) / (of[3] - of[2])] for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))])   # of: the part of a wider window that a door shows
    for a, b in ((x0, x0 + f), (x1 - f, x1)): m.box(frame, a, b, y, y + .06, z0, z1, 'zZY')
    for a, b in ((z0, z0 + f), (z1 - f, z1)): m.box(frame, x0, x1, y, y + .06, a, b, 'xXY')
    for i in range(1, cols): x = x0 + (x1 - x0) * i / cols; m.box(frame, x - f / 2, x + f / 2, y + .005, y + .06, z0, z1, 'zZY')
    for i in range(1, rows): z = z0 + (z1 - z0) * i / rows; m.box(frame, x0, x1, y + .005, y + .06, z - f / 2, z + f / 2, 'xXY')
def hole(m, mat, W, H, x0, x1, z0, z1, depth, sill=None):
    """Wall W x H with an opening, and the four reveals going back to the glass."""
    for a, b, c, d in ((0, W, 0, z0), (0, W, z1, H), (0, x0, z0, z1), (x1, W, z0, z1)):
        if b - a > 1e-4 and d - c > 1e-4: m.quad(mat, (a, 0, c), (b, 0, c), (b, 0, d), (a, 0, d))
    m.quad(mat, (x0, 0, z0), (x0, depth, z0), (x0, depth, z1), (x0, 0, z1)); m.quad(mat, (x1, depth, z0), (x1, 0, z0), (x1, 0, z1), (x1, depth, z1))
    m.quad(sill or mat, (x0, 0, z0), (x1, 0, z0), (x1, depth, z0), (x0, depth, z0)); m.quad(mat, (x0, depth, z1), (x1, depth, z1), (x1, 0, z1), (x0, 0, z1))
def cornice(m, mat, W, z, steps):
    for a, b, d in steps: m.box(mat, 0, W, -d, 0, z + a, z + b, 'xXY')

def style(name, W, H, G, ground, mid, top, post, wall): 
    STYLE[name] = dict(W=W, H=H, G=G, wall=wall)
    for k, m in (('G', ground), ('M', mid), ('T', top), ('P', post)): put(f'SM_{name}_{k}', m, 2 if k in 'GP' else 0)

def shop(W, G, wall, door=False):
    m = Mesh(); z = G - 1.25
    if door:   # the bay with the way in: a set-back door with a step, a pull and a light over it
        a, b = W / 2 - .62, W / 2 + .62; hole(m, wall, W, G, a, b, .1, z, .75, 'Concrete'); pane(m, a, b, .12, 2.35, .62, rows=1, cols=1, f=.1, glass='Shop', of=(.22, W - .22, .1, z)); pane(m, a, b, 2.4, z, .62, rows=1, cols=1, glass='Shop', of=(.22, W - .22, .1, z)); m.box('DarkMetal', a, b, .58, .7, 2.33, 2.42); m.box('Metal', b - .2, b - .16, .5, .56, .85, 1.5); m.box('Metal', a + .1, b - .1, .6, .62, .14, .36); m.box('Black', a + .08, b - .08, .1, .6, .1, .115)
        for u in (a - .42, b + .42): m.box(wall, u - .2, u + .2, -.05, 0, .3, z, 'Y'); m.box('DarkMetal', u - .05, u + .05, -.2, -.05, 2.3, 2.62); m.box('LampGlow', u - .035, u + .035, -.18, -.08, 2.26, 2.3)
    else:
        hole(m, wall, W, G, .22, W - .22, .45, z, .35, 'Concrete'); pane(m, .22, W - .22, .45, z, .3, rows=1, cols=2, glass='Shop'); m.box('DarkMetal', .22, W - .22, .27, .3, z - .62, z - .56); m.box('Concrete', .16, W - .16, -.08, .02, .38, .47, 'Y')
        for i in range(2): x0 = .3 + i * (W - .44) / 2; m.box(wall, x0 + .08, x0 + (W - .6) / 2 - .08, -.03, 0, .1, .34, 'Y')
    m.box('Sign', .12, W - .12, -.14, 0, G - 1.1, G - .45, 'Y'); m.quad('ShopName', (.16, -.146, G - 1.08), (W - .16, -.146, G - 1.08), (W - .16, -.146, G - .47), (.16, -.146, G - .47), uv=[[0, 1], [1, 1], [1, 0], [0, 0]])
    for x in (W * .25, W * .75): m.tube('DarkMetal', [(x, -.02, G - .36), (x, -.3, G - .26), (x, -.46, G - .36)], .018, 6); m.tube('DarkMetal', [(x, -.46, G - .34), (x, -.46, G - .46)], [.03, .1], 10); m.cyl('LampGlow', x, -.46, G - .465, G - .455, .07, seg=10)
    m.box(wall, 0, W, -.1, 0, G - .28, G - .02, 'xXY'); m.box('Concrete', 0, W, -.06, 0, 0, .3, 'xXY')
    return m
def doorway(name): s = STYLE[name]; put(f'SM_{name}_D', shop(s['W'], s['G'], s['wall'], True), 2)
# Brick warehouse and hotel blocks
W, H, G = 3.2, 3.6, 5.2; m = Mesh(); hole(m, 'Brick', W, H, .75, 2.45, .85, 2.95, .28, 'Limestone'); pane(m, .75, 2.45, .85, 2.95, .2, rows=2, cols=2)
m.box('Limestone', .62, 2.58, -.1, .02, .7, .85, 'Y'); m.box('Limestone', .62, 2.58, -.05, 0, 2.95, 3.25, 'Y'); m.box('Limestone', 0, W, -.04, 0, 0, .14, 'xXY')
mid = m; t = Mesh().add(mid); cornice(t, 'Limestone', W, H, [(-.3, -.1, .12), (-.1, .15, .3), (.15, .4, .55), (.4, .55, .62)]); t.box('Brick', 0, W, 0, .3, H, H + 1.05, 'xXz'); t.box('Limestone', 0, W, -.04, .34, H + 1.05, H + 1.17, 'xXz')
for x in np.arange(.2, W, .4): t.box('Limestone', x - .08, x + .08, -.45, 0, H - .16, H + .15, 'YZ')
p = Mesh().box('Brick', -.35, .35, -.06, .64, 0, H, 'zZ'); [p.box('Limestone', -.38, .38, -.09, .67, z, z + .12) for z in (.4, 1.4, 2.4, 3.3)]
style('Brick', W, H, G, shop(W, G, 'Brick'), mid, t, p, 'Brick')
doorway('Brick')
# 1920s limestone, tall piers with set-back spandrels
W, H, G = 3.0, 3.8, 6.4; m = Mesh(); hole(m, 'Limestone', W, H, .5, 2.5, 0, H, .42); m.box('Limestone', .5, 2.5, .22, .42, 0, 1.05, 'xXYz'); m.box('DarkMetal', .85, 2.15, .16, .22, .18, .88, 'Y'); m.box('DarkMetal', 1.42, 1.58, .13, .22, .1, .95, 'Y')
pane(m, .5, 2.5, 1.05, H, .32, rows=2, cols=3); m.box('Limestone', .16, .34, -.09, 0, 0, H, 'zZY'); m.box('Limestone', 2.66, 2.84, -.09, 0, 0, H, 'zZY')
mid = m; t = Mesh().add(mid); cornice(t, 'Limestone', W, H, [(-.25, .1, .12), (.1, .5, .2), (.5, .68, .32)]); t.box('Limestone', 0, W, 0, .35, H, H + 1.4, 'xXz')
for x in (.25, 1.5, 2.75): t.box('Limestone', x - .22, x + .22, -.12, .2, H + .68, H + 2.1); t.box('Limestone', x - .12, x + .12, -.05, .13, H + 2.1, H + 2.7)
p = Mesh().box('Limestone', -.4, .4, -.12, .68, 0, H, 'zZ'); p.box('Limestone', -.22, .22, -.2, .5, 0, H, 'zZ')
style('Deco', W, H, G, shop(W, G, 'Limestone'), mid, t, p, 'Limestone'); doorway('Deco')
# Glass tower: full-height curtain wall with fins
W, H, G = 3.0, 4.0, 7.0; m = Mesh(); pane(m, 0, W, .75, H, .06, 'Alloy', 1, 2, .06, 'Glass'); m.box('Alloy', 0, W, 0, .1, 0, .75, 'xXYzZ'); m.box('Alloy', -.04, .04, -.22, .06, 0, H, 'zZY'); m.box('Alloy', 0, W, -.07, 0, .7, .8, 'xXY')
mid = m; g = Mesh(); pane(g, 0, W, .15, G - 1.2, .3, 'DarkMetal', 1, 2, .07, 'Lobby'); g.box('Alloy', 0, W, -.5, .4, G - 1.2, G, 'xXY'); g.box('Concrete', 0, W, 0, .4, 0, .15, 'xXY'); g.box('Limestone', -.3, .3, -.45, .3, 0, G - 1.2, 'zZ')
t = Mesh().add(mid); t.add(mid, (0, 0, H)); t.box('Alloy', -.04, W, -.22, .3, 2 * H, 2 * H + .5, 'xX')
style('Glass', W, H, G, g, mid, t, Mesh().box('Alloy', -.16, .16, -.16, .3, 0, H, 'zZ'), 'Alloy')
# 1970s concrete with ribbon windows
W, H, G = 4.0, 3.7, 5.6; m = Mesh(); m.box('Concrete', 0, W, -.12, .4, 0, 1.25, 'xXYz'); m.box('Concrete', 0, W, 0, .4, 3.35, H, 'xXYZ'); pane(m, 0, W, 1.25, 3.35, .32, rows=1, cols=3); m.box('Concrete', -.18, .18, -.3, .4, 0, H, 'zZY')
mid = m; g = shop(W, G, 'Concrete'); g.box('Concrete', -.18, .18, -.3, 0, 0, G, 'zZY'); t = Mesh().add(mid); t.box('Concrete', 0, W, -.2, .4, H, H + 1.3, 'xXz'); t.box('Concrete', -.18, .18, -.3, 0, H, H + 1.3, 'zY')
style('Slab', W, H, G, g, mid, t, Mesh().box('Concrete', -.45, .45, -.3, .6, 0, H, 'zZ'), 'Concrete'); doorway('Slab')
# Stucco apartments with balconies
W, H, G = 3.6, 3.2, 4.4; m = Mesh(); hole(m, 'Stucco', W, H, .6, 3.0, .1, 2.5, .25); pane(m, .6, 3.0, .1, 2.5, .18, rows=1, cols=2)
m.box('Stucco', .3, 3.3, -1.25, 0, -.12, .06, 'Y'); [m.box('DarkMetal', x - .012, x + .012, -1.22, -1.196, .06, 1.05, 'zZ') for x in np.arange(.34, 3.3, .13)]; [m.box('DarkMetal', x - .012, x + .012, y - .012, y + .012, .06, 1.05, 'zZ') for x in (.33, 3.27) for y in np.arange(-1.1, 0, .13)]
m.box('DarkMetal', .3, 3.3, -1.24, -1.18, 1.05, 1.11); m.box('DarkMetal', .3, .36, -1.2, 0, 1.05, 1.11); m.box('DarkMetal', 3.24, 3.3, -1.2, 0, 1.05, 1.11)
[m.box('Stucco', a, b, -.06, 0, c, d, 'Y') for a, b, c, d in ((.46, .6, .1, 2.66), (3.0, 3.14, .1, 2.66), (.46, 3.14, 2.5, 2.66))]; m.box('Stucco', 0, W, -.035, 0, H - .16, H - .02, 'xXY')
mid = m; t = Mesh().add(mid); t.box('Stucco', 0, W, -.12, .3, H, H + .5, 'xXz')
for x in np.arange(.12, W, .24): t.tube('Clay', [(x, -.72, H + .3), (x, .32, H + .86)], [.125, .115], 10, False)   # clay tiles along the eaves
t.quad('Clay', (0, -.7, H + .28), (W, -.7, H + .28), (W, .34, H + .84), (0, .34, H + .84)); t.quad('Wood', (0, .34, H + .8), (W, .34, H + .8), (W, -.7, H + .24), (0, -.7, H + .24)); [t.box('Wood', x - .05, x + .05, -.62, 0, H + .1, H + .24) for x in np.arange(.3, W, .6)]
style('Stucco', W, H, G, shop(W, G, 'Stucco'), mid, t, Mesh().box('Stucco', -.3, .3, -.05, .55, 0, H, 'zZ'), 'Stucco'); doorway('Stucco')
# things bolted to the fronts: one floor of fire escape, a drain pipe, a window air conditioner, a bracket flag of cloth
m = Mesh(); X0, X1, Y0 = .1, 3.1, -1.15; [m.box('DarkMetal', x, x + .05, Y0, -.02, .02, .05) for x in np.arange(X0, X1 - .9, .11)]; [m.box('DarkMetal', a, b, c, d, 0, .07) for a, b, c, d in ((X0, X1, Y0, Y0 + .05), (X0, X1, -.07, -.02), (X0, X0 + .05, Y0, 0), (X1 - .05, X1, Y0, 0), (X1 - .95, X1 - .9, Y0, 0))]
[m.box('DarkMetal', x, x + .022, Y0, Y0 + .022, .07, 1.05) for x in np.arange(X0, X1, .125)]; [m.box('DarkMetal', a, a + .022, y, y + .022, .07, 1.05) for a in (X0, X1 - .022) for y in np.arange(Y0, 0, .125)]
for z in (.55, 1.05): m.box('DarkMetal', X0, X1, Y0 - .01, Y0 + .03, z, z + .04); [m.box('DarkMetal', a, a + .04, Y0, 0, z, z + .04) for a in (X0, X1 - .04)]
for y in (-1.0, -.45): m.tube('DarkMetal', [(X0 + .35, y, .05), (X1 - .15, y, 3.62)], .028, 6); m.tube('DarkMetal', [(X0 + .35, y, .95), (X1 - .15, y, 4.5)], .016, 6)
[m.box('DarkMetal', X0 + .35 + 2.5 * k - .1, X0 + .35 + 2.5 * k + .1, -1.0, -.45, .05 + 3.57 * k - .015, .05 + 3.57 * k + .01) for k in np.linspace(.06, .96, 15)]
[m.tube('DarkMetal', [(x, Y0 + .1, .02), (x, -.02, -.75)], .022, 6) for x in (X0 + .1, X1 - .1)]; put('SM_FireEscape', m, 0)
m = Mesh(); m.cyl('Metal', 0, -.09, 0, 1, .055, seg=12, cap=False); put('SM_Pipe', m, 0)
m = Mesh(); m.box('Metal', -.3, .3, -.42, .2, 0, .42); [m.box('DarkMetal', -.26, .26, -.43, -.42, z, z + .014) for z in np.arange(.05, .38, .035)]; [m.box('DarkMetal', s * .31 - .005, s * .31 + .005, -.36, -.08, z, z + .014) for s in (-1, 1) for z in np.arange(.08, .36, .05)]; m.box('Wood', -.32, .32, -.05, 0, -.04, 0); put('SM_WindowAC', m, 0)
put('SM_Roof', Mesh().quad('Roof', (0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)), 2)            # stretched to fit
put('SM_Awning', (lambda m: [m.quad('Fabric', (0, -1.3, 0), (3, -1.3, 0), (3, 0, .75), (0, 0, .75)), m.quad('Fabric', (3, 0, .74), (3, -1.3, -.01), (0, -1.3, -.01), (0, 0, .74)), m.quad('Fabric', (0, -1.3, -.28), (3, -1.3, -.28), (3, -1.3, 0), (0, -1.3, 0)), m.quad('Fabric', (3, -1.29, -.28), (0, -1.29, -.28), (0, -1.29, 0), (3, -1.29, 0))] and m)(Mesh()), 0)

# ---------------------------------------------------------------- roof clutter and crowns
m = Mesh().box('Metal', -1.3, 1.3, -.9, .9, .25, 1.7); [m.box('DarkMetal', -1.2, 1.2, -.94, -.9, z, z + .05) for z in np.arange(.45, 1.6, .12)]; m.cyl('DarkMetal', -.6, 0, 1.7, 1.85, .45, seg=20); m.cyl('DarkMetal', .6, 0, 1.7, 1.85, .45, seg=20); [m.box('Concrete', x - .1, x + .1, -1, 1, 0, .25) for x in (-1, 1)]; put('SM_AC', m, 1)
m = Mesh(); [m.cyl('DarkMetal', x, y, 0, 3, .09, seg=8) for x in (-1.2, 1.2) for y in (-1.2, 1.2)]; m.cyl('Wood', 0, 0, 3, 6.4, 1.75, 1.7, 28); m.cyl('DarkMetal', 0, 0, 6.4, 7.6, 1.85, .05, 28); [m.cyl('DarkMetal', 0, 0, z, z + .06, 1.79, seg=28) for z in (3.3, 4, 4.7, 5.4, 6.1)]; put('SM_WaterTank', m, 1)
m = Mesh().box('Stucco', -2.2, 2.2, -1.8, 1.8, 0, 3.1); m.box('Stucco', -2.35, 2.35, -1.95, 1.95, 3.1, 3.3); m.box('DarkMetal', -.5, .5, -1.85, -1.8, 0, 2.2); put('SM_RoofHut', m, 1)
m = Mesh(); m.cyl('Metal', 0, 0, 0, 12, .3, .16, 12); m.cyl('Metal', 0, 0, 12, 26, .14, .04, 10); m.cyl('Beacon', 0, 0, 26, 26.4, .2, seg=10); put('SM_Mast', m, 0)
m = Mesh(); m.quad('Billboard', (-6, -.2, 2.2), (6, -.2, 2.2), (6, -.2, 6.6), (-6, -.2, 6.6), uv=[[0, 1], [1, 1], [1, 0], [0, 0]]); m.box('DarkMetal', -6.15, 6.15, -.15, .1, 2.05, 6.75); [m.box('DarkMetal', x - .1, x + .1, -.05, .15, 0, 2.2) for x in (-5, -1.7, 1.7, 5)]; [m.box('LampGlow', x - .3, x + .3, -1.1, -.9, 1.8, 1.9) for x in (-3.5, 0, 3.5)]; put('SM_Billboard', m, 1)
m = Mesh(); w = 9.; z = 0  # stepped pyramid crown for the civic tower, 18 m square
for k in range(9): s = w * (1 - k / 9.5); m.box('Limestone', -s, s, -s, s, z, z + 1.35, 'z'); z += 1.35
m.cyl('Limestone', 0, 0, z, z + 3, .7, .5, 12); m.cyl('Beacon', 0, 0, z + 3, z + 4, .45, .1, 12); put('SM_CivicCrown', m, 1)
m = Mesh(); a = np.linspace(0, 2 * math.pi, 9)[:-1] + math.pi / 8  # lit crown ring
for i in range(8): b = a[i]; c = a[(i + 1) % 8]; P = lambda t, r, z: (r * math.cos(t), r * math.sin(t), z); m.quad('Crown', P(b, 1, 0), P(c, 1, 0), P(c, 1.04, .5), P(b, 1.04, .5)); m.quad('Metal', P(c, .9, 0), P(b, .9, 0), P(b, .94, .5), P(c, .94, .5)); m.quad('Metal', P(b, 1.04, .5), P(c, 1.04, .5), P(c, .94, .5), P(b, .94, .5))
put('SM_CrownRing', m, 0)

# ---------------------------------------------------------------- ground. Block 84 x 64, road 18
BX, BY, RW, CURB = 84., 64., 18., .16
m = Mesh(); r = 4.; pts = []
for cx, cy, s in ((BX / 2 - r, -BY / 2 + r, -90), (BX / 2 - r, BY / 2 - r, 0), (-BX / 2 + r, BY / 2 - r, 90), (-BX / 2 + r, -BY / 2 + r, 180)):
    for k in range(9): t = math.radians(s + k * 11.25); pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
inn = [(x - .28 * np.sign(x) * (abs(x) > BX / 2 - r - .01), y - .28 * np.sign(y) * (abs(y) > BY / 2 - r - .01)) for x, y in pts]
m.poly('Pavement', [(x, y, CURB) for x, y in inn])
for i in range(len(pts)):
    a, b, c, d = pts[i], pts[(i + 1) % len(pts)], inn[(i + 1) % len(pts)], inn[i]
    m.quad('Concrete', (*a, -.05), (*b, -.05), (*b, CURB), (*a, CURB)); m.quad('Concrete', (*a, CURB), (*b, CURB), (*c, CURB), (*d, CURB))
put('SM_Block', m)
def road(L):   # runs along X, centred, with parking lines, dashes and a double yellow
    m = Mesh(); m.quad('Asphalt', (-L / 2, -RW / 2, 0), (L / 2, -RW / 2, 0), (L / 2, RW / 2, 0), (-L / 2, RW / 2, 0)); z = .006
    q = lambda mat, x0, x1, y0, y1: m.quad(mat, (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))
    for y in (-.16, .06): q('YellowPaint', -L / 2 + 1, L / 2 - 1, y, y + .1)
    for s in (-1, 1):
        for x in np.arange(-L / 2 + 3, L / 2 - 3, 6): q('Paint', x, x + 2.4, s * 3.4 - .05, s * 3.4 + .05)
        for x in np.arange(-L / 2 + 12, L / 2 - 11, 6): y = s * 7.9; q('Paint', x - .05, x + .05, y - 1.1, y + 1.1)
        q('Paint', *((-L / 2 + .6, -L / 2 + 1) if s > 0 else (L / 2 - 1, L / 2 - .6)), *((.3, 8.6) if s > 0 else (-8.6, -.3)))
    return m
put('SM_RoadX', road(BX)); put('SM_RoadY', road(BY))
m = Mesh(); m.quad('Asphalt', (-RW / 2, -RW / 2, 0), (RW / 2, -RW / 2, 0), (RW / 2, RW / 2, 0), (-RW / 2, RW / 2, 0))
for a in range(4):
    c = Mesh(); [c.quad('Paint', (x, -RW / 2 - .1, .007), (x + .5, -RW / 2 - .1, .007), (x + .5, -RW / 2 + 2.9, .007), (x, -RW / 2 + 2.9, .007)) for x in np.arange(-RW / 2 + 3.4, RW / 2 - 3.4, 1.02)]; m.add(c, yaw=a * math.pi / 2)
put('SM_Cross', m)
m = Mesh(); m.quad('Grass', (-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)); put('SM_Lawn', m)
def turf(n=2300):   # two metres of lawn: single blades, mown to about seven centimetres
    r = np.random.default_rng(8); x, y = r.uniform(-1, 1, (2, n)); a = r.uniform(0, math.tau, n); h = r.uniform(.035, .085, n); w = r.uniform(.0035, .006, n); lean = r.uniform(.1, .7, n) * h; b = r.uniform(0, math.tau, n); u = r.random(n)
    s = np.stack([np.cos(a), np.sin(a), 0 * a], 1); t = np.stack([np.cos(b), np.sin(b), 0 * b], 1) * lean[:, None]; o = np.stack([x, y, 0 * x], 1); up = np.array([0, 0, 1.])
    v = np.stack([o - s * w[:, None], o + s * w[:, None], o + t * .35 + up * h[:, None] * .6 + s * w[:, None] * .75, o + t * .35 + up * h[:, None] * .6 - s * w[:, None] * .75, o + t + up * h[:, None]], 1)
    f = np.cross(s, up + t); f /= np.linalg.norm(f, axis=1, keepdims=True); nn = up * .85 + f * .5; nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    uv = np.stack([np.repeat(u[:, None], 5, 1), np.tile([0, 0, .6, .6, 1.], (n, 1))], 2); T = (np.arange(n)[:, None, None] * 5 + np.array([[0, 1, 2], [0, 2, 3], [3, 2, 4]])).reshape(-1, 3)
    return Mesh().raw('Blade', v.reshape(-1, 3), np.repeat(nn, 5, 0), uv.reshape(-1, 2), T)
put('SM_Turf', turf(), 0)
put('SM_Path', Mesh().quad('Limestone', (-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)))

# ---------------------------------------------------------------- street furniture
def lamp():   # the usual Los Angeles street light: an eight-sided cast concrete pole, a galvanised arm and a cobra head
    m = Mesh(); m.tube('PoleConcrete', [(0, 0, 0), (0, 0, .06), (0, 0, .09), (0, 0, .62), (0, 0, .70), (0, 0, 7.75), (0, 0, 7.8)], [.21, .21, .185, .165, .128, .078, .07], 8)
    m.box('Galvanised', -.055, .055, -.176, -.15, .24, .5); [m.cyl('Galvanised', x, y, .06, .1, .017, seg=6) for x in (-.15, .15) for y in (-.15, .15)]   # hand hole and bolts
    for z in (7.18, 7.62): m.cyl('Galvanised', 0, 0, z, z + .07, .097, seg=16); m.box('Galvanised', -.03, .03, -.14, -.08, z + .005, z + .065)
    m.cyl('Galvanised', 0, 0, 7.8, 7.86, .082, .03, 16); arm = [(0, -.12, 7.65)] + [(0, -.12 - 2.0 * t, 7.65 + .78 * math.sin(t * math.pi / 2)) for t in np.linspace(.08, 1, 12)]; m.tube('Galvanised', arm, np.linspace(.038, .03, 13), 12); m.tube('Galvanised', [(0, -.1, 7.22), (0, -.62, 7.98)], .014, 8)
    y = np.array([-2.0, -2.05, -2.2, -2.36, -2.56, -2.74, -2.84, -2.87]); w = np.array([.035, .055, .085, .135, .15, .135, .085, .02]); up = np.array([.03, .05, .065, .08, .078, .06, .03, .004]); dn = np.array([.03, .035, .04, .045, .045, .04, .025, .004]); a = np.linspace(0, math.tau, 25); z0 = 8.44
    P = np.array([[(w[i] * math.copysign(abs(math.cos(t)) ** .8, math.cos(t)), y[i], z0 + (up[i] if math.sin(t) > 0 else dn[i]) * math.copysign(abs(math.sin(t)) ** .8, math.sin(t))) for t in a] for i in range(8)]); du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); dv[:, 0] = dv[:, -1] = (P[:, 1] - P[:, -2]) / 2; n = np.cross(du, dv); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9; c = P.mean(1, keepdims=True); n *= np.sign((n * (P - c)).sum((1, 2)))[:, None, None] + 1e-9; n /= np.linalg.norm(n, axis=2, keepdims=True); f = []
    for i in range(7):
        for j in range(24): k = i * 25 + j; f += [[k, k + 25, k + 26], [k, k + 26, k + 1]]
    q = P.reshape(-1, 3); t = np.array(f); g = np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]); flip = (g * n.reshape(-1, 3)[t[:, 0]]).sum(1) < 0; t[flip] = t[flip][:, ::-1]; m.raw('Galvanised', q, n.reshape(-1, 3), q[:, :2], t)
    m.box('LampGlow', -.095, .095, -2.72, -2.4, z0 - .052, z0 - .04); m.cyl('Black', 0, -2.3, z0 + .075, z0 + .13, .035, seg=12); return m   # the lens, and the light sensor on top
put('SM_StreetLamp', lamp(), 3)
m = Mesh(); m.cyl('DarkMetal', 0, 0, 0, 5.6, .11, .09, 12); m.tube('DarkMetal', [(0, 0, 5.4), (0, -2, 5.75), (0, -6.4, 5.95)], [.07, .06, .045], 8)
for y in (-3.3, -6.3):
    m.box('DarkMetal', -.17, .17, y - .17, y + .17, 5.05, 6.15); 
    for k, c in enumerate(('SignalGreen', 'SignalAmber', 'SignalRed')): m.tube(c, [(.17, y, 5.24 + k * .35), (.19, y, 5.24 + k * .35)], [.125, .12], 14); m.box('DarkMetal', .17, .36, y - .15, y + .15, 5.38 + k * .35, 5.4 + k * .35)
m.box('DarkMetal', -.14, .14, -.3, -.1, 2.4, 3.1); m.quad('SignalWalk', (.145, -.29, 2.45), (.145, -.11, 2.45), (.145, -.11, 3.05), (.145, -.29, 3.05)); put('SM_Signal', m, 3)
m = Mesh(); [m.box('Wood', -.95, .95, y, y + .1, .43, .48) for y in (-.28, -.15, -.02, .11)]; [m.box('Wood', -.95, .95, .24 + k * .035, .275 + k * .035, .58 + k * .14, .68 + k * .14) for k in range(3)]
for x in (-.75, .75): m.box('DarkMetal', x - .03, x + .03, -.26, .24, .38, .43); m.box('DarkMetal', x - .03, x + .03, -.24, -.18, 0, .4); m.box('DarkMetal', x - .03, x + .03, .18, .24, 0, .4); m.tube('DarkMetal', [(x, .22, .4), (x, .36, 1.0)], .025, 8)
put('SM_Bench', m, 1)
m = Mesh(); m.cyl('DarkMetal', 0, 0, .05, .9, .27, .3, 20); [m.tube('Metal', [(.31 * math.cos(t), .31 * math.sin(t), .08), (.33 * math.cos(t), .33 * math.sin(t), .88)], .012, 5) for t in np.linspace(0, 6.28, 20)[:-1]]; m.cyl('DarkMetal', 0, 0, .9, .97, .35, .33, 20); put('SM_Bin', m, 1)
m = Mesh(); m.cyl('RedPaint', 0, 0, 0, .08, .2, seg=16); m.cyl('RedPaint', 0, 0, .08, .62, .12, seg=16); m.tube('RedPaint', [(0, 0, .62), (0, 0, .7), (0, 0, .76), (0, 0, .79)], [.15, .14, .08, .01], 16); m.tube('RedPaint', [(-.24, 0, .47), (.24, 0, .47)], .055, 12); m.tube('RedPaint', [(0, 0, .45), (0, -.23, .45)], .075, 12); put('SM_Hydrant', m, 1)
m = Mesh(); m.box('BluePaint', -.25, .25, -.22, .22, .12, 1.15); m.box('Window', -.2, .2, -.225, -.22, .55, 1.05, 'Y'); m.box('DarkMetal', -.05, .05, -.05, .05, 0, .12); put('SM_NewsBox', m, 1)
m = Mesh(); m.box('DarkMetal', -2, 2, .55, .61, .1, 2.5); m.quad('Window', (-1.9, .54, .5), (1.9, .54, .5), (1.9, .54, 2.4), (-1.9, .54, 2.4)); m.box('Metal', -2.2, 2.2, -.9, .75, 2.5, 2.62); [m.cyl('DarkMetal', x, -.7, 0, 2.5, .05, seg=10) for x in (-1.95, 1.95)]; m.box('Wood', -1.4, 1.4, .05, .45, .45, .52); [m.box('DarkMetal', x - .04, x + .04, .1, .4, 0, .45) for x in (-1.1, 1.1)]; m.quad('Billboard', (2.02, -.7, .4), (2.02, .5, .4), (2.02, .5, 2.2), (2.02, -.7, 2.2), uv=[[.5, 1], [.99, 1], [.99, 0], [.5, 0]]); m.quad('LampGlow', (-2, .5, 2.49), (2, .5, 2.49), (2, .2, 2.49), (-2, .2, 2.49)); put('SM_BusStop', m, 1)
m = Mesh()  # Metro entrance: canopy over stairs, with the pylon
m.box('Limestone', -2.3, -2, -4, 4, 0, 1.1); m.box('Limestone', 2, 2.3, -4, 4, 0, 1.1); m.box('Limestone', -2.3, 2.3, 3.7, 4, 0, 1.1)
for k in range(14): m.box('Concrete', -2, 2, -3.7 + k * .5, -3.2 + k * .5, .02, .03 + .001 * k)
m.quad('Black', (-2, -3, .06), (2, -3, .06), (2, 3.7, .06), (-2, 3.7, .06)); [m.cyl('Metal', x, y, 1.1, 3.5, .07, seg=12) for x in (-2.15, 2.15) for y in (-3.6, 0, 3.6)]
arc = [(2.6 * math.cos(t), 3.4 + .75 * math.sin(t)) for t in np.linspace(math.pi, 0, 13)]
for (a, z), (b, w) in zip(arc, arc[1:]): m.quad('Glass', (a, -4.3, z), (b, -4.3, w), (b, 4.2, w), (a, 4.2, z)); m.quad('Metal', (b, -4.3, w - .04), (a, -4.3, z - .04), (a, 4.2, z - .04), (b, 4.2, w - .04))
[m.tube('Metal', [(a, y, z - .02) for a, z in arc], .06, 8) for y in (-4.3, -1.5, 1.4, 4.2)]
m.box('Black', 3.1, 3.4, -4.3, -3.1, 0, 5.2); m.quad('MetroSign', (3.41, -4.2, 3.7), (3.41, -3.2, 3.7), (3.41, -3.2, 5.0), (3.41, -4.2, 5.0)); m.quad('MetroSign', (3.09, -3.2, 3.7), (3.09, -4.2, 3.7), (3.09, -4.2, 5.0), (3.09, -3.2, 5.0)); put('SM_Metro', m, 2)
m = Mesh(); m.box('Concrete', -1.5, 1.5, -.3, .3, 0, .25); m.quad('Concrete', (-1.5, -.3, .25), (1.5, -.3, .25), (1.5, -.12, .9), (-1.5, -.12, .9)); m.quad('Concrete', (1.5, .3, .25), (-1.5, .3, .25), (-1.5, .12, .9), (1.5, .12, .9)); m.quad('Concrete', (-1.5, -.12, .9), (1.5, -.12, .9), (1.5, .12, .9), (-1.5, .12, .9)); [m.poly('Concrete', [(s * 1.5, a * s, b) for a, b in ((-.3, .25), (.3, .25), (.12, .9), (-.12, .9))]) for s in (1, -1)]; put('SM_Barrier', m, 1)
m = Mesh(); m.cyl('Limestone', 0, 0, 0, .55, 5.2, seg=48, cap=False); m.cyl('Limestone', 0, 0, .55, .62, 5.4, seg=48); m.cyl('Water', 0, 0, .5, .64, 4.8, seg=48); m.cyl('Limestone', 0, 0, .5, 1.7, .5, .35, 20); m.tube('Limestone', [(0, 0, 1.6), (0, 0, 1.8), (0, 0, 2.05), (0, 0, 2.15)], [.4, 1.2, 1.6, 1.65], 32); m.cyl('Water', 0, 0, 2.1, 2.17, 1.5, seg=32); put('SM_Fountain', m, 1)

# ---------------------------------------------------------------- plants, every leaf is real geometry
def leaf(m, base, d, L, w, droop, mat='Leaf'):
    d = np.array(d, float); d /= np.linalg.norm(d); side = np.cross(d, [0, 0, 1.]); side /= np.linalg.norm(side) + 1e-9; b = np.array(base, float); v, uv = [], []
    for k, (t, ww) in enumerate(((0, .25), (.3, 1), (.65, .8), (1, .02))):
        c = b + d * L * t + np.array([0, 0, -droop * L * t * t]); v += [c - side * w * ww / 2, c + side * w * ww / 2]; uv += [[0, t * L], [w * ww, t * L]]
    n = np.cross(side, d); n = n if n[2] > 0 else -n; f = []
    for k in range(3): a = 2 * k; f += [[a, a + 1, a + 3], [a, a + 3, a + 2]]
    m.raw(mat, v, np.repeat(n[None], 8, 0), uv, f)
def palm(h, lean, kind):
    m = Mesh(); z = np.linspace(0, h, 12); x = lean * (z / h) ** 2; r = .2 - .07 * z / h + .16 * np.exp(-z / .35); m.tube('Bark', np.stack([x, 0 * x, z], 1), r, 14); top = np.array([lean, 0, h])
    if kind == 'fan':
        for i in range(46):
            t = i * 2.39996; el = math.asin(np.clip(1 - 2 * (i + .5) / 62, -1, 1)); s = np.array([math.cos(t) * math.cos(el), math.sin(t) * math.cos(el), math.sin(el)]); hub = top + s * rng.uniform(.75, 1.05); m.tube('Bark', [top, (top + hub) / 2 + [0, 0, .05], hub], [.022, .016, .012], 5, False)
            side = np.cross(s, [0, 0, 1.]); side /= np.linalg.norm(side) + 1e-9; up = np.cross(side, s)
            for a in np.linspace(-1.55, 1.55, 17): leaf(m, hub, s * math.cos(a) + side * math.sin(a) + up * .12, rng.uniform(.75, .95) * (1 - .18 * abs(a)), .075, .35)
        for i in range(70): t = rng.uniform(0, 6.28); k = rng.uniform(.3, 2.2); leaf(m, top + [.13 * math.cos(t), .13 * math.sin(t), -k], (math.cos(t) * .5, math.sin(t) * .5, -1), rng.uniform(.6, 1), .12, .1, 'DryLeaf')
    else:
        for i in range(40):
            t = i * 2.39996; el = 1.25 - 1.75 * (i / 40) ** .8; L = rng.uniform(3.1, 3.8); d = np.array([math.cos(t) * math.cos(el), math.sin(t) * math.cos(el), math.sin(el)]); s = np.linspace(0, 1, 9)[:, None]; pts = top + d * L * s + np.array([0, 0, -1.]) * (1.5 * s ** 2.2); m.tube('Bark', pts, np.linspace(.035, .006, 9), 5, False)
            for k in np.linspace(.08, .99, 34):
                c = top + d * L * k + np.array([0, 0, -1.5 * k ** 2.2]); tg = d * L + np.array([0, 0, -3.3 * k ** 1.2]); tg /= np.linalg.norm(tg); sd = np.cross(tg, [0, 0, 1.]); sd /= np.linalg.norm(sd) + 1e-9; ll = .62 * math.sin(math.pi * min(1, .18 + k * .8)) + .1
                for q in (-1, 1): leaf(m, c, sd * q + tg * .55 + np.array([0, 0, .12]), ll, .05, .55)
    return m
put('SM_PalmTall', palm(15, .9, 'fan'), 3); put('SM_PalmMid', palm(9.5, -.5, 'feather'), 3)
def tree(h, R, n):
    m = Mesh(); m.tube('Bark', [(0, 0, 0), (.04, 0, .3), (.08, .03, h * .55), (.02, 0, h * .8)], [.24, .17, .13, .09], 12)
    for i in range(9):
        t = i * 2.4; e = np.array([math.cos(t) * R * .62, math.sin(t) * R * .62, h + R * rng.uniform(-.2, .5)]); m.tube('Bark', [(.07, .02, h * rng.uniform(.5, .75)), e * [.5, .5, .85], e], [.07, .045, .015], 6, False)
    for i in range(n):
        u = rng.normal(size=3); u /= np.linalg.norm(u); rad = R * rng.uniform(.62, 1.) * (1 + .18 * math.sin(5 * u[0] + 3 * u[1]) + .12 * math.sin(7 * u[2])); c = np.array([0, 0, h + R * .15]) + u * rad * [1, 1, .72]; leaf(m, c, u + rng.normal(size=3) * .9, rng.uniform(.16, .26), .12, .3)
    return m
m = Mesh(); m.box('Concrete', -.6, .6, -.6, .6, 0, .55); [leaf(m, (rng.uniform(-.5, .5), rng.uniform(-.5, .5), .5), (rng.normal() * .6, rng.normal() * .6, 1), rng.uniform(.35, .7), .06, .5) for _ in range(420)]; put('SM_Planter', m, 1)
m = Mesh(); m.box('DarkMetal', -.02, .18, -.013, .013, .02, .055); m.box('Black', -.03, .02, -.012, .012, -.09, .03); m.box('DarkMetal', .02, .07, -.004, .004, -.02, .02); put('SM_Pistol', m, 0)   # points along +X
m = Mesh(); m.cyl('MarkerGlow', 0, 0, 0, .9, .75, .75, 40, False); put('SM_Marker', m, 0)
