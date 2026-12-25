"""Checks all eight places: room to stand at every spot, clear pavement corners, road under every lane, and a route between spots. python check.py"""
import math, sys
import numpy as np
import kit, places, layout
from kit import KIT, BX, BY, RW, CURB
OPT = [a for a in sys.argv[1:] if not a.isdigit()]   # -m gym draws the ground round that spot
PX, PY = BX + RW, BY + RW; C = .5   # grid cell, metres
TRI = {}
def tris(n):
    if n not in TRI:
        out = []
        for L in KIT[n][0].parts.values():
            for v, _, _, t in L: out.append(v[t])
        A = np.concatenate(out)
        if len(A) > 4000 and not n.startswith('SM_Road'):   # scans: small cells do instead of every triangle
            big = np.abs(A - A.mean(1, keepdims=True)).max((1, 2)) > .15; c = A[~big].reshape(-1, 3); c = np.unique(np.round(c / .15), axis=0) * .15; A = np.concatenate([A[big], np.repeat(c[:, None], 3, 1)])
        TRI[n] = A
    return TRI[n]
SERV = {0: 'shark bank stash courts', 1: 'pub bags', 2: 'track kitchen shop', 3: 'office doctor shop', 4: 'burgers casino', 5: 'gym guns', 6: 'college doctor shop', 7: 'homes alley lab'}
bad = 0
def fail(*a):
    global bad; bad += 1; print('  !', *a)
