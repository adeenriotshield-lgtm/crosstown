"""Makes every tiling surface texture: base colour (BC), normal (N, DirectX style) and occlusion/roughness/metal (ORM).
Run: python textures.py <output folder> [size]"""
import sys, os
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
OUT = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
Y, X = np.mgrid[0:N, 0:N] / N

def fbm(beta=1.8, lo=1, hi=1e9, sx=1, sy=1):
    """Tileable noise, mean 0.5, made in the frequency domain."""
    fx = np.fft.rfftfreq(N) * N * sx; fy = (np.fft.fftfreq(N) * N * sy)[:, None]
    f = np.hypot(fx, fy); f[0, 0] = 1
    a = np.where((f >= lo) & (f <= hi), f ** -beta, 0); a[0, 0] = 0
    n = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((N, N))) * a, s=(N, N))
    return np.clip(n / (n.std() * 6) + .5, 0, 1)
def cells(n):
    p = rng.random((n, 2)); t = cKDTree(p, boxsize=1.0)
    d, i = t.query(np.stack([X.ravel(), Y.ravel()], 1), k=2, workers=-1)
    r = n ** -.5
    return (d[:, 0] / r).reshape(N, N), ((d[:, 1] - d[:, 0]) / r).reshape(N, N), i[:, 0].reshape(N, N)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * (t[..., None] if np.ndim(a) == 3 or np.ndim(a) == 1 and np.ndim(t) == 2 else t)
C = lambda *c: np.array(c, float) / 255
def cracks(w, beta=1.5, lo=2): return 1 - smooth(0, w, np.abs(fbm(beta, lo) - .5))
def wrap(h, s): return gaussian_filter(h, s, mode='wrap')

def save(name, col, h, rough, depth, tile, metal=0., ao=None):
    """h is height 0..1, depth is metres for h=1, tile is the metres one repeat covers."""
    px = tile / N
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * depth / (2 * px); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * depth / (2 * px)
    n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    if ao is None: ao = np.clip(1 - (wrap(h, N / 170) - h) * 2.2, .35, 1)
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8'))
    im(col * np.clip(.72 + .28 * ao, 0, 1)[..., None]).save(f'{OUT}/T_{name}_BC.jpg', quality=88)
    im(n * .5 + .5).save(f'{OUT}/T_{name}_N.jpg', quality=90)
    im(np.stack([ao, np.broadcast_to(rough, h.shape), np.full_like(h, metal)], -1)).save(f'{OUT}/T_{name}_ORM.jpg', quality=86)
    print(name, flush=True)

grime, fine, blot = fbm(1.9, 1), fbm(.6, 60), fbm(2.4, 1, 40)

# Asphalt, 5 m
d, e, i = cells(90000); shade = rng.random(90000)[i]; stone = 1 - smooth(.15, .6, d)
ck = cracks(.006, 1.55, 2) * smooth(.5, .62, blot); tar = cracks(.012, 1.9, 1) * smooth(.52, .6, fbm(2.2, 1))
col = mix(C(38, 38, 40), C(92, 90, 88), stone * (.25 + .75 * shade)) * (.72 + .55 * grime)[..., None]
col = mix(col, C(17, 17, 18), np.maximum(ck, tar * .45)); oil = smooth(.63, .74, fbm(2.3, 2)); col = mix(col, col * .78, oil)
save('Asphalt', col, np.clip(.45 + .4 * stone * (.5 + shade * .5) - ck * .6 + tar * .1 + (grime - .5) * .4, 0, 1), np.clip(.9 - .16 * stone * shade - oil * .3 - tar * .3, .3, 1), .006, 5)

# Pavement, 3 m: four 1.5 m slabs
def grid(nx, ny, w, off=0):
    r = np.floor(Y * ny); u = (X * nx + (r % 2) * off) % nx
    fx = np.abs((u % 1) - .5); fy = np.abs((Y * ny) % 1 - .5)
    dist = np.minimum((.5 - fx) / nx, (.5 - fy) / ny)
    return smooth(w * .5, w, dist), (r * 131 + np.floor(u)).astype(int) % 4096
rnd = rng.random(4096)
g, idx = grid(2, 2, .0045); sand = fbm(.25, 150)
col = mix(C(122, 118, 111), C(176, 170, 160), .5 * grime + .3 * sand + .2 * rnd[idx]); col = mix(col, C(58, 55, 52), (1 - g) * .8)
spots = np.zeros((N, N))
for _ in range(46):
    x, y, r = rng.random(), rng.random(), rng.uniform(.004, .011); dx = np.abs(X - x); dy = np.abs(Y - y)
    spots = np.maximum(spots, 1 - smooth(r * .7, r, np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)) * (1 + .5 * (fine - .5))))
col = mix(col, C(48, 46, 45), spots * .7); ck = cracks(.004, 1.6, 2) * smooth(.55, .66, blot); col = mix(col, C(60, 56, 52), ck * .8); col = mix(col, col * .86, smooth(.55, .85, fbm(1.9, 2)))
save('Pavement', col, np.clip(.75 * g + .1 * sand + .1 * grime - ck * .3, 0, 1), np.clip(.84 + .1 * sand - spots * .3, 0, 1), .008, 3)

