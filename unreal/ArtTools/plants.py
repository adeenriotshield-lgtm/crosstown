"""Scanned trees, bushes, flowers and the lantern street lamp from Poly Haven (CC0). python plants.py <folder with one glTF folder per model>
The scans have millions of triangles, so a share of the leaves is kept, each a little bigger. Adds to Art/materials_props.json."""
import sys, json, math, glob
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from meshlib import Mesh
import hdprops as hp
from hdcars import load
H = hp.H; SRC = sys.argv[1]; rng = np.random.default_rng(11)
CUT = {'P_searsia_burchellii_leaves': 'searsia_burchellii/Alpha', 'P_searsia_burchellii_twigs': 'searsia_burchellii/Alpha', 'P_shrub_04': 'shrub_04/Alpha', 'P_wild_rooibos_bush_leaves': 'wild_rooibos_bush/Alpha', 'P_wild_rooibos_bush_twigs': 'wild_rooibos_bush/Alpha', 'P_pachira_aquatica_01_leaves': 'pachira_aquatica_01/leaves_alpha'}
def model(name): hp.SRC = SRC; f = f'{SRC}/{name}'; g = f'{f}/{name}.gltf'; return hp.material(f, g), load(g)
def use(M, m):
    n = M[m]
    if n not in hp.USED: hp.USED.add(n); (m, 'f') in M and hp.textures(n, M[m, 'f'])
    return n
def pieces(v, t):   # which loose piece every triangle belongs to; points in one place count as one
    k = np.unique(np.round(v * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel(); q = k[t]; n = k.max() + 1
    c = connected_components(coo_matrix((np.ones(len(q) * 2), (q[:, [0, 1]].ravel(), q[:, [1, 2]].ravel())), (n, n)), False)[1]; return np.unique(c[q[:, 0]], return_inverse=True)[1].ravel()
def leaves(part, keep, grow, coarse=1):
    """keep: the share of leaves that stay, grow: how much bigger they get to fill the gaps."""
    _, m, v, n, uv, t = part; p = pieces(v, t); k = p.max() + 1; on = rng.random(k) < keep; f = on[p]; t, p = t[f], p[f]; i, t2 = np.unique(t, return_inverse=True); t2 = t2.reshape(-1, 3); v, n, uv = v[i], n[i], uv[i]
    own = np.zeros(len(i), int); own[t2.ravel()] = np.repeat(p, 3); c = np.bincount(own, minlength=k); mid = np.stack([np.bincount(own, v[:, a], k) for a in range(3)], 1) / np.maximum(c, 1)[:, None]
    # hold each leaf by the end nearest the wood, so it stays on its twig
    return m, mid[own] + (v - mid[own]) * grow, n, uv, t2
def wood(part, cell, least=0.):   # points closer than a cell become one
    _, m, v, n, uv, t = part; key = np.unique(np.round(v / cell).astype(int), axis=0, return_inverse=True)[1].ravel(); q = key.max() + 1; c = np.bincount(key, minlength=q)[:, None]; mean = lambda a: np.stack([np.bincount(key, a[:, i], q) for i in range(a.shape[1])], 1) / c
    first = np.zeros(q, int); first[key] = np.arange(len(key)); T = key[t]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = T[np.unique(np.sort(T, 1), axis=0, return_index=True)[1]]; N = mean(n); V = mean(v)
    c = connected_components(coo_matrix((np.ones(len(T) * 2), (T[:, [0, 1]].ravel(), T[:, [1, 2]].ravel())), (q, q)), False)[1]; n_ = np.bincount(c[T[:, 0]], minlength=q); T = T[n_[c[T[:, 0]]] >= 40]   # the loose shards that thinning leaves
    return m, V, N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9), uv[first], T
def put(mesh, M, part, scale=1., at=(0, 0, 0), yaw=0.):
    m, v, n, uv, t = part; c, s = math.cos(yaw), math.sin(yaw); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); i, t = np.unique(t, return_inverse=True); v, n, uv = v[i], n[i], uv[i]; _, i, back = np.unique(np.round(np.hstack([v * 5e3, n * 20, uv * 4e3])).astype(int), axis=0, return_index=True, return_inverse=True); mesh.raw(use(M, m), v[i] * scale @ R.T + at, n[i] @ R.T, uv[i], back.ravel()[t].reshape(-1, 3))
def only(P, name): return [p for p in P if name in p[0]]
def street_tree():
    M, P = model('tree_small_02'); m = Mesh()
    for p in P: q = leaves(p, .062, 2.9) if 'leaves' in p[1] else wood(p, .022 if 'trunk' in p[1] else .012); put(m, M, q, 1.55)
    hp.out('SM_Tree', m, 3)
