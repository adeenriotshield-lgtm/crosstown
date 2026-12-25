"""Real-looking people for Unreal's animations, made from MakeHuman's public domain (CC0) body, skins, hair and clothes.
python people.py <makehuman/data folder> <folder with the unzipped asset packs> <bones.json from the mannequin> [names]
Each person keeps the mannequin's bone directions and gets their own proportions, so every mannequin animation fits.
Writes Art/People/<name>.ctp and the textures they use, and Art/people.json."""
import sys, os, json, glob, struct, re
import numpy as np
from PIL import Image, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)) + '/..'
norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

def obj(path):
    V, T, F, FT, G, g = [], [], [], [], [], ''
    for l in open(path, errors='replace'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1] if len(p) > 1 else ''
        elif p[0] == 'f':
            c = [q.split('/') for q in p[1:]]; a = [int(q[0]) - 1 for q in c]; b = [int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in c]
            for k in range(1, len(a) - 1): F.append([a[0], a[k], a[k + 1]]); FT.append([b[0], b[k], b[k + 1]]); G.append(g)
    return np.array(V), np.array(T or [[0, 0]]), np.array(F), np.array(FT), np.array(G)

def target(path, n):
    d = np.zeros((n, 3))
    for l in open(path):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': d[int(p[0])] += [float(x) for x in p[1:]]
    return d

class Clo:
    def __init__(s, path):
        s.dir = os.path.dirname(path); s.scale, s.refs, s.gone, mode = [None] * 3, [], set(), ''
        for l in open(path, errors='replace'):
            p = l.split()
            if not p or p[0][0] == '#': continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'): s.scale['xyz'.index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3])); continue
            if p[0] == 'obj_file': s.file = ' '.join(p[1:]); continue
            if p[0] == 'material': s.mat = ' '.join(p[1:]); continue
            if p[0] == 'verts': mode = 'v'; continue
            if p[0] == 'delete_verts': mode = 'd'; continue
            if re.match(r'^-?\d', p[0]) is None: continue
            if mode == 'v': s.refs.append((int(p[0]),) * 3 + (1., 0., 0., 0., 0., 0.) if len(p) == 1 else tuple(int(x) for x in p[:3]) + tuple(float(x) for x in p[3:9]) + (0.,) * (9 - len(p)))
            elif mode == 'd':
                q = ' '.join(p).replace('-', ' - ').split(); k = 0
                while k < len(q):
                    if k + 2 < len(q) and q[k + 1] == '-': s.gone |= set(range(int(q[k]), int(q[k + 2]) + 1)); k += 3
                    else: s.gone.add(int(q[k])); k += 1
        r = np.array(s.refs); s.idx = r[:, :3].astype(int); s.w = r[:, 3:6]; s.off = r[:, 6:9]; s.V, s.T, s.F, s.FT, _ = obj(os.path.join(s.dir, s.file)); assert len(s.V) == len(s.idx), path
    def fit(s, B):
        k = np.array([abs(B[a][i] - B[b][i]) / d if q else 1. for i, q in enumerate(s.scale) for a, b, d in [q or (0, 0, 1)]]); return (B[s.idx] * s.w[..., None]).sum(1) + s.off * k
    def weights(s, W): return (W[s.idx] * np.abs(s.w[..., None])).sum(1)

