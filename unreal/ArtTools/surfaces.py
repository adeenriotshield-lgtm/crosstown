"""The pavement, the sky pictures, the far mountains' ground and the far city's walls. python surfaces.py <textures folder> <folder with the Poly Haven originals: tex/, sky/> [names]
Poly Haven, CC0: granular_concrete, brushed_concrete, aerial_grass_rock, kloofendal_48d_partly_cloudy_puresky, kloppenheim_06_puresky, qwantani_dusk_2_puresky."""
import sys
import numpy as np
from PIL import Image, ImageFilter
OUT, SRC = sys.argv[1:3]; ONLY = sys.argv[3:]; rng = np.random.default_rng(8)
rgb = lambda f, n=None: np.asarray((lambda i: i if n is None else i.resize((n, n), Image.LANCZOS))(Image.open(f).convert('RGB')), np.float32) / 255
def save(a, name, q=90): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{OUT}/T_{name}.jpg', quality=q)
def pavement():
    """6 m of poured city pavement: sixteen 1.5 m slabs, each its own pour, with tooled edges, dirt in the joints, stains, gum and a few cracks."""
    N, K = 4096, 4; s = N // K; fine = {k: rgb(f'{SRC}/tex/granular_concrete_{k}4.jpg', 4096) for k in ('diff', 'nor_dx', 'arm')}; big = {k: rgb(f'{SRC}/tex/brushed_concrete_{k}4.jpg', 2048) for k in ('diff', 'nor_dx', 'arm')}
    C, Nn, O = np.zeros((N, N, 3), 'f4'), np.zeros((N, N, 3), 'f4'), np.zeros((N, N, 3), 'f4'); fm, bm = fine['diff'].mean((0, 1)), big['diff'].mean()
    y, x = np.mgrid[0:s, 0:s].astype('f4') / s * 1.5; d = np.minimum(np.minimum(x, 1.5 - x), np.minimum(y, 1.5 - y)); wob = rng.normal(size=(24, 24)).astype('f4'); wob = np.asarray(Image.fromarray(wob).resize((s, s), Image.BICUBIC)); e = d + wob * .0011
    joint = np.clip(1 - e / .0055, 0, 1); lip = np.clip(1 - np.abs(e - .010) / .0075, 0, 1); trowel = np.clip((.05 - d) / .006, 0, 1); grime = np.exp(-d / .035)
    side = np.stack([np.where(np.minimum(x, 1.5 - x) < np.minimum(y, 1.5 - y), np.where(x < .75, -1, 1), 0), np.where(np.minimum(x, 1.5 - x) >= np.minimum(y, 1.5 - y), np.where(y < .75, -1, 1), 0)], -1).astype('f4')
    for j in range(K):
        for i in range(K):
            a, b = rng.integers(0, 4096 - s, 2); c, q = rng.integers(0, 2048 - s, 2); cut = lambda t, k, u, v: t[k][u:u + s, v:v + s]; f, g = cut(fine, 'diff', a, b), cut(big, 'diff', c, q); l = g.mean(2, keepdims=True) / bm; tone = rng.uniform(.92, 1.07) * np.array([1 + rng.uniform(-.012, .018), 1, 1 - rng.uniform(-.01, .025)], 'f4')
            col = (.5 * f / fm + .5) * (l ** .8) * tone * np.array([.60, .585, .555], 'f4'); col *= (1 - .10 * trowel + .05 * lip)[..., None]; col *= (1 - .34 * grime * (.6 + .5 * np.clip(wob, -1, 1)))[..., None]; n = cut(fine, 'nor_dx', a, b) * 2 - 1; m = cut(big, 'nor_dx', c, q) * 2 - 1
            n = np.dstack([n[..., :2] * (.75 * (1 - .6 * trowel))[..., None] + m[..., :2] * .7, n[..., 2]]); n[..., :2] += side * (lip * .75)[..., None]; orm = cut(fine, 'arm', a, b).copy(); orm[..., 1] = np.clip(orm[..., 1] * .5 + cut(big, 'arm', c, q)[..., 1] * .5 + .1, .55, 1); orm[..., 2] = 0
            for _ in range(rng.integers(2, 7)):   # old gum
                gx, gy, r = rng.uniform(.1, 1.4), rng.uniform(.1, 1.4), rng.uniform(.008, .017); w = np.clip((r - np.hypot((x - gx) * rng.uniform(.8, 1.2), y - gy)) / .004, 0, 1); col *= (1 - .5 * w)[..., None]; orm[..., 1] -= .2 * w
            if rng.random() < .22:   # a crack from one side to the other
                t = np.linspace(0, 1, 40); px = np.interp(x[0] / 1.5, t, np.cumsum(rng.normal(0, .03, 40)) + rng.uniform(.4, 1.1)); w = np.clip(1 - np.abs(y - px[None]) / .003, 0, 1); col *= (1 - .55 * w)[..., None]; orm[..., 0] *= 1 - .5 * w
            col *= (1 - .72 * joint)[..., None]; orm[..., 0] *= 1 - .75 * joint; n /= np.linalg.norm(n, axis=2, keepdims=True); Y, X = j * s, i * s; C[Y:Y + s, X:X + s] = col; Nn[Y:Y + s, X:X + s] = n * .5 + .5; O[Y:Y + s, X:X + s] = orm
    save(C, 'Pavement_BC', 88); save(Nn, 'Pavement_N', 88); save(O, 'Pavement_ORM', 82)
