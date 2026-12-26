"""Grows short two-strand twists on the player's head, over the hair that is only painted on. python hair.py [folder for a test picture]
Rewrites Art/People/Player.ctp and can be run again: twists from an earlier run are taken off first."""
import sys, os, json, math, struct
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)) + '/..'; MAT = 'Hair_twists'
def read(path):
    f = open(path, 'rb'); r = lambda k: struct.unpack('<' + k, f.read(struct.calcsize('<' + k))); st = lambda: f.read(r('i')[0]).decode(); _, nb, n = r('4sii'); B = [(st(), r('3f')) for _ in range(nb)]; U = [st() for _ in range(r('i')[0])]; O = []
    for _ in range(n): m = st(); nv, nt = r('ii'); a = lambda t, w, c: np.frombuffer(f.read(4 * w * c), t).reshape(-1, w); O.append((m, a('<f4', 3, nv), a('<f4', 3, nv), a('<f4', 2, nv), a('<i4', 4, nv), a('<f4', 4, nv), a('<i4', 3, nt)))
    return B, U, O
def write(path, B, U, O):
    s = lambda t: struct.pack('<i', len(t)) + t.encode(); f = open(path, 'wb'); f.write(struct.pack('<4sii', b'CTP1', len(B), len(O)))
    for n, p in B: f.write(s(n) + struct.pack('<3f', *p))
    f.write(struct.pack('<i', len(U)) + b''.join(s(u) for u in U))
    for m, V, N, uv, wi, ww, t in O: f.write(s(m) + struct.pack('<ii', len(V), len(t)) + b''.join(np.ascontiguousarray(a, d).tobytes() for a, d in ((V, '<f4'), (N, '<f4'), (uv, '<f4'), (wi, '<i4'), (ww, '<f4'), (t, '<i4'))))
    f.close()
norm = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))
def line(x):   # the hairline: how high hair starts, by how far forward (y) on the head. The sides below are left as the painted fade
    return np.interp(x, [-9, -4, 2, 8, 12, 14.5], [183.5, 183.5, 185, 187, 187.6, 188])
def roots(V, N, t, gap, r):   # evenly spread points on the scalp
    A = V[t]; n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); n *= np.sign((n * N[t[:, 0]]).sum(1, keepdims=True) + 1e-12); area = np.linalg.norm(n, axis=1) / 2; mid = A.mean(1); ok = (mid[:, 2] > line(mid[:, 1])) & (norm(n) * norm(mid - [0, 3, 180])).sum(1).__gt__(.2); p = area * ok; k = r.choice(len(t), 30000, p=p / p.sum())
    a, b = r.random((2, 30000)); f = a + b > 1; a[f], b[f] = 1 - a[f], 1 - b[f]; P = A[k, 0] + (A[k, 1] - A[k, 0]) * a[:, None] + (A[k, 2] - A[k, 0]) * b[:, None]; M = norm(n[k]); out = []; kept = np.zeros((0, 3))
    for i in range(len(P)):
        if not len(kept) or ((kept - P[i]) ** 2).sum(1).min() > gap * gap: kept = np.vstack([kept, P[i]]); out.append(M[i])
    return kept, np.array(out)
SIDES, RINGS = 6, 10
def twist(p, n, r, mid):   # one twist: a bent rope of two strands, thinner to the tip
    L = r.uniform(2.6, 4.3); rad = r.uniform(.27, .35); d = norm(n + r.normal(0, .28, 3)); fall = np.array([0, .12, -1.]) if p[1] > 9 else np.array([0, -.1, -1.]); q = p - n * .25; path = [q]; step = L / (RINGS - 1); bend = norm(r.normal(0, 1, 3)); ph = r.uniform(0, 6.28)
    for k in range(1, RINGS):
        s = k / (RINGS - 1); d = norm(d + fall * .095 * (1 + s) + bend * .09 * math.sin(ph + s * 5)); q = q + d * step; o = q - mid; e = o / [8.4, 11., 11.6]; h = np.linalg.norm(e)   # stays outside the skull
        if h < 1.03 + .02 * s: q = mid + o / h * (1.03 + .02 * s)
        path.append(q)
    C = np.array(path); T = norm(np.gradient(C, axis=0)); a = norm(np.cross(T, [.3, .9, .2])); b = np.cross(T, a); s = np.linspace(0, 1, RINGS); th = np.arange(SIDES + 1) / SIDES * math.tau; turns = L * .8
    R = rad * np.interp(s, [0, .15, .75, .93, 1], [.75, 1, .92, .6, .12])[:, None] * (1 + .27 * np.cos(2 * (th[None] - math.tau * turns * .5 * s[:, None])))
    X = C[:, None] + R[..., None] * (np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * b[:, None]); du = np.gradient(X, axis=1); du[:, 0] = du[:, -1] = (X[:, 1] - X[:, -2]) / 2; dv = np.gradient(X, axis=0); Nn = norm(np.cross(du, dv)); Nn *= np.sign((Nn * (X - C[:, None])).sum(-1, keepdims=True) + 1e-9)
    uv = np.stack(np.broadcast_arrays(np.arange(SIDES + 1)[None] / SIDES, s[:, None]), -1); i = np.arange(RINGS - 1)[:, None] * (SIDES + 1) + np.arange(SIDES)[None]; w = SIDES + 1; tri = np.concatenate([np.stack([i, i + 1, i + w], -1).reshape(-1, 3), np.stack([i + 1, i + w + 1, i + w], -1).reshape(-1, 3)])
    return X.reshape(-1, 3), Nn.reshape(-1, 3), uv.reshape(-1, 2), tri
