"""Which part of each person's body texture is what: red the top, green the trousers, blue bare skin. python clothes.py
Reads Art/People, writes Art/Textures/T_Rb_*_body_M.jpg and notes the usual brightness of top and trousers in Art/people.json, so the game can dye them."""
import os, json, struct
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
H = os.path.dirname(os.path.abspath(__file__)) + '/../Art/'; Z = 1024; P = json.load(open(H + 'people.json')); rows = []
def read(name):
    f = open(f'{H}People/{name}.ctp', 'rb'); r = lambda k: struct.unpack('<' + k, f.read(struct.calcsize('<' + k))); st = lambda: f.read(r('i')[0]).decode(); _, nb, n = r('4sii'); [(st(), r('3f')) for _ in range(nb)]; bones = [st() for _ in range(r('i')[0])]
    for _ in range(n): m = st(); nv, nt = r('ii'); a = lambda t, w, c: np.frombuffer(f.read(4 * w * c), t).reshape(-1, w); V, N, uv, wi, ww, t = a('<f4', 3, nv), a('<f4', 3, nv), a('<f4', 2, nv), a('<i4', 4, nv), a('<f4', 4, nv), a('<i4', 3, nt); yield bones, m, uv, wi, ww, t
# layered outfits: a point on the outer layer, points on what is worn under it, and a box that is outer whatever its shade
UNDER = {'Rb_m006_body': ((.42, .7), [(.5, .4), (.5, .82)], None), 'Rb_m013_body': ((.42, .7), [(.5, .7), (.5, .83)], None), 'Rb_m015_body': ((.41, .69), [(.13, .62), (.87, .62)], (.36, 0, .64, .43), (0, .41, .285, .86), (.715, .41, 1, .86)),
    'Rb_f007_body': ((.42, .7), [(.5, .575)], None), 'Rb_f020_body': ((.42, .6), [(.5, .57), (.16, .52)], None)}
def lab(c):
    c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / [.9505, 1, 1.089]; f = np.where(c > .008856, np.cbrt(c), 7.787 * c + 16 / 116); return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
for name in P['people']:
    bones, m, uv, wi, ww, t = next(o for o in read(name) if o[1].endswith('body'))
    k = np.unique(np.round(uv, 4), axis=0, return_inverse=True)[1].ravel()[t]; panel = connected_components(coo_matrix((np.ones(len(k) * 2), (k[:, :2].T.ravel(), k[:, 1:].T.ravel())), shape=(k.max() + 1,) * 2), directed=False)[1][k[:, 0]]   # the pieces the cloth is cut from
    p = uv[t]; a, b = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]; area = abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) + 1e-9
    def part(keys, least, whole=True):   # the pixels of panels, or triangles, that move with these bones
        w = (np.isin(wi, [i for i, b in enumerate(bones) if b.startswith(keys)]) * ww).sum(1) / np.maximum(ww.sum(1), 1e-6); on = (w[t] > least).all(1)
        if whole: on = (np.bincount(panel, area * on) / np.bincount(panel, area))[panel] > .5
        im = Image.new('L', (Z, Z)); d = ImageDraw.Draw(im); [d.polygon([tuple(uv[i] * Z) for i in q], 255) for q in t[on]]; return np.asarray(im) > 0
    hand, leg, foot = part(('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'), .6, False), part(('thigh', 'calf'), .5), part(('foot', 'ball'), .5); rgb = np.asarray(Image.open(f'{H}Textures/T_{m}_BC.jpg').convert('RGB').resize((Z, Z), Image.LANCZOS)) / 255.; L = lab(rgb)
    near = (np.sqrt((((L - np.median(L[hand], 0)) / [22, 7, 8]) ** 2).sum(-1)) < 1.5).astype(float); skin = nd.binary_opening(nd.gaussian_filter(near, 3) > .55, iterations=3); lb, n = nd.label(skin); big = nd.sum(skin, lb, range(1, n + 1)); skin = np.isin(lb, [i + 1 for i, z in enumerate(big) if z > 2500]) | nd.binary_dilation(hand, iterations=4)
    wide = lambda a: nd.binary_dilation(a, iterations=5); foot = wide(foot) & ~leg; cloth = ~skin & ~foot & (rgb.sum(-1) > .02); leg = wide(leg) & cloth; top = cloth & ~leg; M = []; inner = np.zeros((Z, Z), bool)
    if m in UNDER:
        out, ins, box, *sure = UNDER[m]; soft = np.stack([nd.gaussian_filter(L[..., i], 2) for i in range(3)], -1) * [1, 1.6, 1.6]; at = lambda q: np.median(soft[int(q[1] * Z) - 9:int(q[1] * Z) + 9, int(q[0] * Z) - 9:int(q[0] * Z) + 9].reshape(-1, 3), 0); far = lambda q: np.sqrt(((soft - at(q)) ** 2).sum(-1))
        inner = np.min([far(q) for q in ins], 0) < far(out)
        if box: inner[int(box[1] * Z):int(box[3] * Z), int(box[0] * Z):int(box[2] * Z)] = False
        for b in sure: inner[int(b[1] * Z):int(b[3] * Z), int(b[0] * Z):int(b[2] * Z)] = True   # shirt sleeves, shaded parts too
        inner = nd.binary_opening(nd.median_filter(inner, 9), iterations=2) & top; top &= ~inner; print(name, 'under layer', round(inner.mean(), 3))
    lum = (np.where(rgb > .04045, ((rgb + .055) / 1.055) ** 2.4, rgb / 12.92) @ [.3, .59, .11]); usual = []
    for a in (top, leg): mid = np.median(L[a], 0); alike = np.clip(1.6 - np.hypot(*(L[..., 1:] - mid[1:]).reshape(-1, 2).T).reshape(Z, Z) / 28, 0, 1); M.append(a * alike); usual.append(round(float(np.median(lum[a])), 4))
    M.append(skin.astype(float)); out = np.stack([nd.gaussian_filter(q, 1.3) for q in M], -1); P['materials'][m].update(mask=True, usual=usual); Image.fromarray((out * 255).astype('u1')).save(f'{H}Textures/T_{m}_M.jpg', quality=88, subsampling=0); print(name, m, usual)
    rows.append((rgb, out))
json.dump(P, open(H + 'people.json', 'w'), indent=1)
if os.environ.get('SHEET'): A = Image.new('RGB', (8 * 240, 4 * 240)); [A.paste(Image.fromarray((q * 255).astype('u1')).resize((238, 238)), (i % 8 * 240, (i // 8 * 2 + k) * 240)) for i, r in enumerate(rows) for k, q in enumerate(r)]; A.save(os.environ['SHEET'])
