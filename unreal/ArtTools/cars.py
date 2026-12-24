"""Car bodies: smooth lofts with wheel arches cut out by Blender. Forward is +X, wheels are a separate mesh."""
import math
import numpy as np, bpy
from meshlib import Mesh
from kit import KIT, put
S = lambda t: t * t * (3 - 2 * t)
def interp(x, k):  # smooth curve through (x, value) points
    k = np.array(k, float); i = np.clip(np.searchsorted(k[:, 0], x) - 1, 0, len(k) - 2); t = np.clip((x - k[i, 0]) / (k[i + 1, 0] - k[i, 0]), 0, 1); return k[i, 1] + (k[i + 1, 1] - k[i, 1]) * S(t)
def arches(m, wheels, R, half):
    """Cuts the wheel arches from everything in m, keeping materials."""
    M = m.merged(); names = list(M); V, F, I, U = [], [], [], []; o = 0
    for i, n in enumerate(names): v, _, uv, t = M[n]; V.append(v); F.append(t + o); I += [i] * len(t); U.append(uv); o += len(v)
    me = bpy.data.meshes.new('b'); me.from_pydata(np.concatenate(V).tolist(), [], np.concatenate(F).tolist()); me.polygons.foreach_set('material_index', I)
    for n in names + ['Black']: me.materials.append(bpy.data.materials.get(n) or bpy.data.materials.new(n))
    ob = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(ob); w = ob.modifiers.new('w', 'WELD'); w.merge_threshold = .0004
    for x in wheels:
        for s in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=R, depth=.62, location=(x, s * (half - .05), .33), rotation=(math.pi / 2, 0, 0)); c = bpy.context.object; c.data.materials.append(bpy.data.materials['Black']); b = ob.modifiers.new('c', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b.material_mode = 'TRANSFER'; c.hide_set(True)
    for p in me.polygons: p.use_smooth = True
    d = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); e = d.to_mesh(); e.calc_loop_triangles(); out = Mesh(); co = np.array([v.co[:] for v in e.vertices])
    mats = [s.material.name if s.material else 'Black' for s in d.material_slots]; g = {}
    fn = np.array([t.normal[:] for t in e.loop_triangles]); acc = {}
    for t in e.loop_triangles:
        for v in t.vertices: acc.setdefault(v, []).append(t.index)
    area = np.array([t.area for t in e.loop_triangles])
    for t in e.loop_triangles:
        for v in t.vertices:
            k = [q for q in acc[v] if fn[q] @ fn[t.index] > .8]; n = (fn[k] * area[k][:, None]).sum(0); l = np.linalg.norm(n); g.setdefault(mats[min(t.material_index, len(mats) - 1)], []).append((co[v], n / l if l > 1e-9 else fn[t.index]))
    for n, L in g.items(): v = np.array([a for a, _ in L]); out.raw(n, v, np.array([b for _, b in L]), v[:, [0, 2]], np.arange(len(v)).reshape(-1, 3))
    for x in list(bpy.data.objects): bpy.data.objects.remove(x)
    return out
def loft(m, mat, rings, uvscale=1, pick=None):
    R = np.array(rings); a, b = R.shape[:2]; n = np.zeros_like(R)
    du = np.roll(R, -1, 1) - np.roll(R, 1, 1); dv = np.gradient(R, axis=0); n = np.cross(du, dv); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
    f = {}
    for i in range(a - 1):
        for j in range(b): k = (j + 1) % b; f.setdefault(pick(i, j) if pick else mat, []).extend([[i * b + j, i * b + k, (i + 1) * b + k], [i * b + j, (i + 1) * b + k, (i + 1) * b + j]])
    for q, t in f.items(): m.raw(q, R.reshape(-1, 3), n.reshape(-1, 3), R.reshape(-1, 3)[:, [0, 2]], t)