def sky():
    for name, f in (('SkyDay', 'kloofendal_48d_partly_cloudy_puresky'), ('SkySunset', 'kloppenheim_06_puresky'), ('SkyDusk', 'qwantani_dusk_2_puresky')):
        im = Image.open(f'{SRC}/sky/{f}.jpg').convert('RGB'); im = im.crop((0, 0, 8192, 2048)); (im if name != 'SkyDusk' else im.resize((4096, 1024), Image.LANCZOS)).save(f'{OUT}/T_{name}.jpg', quality=90)   # from straight up to the horizon
def mountain():
    a = rgb(f'{SRC}/tex/aerial_grass_rock_diff.jpg'); l = a.mean(2, keepdims=True); save((l * .55 + a * .45) * np.array([1.18, 1.02, .8]), 'Mountain_BC'); save(rgb(f'{SRC}/tex/aerial_grass_rock_nor_dx.jpg'), 'Mountain_N'); save(rgb(f'{SRC}/tex/aerial_grass_rock_arm.jpg'), 'Mountain_ORM')
def far():   # 12.8 m of wall: four floors of eight windows
    n = 1024; c = rgb(f'{SRC}/tex/brushed_concrete_diff.jpg', n).mean(2); c = c / c.mean(); wall = (.62 * c ** .5)[..., None] * np.ones(3, 'f4'); rough = np.full((n, n), .85, 'f4'); lit = np.zeros((n, n, 3), 'f4'); F, W = n // 4, n // 8
    for f in range(4):
        wall[f * F:f * F + 10] *= .72; wall[f * F + 10:f * F + 14] *= 1.12
        for w in range(8):
            y0, x0, h, b = f * F + 62, w * W + 26, 128, W - 52; g = np.linspace(.17, .09, h)[:, None, None] * np.array([.75, .92, 1.1], 'f4') * rng.uniform(.6, 1.6); wall[y0 - 6:y0 + h + 6, x0 - 6:x0 + b + 6] *= .8; wall[y0 - 6:y0 + 2, x0 - 6:x0 + b + 6] *= .5; wall[y0:y0 + h, x0:x0 + b] = g; wall[y0:y0 + h, x0 + b // 2 - 2:x0 + b // 2 + 2] = .3; rough[y0:y0 + h, x0:x0 + b] = .12
            if rng.random() < .5: k = int(h * rng.uniform(.15, .7)); wall[y0:y0 + k, x0:x0 + b] = rng.uniform(.4, .6)
            if rng.random() < .36: lit[y0:y0 + h, x0:x0 + b] = np.array([[1, .74, .42], [1, .86, .62], [.8, .9, 1]][rng.choice(3, p=[.55, .35, .1])]) * rng.uniform(.35, 1)
    save(wall, 'FarWall_BC'); save(np.dstack([np.ones((n, n)), rough, np.zeros((n, n))]), 'FarWall_ORM'); save(np.ones((n, n, 3)) * [.502, .502, 1], 'FarWall_N'); save(lit, 'FarLit')
for f in (pavement, sky, mountain, far):
    if not ONLY or f.__name__ in ONLY: f(); print(f.__name__, 'ok')
