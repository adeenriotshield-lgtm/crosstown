"""Scanned street furniture and shop props from Poly Haven (CC0). python hdprops.py <folder with one glTF folder per model>
Writes Art/Meshes/SM_*.ctm, their textures and Art/materials_props.json. layout.py and stores.py place them."""
import sys, os, json, math
import numpy as np, bpy
from PIL import Image
from hdcars import load, build
from meshlib import Mesh, write
from kit import leaf
H = os.path.dirname(os.path.abspath(__file__)) + '/..'; SRC = None; MATS = {}; USED = set()
def material(folder, gltf):   # copy the textures and return blender material name -> our name
    J = json.load(open(gltf)); uri = lambda t: folder + '/' + J['images'][J['textures'][t['index']]['source']]['uri'].replace('%20', ' '); out = {}
    for m in J['materials']:
        p = m['pbrMetallicRoughness']; n = 'P_' + m['name'].replace('.', '_'); out[m['name']] = n
        if 'baseColorTexture' not in p: MATS[n] = dict(tint=p.get('baseColorFactor', [.02, .02, .02])[:3], rough=.15, metal=0); continue
        MATS[n] = dict(car=1, tex=n, leaf=1) if any(k in n for k in ('leaves', 'shrub')) else dict(car=1, tex=n); out[m['name'], 'f'] = (uri(p['baseColorTexture']), uri(p['metallicRoughnessTexture']) if 'metallicRoughnessTexture' in p else None, uri(m['normalTexture']) if 'normalTexture' in m else None)
    return out
def textures(n, f):
    bc, orm, nor = f; T = f'{H}/Art/Textures/T_{n}'; Image.open(bc).convert('RGB').save(T + '_BC.jpg', quality=88)
    (Image.open(orm).convert('RGB') if orm else Image.new('RGB', (64, 64), (255, 150, 0))).save(T + '_ORM.jpg', quality=85); a = np.array(Image.open(nor).convert('RGB') if nor else Image.new('RGB', (64, 64), (128, 128, 255))); a[..., 1] = 255 - a[..., 1]; Image.fromarray(a).save(T + '_N.jpg', quality=88)   # Unreal wants green pointing down
def take(model, want=None, most=20000, at=None, yaw=0., scale=1., keep=None):
    """want(object name) picks the pieces. They are thinned to about `most` triangles and stood on z = 0, centred."""
    folder = f'{SRC}/{model}'; g = f'{folder}/{model}.gltf'; M = material(folder, g)
    def prep():
        obs = [o for o in bpy.data.objects if o.type == 'MESH']; good = [o for o in obs if not want or want(o.name)]; [bpy.data.objects.remove(o) for o in obs if o not in good]; n = sum(len(p.vertices) - 2 for o in good for p in o.data.polygons)
        if n > most:
            for o in good: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = most / n
    P = load(g, prep); V = np.concatenate([v[np.unique(t)] for _, _, v, _, _, t in P]); lo, hi = V.min(0), V.max(0); at = ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]) if at is None else at
    base = lambda m: m if m in M else m.rsplit('.', 1)[0]; pick = lambda o, m: M[base(m)] if not keep or keep(m) else None
    for _, m, *_ in P:
        n = M[base(m)]
        if n not in USED and pick('', m): USED.add(n); (base(m), 'f') in M and textures(n, M[base(m), 'f'])
    return build(P, pick, at, scale, yaw), P
def out(name, m, col=1): write(f'{H}/Art/Meshes/{name}.ctm', m, col); V = np.concatenate([v for L in m.parts.values() for v, *_ in L]); print(name, m.tris(), 'triangles', np.round(V.min(0), 2), np.round(V.max(0), 2), flush=True); INDEX[name] = col
INDEX = {}
def props(one):
    out('SM_Hydrant', one('fire_hydrant', lambda n: n.endswith('aged') is False, 9000, scale=1.0)); out('SM_Bin', one('metal_trash_can', lambda n: 'rust' not in n and 'lid' not in n, 6000)); out('SM_BinRust', one('metal_trash_can', lambda n: 'rust' in n and 'lid' not in n, 6000))
    b = one('concrete_road_barrier', None, 6000); m = Mesh(); [m.add(b, (x, 0, 0), k) for x, k in ((-.77, 0), (.77, math.pi))]; out('SM_Barrier', m)
    out('SM_UtilityBox', one('utility_box_01')); out('SM_UtilityBox2', one('utility_box_02')); out('SM_Manhole', one('water_manhole_cover', at=(0, 0, .034)), 0); out('SM_PowerBox', one('power_box_01', at=(0, .05, 0)), 0)
    out('SM_AirUnit', one('exterior_aircon_unit', lambda n: n == 'exterior_aircon_unit', 9000), 1); out('SM_Camera', one('security_camera_01', None, 6000, at=(0, .3, 0)), 0); out('SM_CoveredCar', one('covered_car', yaw=math.pi / 2))
    out('SM_Shutter', one('rollershutter_door', lambda n: 'graffiti' in n, at=(2, 0, 0)), 0); out('SM_ShutterWindow', one('rollershutter_window_01', lambda n: 'graffiti' in n, at=(3, 0, 0)), 0)
    p = one('planter_box_02'); s, _ = take('shrub_04', None, 9000); [p.add(s, (x, y, .4), k, 1.5) for k, (x, y) in enumerate(((-.35, 0), (0, .05), (.35, -.03)))]; out('SM_PlanterBox', p)
    out('SM_Cafe', one('outdoor_table_chair_set_01')); out('SM_Register', one('CashRegister_01', at=(.08, 0, 0)), 0); out('SM_Carton', one('cardboard_box_01', None, 3000)); out('SM_Crate', one('wooden_crate_02')); out('SM_Boombox', one('boombox', None, 6000), 0)
    out('SM_Pachira', one('pachira_aquatica_01', lambda n: n.endswith('_d'), 14000, scale=1.15), 3); out('SM_PotPlant', one('potted_plant_04', None, 6000), 0); out('SM_Spray', one('spray_paint_bottles_02', lambda n: 'dented' not in n), 0); out('SM_Bat', one('baseball_bat'), 0); out('SM_Console', one('gaming_console', None, 5000), 0)