# Poured concrete with panel seams and rain streaks, 6 m
g, idx = grid(2, 4, .0016); streak = fbm(1.5, 2, sx=1, sy=9)
col = mix(C(138, 133, 125), C(186, 181, 172), .45 * grime + .3 * streak + .25 * rnd[idx]); col = mix(col, C(88, 84, 79), (1 - g) * .6)
d, e, i = cells(500); pit = (1 - smooth(.03, .08, d)) * (rng.random(500)[i] > .7); col = mix(col, C(82, 78, 74), pit * .7); col = mix(col, col * .87, smooth(.5, .85, streak))
save('Concrete', col, np.clip(.8 * g + .12 * fine + .08 * grime - pit * .5, 0, 1), .78 + .14 * fine, .009, 6)

# Brick, 2 m, 8 x 24 courses
g, idx = grid(8, 24, .0033, .5); a = rnd[idx]; b = rnd[(idx * 7 + 3) % 4096]
col = mix(mix(C(112, 60, 48), C(152, 92, 72), a), mix(C(84, 40, 34), C(196, 122, 92), b), smooth(.72, .95, b) * .8) * (.75 + .5 * fbm(.8, 20))[..., None]
col = mix(mix(C(142, 134, 122), C(178, 170, 156), fine), col, g); col = mix(col, col * .84, smooth(.5, .85, grime)); col = mix(col, C(205, 200, 192), smooth(.72, .85, fbm(1.7, 2)) * .3)
save('Brick', col, np.clip(g * (.72 + .2 * a) + .14 * fine, 0, 1), np.clip(.8 + .14 * fine, 0, 1), .012, 2)

# Limestone blocks, 4.8 m
g, idx = grid(4, 8, .0014, .5); vein = fbm(1.4, 3, sx=1, sy=3)
col = mix(C(196, 184, 162), C(232, 223, 205), .4 * vein + .35 * rnd[idx] + .25 * grime); col = mix(col, C(128, 118, 102), (1 - g) * .75); col = mix(col, col * .7, smooth(.5, .85, streak) * .4)
save('Limestone', col, np.clip(.82 * g + .1 * fine + .08 * vein, 0, 1), .7 + .16 * fine, .009, 4.8)

# Stucco, 3 m
d, e, i = cells(26000); bump = 1 - smooth(0, .8, d); ck = cracks(.003, 1.6, 2) * smooth(.58, .7, blot)
col = mix(C(196, 188, 176), C(232, 226, 214), .5 * grime + .3 * bump + .2 * streak); col = mix(col, col * .88, smooth(.5, .85, streak)); col = mix(col, C(120, 112, 102), ck * .7)
save('Stucco', col, np.clip(.4 * bump + .5 * fbm(1.2, 8) - ck * .3, 0, 1), .86 + .08 * fine, .006, 3)

# Painted metal, 2 m
sc = 1 - smooth(0, .002, np.abs(fbm(1.3, 4, sx=1, sy=6) - .5)); rust = smooth(.68, .8, fbm(1.7, 3))
col = mix(C(168, 170, 172), C(204, 205, 206), .6 * grime + .4 * fine); col = mix(col, C(120, 68, 38) * 1., rust * .12); col = mix(col, C(120, 121, 122), sc * .4)
save('Metal', col, np.clip(.6 + .1 * fine + .1 * grime - sc * .2 + rust * .1, 0, 1), np.clip(.34 + .2 * grime + rust * .4, 0, 1), .0012, 2, .85)

# Roof gravel, 3 m
d, e, i = cells(42000); a = rng.random(42000)[i]; b = 1 - smooth(.1, .75, d)
col = mix(C(70, 66, 62), mix(C(120, 113, 104), C(196, 188, 176), a), b) * (.75 + .45 * grime)[..., None]
save('Roof', col, b * (.6 + .4 * a), .9 + 0 * a, .014, 3)

# Grass, 3 m: many short blades drawn by smearing noise along random directions
bl = fbm(.35, 90, sx=1, sy=.35); b2 = fbm(.35, 90, sx=.35, sy=1); bm = np.where(blot > .5, bl, b2); bm = .6 * bm + .4 * np.maximum(bl, b2)
col = mix(C(34, 52, 18), C(118, 142, 58), smooth(.3, .75, bm)); col = mix(col, C(150, 138, 82), smooth(.5, .85, grime) * .35); save('Grass', col, bm, .88 + 0 * bm, .03, 3)

# Palm trunk, 1 m round, 2 m up
rings = np.abs(((Y * 14 + .35 * (fbm(1.6, 2) - .5)) % 1) - .5) * 2; fib = fbm(.9, 10, sx=1, sy=.12)
col = mix(C(78, 66, 54), C(158, 140, 118), .55 * fib + .45 * rings) * (.75 + .5 * grime)[..., None]
save('Bark', col, np.clip(.6 * rings + .4 * fib, 0, 1), .9 + 0 * fib, .018, 1.5)

# Palm and tree leaf, 1 m
rib = np.abs(((X * 22) % 1) - .5) * 2; col = mix(C(48, 74, 26), C(112, 138, 58), .5 * rib + .5 * fbm(1.2, 3, sx=1, sy=.2)); col = mix(col, C(168, 150, 84), smooth(.6, .9, grime) * .3)
save('Leaf', col, rib, .5 + .2 * fine, .002, 1)

# White paint on road, 2 m
wear = smooth(.42, .56, .55 * fbm(1.1, 6) + .45 * fine); col = mix(C(74, 73, 72), C(224, 221, 212), 1 - .75 * wear * smooth(.4, .6, grime))
save('Paint', col, .5 + .3 * fine, .62 + .25 * fine, .002, 2)