DATA, PACKS, BONES = sys.argv[1:4]; ONLY = sys.argv[4:]
V0, T0, F0, FT0, G0 = obj(DATA + '/3dobjs/base.obj'); N = len(V0); BODY = G0 == 'body'
RIG = json.load(open(DATA + '/rigs/default.mhskel')); WJ = json.load(open(DATA + '/rigs/default_weights.mhw'))['weights']
B = {k: np.array(v) for k, v in json.load(open(BONES))['bones'].items()}
def quat(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
MH = list(RIG['bones']); PAR = {k: v['parent'] for k, v in RIG['bones'].items()}
def order():
    out, todo = [], list(MH)
    while todo:
        for k in list(todo):
            if PAR[k] is None or PAR[k] in out: out.append(k); todo.remove(k)
    return out
ORDER = order(); COL = {k: i for i, k in enumerate(MH)}
W0 = np.zeros((N, len(MH)))
for k, L in WJ.items():
    if k in COL: a = np.array(L); W0[a[:, 0].astype(int), COL[k]] = a[:, 1]
W0 /= np.maximum(W0.sum(1, keepdims=True), 1e-9)

# which mannequin bone each MakeHuman bone moves with
def mapped(k):
    s = '_l' if k.endswith('.L') else '_r'; n = k.rsplit('.', 1)[0] if k[-2:] in ('.L', '.R') else k
    one = {'root': 'pelvis', 'spine05': 'spine_01', 'spine04': 'spine_02', 'spine03': 'spine_03', 'spine02': 'spine_04', 'spine01': 'spine_05', 'neck01': 'neck_01', 'neck02': 'neck_02', 'neck03': 'neck_02'}
    if n in one: return one[n]
    if n == 'pelvis': return 'pelvis'
    if n == 'breast': return 'spine_05'
    side = {'clavicle': 'clavicle', 'shoulder01': 'clavicle', 'upperarm01': 'upperarm', 'upperarm02': 'upperarm', 'lowerarm01': 'lowerarm', 'lowerarm02': 'lowerarm_twist_01', 'wrist': 'hand', 'upperleg01': 'thigh', 'upperleg02': 'thigh', 'lowerleg01': 'calf', 'lowerleg02': 'calf', 'foot': 'foot'}
    if n in side: return side[n] + s
    f = {'1': 'thumb', '2': 'index', '3': 'middle', '4': 'ring', '5': 'pinky'}
    if m := re.match(r'finger(\d)-(\d)', n): return f"{f[m[1]]}_0{m[2]}{s}"
    if m := re.match(r'metacarpal(\d)', n): return f"{f[str(int(m[1]) + 1)]}_metacarpal{s}"
    return 'ball' + s if n.startswith('toe') else 'head'
MAP = {k: mapped(k) for k in MH}; assert not set(MAP.values()) - set(B), set(MAP.values()) - set(B)
UB = sorted(set(MAP.values())); UC = {k: i for i, k in enumerate(UB)}
TO = np.zeros((len(MH), len(UB)))
for k in MH: TO[COL[k], UC[MAP[k]]] = 1

AX = np.array([[1, 0, 0], [0, 0, 1], [0, 1, 0]], float)   # MakeHuman (left, up, front) to Unreal (left, front, up)
def turn(a, b):   # smallest rotation taking direction a to b
    a, b = norm(a), norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def fit3(P, Q):   # best rotation taking the points P to Q
    U, _, Vt = np.linalg.svd(P.T @ Q); d = np.sign(np.linalg.det(Vt.T @ U.T)); return Vt.T @ np.diag([1, 1, d]) @ U.T
def rest(V):
    j = {k: V[np.array(v)].mean(0) @ AX.T for k, v in RIG['joints'].items()}; return {k: j[v['head']] for k, v in RIG['bones'].items()}, {k: j[v['tail']] for k, v in RIG['bones'].items()}

def pose(hd, tl):
    """The turn of every MakeHuman bone that lines the body up with the mannequin's rest pose, and where its joints end up."""
    R, P = {}, {}
    U = lambda n: B[n][:3]
    for k in ORDER:
        p = PAR[k]; R0 = R[p] if p else np.eye(3); P[k] = P[p] + R0 @ (hd[k] - hd[p]) if p else hd[k].copy(); s = '_l' if k.endswith('.L') else '_r'; n = k.rsplit('.', 1)[0] if k[-2:] in ('.L', '.R') else k; L = k[-2:]; D = None
        go = lambda a, b, c, d: turn(R0 @ (hd[b] - hd[a]), U(d) - U(c)) @ R0
        if n == 'clavicle': R[k] = go('clavicle' + L, 'upperarm01' + L, 'clavicle' + s, 'upperarm' + s); continue
        if n == 'upperarm01': R[k] = go('upperarm01' + L, 'lowerarm01' + L, 'upperarm' + s, 'lowerarm' + s); continue
        if n == 'lowerarm01':
            R[k] = go('lowerarm01' + L, 'wrist' + L, 'lowerarm' + s, 'hand' + s); w = [f'finger{i}-1{L}' for i in (2, 3, 4, 5)]; u = [f'{f}_01{s}' for f in ('index', 'middle', 'ring', 'pinky')]
            a = np.array([hd[q] - hd['wrist' + L] for q in w]); b = np.array([U(q) - U('hand' + s) for q in u]); HAND[L] = fit3(a, b)
            ax = norm(U('hand' + s) - U('lowerarm' + s)); d = HAND[L] @ R[k].T; t = np.arctan2(ax @ np.array([d[2, 1] - d[1, 2], d[0, 2] - d[2, 0], d[1, 0] - d[0, 1]]), np.trace(d) - ax @ d @ ax); TW[L] = (ax, t); R[k] = spin(ax, t * .25) @ R[k]; continue
        if n == 'lowerarm02': R[k] = spin(TW[L][0], TW[L][1] * .45) @ R0; continue
        if n == 'wrist': R[k] = HAND[L]; continue
        if m := re.match(r'finger(\d)-(\d)', n):
            f = {'1': 'thumb', '2': 'index', '3': 'middle', '4': 'ring', '5': 'pinky'}[m[1]]; i = int(m[2])
            if i < 3: R[k] = go(k, f'finger{m[1]}-{i + 1}{L}', f'{f}_0{i}{s}', f'{f}_0{i + 1}{s}')
            else: R[k] = R0
            continue
        if n == 'upperleg01': R[k] = go('upperleg01' + L, 'lowerleg01' + L, 'thigh' + s, 'calf' + s); continue
        if n == 'lowerleg01': R[k] = go('lowerleg01' + L, 'foot' + L, 'calf' + s, 'foot' + s); continue
        if n == 'foot': R[k] = np.eye(3); q = U('ball' + s) - U('foot' + s); a = np.arctan2(q[0], q[1]); e = hd['toe1-1' + L] * .4 + hd['toe3-1' + L] * .6 - hd[k]; R[k] = spin(np.array([0, 0, 1.]), np.arctan2(e[0], e[1]) - a); continue
        R[k] = R0
    return R, P
HAND, TW = {}, {}
def spin(ax, a): K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K

def body(sex, race, muscle, weight, old=0., extra=()):
    V = V0.copy()
    for r, a in race.items():
        for age, b in (('young', 1 - old), ('old', old)):
            if a * b: V += a * b * target(f'{DATA}/targets/macrodetails/{r}-{sex}-{age}.target', N)
    lev = lambda x: (('min', max(0, 1 - 2 * x)), ('average', 1 - abs(2 * x - 1)), ('max', max(0, 2 * x - 1)))
    for m, a in lev(muscle):
        for w, b in lev(weight):
            if a * b > .001:
                for age, c in (('young', 1 - old), ('old', old)):
                    if c: V += a * b * c * target(f'{DATA}/targets/macrodetails/universal-{sex}-{age}-{m}muscle-{w}weight.target', N)
    for t, a in extra: V += a * target(f'{DATA}/targets/{t}.target', N)
    return V

def find(name):
    d = [p for p in glob.glob(f'{PACKS}/*/*/{name}') if os.path.isdir(p)]; assert d, name; return glob.glob(d[0] + '/*.mhclo')[0]
TEXS = {}
def mhmat(path):
    d = {}
    for l in open(path, errors='replace'):
        p = l.split(None, 1)
        if len(p) == 2: d[p[0]] = p[1].strip()
    return d
def texture(name, src, kind, size, tint=None):
    """kind: BC, N, or A (colour with a cut-out). tint blanks a shirt to light grey so the game can dye it."""
    if name in TEXS: return
    TEXS[name] = 1; im = Image.open(src); im = im.convert('RGBA' if kind == 'A' else 'RGB').resize((size, size), Image.LANCZOS)
    if tint:
        a = np.asarray(im, float) / 255; mask = tint(a); m = mask[..., None]; l = np.asarray(im.convert('L'), float) / 255; mid = np.median(a[mask > 0], 0); ml = np.median(l[mask > 0])
        odd = (np.abs(a - mid).max(-1) > .13) & (np.abs(a - mid).max(-1) - np.abs(l - ml) > .05) if tint is not ALL else np.zeros(l.shape, bool)   # printed logos and stripes
        odd = np.asarray(Image.fromarray((odd * 255).astype('uint8')).filter(ImageFilter.MaxFilter(13)), float) > 0; l = np.where(odd, ml, l)
        g = np.asarray(Image.fromarray((l * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(size / 90)), float) / 255; det = np.clip(1 + (l - g) * 1.4, .75, 1.15); a = a * (1 - m) + m * (.82 * det)[..., None]; im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
        Image.fromarray((mask * 255).astype('uint8')).convert('RGB').resize((size // 2, size // 2)).save(f'{H}/Art/Textures/{name[:-3]}_M.jpg', quality=88); TEXS[name[:-3] + '_M'] = 1
    im.save(f'{H}/Art/Textures/{name}.' + ('png' if kind == 'A' else 'jpg'), **({} if kind == 'A' else dict(quality=88)))
hue = lambda a: (a[..., 2] > a[..., 0] * 1.25) | (a[..., 0] > a[..., 2] * 1.6)
def shirt(rows):   # everything in these parts of the picture belongs to the shirt
    def f(a):
        n = a.shape[0]; m = np.zeros((n, n))
        for x0, y0, x1, y1 in rows: m[int(y0 * n):int(y1 * n), int(x0 * n):int(x1 * n)] = 1
        return m
    return f
ALL = lambda a: np.ones(a.shape[:2])
TINT = {'male_casualsuit02': shirt([(0, 0, 1, .405), (.72, .4, 1, 1)]), 'male_casualsuit04': shirt([(0, 0, 1, .405)]), 'male_casualsuit06': shirt([(0, 0, 1, .42)]), 'female_casualsuit01': shirt([(0, 0, 1, .415), (.72, .4, 1, .86)]), 'female_casualsuit02': shirt([(0, 0, 1, .4), (.72, .5, 1, .86)]),
        'female_sportsuit01': shirt([(0, 0, 1, .42), (.72, .5, 1, .86)]), 'male_casualsuit01': ALL, 'namuhekam_male_polo_shirt': ALL, 'toigo_basic_tucked_t-shirt': ALL, 'toigo_fisherman_sweater': ALL, 'elvs_crude_t-shirt_male': ALL}

MATS = {}
def material(name, kind, folder, mat, rough, size=2048, eye=None):
    if name in MATS: return
    d = mhmat(os.path.join(folder, mat)); base = os.path.dirname(os.path.join(folder, mat)); src = os.path.join(base, d.get('diffuseTexture', ''))
    e = dict(person=kind, rough=rough, tex=name)
    if not os.path.isfile(src): e['flat'] = [float(x) ** 2.2 for x in d.get('diffuseColor', '.5 .5 .5').split()]; del e['tex']
    else:
        stem = os.path.basename(folder); texture(f'T_{name}_BC', src, 'A' if kind == 'hair' else 'BC', size, TINT.get(stem) if kind == 'cloth' else None); e['mask'] = kind == 'cloth' and stem in TINT
        n = d.get('normalmapTexture', ''); n = os.path.join(base, n)
        if os.path.isfile(n): texture(f'T_{name}_N', n, 'N', min(size, 1024)); e['normal'] = 1
    MATS[name] = e

def split(V, NV, T, F, FT, W):   # one vertex per corner that differs
    k = F.ravel().astype(np.int64) * 1000003 + FT.ravel(); _, i, inv = np.unique(k, return_index=True, return_inverse=True); v = F.ravel()[i]; t = FT.ravel()[i]
    return V[v], NV[v], T[t] * [1, -1] + [0, 1], inv.reshape(-1, 3), W[v]
def normals(V, F):
    n = np.zeros_like(V); f = np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 1]] - V[F[:, 0]])   # the axes are mirrored
    for i in range(3): np.add.at(n, F[:, i], f)
    return norm(n)

def person(name, sex, race, skin, clothes, hair=None, muscle=.55, weight=.45, old=0., extra=(), brow='eyebrow006', eye='brown', tint=(1, 1, 1), hairtint=(1, 1, 1), size=1., lash=True):
    V = body(sex, race, muscle, weight, old, extra); hd, tl = rest(V); R, P = pose(hd, tl); Uv = V @ AX.T
    leg = np.linalg.norm(hd['upperleg01.L'] - hd['lowerleg01.L']) + np.linalg.norm(hd['lowerleg01.L'] - hd['foot.L']); mleg = np.linalg.norm(B['thigh_l'][:3] - B['calf_l'][:3]) + np.linalg.norm(B['calf_l'][:3] - B['foot_l'][:3]); S = mleg / leg
    M = np.zeros((len(MH), 3, 4))
    for k in MH: M[COL[k], :, :3] = R[k]; M[COL[k], :, 3] = P[k] - R[k] @ hd[k]
    def put(X, W): Q = np.einsum('nb,bij->nij', W, M); return (np.einsum('nij,nj->ni', Q[:, :, :3], X) + Q[:, :, 3]) * S
    drop = B['thigh_l'][:3] - P['upperleg01.L'] * S; drop = np.array([0, drop[1], drop[2]])
    clos = [(c, Clo(find(c))) for c in clothes]; gone = set().union(*[c.gone for _, c in clos]) if clos else set()
    hide = np.zeros(N, bool); hide[list(gone)] = True; keep = BODY & ~hide[F0].any(1); parts = []
    skinf = [p for p in glob.glob(f'{PACKS}/*/skins/{skin}') if os.path.isdir(p)][0]; sm = 'Skin_' + re.sub(r'\W', '', skin.title()); material(sm, 'skin', skinf, os.path.basename(glob.glob(skinf + '/*.mhmat')[0]), .48)
    X = put(Uv, W0) + drop; NX = normals(X, F0[BODY]); parts.append((sm, *split(X, NX, T0, F0[keep], FT0[keep], W0)))
    def wear(clo, mat, low=None):
        Y = clo.fit(V) @ AX.T; W = clo.weights(W0); W /= np.maximum(W.sum(1, keepdims=True), 1e-9); Y = put(Y, W) + drop; k = np.ones(len(clo.F), bool) if low is None else (Y[clo.F][..., 2] < low).any(1); parts.append((mat, *split(Y, normals(Y, clo.F), clo.T, clo.F[k], clo.FT[k], W)))
    for c, clo in clos: m = 'Wear_' + re.sub(r'\W', '', c.title()); material(m, 'cloth', clo.dir, clo.mat, .82 if 'shoes' not in c and 'boots' not in c else .55); wear(clo, m, 13 if 'shoes' in c and 'female_casualsuit02' not in clothes else None)   # socks stay hidden under trousers
    c = Clo(find('low-poly')); m = 'Eye_' + eye; material(m, 'eye', PACKS + '/makehuman_system_assets/eyes', f'materials/{eye}.mhmat', .06, 512); wear(c, m)
    for n, r in ((brow, .7), ('eyelashes02' if lash else None, .6), (hair, .42)):
        if n: c = Clo(find(n)); m = 'Hair_' + re.sub(r'\W', '', n.title()); material(m, 'hair', c.dir, c.mat, r, 1024 if n != hair else 2048); wear(c, m)
    # bones: our joints, the mannequin's directions; helper bones follow their neighbour
    J = {MAP[k]: P[k] * S + drop for k in reversed(ORDER) if not (MAP[k] == 'head' and k != 'head') and not (MAP[k].startswith('ball') and not k.startswith('toe1-1')) and k not in ('pelvis.L', 'pelvis.R', 'breast.L', 'breast.R', 'shoulder01.L', 'shoulder01.R')}
    names = list(B); near = lambda n: min((q for q in J if q != n), key=lambda q: np.linalg.norm(B[q][:3] - B[n][:3])); par = PARENT; out = {}
    for n in names:
        if n in ('root', 'ik_hand_root', 'ik_foot_root', 'interaction', 'center_of_mass'): out[n] = B[n][:3]
        elif n in J and 'twist' not in n: out[n] = J[n]
    for n in names:
        if n in out: continue
        if n.startswith('ik_'): out[n] = out[{'ik_hand_gun': 'hand_r'}.get(n, n[3:])]; continue
        q = next(b for b in ('lowerarm', 'upperarm', 'clavicle', 'calf', 'thigh', 'foot', 'hand', 'spine_04') if n.startswith(b)) if not n.startswith(('wrist', 'weapon', 'ankle')) else ('foot' if n.startswith('ankle') else 'hand')
        q = q if q == 'spine_04' else q + n[-2:]; e = {'lowerarm': 'hand', 'upperarm': 'lowerarm', 'thigh': 'calf', 'calf': 'foot'}.get(q[:-2]); s = np.linalg.norm(out[e + n[-2:]] - out[q]) / np.linalg.norm(B[e + n[-2:]][:3] - B[q][:3]) if e else 1.
        out[n] = out[q] + (B[n][:3] - B[q][:3]) * s
    os.makedirs(H + '/Art/People', exist_ok=True); f = open(f'{H}/Art/People/{name}.ctp', 'wb'); f.write(struct.pack('<4sii', b'CTP1', len(names), len(parts)))
    text = lambda s: struct.pack('<i', len(s)) + s.encode()
    for n in names: f.write(text(n) + out[n].astype('<f4').tobytes())
    f.write(struct.pack('<i', len(UB))); [f.write(text(n)) for n in UB]; tris = 0
    for m, v, n, uv, t, w in parts:
        w = w @ TO; i = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, i, 1); q /= q.sum(1, keepdims=True); tris += len(t)
        f.write(text(m) + struct.pack('<ii', len(v), len(t)) + v.astype('<f4').tobytes() + n.astype('<f4').tobytes() + uv.astype('<f4').tobytes() + i.astype('<i4').tobytes() + q.astype('<f4').tobytes() + t.astype('<i4').tobytes())
    f.close(); lo = min(p[1][:, 2].min() for p in parts); hi = max(p[1][:, 2].max() for p in parts); print(f'{name}: {tris} triangles, {lo:.1f} to {hi:.1f} cm, {len(parts)} parts', flush=True)
    CAST[name] = dict(sex=sex, tint=tint, hair=hairtint, size=size); return parts