def car(L, W, top, half, belt, roof, zr, wb, box=False, van=False, police=False):
    """top: hood/boot height along x. half: half width along x. belt/roof: (rear x, front x, half width) of the cabin."""
    m = Mesh(); xs = L / 2 * np.sin(np.linspace(-math.pi / 2, math.pi / 2, 61)); A = np.linspace(0, 2 * math.pi, 72, endpoint=False); rings = []
    for x in xs:
        e = abs(x) / (L / 2); k = (1 - e ** 14) ** .5 if e < 1 else 0; k = max(k, .72); zt = interp(x, top); zb = .2 + .12 * max(0, e - .82) / .18; h = interp(x, half) * (.9 + .1 * k); c, s = np.cos(A), np.sin(A); p = .3
        y = h * np.sign(c) * np.abs(c) ** p; z = (zt + zb) / 2 + (zt - zb) / 2 * k ** .4 * np.sign(s) * np.abs(s) ** p; y = y * (1 - .055 * np.clip((z - .62) / .4, 0, 1) - .03 * np.clip((.5 - z) / .3, 0, 1)); rings.append(np.stack([np.full_like(y, x), y, z], 1))
    loft(m, 'CarPaint', rings, pick=lambda i, j: 'Black' if rings[i][j][2] < .3 and rings[i][(j + 1) % 72][2] < .33 else 'CarPaint')
    m.poly('CarPaint', rings[0][::-1]); m.poly('CarPaint', rings[-1])
    q = 96; B = np.linspace(0, 2 * math.pi, q, endpoint=False); g = []; zb = interp(0, top) - .05; e = .34
    for t in np.linspace(0, 1, 15):
        s = t ** .92; a = [belt[i] + (roof[i] - belt[i]) * s for i in range(3)]; bul = .035 * math.sin(math.pi * t); cx = (a[0] + a[1]) / 2; rx = (a[1] - a[0]) / 2 + bul; c, sn = np.cos(B), np.sin(B); g.append(np.stack([cx + rx * np.sign(c) * np.abs(c) ** e, (a[2] + bul) * np.sign(sn) * np.abs(sn) ** e, np.full(q, zb + (zr - zb) * s)], 1))
    for t in (.4, .7, .88, 1.): a = roof; g.append(np.stack([(a[0] + a[1]) / 2 + ((a[1] - a[0]) / 2 - .02 - .16 * t) * np.sign(np.cos(B)) * np.abs(np.cos(B)) ** e, (a[2] - .02 - .14 * t) * np.sign(np.sin(B)) * np.abs(np.sin(B)) ** e, np.full(q, zr + .05 * math.sin(t * math.pi / 2))], 1))
    def pick(i, j):
        if i < 2 or i > 11: return 'CarPaint'
        c = (g[i][j] + g[i][(j + 1) % q]) / 2; w = belt[2] + (roof[2] - belt[2]) * i / 14; side = abs(c[1]) > w - .07; x0, x1 = g[i][:, 0].min(), g[i][:, 0].max(); fx = (c[0] - x0) / (x1 - x0)
        if side: return 'CarPaint' if fx < (.62 if box else .09) or fx > .95 or abs(fx - .52) < .018 else 'CarGlass'
        return 'CarGlass' if abs(c[1]) < w - .1 and not (box and c[0] < 0) else 'CarPaint'
    loft(m, 'CarPaint', g, pick=pick); m.poly('CarPaint', g[-1])
    m = arches(m, (wb / 2, -wb / 2), .405, interp(0, half)); X = L / 2; h = interp(X * .93, half); zt = interp(X * .9, top); zk = interp(-X * .9, top)
    for s in (-1, 1):
        y = s * (h - .24)
        m.tube('Chrome', [(X - .16, y, zt - .2), (X - .015, y - s * .02, zt - .2)], [.115, .1], 20); m.tube('HeadLight', [(X - .02, y - s * .02, zt - .2), (X + .004, y - s * .02, zt - .2)], [.088, .07], 20); m.box('SignalAmber', X - .2, X - .03, *sorted((y + s * .12, y + s * .2)), zt - .25, zt - .16)
        m.box('TailLight', -X - .012, -X + .14, *sorted((s * (h - .36), s * (h - .06))), zk - .28, zk - .14); m.box('Chrome', -X + .02, -X + .1, *sorted((s * (h - .37), s * (h - .05))), zk - .295, zk - .28)
        w = interp(0, half); m.tube('CarPaint', [(belt[1] - .32, s * (w - .02), interp(0, top) + .05), (belt[1] - .3, s * (w + .1), interp(0, top) + .1)], [.03, .03], 8); m.box('CarPaint', belt[1] - .38, belt[1] - .24, *sorted((s * (w + .06), s * (w + .25))), interp(0, top) + .04, interp(0, top) + .2)
        for hx in (.12, -.95)[:1 if box else 2]: m.box('Chrome', hx - .1, hx + .1, *sorted((s * (w * .985), s * (w * .985 + .03))), .8, .83)
        m.box('Black', -wb / 2 + .5, wb / 2 - .5, *sorted((s * (w - .05), s * (w + .006))), .24, .32)
    m.box('Black', X - .1, X - .004, -h + .42, h - .42, zt - .3, zt - .1); [m.box('Chrome', X - .04, X + .006, -h + .44, h - .44, z, z + .014) for z in np.arange(zt - .28, zt - .1, .045)]
    m.box('Black', X - .14, X - .002, -h + .25, h - .25, .33, .46); m.box('Black', -X + .002, -X + .14, -h + .2, h - .2, .3, .42); m.box('Plate', -X - .008, -X + .03, -.16, .16, zk - .3, zk - .14); m.box('Plate', X - .02, X + .012, -.16, .16, .38, .5)
    if police:
        for s, c in ((-1, 'PoliceBlue'), (1, 'PoliceRed')): m.box(c, roof[0] + .55, roof[0] + .8, *sorted((s * .06, s * .56)), zr + .06, zr + .17)
        m.box('Black', roof[0] + .5, roof[0] + .85, -.58, .58, zr + .03, zr + .07); [m.tube('Black', [(X + .06, y, .35), (X + .1, y, .62), (X + .06, y, .86)], .03, 8) for y in (-.35, .35)]; m.tube('Black', [(X + .07, -.6, .72), (X + .1, 0, .74), (X + .07, .6, .72)], .028, 8)
    return m