def hill_shrub():
    M, P = model('searsia_burchellii'); names = sorted({p[0] for p in P}); print(names); O = [only(P, n) for n in names]; size = [len(sum((list(p[5]) for p in o), [])) for o in O]; o = O[int(np.argmax(size))]; V = np.concatenate([p[2] for p in o]); mid = (V.min(0) + V.max(0)) / 2; m = Mesh()
    for p in o:
        q = leaves(p, .3, 1.5) if 'leaves' in p[1] else wood(p, .02); put(m, M, q, 1.25, (-mid[0] * 1.25, -mid[1] * 1.25, 0))
    hp.out('SM_HillShrub', m, 0)
def bushes():
    M, P = model('didelta_spinosa')
    for out_, name, keep, grow in (('SM_BushBig', 'large', .62, 1.3), ('SM_BushMid', 'medium', .8, 1.25)):
        m = Mesh()
        for p in only(P, name):
            _, mt, v, n, uv, t = p; mid = (v[t].reshape(-1, 3).min(0) + v[t].reshape(-1, 3).max(0)) / 2; v = v - [mid[0], mid[1], 0]; k = pieces(v, t); c = np.bincount(k); lf = (c[k] >= 40) & (c[k] <= 140); print(out_, len(c), 'pieces', np.unique(c, return_counts=True))
            put(m, M, (mt, v, n, uv, t[~lf])); put(m, M, leaves((p[0], mt, v, n, uv, t[lf]), keep, grow))   # stalks and flowers stay whole
        hp.out(out_, m, 0)
    # a clipped-looking hedge plant, 1.1 m, from many small sprigs
    M, P = model('shrub_04'); _, mt, v, n, uv, t = P[0]; k = pieces(v, t); x = v[t[:, 0], 0]; cut = np.digitize(x, [.12, .3, .47]); m = Mesh()
    for i in range(34):
        q = t[cut == i % 4]; V = v[np.unique(q)]; mid = (V.min(0) + V.max(0)) / 2; r, a = .42 * math.sqrt(rng.random()), rng.uniform(0, 6.3); put(m, M, (mt, v - [mid[0], mid[1], V[:, 2].min()], n, uv, q), rng.uniform(3.2, 4.6) * (1 - .5 * r), (r * math.cos(a), r * math.sin(a), 0), rng.uniform(0, 6.3))
    hp.out('SM_BushSmall', m, 0)
    M, P = model('wild_rooibos_bush'); o = only(P, sorted({p[0] for p in P})[0]); V = np.concatenate([p[2] for p in o]); mid = (V.min(0) + V.max(0)) / 2; m = Mesh(); [put(m, M, (p[1], p[2] - [mid[0], mid[1], 0], *p[3:]), 2.1) for p in o]; hp.out('SM_BushDry', m, 0)
    M, P = model('flower_gazania'); m = Mesh(); names = sorted({p[0] for p in P})
    for k in range(13):   # a patch 1.6 m across
        for p in only(P, names[rng.integers(3, len(names))]): V = p[2]; mid = (V.min(0) + V.max(0)) / 2; r, a = .75 * math.sqrt(rng.random()), rng.uniform(0, 6.3); yaw = rng.uniform(0, 6.3); s = rng.uniform(1.3, 1.8); w = (p[1], V - [mid[0], mid[1], 0], *p[3:]); put(m, M, w, s, (r * math.cos(a), r * math.sin(a), 0), yaw)
    hp.out('SM_Flowers', m, 0)
def lamps():
    M, P = model('street_lamp_01'); m = Mesh(); s = 1.4
    for p in P:
        if 'glass' in p[1]: m.raw('LanternGlass', p[2] * s, *p[3:]); continue
        if 'bulb' in p[1]: m.raw('LampGlow', p[2] * s, *p[3:]); continue
        put(m, M, (p[1], *p[2:]), s)
    hp.out('SM_StreetLantern', m, 1)
if __name__ == '__main__':
    todo = dict(tree=street_tree, hill=hill_shrub, bushes=bushes, lamps=lamps); [todo[k]() for k in (sys.argv[2:] or todo)]
    new = {k: v for k, v in hp.MATS.items() if k in hp.USED}
    for k in new: new[k].pop('leaf', None); any(w in k for w in ('leaves', 'didelta', 'gazania')) and new[k].update(leaf=1)
    new['LanternGlass'] = dict(tint=[1., .86, .62], rough=.15, metal=0, glow=9, night=1)
    from PIL import Image
    for k, f in CUT.items():   # leaves drawn on cards: where the card is empty
        if k in new or k in json.load(open(H + '/Art/materials_props.json')): Image.open(glob.glob(f'{SRC}/{f}.*')[0]).convert('RGB').save(f'{H}/Art/Textures/T_{k}_M.jpg', quality=85); k in new and new[k].update(cut=1, leaf=1); k not in new and new.update({k: {**json.load(open(H + '/Art/materials_props.json'))[k], 'cut': 1, 'leaf': 1}})
    import fcntl
    with open(H + '/ArtTools/props.json', 'r+') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX); D = json.load(lock); D.update(hp.INDEX); lock.seek(0); lock.truncate(); json.dump(D, lock, indent=1); f = H + '/Art/materials_props.json'; D = json.load(open(f)); D.update(new); json.dump(D, open(f, 'w'), indent=1)