PARENT = {}; CAST = {}
C, A, S_ = 'caucasian', 'african', 'asian'
PEOPLE = dict(
    Player=dict(sex='male', race={C: .45, A: .2, S_: .35}, skin='toigo_light_skin_male_bronze', clothes=['male_casualsuit05', 'shoes05'], hair='short02', muscle=.7, weight=.4),
    Dre=dict(sex='male', race={A: 1.}, skin='young_african_male', clothes=['male_casualsuit06', 'shoes05'], hair='short04', muscle=.75, weight=.45, tint=(.9, .9, .88)),
    Mateo=dict(sex='male', race={C: .5, S_: .4, A: .1}, skin='toigo_light_skin_male_bronze', clothes=['male_casualsuit04', 'shoes04'], hair='short01', muscle=.55, weight=.55, tint=(.32, .05, .05)),
    Jin=dict(sex='male', race={S_: 1.}, skin='young_asian_male', clothes=['male_casualsuit02', 'shoes06'], hair='short02', muscle=.45, weight=.35, tint=(.08, .09, .11)),
    Walt=dict(sex='male', race={A: 1.}, skin='old_african_male', clothes=['namuhekam_male_polo_shirt', 'toigo_wool_pants', 'shoes01', 'fedora01'], muscle=.4, weight=.65, old=.8, tint=(.55, .42, .22)),
    Gus=dict(sex='male', race={C: 1.}, skin='middleage_caucasian_male', clothes=['male_worksuit01', 'shoes02'], hair='short03', muscle=.6, weight=.75, old=.35),
    Vince=dict(sex='male', race={C: 1.}, skin='young_caucasian_male', clothes=['male_elegantsuit01', 'shoes03'], hair='short01', muscle=.5, weight=.4),
    Cole=dict(sex='male', race={C: .8, A: .2}, skin='young_caucasian_male2', clothes=['toigo_basic_tucked_t-shirt', 'cortu_cargo_pants', 'shoes05'], hair='short04', muscle=.8, weight=.45, tint=(.1, .16, .12)),
    Tasha=dict(sex='female', race={A: 1.}, skin='young_african_female', clothes=['female_casualsuit02', 'shoes05'], hair='afro01', muscle=.5, weight=.45, tint=(.9, .62, .08), size=.95),
    Mia=dict(sex='female', race={C: .6, S_: .4}, skin='toigo_light_skin_female_bronze', clothes=['female_casualsuit01', 'shoes04'], hair='ponytail01', muscle=.5, weight=.4, tint=(.85, .3, .38), size=.94),
    Yuki=dict(sex='female', race={S_: 1.}, skin='young_asian_female', clothes=['female_sportsuit01', 'shoes05'], hair='bob01', muscle=.55, weight=.35, tint=(.12, .4, .45), size=.92),
    Claire=dict(sex='female', race={C: 1.}, skin='young_caucasian_female', clothes=['female_elegantsuit01', 'toigo_flats'], hair='long01', muscle=.45, weight=.45, size=.95),
    Officer=dict(sex='male', race={C: .6, S_: .4}, skin='young_caucasian_male2', clothes=['male_casualsuit01', 'shoes03'], hair='short04', muscle=.75, weight=.5, tint=(.035, .045, .09)),
    OfficerB=dict(sex='male', race={A: 1.}, skin='middleage_african_male', clothes=['male_casualsuit01', 'shoes03'], muscle=.75, weight=.55, tint=(.035, .045, .09)))
if __name__ == '__main__':
    os.makedirs(H + '/Art/Textures', exist_ok=True)
    for n, k in PEOPLE.items():
        if not ONLY or n in ONLY: person(n, **k)
    if not ONLY: json.dump(dict(people=CAST, materials=MATS), open(H + '/Art/people.json', 'w'), indent=1); print(len(CAST), 'people', len(MATS), 'materials', len(TEXS), 'textures')