def grow(name='Player'):
    path = f'{H}/Art/People/{name}.ctp'; B, U, O = read(path); O = [o for o in O if o[0] != MAT]; head = next(o for o in O if o[0].endswith('head')); r = np.random.default_rng(12); mid = np.array([0, 4.6, 182.6]); P, M = roots(head[1].astype(float), head[2], head[6], .76, r); parts = [twist(p, n, r, mid) for p, n in zip(P, M)]
    at = np.cumsum([0] + [len(p[0]) for p in parts]); V = np.concatenate([p[0] for p in parts]); t = np.concatenate([p[3] + a for p, a in zip(parts, at)]); N = np.concatenate([p[1] for p in parts])
    side = np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]]); h = head; hs = np.cross(h[1][h[6][:, 1]] - h[1][h[6][:, 0]], h[1][h[6][:, 2]] - h[1][h[6][:, 0]]); want = np.sign((hs * h[2][h[6][:, 0]]).sum()); flip = np.sign((side * N[t[:, 0]]).sum(1)) != want; t[flip] = t[flip][:, ::-1]   # wound the same way as the head
    wi = np.zeros((len(V), 4), int); wi[:, 0] = U.index('head'); ww = np.zeros((len(V), 4)); ww[:, 0] = 1; O.append((MAT, V, N, np.concatenate([p[2] for p in parts]), wi, ww, t)); write(path, B, U, O); print(len(parts), 'twists', len(t), 'triangles'); return O
def picture(out, O):
    import bpy; from mathutils import Vector
    D = bpy.data; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    for m, V, N, uv, wi, ww, t in O:
        t = np.asarray(t)[:, ::-1]; me = D.meshes.new(m); me.from_pydata(np.asarray(V, float).tolist(), [], np.asarray(t).tolist()); u = me.uv_layers.new(); u.data.foreach_set('uv', (np.asarray(uv)[np.asarray(t).ravel()] * [1, -1] + [0, 1]).ravel()); q = D.materials.new(m); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .5
        if m == MAT: b.inputs['Base Color'].default_value = (.017, .012, .009, 1)
        else: i = q.node_tree.nodes.new('ShaderNodeTexImage'); i.image = D.images.load(f'{H}/Art/Textures/T_{m}_BC.jpg'); q.node_tree.links.new(i.outputs[0], b.inputs['Base Color'])
        me.materials.append(q); me.normals_split_custom_set_from_vertices(np.asarray(N, float).tolist()); s.collection.objects.link(D.objects.new(m, me))
    s.world = D.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .6, .8, 1); l = D.lights.new('l', 'SUN'); l.energy = 4; l.angle = .02; lo = D.objects.new('l', l); lo.rotation_euler = (.8, .3, 2.4); s.collection.objects.link(lo)
    c = D.cameras.new('c'); c.lens = 70; c.clip_end = 5000; o = D.objects.new('c', c); s.collection.objects.link(o); s.camera = o; s.render.engine = 'CYCLES'; s.cycles.samples = 16; s.cycles.use_denoising = True; s.render.resolution_x = s.render.resolution_y = 640; s.view_settings.view_transform = 'AgX'
    for k, (x, y, z) in enumerate(((20, 85, 186), (-85, 10, 190), (-45, -70, 200))): o.location = (x, y, z); o.rotation_euler = (Vector((0, 4, 181)) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = f'{out}/hair{k}.png'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    O = grow()
    if len(sys.argv) > 1: picture(sys.argv[1], O)