for p in ([int(a) for a in sys.argv[1:] if a.isdigit()] or range(8)):
    layout.build(p); LX, LY = layout.LX + 90, layout.LY + 40; W, H = int(2 * LX / C), int(2 * LY / C); wall = np.zeros((W, H), bool); road = np.zeros((W, H), bool); ground = np.zeros((W, H), bool)
    def mark(g, P):   # many triangles (n,3,3): fill what they cover seen from above
        if not len(P): return
        a, b, c = P[:, 0, :2], P[:, 1, :2], P[:, 2, :2]; size = np.maximum(np.abs(b - a).max(1), np.maximum(np.abs(c - a).max(1), np.abs(c - b).max(1)))
        for lo, hi in ((0, .5), (.5, 1.5), (1.5, 4), (4, 12), (12, 40), (40, 1e9)):
            k = (size >= lo) & (size < hi)
            if not k.any(): continue
            A, B, D = a[k], b[k], c[k]
            if hi > 40:
                for q in range(len(A)):
                    x0, x1 = np.clip([min(A[q, 0], B[q, 0], D[q, 0]), max(A[q, 0], B[q, 0], D[q, 0])], -LX, LX); y0, y1 = np.clip([min(A[q, 1], B[q, 1], D[q, 1]), max(A[q, 1], B[q, 1], D[q, 1])], -LY, LY)
                    X, Y = np.meshgrid(np.arange(x0, x1, C / 2), np.arange(y0, y1, C / 2), indexing='ij'); e = lambda u, v: (v[0] - u[0]) * (Y - u[1]) - (v[1] - u[1]) * (X - u[0]); s = np.stack([e(A[q], B[q]), e(B[q], D[q]), e(D[q], A[q])]); m = (s >= 0).all(0) | (s <= 0).all(0); put(g, X[m], Y[m])
                continue
            n = max(2, int(math.ceil(hi / (C * .8)))); u, v = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 1, n + 1)); m = u + v <= 1.0001; u, v = u[m], v[m]
            for s in range(0, len(A), 20000): Q = A[s:s + 20000, None] + (B - A)[s:s + 20000, None] * u[None, :, None] + (D - A)[s:s + 20000, None] * v[None, :, None]; put(g, Q[..., 0].ravel(), Q[..., 1].ravel())
    def put(g, x, y): i, j = ((x + LX) / C).astype(int), ((y + LY) / C).astype(int); k = (i >= 0) & (j >= 0) & (i < W) & (j < H); g[i[k], j[k]] = True
    for n, L in layout.INST.items():
        if n not in KIT: continue
        T = tris(n); solid = KIT[n][1]; R = np.abs(T).max((0, 1)); a = np.array(L, float)
        keep = (np.abs(a[:, 0]) - np.hypot(R[0] * a[:, 4], R[1] * a[:, 5]) < LX) & (np.abs(a[:, 1]) - np.hypot(R[0] * a[:, 4], R[1] * a[:, 5]) < LY)
        for x, y, z, yaw, sx, sy, sz, *_ in a[keep]:
            zz = T[..., 2] * sz + z; top, low = zz.max(1), zz.min(1); body = (low < CURB + 1.7) & (top > CURB + .45); flat = (top <= .3) & (low > -.3)
            for g, k in ((wall, body & bool(solid)), (road, flat & (n.startswith('SM_Road') or n.startswith('SM_Cross') or n in ('SM_Tar', 'SM_Junction'))), (ground, flat & bool(solid))):
                if not k.any(): continue
                P = T[k]; X, Y = P[..., 0] * sx, P[..., 1] * sy; c, s = math.cos(yaw), math.sin(yaw); mark(g, np.stack([X * c - Y * s + x, X * s + Y * c + y], -1))
    for a, b, c, d in layout.WALLS: wall[max(0, int((a + LX) / C)):max(0, int((c + LX) / C)), max(0, int((b + LY) / C)):max(0, int((d + LY) / C))] = True
    cell = lambda x, y: (int((x + LX) / C), int((y + LY) / C))
    def blocked(x, y, r): i, j = cell(x, y); k = max(0, int(r / C)); return wall[max(0, i - k):i + k + 1, max(0, j - k):j + k + 1].mean()
    print(p, layout.NAMES[p], 'cells blocked %.0f%%' % (wall.mean() * 100))
    have = {s[0] for s in layout.SPOTS}
    for k in SERV[p].split() + ['metro', 'start', 'dealer', 'crew']:
        if k not in have: fail('no place for', k)
    from scipy.ndimage import binary_dilation, label
    lab, _ = label(~binary_dilation(wall, iterations=1)); i, j = cell(*next(s for s in layout.SPOTS if s[0] == 'start')[1:3]); home = lab[i, j]
    if not home: fail('start is inside something')
    for k, x, y, name, *z in layout.SPOTS:
        if z: continue
        i, j = cell(x, y)
        if blocked(x, y, .5) > 0: fail(k, name, 'at %.0f %.0f has something standing on it' % (x, y))
        elif home not in lab[i - 2:i + 3, j - 2:j + 3]: fail(k, name, 'cannot be reached on foot')
    if '-m' in OPT: show = lambda x, y, r: print('\n'.join(''.join('#' if wall[a, b] else '.' if lab[a, b] == home else 'o' for a in range(cell(x - r, 0)[0], cell(x + r, 0)[0])) for b in range(cell(0, y + r)[1], cell(0, y - r)[1], -1))); [show(s[1], s[2], 16) for s in layout.SPOTS if s[0] == OPT[1]]
    n = m = 0
    for I in range(6):
        for J in range(6):
            x, y = (I - 2.5) * PX, (J - 2.5) * PY
            for dx, dy, len_ in ((1, 0, PX), (0, 1, PY)):
                if I + dx > 5 or J + dy > 5: continue
                for t in np.linspace(.15, .85, 8):
                    for o in (-5, -1.7, 1.7, 5):
                        X, Y = x + dx * len_ * t + dy * o, y + dy * len_ * t + dx * o; n += 1
                        if not ground[cell(X, Y)] or blocked(X, Y, .8): m += 1; at = (round(X), round(Y), bool(ground[cell(X, Y)]))
    if m: fail(m, 'of', n, 'lane points blocked or without road, such as', at)
    n = 0
    for I in range(1, 6):
        for J in range(1, 6):
            for a in (-1, 1):
                for b in (-1, 1):
                    X, Y = (I - 3) * PX + a * (BX / 2 - 2.4), (J - 3) * PY + b * (BY / 2 - 2.4)
                    if blocked(X, Y, .4): n += 1; at = (round(X), round(Y))
    if n: fail(n, 'pavement corners blocked, such as', at)
print('all fine' if not bad else '%d problems' % bad)