if __name__ == '__main__':
    SRC = sys.argv[1]; TREE = sys.argv[2:] == ['tree']; one = lambda *a, **k: take(*a, **k)[0]
    if not TREE: props(one)
    # the purple trees of a Los Angeles spring: scanned trunk and branches, with blossom hung where its leaves were
    rng = np.random.default_rng(4); k = .5; folder = SRC + '/jacaranda_tree/jacaranda_tree.gltf'; M = material(SRC + '/jacaranda_tree', folder); full = load(folder); at = (0, 0, 0); m = Mesh()
    def thick(v, n, T):   # triangles of real limbs: there is wood 10 to 40 cm straight behind them
        c, d = v[T].mean(1), n[T].mean(1); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; out = np.zeros(len(T), bool)
        for i in np.where(c[:, 2] <= LOW + .4)[0]: w = c - c[i]; k = -w @ d[i]; out[i] = ((k > .1) & (k < .4) & (np.linalg.norm(w + k[:, None] * d[i], axis=1) < .05) & (d @ d[i] < -.3)).any()
        near = np.zeros(len(T), bool); q = c[out]
        for i in np.where(c[:, 2] <= LOW + .4)[0]: near[i] = (np.linalg.norm(q - c[i], axis=1) < .16).sum() > 7
        return near
    LOW = 3.4   # no thin twigs at head height: up close they look torn
    def thin(part, cell):   # points closer than a cell become one: rough, but quick on millions of triangles
        _, _, v, n, uv, t = next(p for p in full if part in p[1]); v = v * k; key = np.unique(np.round(v / cell).astype(int), axis=0, return_inverse=True)[1].ravel(); q = key.max() + 1; c = np.maximum(np.bincount(key, minlength=q), 1)[:, None]
        mean = lambda a: np.stack([np.bincount(key, a[:, i], q) for i in range(a.shape[1])], 1) / c
        first = np.zeros(q, int); first[key] = np.arange(len(key)); T = key[t]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = T[np.unique(np.sort(T, 1), axis=0, return_index=True)[1]]; N = mean(n); return mean(v), N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9), uv[first], T
    def whole(v, n, uv, T, least=60):   # drops the loose shards that thinning leaves where a twig was
        root = np.arange(len(v))
        while True:
            low = root[T].min(1); new = root.copy(); [np.minimum.at(new, T[:, i], low) for i in range(3)]; new = new[new]
            if (new == root).all(): break
            root = new
        count = np.bincount(root[T[:, 0]], minlength=len(v)); keep = T[count[root[T[:, 0]]] >= least]; print(len(T), 'to', len(keep)); return v, n, uv, keep
    for part, most in (('trunk', .06), ('branches', .06)): name = M['jacaranda_tree_' + part]; v, n, uv, T = thin(part, most); m.raw(name, *whole(v, n, uv, T if part == 'trunk' else T[(v[T][..., 2].min(1) > LOW) | thick(v, n, T)])); textures(name, M['jacaranda_tree_' + part, 'f']); USED.add(name)
    _, _, v, _, _, t = next(p for p in full if 'leaves' in p[1]); C = v[t[:, 0]]; C = C[C[:, 2] * k > 3.6]; C = C[rng.choice(len(C), 14000, False)] * k; mid = C.mean(0)
    for c in C: d = (c - mid) / 5 + rng.normal(size=3) * .8; leaf(m, c, d, rng.uniform(.26, .44), .2, .35, 'Bloom' if rng.random() < .88 else 'Leaf')
    out('SM_Jacaranda', m, 3); new = {k: v for k, v in MATS.items() if k in USED}
    if 'P_covered_car' in new: new['P_covered_car']['tint'] = (2.7, 2.65, 2.5)   # a pale canvas cover: the scan is nearly black
    for f, d in ((H + '/Art/materials_props.json', new), (H + '/ArtTools/props.json', INDEX)): d = {**(json.load(open(f)) if TREE and os.path.isfile(f) else {}), **d}; json.dump(d, open(f, 'w'), indent=1)
    print(len(new), 'materials')