sedan = dict(L=4.75, W=1.84, top=[(-2.4, .9), (-1.6, .98), (0, .95), (.9, .95), (1.7, .88), (2.4, .7)], half=[(-2.4, .8), (-1.4, .915), (.9, .92), (2.4, .78)], belt=(-1.72, 1.12, .82), roof=(-.98, .18, .6), zr=1.43, wb=2.8)
put('SM_CarSedan', car(**sedan), 1); put('SM_CarPolice', car(**sedan, police=True), 1)
put('SM_CarSport', car(L=4.5, W=1.92, top=[(-2.3, .9), (-1.5, .95), (0, .86), (.9, .86), (1.6, .78), (2.3, .56)], half=[(-2.3, .84), (-1.3, .97), (0, .92), (1.2, .955), (2.3, .78)], belt=(-1.62, .92, .8), roof=(-.72, -.02, .55), zr=1.22, wb=2.65), 1)
put('SM_CarSUV', car(L=4.9, W=1.98, top=[(-2.5, 1.02), (0, 1.06), (.9, 1.06), (1.8, 1.02), (2.5, .86)], half=[(-2.5, .9), (-1.4, .985), (.9, .985), (2.5, .86)], belt=(-2.42, 1.15, .89), roof=(-2.12, .42, .7), zr=1.78, wb=2.9), 1)
m = Mesh(); P = [(-.115, .23), (-.12, .3), (-.1, .325), (-.05, .335), (.05, .335), (.1, .325), (.12, .3), (.115, .23)]  # wheel, axle on Y, outside is +Y
m.tube('Tyre', [(0, y, 0) for y, _ in P], [r for _, r in P], 40, False); m.tube('Chrome', [(0, .1, 0), (0, .113, 0), (0, .105, 0), (0, .02, 0)], [.232, .222, .205, .2], 40, False); m.tube('Black', [(0, -.1, 0), (0, .02, 0)], [.23, .2], 32)
for k in range(5):
    a = k * math.tau / 5
    for d in (-.16, .16): c, s = math.cos(a + d), math.sin(a + d); m.tube('Chrome', [(.03 * c, .085, .03 * s), (.13 * c, .1, .13 * s), (.215 * c, .09, .215 * s)], [.022, .018, .02], 8)
m.tube('Chrome', [(0, .03, 0), (0, .1, 0), (0, .112, 0)], [.05, .05, .02], 16); put('SM_Wheel', m, 0)
