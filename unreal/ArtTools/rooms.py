"""The rooms seen through windows: shops, homes, offices and lobbies, furnished with scans from Poly Haven (CC0) and rendered with Cycles.
python rooms.py <furniture folder> <out folder> <width> <samples> <name,name...>     then     python rooms.py join <out folder>
Every room gives two pictures: the room itself, and what stands just behind the glass with see-through gaps, so the two slide past each other."""
import sys, os, json, math, struct, random
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)) + '/..'; T = H + '/Art/Textures/T_'
SHOPS = ['bakery', 'diner', 'music', 'laundry', 'flowers', 'salon', 'pawn', 'books', 'liquor', 'tattoo', 'clothes', 'optical', 'discount', 'gym', 'juice', 'lease']
HOMES = ['living1', 'living2', 'living3', 'bed1', 'bed2', 'kitchen1', 'dining1', 'study1']; OFFICES = ['office1', 'office2', 'office3', 'office4', 'meet1', 'meet2', 'archive', 'lounge']; LOBBIES = ['lobby1', 'lobby2']
SIZE = {**{k: (2.5, 3.0, 5.0) for k in SHOPS}, **{k: (2.2, 3.0, 4.0) for k in HOMES + OFFICES}, **{k: (4.0, 4.0, 7.0) for k in LOBBIES}}   # half the width, height, depth
def join(out):
    from PIL import Image
    for name, L, c, w, h in (('Shops', SHOPS, 4, 2048, 1024), ('Rooms', HOMES + OFFICES, 4, 1024, 1024), ('Lobbies', LOBBIES, 2, 1024, 1024)):
        r = -(-len(L) // c); A = Image.new('RGB', (w * c, h * r)); w2, h2 = w // 2, h // 2; B = Image.new('RGBA', (w2 * c, h2 * r))
        for k, n in enumerate(L): A.paste(Image.open(f'{out}/{n}.png').convert('RGB').resize((w, h), Image.LANCZOS), (k % c * w, k // c * h)); B.paste(Image.open(f'{out}/{n}_near.png').convert('RGBA').resize((w2, h2), Image.LANCZOS), (k % c * w2, k // c * h2))
        from scipy.ndimage import gaussian_filter as blur; b = np.asarray(B).astype('f4'); a = b[..., 3:] / 255; c = b[..., :3] * (a > .02); w_ = (a > .02).astype('f4'); f = c
        for q in (2, 8, 40): k_ = blur(w_, (q, q, 0)); f = np.where(w_ > 0, f, blur(c, (q, q, 0)) / np.maximum(k_, 1e-3)) if q == 2 else np.where((w_ > 0) | (done > .05), f, blur(c, (q, q, 0)) / np.maximum(k_, 1e-3)); done = k_ if q == 2 else np.maximum(done, k_)
        B = Image.fromarray(np.concatenate([np.clip(f, 0, 255), b[..., 3:]], 2).astype('u1'), 'RGBA')   # colour runs on under the gaps, so edges get no dark rim
        A.save(f'{T}{name}.jpg', quality=90); B.save(f'{T}{name}Near.png', optimize=True); print(name, A.size)
if sys.argv[1] == 'join': join(sys.argv[2]); sys.exit()
import bpy
from mathutils import Matrix, Vector
SRC, OUT, WIDE, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); D = bpy.data
def reset(name):
    global s, NEAR, LIB, MAT, R, W, HI, Q
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; NEAR = False; LIB = {}; MAT = {}; R = random.Random(name); W, HI, Q = SIZE[name]
def add(o): s.collection.objects.link(o); o['near'] = NEAR; return o
def mat(c=(.5, .5, .5), rough=.6, metal=0., glow=0., tex=None, size=1., tint=(1, 1, 1)):
    key = (c, rough, metal, glow, tex, size, tint)
    if key in MAT: return MAT[key]
    m = MAT[key] = D.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = glow
    if tex:
        i = t.nodes.new('ShaderNodeTexImage'); i.image = D.images.load(T + tex + '_BC.jpg', check_existing=True); i.projection = 'BOX'; i.projection_blend = .1; g = t.nodes.new('ShaderNodeNewGeometry'); q = t.nodes.new('ShaderNodeVectorMath'); q.operation = 'SCALE'; q.inputs['Scale'].default_value = 1 / size; t.links.new(g.outputs['Position'], q.inputs[0]); t.links.new(q.outputs[0], i.inputs[0])
        x = t.nodes.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = tint; t.links.new(i.outputs[0], x.inputs[0]); t.links.new(x.outputs[0], b.inputs['Base Color'])
    return m
def mesh(V, F, m, uv=None, smooth=False):
    me = D.meshes.new('p'); me.from_pydata(V, [], F); me.materials.append(m)
    if uv: u = me.uv_layers.new(); u.data.foreach_set('uv', [c for p in uv for c in p])
    if smooth: me.shade_smooth()
    return add(D.objects.new('p', me))
def box(x0, x1, y0, y1, z0, z1, m): V = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; return mesh(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)
def cyl(x, y, z0, z1, r, m, r1=None, seg=24, axis='z'):
    r1 = r if r1 is None else r1; a = [math.tau * i / seg for i in range(seg)]; V = [(math.cos(t) * q, math.sin(t) * q, z) for q, z in ((r, z0), (r1, z1)) for t in a]
    V = [(x + p, y + q, z) for p, q, z in V] if axis == 'z' else [(x + p, z, y + q) for p, q, z in V] if axis == 'y' else [(z, x + p, y + q) for p, q, z in V]
    return mesh(V, [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)] + [tuple(range(seg))[::-1], tuple(range(seg, 2 * seg))], m)
def sheet(path, cell=(0, 0, 1, 1), glow=0.):
    key = (path, glow)
    if key not in MAT:
        m = MAT[key] = D.materials.new('i'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; i = t.nodes.new('ShaderNodeTexImage'); i.image = D.images.load(path, check_existing=True); t.links.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .4
        if glow: t.links.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow
    return MAT[key]
def picture(x, y, z, w, h, path, cell=(0, 0, 1, 1), side=0, glow=0.):   # flat print; side 0 faces the window, 1 stands on the left wall, -1 on the right wall
    u0, v0, u1, v1 = cell; a = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]; V = [(x + p, y, z + q) if side == 0 else (x, y + p * side, z + q) for p, q in a]
    return mesh(V, [(0, 1, 2, 3)], sheet(path, cell, glow), [(u0, 1 - v1), (u1, 1 - v1), (u1, 1 - v0), (u0, 1 - v0)])
def words(lines, bg, fg, w=512, h=512, frame=None):   # a small printed or chalked sign
    from PIL import Image, ImageDraw; from labels import font, fit
    p = f'{OUT}/sign_{abs(hash((tuple(lines), bg, fg, w, h))) % 10 ** 9}.png'; A = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(A); n = len(lines); frame and d.rectangle((10, 10, w - 11, h - 11), outline=frame, width=8); k = h * .84 / n
    for i, t in enumerate(lines): d.text((w / 2, h * .08 + k * (i + .55)), t, fg, fit(d, t, w * .84, k * 1.0), anchor='mm')
    A.save(p); return p
def pack(x, y, z, w, d, h, k=None, yaw=0.):   # a printed box
    k = R.randrange(64) if k is None else k; u, v = k % 8 / 8, k // 8 / 8; e = .004; C = [(u + e, 1 - v - 1 / 8 + e), (u + 1 / 8 - e, 1 - v - 1 / 8 + e), (u + 1 / 8 - e, 1 - v - e), (u + e, 1 - v - e)]; c, q = math.cos(yaw), math.sin(yaw); a, b = w / 2, d / 2
    P = [(x + c * p - q * r, y + q * p + c * r, t) for t in (z, z + h) for p, r in ((-a, -b), (a, -b), (a, b), (-a, b))]; return mesh(P, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], sheet(T + 'Products.jpg'), C * 4 + [C[3]] * 4)
def can(x, y, z, r, h, k=None):   # a tin with a printed wrap
    k = R.randrange(64) if k is None else k; u, v = k % 8 / 8, k // 8 / 8; n = 16; V = []; F = []; U = []
    for i in range(n + 1): a = math.tau * i / n; V += [(x + r * math.cos(a), y + r * math.sin(a), z + .004), (x + r * math.cos(a), y + r * math.sin(a), z + h - .004)]
    for i in range(n): a, b = (((i + 4) % n) / n * 2 % 1) / 8, (((i + 4) % n + 1) / n * 2) % 1 or 1; b = b / 8; F.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)); U += [(u + a, 1 - v - .122), (u + b, 1 - v - .122), (u + b, 1 - v - .003), (u + a, 1 - v - .003)]
    mesh(V, F, sheet(T + 'Products.jpg'), U, True); cyl(x, y, z, z + h, r * .985, mat((.7, .7, .72), .3, 1.), seg=16)
def bottle(x, y, z, h=.3, r=.038, c=None):
    c = c or R.choice([(.02, .05, .02), (.09, .03, .01), (.25, .3, .28), (.02, .02, .03), (.3, .14, .03), (.35, .03, .03)]); m = mat(c, .08); g = [(r, 0), (r, .58 * h), (r * .36, .76 * h), (r * .33, h)]
    for (a, p), (b, q) in zip(g, g[1:]): cyl(x, y, z + p, z + q, a, m, b, 12)
    cyl(x, y, z + h * .16, z + h * .46, r * 1.02, mat(R.choice([(.8, .76, .66), (.7, .12, .08), (.06, .09, .2), (.75, .55, .15)]), .6), seg=12)
def load(n):
    if n not in LIB:
        old = set(D.objects); bpy.ops.import_scene.gltf(filepath=f'{SRC}/{n}/{n}.gltf'); bpy.context.view_layer.update(); L = [o for o in D.objects if o not in old]; LIB[n] = [(o.data, o.matrix_world.copy()) for o in L if o.type == 'MESH']; [D.objects.remove(o) for o in L]
    return LIB[n]
def blob(x, y, w, d, z=0.):   # the soft shadow under something that stands near the glass
    if 'blob' not in MAT:
        m = MAT['blob'] = D.materials.new('b'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; o, x_, k, a, c, q = N('ShaderNodeOutputMaterial'), N('ShaderNodeMixShader'), N('ShaderNodeEmission'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeTexCoord'), N('ShaderNodeMapRange'); k.inputs[0].default_value = (.02, .017, .015, 1)
        v, l = N('ShaderNodeVectorMath'), N('ShaderNodeVectorMath'); v.operation = 'SUBTRACT'; v.inputs[1].default_value = (.5, .5, 0); l.operation = 'LENGTH'; q.interpolation_type = 'SMOOTHSTEP'; q.inputs[1].default_value = .5; q.inputs[2].default_value = .16; q.inputs[3].default_value = 0; q.inputs[4].default_value = .72
        for a_, b_ in ((c.outputs['UV'], v.inputs[0]), (v.outputs[0], l.inputs[0]), (l.outputs['Value'], q.inputs[0]), (q.outputs[0], x_.inputs[0]), (a.outputs[0], x_.inputs[1]), (k.outputs[0], x_.inputs[2]), (x_.outputs[0], o.inputs[0])): t.links.new(a_, b_)
    w, d = w * .75, d * .75; mesh([(x - w, y - d, z + .012), (x + w, y - d, z + .012), (x + w, y + d, z + .012), (x - w, y + d, z + .012)], [(0, 1, 2, 3)], MAT['blob'], [(0, 0), (1, 0), (1, 1), (0, 1)])
def put(n, x, y, z=0., yaw=0., k=1., pick=None, hang=False, tilt=0.):
    """A scan, standing on z with its middle at x, y. yaw in degrees; 0 faces the window, 90 faces right, -90 faces left. hang keeps its own height."""
    L = load(n); L = [max(L, key=lambda q: len(q[0].vertices))] if pick == 'big' else L if pick is None else [L[i % len(L)] for i in (pick if isinstance(pick, tuple) else (pick,))]; P = [M @ Vector(c) for me, M in L for c in ([v.co for v in me.vertices][::max(1, len(me.vertices) // 400)])]; lo = [min(p[a] for p in P) for a in range(3)]; hi = [max(p[a] for p in P) for a in range(3)]
    A = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(tilt), 4, 'X') @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(hi[1] if hang else (lo[1] + hi[1]) / 2), 0 if hang else -lo[2]))
    for me, M in L: o = add(D.objects.new(n, me)); o.matrix_world = A @ M
    if NEAR and z < .03 and not hang: C = [A @ Vector((a, b, lo[2])) for a in (lo[0], hi[0]) for b in (lo[1], hi[1])]; e = [max(c[i] for c in C) - min(c[i] for c in C) for i in (0, 1)]; f = .62 if 'plant' in n else 1; blob(x, y, e[0] * f, e[1] * f)
def dummy(name, x, y, z=0., yaw=0., skin=(.72, .7, .66)):   # a shop mannequin in somebody's clothes
    P = json.load(open(H + '/Art/people.json')); f = open(f'{H}/Art/People/{name}.ctp', 'rb'); r = lambda k: struct.unpack('<' + k, f.read(struct.calcsize('<' + k))); st = lambda: f.read(r('i')[0]).decode(); _, nb, n = r('4sii'); [(st(), r('3f')) for _ in range(nb)]; [st() for _ in range(r('i')[0])]; c, q = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    for _ in range(n):
        m = st(); nv, nt = r('ii'); a = lambda t, w, c: np.frombuffer(f.read(4 * w * c), t).reshape(-1, w); V = a('<f4', 3, nv); a('<f4', 3, nv); uv = a('<f4', 2, nv); a('<i4', 4, nv); a('<f4', 4, nv); t = a('<i4', 3, nt); d = P['materials'][m]
        if d['person'] == 'hair': continue
        V = V / 100 * [1, -1, 1]; sx = np.sign(V[:, 0]); rel = np.stack([abs(V[:, 0]) - .17, V[:, 2] - 1.42], 1); far = np.hypot(*rel.T); arm = (rel[:, 0] > 0) & (V[:, 2] > .8)
        hand = arm & (far > .52); a_ = np.where(arm, np.clip(rel[:, 0] / .12, 0, 1) * -.62, 0); V[:, 0] = np.where(arm, sx * (.17 + rel[:, 0] * np.cos(a_) - rel[:, 1] * np.sin(a_)), V[:, 0]); V[:, 2] = np.where(arm, 1.42 + rel[:, 0] * np.sin(a_) + rel[:, 1] * np.cos(a_), V[:, 2])   # arms hang down
        V = np.stack([x + c * V[:, 0] - q * V[:, 1], y + q * V[:, 0] + c * V[:, 1], z + V[:, 2]], 1); o = mesh(V.tolist(), t.tolist(), mat(skin, .35) if d['person'] == 'skin' else sheet(f"{T}{d['tex']}_BC.jpg"), (uv[t.ravel()] * [1, -1] + [0, 1]).tolist(), True); o.data.materials.append(mat(skin, .35)); o.data.polygons.foreach_set('material_index', hand[t].all(1).astype('i4'))
WHITE = (.78, .77, .73)
def shell(wall=WHITE, floor=('Planks', 2.2, (.9, .85, .8)), back=None, tiles=True, skirt=True, wood=None):
    w = wall if isinstance(wall, bpy.types.Material) else mat(wall, .75); b = back or w; f = floor if isinstance(floor, bpy.types.Material) else mat(tex=floor[0], size=floor[1], tint=floor[2], rough=.35)
    box(-W, W, -.6, Q, -.1, 0, f); box(-W - .1, -W, -.6, Q, 0, HI, w); box(W, W + .1, -.6, Q, 0, HI, w); box(-W, W, Q, Q + .1, 0, HI, b); box(-W, W, -.6, Q, HI, HI + .1, mat((.72, .72, .7), .9))
    if tiles: g = mat((.42, .42, .4), .6); [box(x - .012, x + .012, 0, Q, HI - .006, HI + .01, g) for x in np.arange(-W + W % .6, W, .6)]; [box(-W, W, y - .012, y + .012, HI - .006, HI + .01, g) for y in np.arange(.3, Q, .6)]
    if skirt: k = mat((.2, .17, .14) if not tiles else (.86, .85, .82), .5); box(-W, W, Q - .02, Q, 0, .11, k); box(-W, -W + .02, 0, Q, 0, .11, k); box(W - .02, W, 0, Q, 0, .11, k)
def light(warm=(1, .93, .82), power=14., kind='panel', spots=None):
    if kind == 'panel': [box(x - .29, x + .29, y - .29, y + .29, HI - .03, HI - .008, mat(warm, .5, 0., power)) for x in ((-W * .5, W * .5) if W > 2 else (0,)) for y in np.arange(.9, Q, 1.8)]
    elif kind == 'tube': [box(x - .05, x + .05, y - .6, y + .6, HI - .1, HI - .03, mat(warm, .5, 0., power * 2.4)) for x in (-W * .45, W * .45) for y in np.arange(1.0, Q, 1.9)]
    for x, y, z, e in spots or (): l = D.lights.new('l', 'POINT'); l.energy = e; l.color = warm; l.shadow_soft_size = .1; o = add(D.objects.new('l', l)); o.location = (x, y, z)
    l = D.lights.new('w', 'AREA'); l.energy = 16 * W; l.color = (.82, .9, 1); l.shape = 'RECTANGLE'; l.size = W * 1.7; l.size_y = 2; o = add(D.objects.new('w', l)); o.location = (0, -.4, 1.7); o.rotation_euler = (math.radians(80), 0, 0)   # daylight from the street
def pendant(x, y, z, n='modern_ceiling_lamp_01', e=30, warm=(1, .74, .45)):
    put(n, x, y, z, k=.8); l = D.lights.new('l', 'POINT'); l.energy = e; l.color = warm; l.shadow_soft_size = .12; o = add(D.objects.new('l', l)); o.location = (x, y, z - .1)
def shelves(x, y, L, side=0, high=2.3, step=.4, deep=.36, fill='pack', wood=(.8, .79, .76), first=.12):
    """Shelving against a wall, filled. side as for picture()."""
    old = len(s.collection.objects); m = mat(wood, .5); n = [o for o in s.collection.objects]
    for a in (-L / 2, L / 2): box(a - .015, a + .015, 0, deep, 0, high, m)
    box(-L / 2, L / 2, deep - .015, deep, 0, high, m)
    for z in np.arange(first, high - .1, step):
        box(-L / 2, L / 2, 0, deep, z - .025, z, m); box(-L / 2, L / 2, -.006, 0, z - .035, z + .005, mat((.92, .9, .84), .5)); t = -L / 2 + .05
        for q in np.arange(-L / 2 + .15, L / 2 - .1, .31): box(q - .035, q + .035, -.009, -.006, z - .032, z + .002, mat(R.choice([(.95, .95, .92), (.95, .95, .92), (.9, .8, .1)]), .6))
        while t < L / 2 - .1:
            if fill == 'pack':
                k = R.randrange(64); a = R.uniform(.1, .2); h = R.uniform(.5, .9) * (step - .06)
                if R.random() < .3: a = .08; h = .13; [(can(t + a / 2 + i * (a + .006), .07 + j * .1, z, a / 2, h, k), step > .32 and can(t + a / 2 + i * (a + .006), .07, z + h, a / 2, h, k)) for i in range(4) if t + (i + 1) * (a + .006) < L / 2 for j in range(1)]; t += 4 * (a + .006)
                else:
                    for i in range(R.randint(2, 4)):
                        if t + a < L / 2 - .02: pack(t + a / 2, .12 + R.uniform(-.015, .015), z, a, .16, h, k, R.uniform(-.05, .05))
                        t += a + .008
            elif fill == 'bottle': c = R.choice([(.02, .05, .02), (.09, .03, .01), (.25, .3, .28), (.02, .02, .03), (.3, .14, .03)]); h = R.uniform(.24, .33); [bottle(t + .045 + i * .09, .1, z, h, .037, c) for i in range(R.randint(2, 4)) if t + .09 * i < L / 2 - .08]; t += .09 * (i_ := 3)
            elif fill == 'book':
                h = R.uniform(.18, .28); a = R.uniform(.02, .05); c = R.choice([(.35, .06, .05), (.05, .12, .25), (.6, .55, .42), (.08, .2, .12), (.12, .1, .09), (.55, .3, .08), (.7, .68, .62), (.2, .08, .2)]); box(t, t + a, .06, .06 + R.uniform(.14, .19), z, z + h, mat(c, .6)); R.random() < .6 and box(t + .004, t + a - .004, .058, .06, z + h * .7, z + h * .8, mat((.75, .62, .3), .4)); t += a + .002
            elif fill == 'record': c = tuple(R.uniform(.03, .7) for _ in range(3)); box(t, t + .008, .03, .33, z, z + .31, mat(c, .5)); t += .011
            else: fill(t + .15, .16, z); t += .34 + R.uniform(0, .1)
    if side or x or y:
        A = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(90 * side), 4, 'Z')
        for o in s.collection.objects:
            if o not in n: o.matrix_world = A @ o.matrix_world
def grouped(fn, x, y, yaw, z=0.):
    n = set(s.collection.objects); fn(); A = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z')
    for o in s.collection.objects:
        if o not in n: o.matrix_world = A @ o.matrix_world
WOOD = lambda t=(.8, .66, .5): mat(tex='Planks', size=1.6, tint=t, rough=.4)
def counter(x0, x1, y0, y1, front=None, top=(.85, .84, .8), h=.95): box(x0, x1, y0, y1, 0, h, front or WOOD()); box(x0 - .03, x1 + .03, y0 - .04, y1 + .03, h, h + .04, mat(top, .2))
def vitrine(x0, x1, y0, y1, fill, h=1.15, body=None):   # a lit glass case
    b = body or WOOD(); box(x0, x1, y0, y1, 0, .4, b); f = mat((.6, .6, .6), .25, 1.)
    for x in (x0, x1): [box(x - .012, x + .012, y - .012, y + .012, .4, h, f) for y in (y0, y1)]
    for z in (.76, h): box(x0, x1, y0, y1, z - .012, z, mat((.75, .82, .82), .1)); box(x0, x1, y0 - .008, y0, z - .015, z + .003, f)
    box(x0, x1, y1 - .02, y1, .4, h, mat((.9, .9, .88), .5)); box(x0 + .02, x1 - .02, y0 + .03, y0 + .05, h - .03, h - .014, mat((1, .92, .78), .5, 0., 12.))
    for z in (.4, .76): [fill(x, (y0 + y1) / 2, z) for x in np.arange(x0 + .16, x1 - .1, .27)]
def plants(L, z=0.):
    for x, y, k in L:
        n = R.choice(['potted_plant_01', 'potted_plant_02', 'potted_plant_04']); y = max(y, .1 + .36 * k) if NEAR else y; x = max(-W + .4 * k, min(W - .4 * k, x)); put(n, x, y, z, R.uniform(0, 360), k); z and NEAR and box(x - .2, x + .2, y - .2, y + .2, 0, z - .003, WOOD((.55, .42, .32)))   # up on a stand
def frames(L, side=0): [put(R.choice(['fancy_picture_frame_01', 'fancy_picture_frame_02', 'hanging_picture_frame_03']), x, y, z, 90 * side, k, hang=True) for x, y, z, k in L]
def ledge(m=None): box(-W, W, .02, .62, 0, .5, m or WOOD())
def neon(t, x, z, c, size=.32): cu = D.curves.new('t', 'FONT'); cu.body = t; cu.size = size; cu.align_x = 'CENTER'; cu.extrude = .004; cu.font = D.fonts.load(H + '/Content/Fonts/BebasNeue-Regular.ttf', check_existing=True); cu.fill_mode = 'BOTH'; cu.materials.append(mat(tuple(min(1, max(.02, v)) for v in c), .5, 0., 1.5)); o = add(D.objects.new('t', cu)); o.location = (x, .12, z); o.rotation_euler = (math.pi / 2, 0, 0)
def near(on=True): global NEAR; NEAR = on
FOOD = lambda L: (lambda x, y, z: [put(n := L[int((x * 7.3 + z * 3) * 10) % len(L)], x, y + j * .11 - .08, z, R.uniform(-30, 30), 1.) for j in range(2)])
def cakestand(x, y, z, n): cyl(x, y, z, z + .015, .09, mat((.85, .85, .83), .2)); cyl(x, y, z, z + .14, .018, mat((.85, .85, .83), .2)); cyl(x, y, z + .14, z + .155, .16, mat((.85, .85, .83), .2)); put(n, x, y, z + .155, R.uniform(0, 90), 1.15)
# ---------------------------------------------------------------- shops
def bakery():
    shell((.82, .74, .62), mat(tex='Limestone', size=2.4, rough=.35), back=mat(tex='Brick', size=2.4, tint=(1.1, 1.05, 1), rough=.8)); light((1, .82, .6), 9); vitrine(-1.9, 1.0, 2.7, 3.3, FOOD(['croissant', 'carrot_cake', 'croissant', 'strawberry_chocolate_cake'])); counter(1.05, 1.9, 2.7, 3.3); put('CashRegister_01', 1.5, 3.0, .99, 0, .8)
    def loaf(x, y, z): put('wicker_basket_01', x, .17, z, 0, .85); [put('croissant', x + R.uniform(-.09, .09), .17 + R.uniform(-.06, .06), z + .05 + i * .02, R.uniform(0, 360), 1.2) for i in range(6)]
    shelves(-.6, 4.62, 3.4, 0, 2.2, .46, .36, loaf, (.42, .27, .15)); put('CoffeeCart_01', 1.7, 4.5, 0); picture(1.75, 4.97, 2.1, 1.1, .9, words(['FRESH TODAY', 'PAN DULCE  2.50', 'CROISSANT  3', 'COFFEE  2'], (24, 26, 25), (238, 232, 214), 640, 520, (120, 84, 50))); put('round_wooden_table_01', -1.7, 1.6, 0, 0, .7); put('dining_chair_02', -1.1, 1.7, 0, 90); put('dining_chair_02', -2.2, 1.5, 0, -90); [pendant(x, 2.9, 2.0, e=22) for x in (-1.3, 0, 1.3)]
    near(); ledge(); [cakestand(x, .32, .5, n) for x, n in ((-1.9, 'strawberry_chocolate_cake'), (-.9, 'carrot_cake'), (.95, 'strawberry_chocolate_cake'))]; put('wicker_basket_01', .1, .32, .5, 10, 1.5); [put('croissant', .1 + R.uniform(-.17, .17), .32 + R.uniform(-.1, .1), .55 + i * .012, R.uniform(0, 360), 1.35) for i in range(16)]; put('wicker_basket_01', 1.85, .32, .5, -8, 1.5); [put('croissant', 1.85 + R.uniform(-.17, .17), .32 + R.uniform(-.1, .1), .55 + i * .012, R.uniform(0, 360), 1.35) for i in range(16)]
def diner():
    shell((.7, .22, .13), mat(tex='Limestone', size=1.6, tint=(.8, .76, .7), rough=.3), back=mat((.86, .8, .66), .7)); light((1, .84, .62), 9); box(-W, -W + .03, 0, Q, 0, 1.1, mat((.86, .83, .76), .25)); box(W - .03, W, 0, Q, 0, 1.1, mat((.86, .83, .76), .25)); counter(-2.0, 2.0, 4.0, 4.5, mat((.55, .1, .06), .3)); put('CashRegister_01', 1.6, 4.25, .99, 0, .8); [put('bar_chair_round_01', x, 3.6, 0) for x in (-1.5, -.75, 0, .75)]
    picture(0, 4.97, 2.3, 3.6, .8, words(['TACOS  2.75    BURRITO  8    BOWL  9.50', 'SOUP  7    SLICE  3.50    SODA  2'], (250, 238, 210), (150, 30, 16), 1800, 400), glow=1.2); put('vintage_microwave', -1.4, 4.75, .95, 0, .8); [(put('CoffeeTable_01' if 0 else 'WoodenTable_01', x, y, .0, 90, .001) if 0 else (box(x - .38, x + .38, y - .38, y + .38, .72, .75, mat((.82, .78, .7), .25)), cyl(x, y, 0, .72, .035, mat((.05, .05, .05), .4)), cyl(x, y, 0, .02, .25, mat((.05, .05, .05), .4)), bottle(x + .1, y, .75, .17, .025, (.5, .05, .02)), can(x - .05, y + .1, .75, .035, .1), put('dining_chair_02', x - .6, y, 0, 90), put('dining_chair_02', x + .6, y, 0, -90))) for x in (-1.3, 1.3) for y in (1.3, 2.7)]
    frames([(-2.46, 2.0, 1.9, 1.2), (-2.46, 3.2, 1.9, 1.1)], 1); frames([(2.46, 2.0, 1.9, 1.2), (2.46, 3.2, 1.9, 1.)], -1); [pendant(x, y, 1.9, 'hanging_industrial_lamp' if 0 else 'modern_ceiling_lamp_01', 16) for x in (-1.3, 1.3) for y in (1.3,)]
    near(); plants([(-2.15, .35, 1.1), (2.15, .35, 1.0)], 0.3); box(-W, W, .02, .3, 0, .3, WOOD((.4, .3, .22))); picture(1.1, .1, 1.95, .8, .5, words(['TRY THE', 'GREEN ONE'], (250, 238, 210), (150, 30, 16), 640, 400, (150, 30, 16))); neon('OPEN', -1.0, 2.15, (1, .06, .03))
def music():
    shell((.12, .11, .13), back=mat(tex='Brick', size=2.4, rough=.8), tiles=False); light((1, .8, .58), 9, 'none', [(-1.2, 1.5, 2.7, 60), (1.2, 1.5, 2.7, 60), (0, 3.6, 2.7, 80)]); k = WOOD((.75, .55, .36))
    for y in (1.9, 3.1):
        for x in (-1.5, 1.5):
            box(x - .75, x + .75, y - .3, y + .3, 0, .62, k)
            for i in range(4):
                for j in range(14): c = tuple(R.uniform(.15, .85) ** 2.2 for _ in range(3)); o = box(x - .7 + i * .36, x - .7 + i * .36 + .31, y - .26 + j * .035, y - .255 + j * .035, .56, .9 - j * .008, mat(c, .4))
    [picture(x - .7 + i * .36 + .155, y - .27, .71, .31, .31, T + 'Posters.jpg', (.02 + .5 * (i % 2), .25 * ((i + j) % 4), .15 + .5 * (i % 2), .25 * ((i + j) % 4) + .24)) for j, (x, y) in enumerate(((-1.5, 1.9), (1.5, 1.9), (-1.5, 3.1), (1.5, 3.1))) for i in range(4)]
    [put('Ukulele_01', -2.0 + i * .5, 4.93, 1.55, 0, 1.7) for i in range(9)]; picture(-2.47, 2.4, 1.9, .7, .9, T + 'Posters.jpg', (0, .5, .22, .75), 1); [picture(2.47, 1.4 + i * .75, 1.9, .6, .6, T + 'Products.jpg', (i / 8, .125 * i, i / 8 + .125, .125 * i + .125), -1) for i in range(4)]; [picture(-2.47, 1.0 + i * .6, 2.1 - .5 * (i % 2), .42, .42, T + 'Products.jpg', (.5 + i / 8, .25, .625 + i / 8, .375), 1) for i in range(2)]; counter(-.9, .9, 4.0, 4.5, k); put('boombox', -.4, 4.25, .99, 10); put('CashRegister_01', .5, 4.25, .99, 0, .7)
    near(); ledge(k); put('boombox', -1.8, .33, .5, 12, 1.1); [put('Ukulele_01', x, .36, .5, R.uniform(-14, 14), 1.75, tilt=-8) for x in (-.9, -.35, 1.3)]; put('cassette_player', .25, .3, .5, 10, 1.6); [picture(.75 + i * .02, .2 + i * .05, .66, .31, .31, T + 'Products.jpg', (i / 8, .875, i / 8 + .125, 1)) for i in range(3)]; put('boombox', 2.0, .35, .5, -14)
def laundry():
    shell((.62, .76, .74), mat(tex='Limestone', size=1.2, tint=(.95, .95, .92), rough=.25)); light((.93, 1, .95), 16, 'tube')
    def row(x, side, n=6):
        def one():
            for i in range(n):
                a = (i - n / 2 + .5) * .72; box(a - .34, a + .34, 0, .7, 0, 1.0, mat((.86, .87, .87), .22)); cyl(a, .52, -.03, .0, .235, mat((.62, .63, .65), .18, 1.), axis='y'); cyl(a, .52, -.036, -.02, .17, mat((.03, .04, .05), .05), axis='y'); box(a - .3, a + .3, -.012, 0, .84, .96, mat((.12, .22, .36), .3)); cyl(a + .2, .9, -.03, 0, .03, mat((.8, .8, .8), .2), axis='y')
                box(a - .34, a + .34, 0, .7, 1.02, 1.9, mat((.86, .87, .87), .22)); cyl(a, 1.5, -.03, .0, .27, mat((.62, .63, .65), .18, 1.), axis='y'); cyl(a, 1.5, -.036, -.02, .21, mat((.04, .045, .05), .05), axis='y')
        grouped(one, x, 2.6, 90 * side)
    row(-1.75, 1); row(1.75, -1); box(-.45, .45, 1.6, 3.6, .84, .88, mat((.85, .85, .82), .3)); [box(x - .02, x + .02, y - .02, y + .02, 0, .84, mat((.5, .5, .5), .3, 1.)) for x in (-.4, .4) for y in (1.7, 3.5)]; put('wicker_basket_01', 0, 2.2, .88, 20, 1.6); put('all_purpose_cleaner', .2, 2.9, .88); picture(0, 4.97, 1.9, 2.2, .9, words(['WASH  3.50   DRY  .50', 'LAST LOAD 9 PM'], (240, 244, 240), (20, 70, 120), 1100, 450)); [put('plastic_monobloc_chair_01', x, 4.5, 0) for x in (-.75, 0, .75)]; put('wall_clock', 0, 4.98, 2.6, 0, 1.3, hang=True)
    near(); [put('plastic_monobloc_chair_01', x, .5, 0, 180 + R.uniform(-8, 8)) for x in (-1.7, -.95, 1.4)]; put('wicker_basket_02', .5, .45, 0, 0, 1.7); neon('24 HOURS', .1, 2.2, (.1, .5, 1), .3); put('WetFloorSign_01', 2.1, .5, 0, 20)
def flowers():
    shell((.75, .78, .68), mat(tex='Concrete', size=3, rough=.6), back=mat(tex='Planks', size=2, tint=(.6, .68, .55), rough=.7), tiles=False); light((1, .92, .78), 17)
    def bunch(x, y, z, k=1.):
        cyl(x, y, z, z + .34 * k, .1 * k, mat((.45, .47, .47), .35, 1.), .13 * k); c = R.choice([(.75, .05, .12), (.85, .35, .5), (.9, .8, .72), (.85, .6, .05), (.35, .12, .5), (.9, .35, .08)])
        for i in range(34):
            a, r = R.uniform(0, 6.3), .2 * k * math.sqrt(R.random()); px, py, pz = x + r * math.cos(a), y + r * math.sin(a), z + (.62 + R.uniform(-.06, .08) - r * .5) * k; g = tuple(v * R.uniform(.7, 1.15) for v in c); [mesh([(px, py, pz)] + [(px + .035 * k * math.cos(t + q) * (1.2 - q), py + .035 * k * math.sin(t + q) * (1.2 - q), pz + .012 + q * .02) for t in (0, 1.05, 2.1, 3.14, 4.2, 5.2)], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5), (0, 5, 6), (0, 6, 1)], mat(tuple(round(v, 1) for v in g), .6)) for q in (0, .5)]
            q = x + r * .5 * math.cos(a), y + r * .5 * math.sin(a); mesh([(q[0] - .01, q[1], z + .3 * k), (q[0] + .01, q[1], z + .3 * k), (px + .03 * k, py, pz - .05 * k), (px, py, pz)], [(0, 1, 2, 3)], mat((.1, .25, .06), .6))
    for j, (y, z) in enumerate(((3.1, .0), (3.55, .35), (4.0, .7), (4.45, 1.05))): z and box(-1.9, .9, y - .22, y + .3, 0, z, WOOD((.6, .5, .4))); [bunch(x, y, z, R.uniform(.8, 1)) for x in np.arange(-1.7, .9, .42)]
    counter(1.2, 2.3, 3.2, 3.8, WOOD((.7, .6, .5))); put('CashRegister_01', 1.8, 3.5, .99, 0, .7); plants([(-2.1, 1.3, 1.2), (-2.1, 2.1, 1.3), (2.1, 1.2, 1.2), (2.0, 2.2, 1.1), (1.6, 4.5, 1.3)]); picture(1.75, 4.97, 2.0, .9, .9, words(['ROSES', '12 FOR 20', 'WE DELIVER'], (28, 34, 28), (240, 236, 220), 512, 512, (110, 80, 50)))
    near(); [bunch(x, .4, .02 + .26 * (i % 2), 1.15) for i, x in enumerate(np.arange(-2.1, 2.3, .55))]; box(-W, W, .15, .62, 0, .02, WOOD()); [box(x - .19, x + .19, .23, .59, .02, .28, WOOD((.62, .5, .38))) for i, x in enumerate(np.arange(-2.1, 2.3, .55)) if i % 2]
def salon():
    shell((.86, .8, .78), mat(tex='Limestone', size=1.8, tint=(.55, .53, .52), rough=.2), back=mat((.16, .24, .25), .6)); light((1, .93, .84), 12)
    for y in (1.5, 2.8, 4.1): put('BarberShopChair_01', -1.35, y, 0, -60); put('ornate_mirror_01', -2.47, y, 1.6, 90, 1.5, hang=True); box(-W, -W + .35, y - .45, y + .45, .84, .88, mat((.8, .78, .74), .2)); [bottle(-2.32, y + a, .88, .2, .03, c) for a, c in ((-.3, (.1, .4, .5)), (-.2, (.7, .7, .7)), (.3, (.5, .1, .2)))]; box(-W + .01, -W + .04, y - .5, y - .46, 1.2, 2.1, mat((1, .9, .75), .5, 0., 8.)); box(-W + .01, -W + .04, y + .46, y + .5, 1.2, 2.1, mat((1, .9, .75), .5, 0., 8.))
    put('sofa_02', 1.95, 2.3, 0, -90, .9); put('modern_coffee_table_01', 1.05, 2.3, 0); counter(.5, 2.2, 4.1, 4.5, WOOD((.5, .38, .3))); put('CashRegister_01', 1.7, 4.3, .99, 0, .7); picture(.9, 4.97, 2.0, 1.4, .9, words(['CUT  25', 'SHAVE  15', 'COLOR  60', 'NAILS  20'], (30, 44, 46), (240, 224, 200), 700, 450)); put('wall_clock', -.8, 4.98, 2.1, 0, 1.4, hang=True); plants([(2.15, 3.6, 1.1)])
    near(); [cyl(x, .2, 1.0, 1.6, .075, mat(c, .2)) for x in (-2.2,) for c in ((.9, .9, .9),)]; [mesh([(-2.2 + .078 * math.cos(a + t * 6), .2 + .078 * math.sin(a + t * 6), 1.0 + .6 * t + d) for t in np.linspace(0, .9, 24) for d in (0, .05)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(23)], mat(c, .3)) for a, c in ((0, (.7, .03, .03)), (3.14, (.04, .08, .4)))]; put('mid_century_lounge_chair', 1.7, .65, 0, 200, .85); plants([(.8, .4, 1.0)]); neon('OPEN', -.9, 2.15, (1, .1, .35))
def pawn():
    shell((.78, .72, .55), ('Planks', 2.2, (.6, .5, .42))); light((1, .95, .85), 14, 'tube'); goods = ['Television_01', 'boombox', 'Camera_01', 'television_02', 'vintage_electric_kettle', 'vintage_video_camera', 'cassette_player', 'marble_bust_01', 'classic_laptop', 'gaming_console', 'vintage_microwave']; small = {'Camera_01': 1.1, 'vintage_video_camera': 1.6, 'cassette_player': 1.2, 'marble_bust_01': .75, 'vintage_microwave': .4, 'Television_01': .75, 'television_02': .85, 'boombox': .75, 'classic_laptop': .6}
    item = lambda x, y, z: put(n := R.choice(goods), x + .1, .17, z, R.uniform(-15, 15), small.get(n, 1)); shelves(-W + .37 if 0 else -2.1, 2.8, 3.8, 1, 2.3, .52, .38, item); shelves(2.1, 2.8, 3.8, -1, 2.3, .52, .38, item); vitrine(-1.4, 1.4, 3.7, 4.2, lambda x, y, z: put(R.choice(['Camera_01', 'vintage_video_camera', 'round_spectacles', 'cassette_player', 'gamepad']), x, y, z + .01, R.uniform(-20, 20), 1.)); put('CashRegister_01', 1.0, 3.95, 1.15, 0, .7); [put('Ukulele_01', x, 4.93, 1.7, 0, 1.6) for x in np.arange(-1.3, 1.4, .45)]; put('antique_katana_01', 0, 4.9, 1.45, 0, .001); picture(0, 4.97, 2.75 - .1, 2.6, .36, words(['WE BUY GOLD   CAMERAS   GUITARS'], (190, 26, 20), (255, 240, 200), 1600, 220), glow=1)
    near(); ledge(mat((.12, .05, .05), .7)); [put(n, x, .33, .5, a, k) for n, x, a, k in (('Television_01', -2.0, 12, 1), ('Camera_01', -1.35, 0, 1.5), ('Ukulele_01', -.9, 8, 1.8), ('boombox', -.25, -8, .9), ('vintage_video_camera', .45, 10, 2), ('classic_laptop', 1.0, -10, .8), ('marble_bust_01', 1.55, 14, 1.0), ('gaming_console', 2.05, -12, 1.2))]; neon('CASH', 0, 2.15, (.1, 1, .25), .38)
def books():
    shell((.36, .26, .2), ('Planks', 2.2, (.7, .55, .42)), tiles=False); light((1, .82, .58), 9, 'none', [(-1.1, 1.4, 2.6, 60), (1.1, 1.4, 2.6, 60), (0, 3.6, 2.6, 70)]); c = (.3, .18, .1); shelves(-2.1, 2.6, 4.4, 1, 2.75, .36, .3, 'book', c); shelves(2.1, 2.6, 4.4, -1, 2.75, .36, .3, 'book', c); shelves(0, 4.62, 4.2, 0, 2.75, .36, .3, 'book', c)
    box(-.6, .6, 1.8, 2.9, 0, .78, WOOD((.6, .45, .32))); [([box(x, x + .2, y, y + .15, .78 + i * .03, .807 + i * .03, mat(tuple(R.uniform(.15, .8) ** 2.4 for _ in range(3)), .5)) for i in range(R.randint(2, 7))]) for x in (-.5, -.12, .28) for y in (1.9, 2.2, 2.55)]; put('ArmChair_01', -1.1, 3.9, 0, 20); put('side_table_01', -.4, 4.2, 0); pendant(0, 2.3, 1.9, e=26); put('ladder_sectioned_01', 1.65, 3.2, 0, -80)
    near(); ledge(); [([box(x + R.uniform(-.02, .02), x + .24, .2, .4, .5 + i * .035, .532 + i * .035, mat(tuple(R.uniform(.15, .8) ** 2.4 for _ in range(3)), .5)) for i in range(n)], picture(x + .12, .16, .5 + n * .035 + .13, .19, .26, T + 'Posters.jpg', (.02 + .5 * (j % 2), .25 * (j % 4), .22 + .5 * (j % 2), .25 * (j % 4) + .25)) if j % 2 == 0 else None) for j, (x, n) in enumerate(((-2.2, 5), (-1.5, 9), (-.9, 4), (-.1, 7), (.55, 5), (1.2, 10), (1.8, 5)))]; put('book_encyclopedia_set_01', .1, .45, .85, 0, .0001); plants([(2.25, .35, .55)], .5)
def liquor():
    shell((.8, .78, .7), mat(tex='Limestone', size=1.6, rough=.3)); light((1, .97, .9), 15, 'tube'); c = (.35, .22, .13); shelves(-2.1, 2.7, 4.2, 1, 2.4, .42, .34, 'bottle', c); shelves(0, 4.62, 2.9, 0, 2.4, .42, .34, 'bottle', c)
    def fridge():
        for i in range(4):
            a = (i - 1.5) * .8; box(a - .38, a + .38, .1, .6, .1, 2.2, mat((.08, .08, .09), .4)); [box(a - .36, a + .36, .02, .5, z - .01, z, mat((.7, .7, .7), .3)) for z in (.3, .68, 1.06, 1.44, 1.82)]; [can(a - .3 + j * .1, .12, z, .033, .12, 3 + i * 9) or can(a - .3 + j * .1, .12, z + .12, .033, .12, 3 + i * 9) for z in (.3, .68, 1.06, 1.44, 1.82) for j in range(7)]; box(a - .37, a - .34, .0, .02, .2, 2.15, mat((.95, .98, 1), .5, 0., 10.))
    grouped(fridge, 1.9, 2.7, -90); [(box(x - .3, x + .3, y - .2, y + .2, 0, .28 * n, mat(tex='Planks', size=1, tint=(.8, .65, .45), rough=.7)), [bottle(x - .2 + i * .1, y, .28 * n, .3, .037) for i in range(5)]) for x, y, n in ((-.4, 1.9, 2), (.35, 2.0, 3), (0, 3.1, 2))]; picture(-.0, 4.97, 2.7, 2.6, .4, words(['WINE   BEER   SPIRITS   ICE'], (20, 60, 34), (250, 230, 170), 1500, 230), glow=.8)
    near(); ledge(); [bottle(x, .3 + .08 * (i % 2), .5, .33, .04) for i, x in enumerate(np.arange(-2.2, -.6, .13))]; put('Barrel_01', 1.7, .4, 0, 0, .001); [(pack(x, .3, .5, .24, .2, .3, k), pack(x + .1, .32, .8, .24, .2, .3, k)) for x, k in ((.3, 3), (.9, 23), (1.5, 5))]; neon('COLD BEER', 0, 2.2, (.1, .45, 1), .34); neon('OPEN', 1.7, 1.7, (1, .06, .03), .24)
def tattoo():
    shell((.05, .05, .055), mat(tex='Concrete', size=2.6, tint=(.5, .5, .5), rough=.3), back=mat((.28, .03, .03), .6), tiles=False); light((1, .85, .68), 9, 'none', [(-1.1, 1.6, 2.7, 70), (1.1, 1.6, 2.7, 70), (0, 3.7, 2.7, 90)]); put('BarberShopChair_01', -.9, 2.6, 0, -30); put('vintage_day_bed', 1.2, 3.9, 0, 0, .001); box(.6, 2.0, 3.0, 3.6, .55, .68, mat((.02, .02, .02), .3)); [box(x - .03, x + .03, 3.27, 3.33, 0, .55, mat((.6, .6, .6), .25, 1.)) for x in (.8, 1.8)]; put('industrial_storage_cart', -2.0, 3.9, 0, 60, .75); put('ornate_mirror_01', 0, 4.98, 1.7, 0, 1.8, hang=True)
    [picture(x, 4.97, z, .36, .46, words([t], (236, 228, 208), (20, 18, 18), 360, 460, (20, 18, 18))) for x, z, t in ((-2, 2.2, 'ROSE'), (-1.5, 2.2, 'MOM'), (-1, 2.2, 'L.A.'), (1, 2.2, 'LUCK'), (1.5, 2.2, 'NO'), (2, 2.2, 'YES'), (-2, 1.6, '13'), (-1.5, 1.6, 'SOL'), (-1, 1.6, 'ACE'), (1, 1.6, 'KING'), (1.5, 1.6, '213'), (2, 1.6, 'MAR'))]; [picture(-2.47, 1.0 + i * .5, 1.8, .36, .5, words([t], (236, 228, 208), (120, 14, 14), 360, 500, (20, 18, 18)), side=1) for i, t in enumerate(('XX', 'OLD', 'NEW', 'EYE', 'SUN', 'SEA'))]; put('sofa_02', 1.85, 1.7, 0, -90, .85)
    near(); put('modern_arm_chair_01', -1.8, .7, 0, 190, .9); plants([(2.0, .4, 1.2)]); put('marble_bust_01', 1.2, .35, .5, 0, 1.1); box(.9, 1.5, .1, .6, 0, .5, mat((.03, .03, .03), .4)); neon('TATTOO', -.2, 2.1, (1, .03, .05), .42)
def clothes():
    shell((.84, .82, .78), ('Planks', 2.2, (1.0, .92, .82)), back=mat(tex='Brick', size=2.4, tint=(1.5, 1.45, 1.4), rough=.8), tiles=False); light((1, .9, .76), 11, 'none', [(-1.3, 1.6, 2.7, 80), (1.3, 1.6, 2.7, 80), (0, 3.7, 2.7, 90)]); steel = mat((.1, .1, .1), .3, 1.)
    def rack(L=1.5):
        cyl(0, 1.5, -L / 2, L / 2, .015, steel, axis='x'); [box(a - .015, a + .015, -.015, .015, 0, 1.5, steel) for a in (-L / 2, L / 2)]
        for a in np.arange(-L / 2 + .06, L / 2, .055):
            c = R.choice([(.06, .1, .22), (.5, .48, .42), (.3, .05, .06), (.08, .08, .08), (.35, .28, .16), (.1, .2, .14), (.65, .6, .55), (.45, .2, .08)]); h = R.uniform(.55, .85); n = 7; V = []
            for i in range(n): t = i / (n - 1); w = .23 * (.35 + .65 * min(1, t * 4)); V += [(a + .012 * math.sin(t * 9 + a * 50), -w, 1.44 - h * t), (a + .02 * math.sin(t * 7 + a * 90), w, 1.44 - h * t)]
            mesh(V, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], mat(c, .85), smooth=True)
    [grouped(rack, x, y, a) for x, y, a in ((-1.9, 2.0, 90), (-1.9, 3.7, 90), (1.9, 2.0, 90), (1.9, 3.7, 90), (0, 3.2, 0))]; counter(-.8, .8, 4.2, 4.6); put('CashRegister_01', .4, 4.4, .99, 0, .7); dummy('Suit', 0, 2.1); put('vintage_suitcase', -1.0, 4.6, 0, 0, .0001); put('ornate_mirror_01', -1.6, 4.98, 1.3, 0, 2.2, hang=True); put('ornate_mirror_01', 1.6, 4.98, 1.3, 0, 2.2, hang=True)
    near(); box(-W, W, .02, .75, 0, .22, WOOD((1, .95, .9))); dummy('Jacket', -1.7, .42, .22, 8); dummy('Office', -.75, .42, .22, -10); dummy('Hoodie', .95, .42, .22, 6); dummy('Pink', 1.8, .42, .22, -12); put('vintage_suitcase', .1, .4, .22, 0, .75, pick=tuple(range(4)))
def optical():
    shell((.88, .89, .9), mat((.7, .7, .7), .15), back=mat((.1, .25, .34), .5)); light((.96, .98, 1), 8); white = mat((.9, .9, .9), .2)
    def rows():
        for z in (1.0, 1.35, 1.7, 2.05): box(-1.9, 1.9, 0, .16, z - .02, z, mat((.8, .86, .88), .1)); box(-1.9, 1.9, .14, .15, z - .06, z - .03, mat((1, .97, .9), .5, 0., 2.5)); [put('round_spectacles', x, .07, z, 0, 1.25) for x in np.arange(-1.75, 1.8, .29)]
        box(-1.9, 1.9, 0, .3, 0, .7, white)
    grouped(rows, -2.45 + .25, 2.7, 90); grouped(rows, 2.45 - .25, 2.7, -90); vitrine(-1.2, 1.2, 3.6, 4.1, lambda x, y, z: put(R.choice(['Camera_01', 'round_spectacles', 'portable_cassette_player']), x, y, z + .01, R.uniform(-15, 15), 1.1), body=white); picture(0, 4.97, 2.1, 2.6, 1.0, T + 'Posters.jpg', (0, .75, .5, 1), glow=.6); box(-.5, .5, 1.7, 2.5, .72, .75, white); [box(x - .02, x + .02, y - .02, y + .02, 0, .72, white) for x in (-.45, .45) for y in (1.75, 2.45)]; put('dining_chair_02', 0, 2.9, 0, 0); put('classic_laptop', -.2, 2.1, .75, 180, .7)
    near(); [(box(x - .22, x + .22, .15, .55, 0, h, white), blob(x, .35, .5, .46)) for x, h in ((-2.0, .9), (-1.4, .65), (-.8, .8), (.8, .8), (1.4, .65), (2.0, .9))]; [put(n, x, .35, h, a, k) for n, x, h, a, k in (('Camera_01', -2.0, .9, 10, 1.9), ('round_spectacles', -1.4, .67, 0, 2.2), ('Camera_01', -.8, .8, -12, 1.9), ('vintage_video_camera', .8, .8, 12, 2.2), ('round_spectacles', 1.4, .67, 0, 2.2), ('Camera_01', 2.0, .9, -10, 1.9))]
def discount():
    shell((.86, .85, .8), mat(tex='Limestone', size=1.6, rough=.3)); light((.98, 1, .96), 16, 'tube'); shelves(-2.1, 2.8, 4.2, 1, 2.2); shelves(2.1, 2.8, 4.2, -1, 2.2); shelves(0, 4.62, 3.2, 0, 2.2); shelves(-.0, 2.1, 1.7, 0, 1.5, .34); picture(0, 4.97, 2.62, 3.4, .5, words(['EVERYTHING 99¢ OR A LITTLE MORE'], (250, 214, 40), (180, 20, 20), 1800, 260), glow=.8); [picture(x, 1.6 + i * 1.1, 2.6, .5, .3, words(['SALE'], (200, 24, 20), 'white', 300, 180)) for i, x in enumerate((-.9, .9))]
    near(); [(pack(x + R.uniform(-.02, .02), .35, z * .3, .3, .26, .3, k + z), z or blob(x, .35, .34, .3)) for x, k, n in ((-2.2, 0, 3), (-1.88, 9, 2), (-1.2, 17, 3), (-.88, 25, 2), (.9, 33, 2), (1.22, 41, 3), (1.9, 52, 3), (2.22, 60, 2)) for z in range(n)]; put('plastic_crate_02', .1, .4, 0, 5); [put('bananas', .1, .4, .2, 30, 1.2, pick='big')]; picture(-1.5, .08, 1.95, .95, .6, words(['2 FOR 1', 'ALL SOAP'], (200, 24, 20), 'white', 600, 380)); picture(1.4, .08, 1.95, .95, .6, words(['BIG', 'SAVINGS'], (250, 214, 40), (170, 20, 20), 600, 380))
def gym():
    shell((.6, .62, .64), mat((.035, .035, .04), .7), back=mat((.55, .6, .62), .03, 1.), tiles=False); light((.95, .98, 1), 14, 'tube'); st = mat((.08, .08, .09), .35, .8); red = mat((.65, .05, .03), .4); ch = mat((.75, .76, .78), .2, 1.)
    def bench(): box(-.15, .15, -.6, .6, .42, .5, mat((.02, .02, .02), .35)); [box(-.03, .03, y - .03, y + .03, 0, .42, st) for y in (-.5, .5)]; [box(x - .03, x + .03, .5, .56, 0, 1.15, red) for x in (-.55, .55)]; cyl(.53, 1.15, -1.0, 1.0, .014, ch, axis='x'); [cyl(.53, 1.15, a, a + .035, r, st, axis='x') for r, a in ((.22, .72), (.22, .77), (.15, .82), (.22, -.76), (.22, -.81), (.15, -.86))]
    [grouped(bench, x, y, 0) for x, y in ((-1.2, 2.3), (1.2, 2.3))]
    def cage(): [box(x - .035, x + .035, y - .035, y + .035, 0, 2.3, red) for x in (-.6, .6) for y in (-.5, .5)]; [box(-.6, .6, y - .03, y + .03, 2.24, 2.3, red) for y in (-.5, .5)]; cyl(-.55, 1.4, -1.05, 1.05, .015, ch, axis='x'); [cyl(-.55, 1.4, a, a + .04, .225, st, axis='x') for a in (.75, .8, -.79, -.84)]
    grouped(cage, 0, 3.9, 0)
    def bells():
        for z in (.35, .75): box(-1.4, 1.4, 0, .35, z - .03, z, st); [(cyl(a, z + .07, .03, .09, .065, st, axis='y'), cyl(a, z + .07, .2, .26, .065, st, axis='y'), cyl(a, z + .07, .08, .21, .015, ch, axis='y')) for a in np.arange(-1.3, 1.35, .19)]
        [box(a - .03, a + .03, 0, .35, 0, .8, st) for a in (-1.4, 1.4)]
    grouped(bells, -2.12, 3.6, 90); grouped(bells, 2.12, 3.6, -90)
    near()
    def mill(): box(-.38, .38, -.9, .7, .05, .2, st); box(-.27, .27, -.85, .6, .2, .21, mat((.02, .02, .02), .6)); [box(x - .03, x + .03, .5, .58, .2, 1.3, ch) for x in (-.36, .36)]; box(-.38, .38, .45, .6, 1.2, 1.42, st); box(-.2, .2, .44, .45, 1.24, 1.38, mat((.1, .6, .9), .4, 0., 2.)); [box(x - .02, x + .02, -.1, .55, .98, 1.02, st) for x in (-.36, .36)]
    [(grouped(mill, x, .95, 180), blob(x, .95, .85, 1.7)) for x in (-1.6, -.5, 1.4)]; picture(.45, .08, 2.15, .7, .45, words(['JOIN', '19 A MONTH'], (200, 24, 20), 'white', 560, 360))
def juice():
    shell((.96, .86, .62), mat(tex='Limestone', size=1.6, rough=.3), back=mat((.2, .42, .2), .6)); light((1, .93, .8), 12); tile = mat((.93, .92, .88), .15); counter(-2.0, 1.6, 3.0, 3.5, tile); F = ['food_apple_01', 'lemon', 'food_lime_01', 'food_kiwi_01', 'food_pomegranate_01', 'food_avocado_01']
    def heap(n, x, y, z, w=.22, q=22, k=1.1): [put(n, x + R.uniform(-w, w), y + R.uniform(-.13, .13), z + i // 8 * .055, R.uniform(0, 360), k) for i in range(q)]
    for i, n in enumerate(F[:5]): x = -1.75 + i * .62; box(x - .28, x + .28, 3.0, 3.36, .99, 1.02, WOOD()); heap(n, x, 3.2, 1.02)
    put('CashRegister_01', 1.35, 3.25, .99, 0, .7); picture(0, 4.97, 2.25, 3.4, 1.0, words(['GREEN 7   CITRUS 6   ROOT 7', 'ADD GINGER 1   LARGE 2'], (24, 40, 26), (248, 240, 214), 1700, 500), glow=.7); shelves(0, 4.6, 3.6, 0, 1.6, .45, .3, 'bottle', (.8, .75, .62)); [put('bar_chair_round_01', x, 2.5, 0) for x in (-1.4, -.6, .2, 1.0)]; [pendant(x, 3.2, 2.1, e=20) for x in (-1.3, 0, 1.3)]; plants([(2.1, 2.0, 1.2), (2.15, 3.9, 1.3)])
    near(); ledge(WOOD((1, .85, .65))); [(put('plastic_crate_02' if i % 2 else 'plastic_crate_01', x, .33, .5, 0, .95), heap(n, x, .33, .66, .16, 20, 1.15)) for i, (x, n) in enumerate(zip((-2.05, -1.4, -.75, .8, 1.4, 2.05), F))]; put('bananas', .05, .33, .5, 20, 1.3, pick='big')
def lease():
    shell((.74, .73, .7), mat(tex='Concrete', size=3, rough=.5), tiles=False, skirt=False); light((1, .95, .85), 6, 'none', [(0, 2.4, 2.6, 60)]); put('ladder_sectioned_01', -1.2, 3.6, 0, 15); [put('cardboard_box_01', x, y, z, a) for x, y, z, a in ((1.4, 4.1, 0, 10), (1.85, 4.2, 0, -8), (1.6, 4.15, .34, 25), (-.2, 4.4, 0, 40))]; [cyl(x, y, 0, .3, .14, mat(c, .4)) for x, y, c in ((-.7, 3.2, (.8, .8, .78)), (-.35, 3.4, (.2, .3, .45)))]; box(.6, .66, 4.86, 4.96, 0, 2.6, WOOD()); box(.9, .96, 4.86, 4.96, 0, 2.6, WOOD()); put('WoodenTable_01', 1.6, 2.4, 0, 80)
    near(); picture(-.9, .06, 1.7, 1.5, 1.05, words(['FOR LEASE', '1,150 SQ FT', '555 0142'], (244, 240, 232), (190, 24, 20), 900, 630, (190, 24, 20)))
# ---------------------------------------------------------------- homes
def rug(x, y, w, d, c): box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0, .015, mat(c, .95)); box(x - w / 2 + .1, x + w / 2 - .1, y - d / 2 + .1, y + d / 2 - .1, .015, .017, mat(tuple(v * .55 for v in c), .95))
def lampstand(x, y, e=35): cyl(x, y, 0, .02, .14, mat((.1, .1, .1), .4)); cyl(x, y, 0, 1.45, .012, mat((.1, .1, .1), .4)); cyl(x, y, 1.4, 1.68, .19, mat((1, .74, .42), .8, 0., 4.), .14); l = D.lights.new('l', 'POINT'); l.energy = e; l.color = (1, .7, .4); l.shadow_soft_size = .15; o = add(D.objects.new('l', l)); o.location = (x, y, 1.85)
def living(k):
    shell([(.66, .7, .62), (.8, .72, .62), (.3, .36, .4)][k], ('Planks', 2.2, [(1, .9, .8), (.7, .55, .42), (.9, .8, .7)][k]), tiles=False); light((1, .82, .6), 0, 'none', [(0, 2, 2.7, 45)]); rug(0, 2.2, 2.8, 1.9, [(.5, .3, .2), (.25, .3, .36), (.6, .55, .45)][k]); put(['sofa_03', 'sofa_02', 'Sofa_01'][k], 0, 3.45, 0, 0, [.95, 1.05, 1.15][k]); put('throw_pillows_01', -.5, 3.35, .42, 0, .8); put(['modern_coffee_table_01', 'CoffeeTable_01', 'coffee_table_round_01'][k], 0, 2.2, 0, 90 * (k == 0)); put('tea_set_01', 0, 2.2, [.39, .53, .49][k], 0, .8); put(['modern_arm_chair_01', 'mid_century_lounge_chair', 'ArmChair_01'][k], -1.5, 2.3, 0, 60); lampstand(1.75, 3.4)
    frames([(-.7, 3.98, 1.9, 1.3), (.2, 3.98, 1.95, 1.1), (.95, 3.98, 1.85, 1.3)]); plants([(-1.8, 3.5, 1.2)]); put(['drawer_cabinet', 'wooden_bookshelf_worn', 'vintage_cabinet_01'][k], 1.92, 1.9, 0, -90, [1, 1, .9][k]); put('television_02', 1.9, 1.9, 1.2, -90, .001)
    near(); k == 0 and plants([(-1.7, .3, 1.1), (1.8, .3, 1.0)], .2); k == 1 and put('side_table_01', 1.3, .4, 0, 180, 1.2); k == 1 and plants([(1.3, .4, 1.0), (-1.9, .35, 1.2)], .6); k == 2 and put('ArmChair_01', 1.4, .65, 0, 170, .95); k == 2 and [cyl(-1.6, .3, .7, .95, .1, mat((.8, .78, .7), .3)), plants([(-1.6, .3, 1.0)], .5)]
def bed(k):
    shell([(.72, .66, .7), (.55, .62, .66)][k], ('Planks', 2.2, (.85, .72, .6)), tiles=False); light((1, .8, .56), 0, 'none', [(0, 2, 2.7, 35)]); put(['GothicBed_01', 'old_bed_frame'][k], -.3, 2.8, 0, 0, 1.05); k and [box(-.72, .12, 1.85, 3.75, .5, .72, mat((.75, .74, .7), .9)), box(-.75, .15, 1.8, 3.1, .6, .78, mat((.25, .34, .45), .95)), box(-.6, 0, 3.3, 3.7, .72, .85, mat((.9, .89, .86), .9))]; put('ClassicNightstand_01' if not k else 'side_table_01', .9, 3.6, 0); cyl(.9, 3.6, .7, 1.0, .06, mat((.7, .66, .6), .3)); cyl(.9, 3.6, .98, 1.2, .16, mat((1, .72, .4), .8, 0., 5.), .11); l = D.lights.new('l', 'POINT'); l.energy = 30; l.color = (1, .68, .38); o = add(D.objects.new('l', l)); o.location = (.9, 3.5, 1.35)
    put('painted_wooden_cabinet', 1.85, 2.4, 0, -90); put('ornate_mirror_01', 2.17, 2.4, 1.8, -90, 1.3, hang=True); frames([(-1.0, 3.98, 2.0, 1.2), (0, 3.98, 2.05, 1.2)]); rug(-.2, 1.6, 2, 1.2, (.55, .5, .42)); put('Ottoman_01', -1.6, 1.8, 0)
    near(); plants([(-1.6, .3, .9), (1.2, .3, 1.8)], .6)
def kitchen(k):
    shell((.86, .83, .7), mat(tex='Limestone', size=1.4, rough=.35), tiles=False); light((1, .92, .78), 10); c = mat((.42, .52, .46), .5); [(box(x - .29, x + .29, 3.4, 4, 0, .86, c), box(x - .26, x + .26, 3.38, 3.4, .1, .8, mat((.48, .58, .52), .5)), box(x - .29, x + .29, 3.65, 4, 1.5, 2.3, c), box(x - .26, x + .26, 3.63, 3.65, 1.54, 2.26, mat((.48, .58, .52), .5))) for x in (-1.9, -1.3, .3, .9, 1.5)]; box(-2.2, -1.0, 3.36, 4, .86, .9, WOOD()); box(0, 1.8, 3.36, 4, .86, .9, WOOD()); put('electric_stove', -.5, 3.65, 0, 0, 1.05); put('vintage_electric_kettle', -.6, 3.7, .9, 20); put('vintage_microwave', 1.3, 3.7, .9, 0, .6); [bottle(-1.7 + i * .12, 3.8, .9, .26) for i in range(4)]; put('wooden_bowl_01', .5, 3.65, .9, 0, 1.2); [put(n, .5 + a, 3.65, .95, 0) for n, a in (('food_apple_01', -.06), ('lemon', .06))]
    put('round_wooden_table_01', 0, 1.9, 0, 0, .8); [put('painted_wooden_chair_01', .8 * math.sin(a), 1.9 - .8 * math.cos(a), 0, math.degrees(a) + 180) for a in (.9, 2.6, 4.4)]; pendant(0, 1.9, 1.75, e=30); put('wall_clock', -.5, 3.98, 2.3, 0, 1.4, hang=True); box(1.7, 2.2, 3.3, 4, 0, 1.9, mat((.86, .86, .84), .25)); near(); plants([(-1.3, .25, 1.4), (-.7, .25, 1.3), (1.5, .25, 1.5)], .75)
def dining(k):
    shell((.5, .26, .2), ('Planks', 2.2, (.75, .6, .46)), tiles=False); light((1, .8, .56), 0, 'none', [(0, 2, 2.7, 30)]); put('dining_table', 0, 2.2, 0); [put('dining_chair_02', x, 2.2 + b * .95, 0, 0 if b > 0 else 180) for x in (-.6, .6) for b in (-1, 1)]; put('ceramic_vase_01', 0, 2.2, .8); pendant(0, 2.2, 1.85, e=45); put('vintage_cabinet_01', 0, 3.7, 0); frames([(-2.17, 1.8, 1.8, 1.5), (-2.17, 2.9, 1.8, 1.3)], 1); put('vintage_grandfather_clock_01', 1.9, 3.5, 0, -40); near(); put('ClassicConsole_01', -1.0, .35, 0, 180, .9); put('brass_vase_01', -1.0, .35, .86, 0, .8); plants([(1.7, .35, 1.2)])
def study(k):
    shell((.24, .3, .26), ('Planks', 2.2, (.7, .55, .42)), tiles=False); light((1, .8, .56), 0, 'none', [(0, 2, 2.7, 40)]); shelves(0, 3.66, 4.0, 0, 2.6, .36, .3, 'book', (.3, .18, .1)); put('ArmChair_01', 1.2, 2.5, 0, -30); lampstand(1.85, 2.9); rug(0, 2, 2.6, 1.8, (.45, .12, .1)); near(); box(-1.7, .1, .2, .8, .72, .76, WOOD((.6, .42, .28))); [box(x - .03, x + .03, y - .03, y + .03, 0, .72, WOOD((.6, .42, .28))) for x in (-1.65, .05) for y in (.25, .75)]; put('desk_lamp_arm_01', -1.4, .5, .76, 60, .8); put('classic_laptop', -.7, .5, .76, 180, .8); plants([(1.8, .3, 1.0)], .5)
# ---------------------------------------------------------------- offices
def office(k):
    shell([(.8, .8, .78), (.74, .78, .8), (.84, .8, .72), (.3, .34, .38)][k], mat([(.12, .14, .17), (.2, .2, .2), (.24, .19, .15), (.1, .1, .11)][k], .95)); light([(1, .97, .92), (.92, .97, 1), (1, .9, .76), (1, .95, .88)][k], 11)
    for x, y, a in (((-1.05, 1.9, 0), (1.05, 1.9, 0), (-1.05, 3.3, 0), (1.05, 3.3, 0)) if k < 3 else ((0, 2.7, 0),)):
        put('metal_office_desk', x, y, 0, a, .92); put('classic_laptop', x - .3, y, .74, 180 + R.uniform(-20, 20), .75); box(x + .2, x + .5, y - .1, y + .12, .73, .73 + R.uniform(.02, .12), mat((.85, .84, .8), .7)); put('mid_century_lounge_chair' if k != 1 else 'dining_chair_02', x + R.uniform(-.2, .2), y + .75, 0, R.uniform(-25, 25), .85); R.random() < .6 and put('desk_lamp_arm_01', x + .7, y + .1, .73, R.uniform(0, 360), .7)
    [box(x - .24, x + .24, 3.5, 3.98, 0, 1.3, mat((.5, .52, .5), .4)) for x in ((-1.9, -1.4) if k % 2 else (1.4, 1.9))]; put('wall_clock', 0, 3.98, 2.3, 0, 1.4, hang=True); picture([-1, 1, -1, 0][k], 3.97, 1.75, 1.2, .8, T + 'Posters.jpg', (.0, .25 * k, .5, .25 * k + .25)); plants([(1.9 if k % 2 else -1.9, 3.3, 1.2)]); near(); plants([([-1.7, 1.6, -1.2, 1.8][k], .3, 1.1)], .35); k in (0, 2) and [box(.6 + i * .33, .9 + i * .33, .15, .45, 0, h, mat((.55, .42, .28), .8)) for i, h in enumerate((.3, .22, .34))]
def meet(k):
    shell([(.82, .82, .8), (.2, .28, .32)][k], mat([(.18, .2, .22), (.28, .22, .18)][k], .95)); light((1, .96, .9), 11); box(-1.3, 1.3, 1.7, 3.0, .7, .75, WOOD([(.9, .75, .58), (.5, .36, .26)][k])); box(-.9, .9, 2.2, 2.5, 0, .7, mat((.1, .1, .1), .4)); [put('modern_arm_chair_01' if k else 'dining_chair_02', x, y, 0, a, .92) for x in (-.9, 0, .9) for y, a in ((1.35, 180), (3.35, 0))]; box(-.9, .9, 3.93, 3.98, 1.2, 2.2, mat((.02, .02, .025), .1)); picture(0, 3.92, 1.7, 1.7, .9, words(['Q3', 'FLAT IS THE NEW UP'], (24, 60, 110), 'white', 850, 450), glow=1.2); put('classic_laptop', .5, 2.3, .75, 150, .75); [cyl(x, y, .75, .85, .035, mat((.9, .9, .9), .2)) for x, y in ((-.7, 2.0), (.1, 2.7))]; near(); plants([(-1.8, .35, 1.3), (1.8, .35, 1.3)])
def archive():
    shell((.7, .68, .6), mat(tex='Concrete', size=3, rough=.5)); light((1, .97, .86), 13, 'tube'); shelves(-1.85, 2.2, 3.4, 1, 2.4, .42, .34, lambda x, y, z: box(x - .13, x + .16, .03, .3, z, z + .3, mat(R.choice([(.55, .42, .28), (.6, .48, .33), (.75, .73, .68)]), .85)), (.45, .47, .47)); shelves(1.85, 2.2, 3.4, -1, 2.4, .42, .34, lambda x, y, z: box(x - .13, x + .16, .03, .3, z, z + .3, mat(R.choice([(.55, .42, .28), (.6, .48, .33), (.75, .73, .68)]), .85)), (.45, .47, .47)); put('ladder_sectioned_01', .5, 3.4, 0, 20); put('industrial_storage_cart', -.4, 2.6, 0, 70, .8); near(); [put('cardboard_box_01', x, .4, z, a, 1.15) for x, z, a in ((-1.5, 0, 5), (-1.0, 0, -9), (-1.3, .39, 14), (1.4, 0, 8))]
def lounge():
    shell((.78, .74, .66), ('Planks', 2.2, (.9, .8, .68)), back=mat(tex='Planks', size=2, tint=(.55, .4, .3), rough=.6), tiles=False); light((1, .86, .66), 10); put('sofa_02', -.3, 3.3, 0, 0, 1.1); put('coffee_table_round_01', -.2, 2.2, 0, 0, .9); put('mid_century_lounge_chair', 1.4, 2.4, 0, -60); put('CoffeeCart_01', -1.2, 1.6, 0, 90, .001); counter(1.0, 2.1, 3.4, 3.9); put('vintage_electric_kettle', 1.4, 3.65, .99); put('vintage_microwave', 1.8, 3.65, .99, 0, .5); frames([(-.8, 3.98, 1.9, 1.5), (.2, 3.98, 1.9, 1.5)]); plants([(-1.85, 3.4, 1.4)]); near(); put('modern_arm_chair_01', -1.4, .7, 0, 170); plants([(1.7, .35, 1.3)])
def lobby(k):
    shell([(.74, .7, .62), (.2, .2, .21)][k], mat(tex='Limestone', size=3, tint=[(1, .97, .92), (.35, .34, .34)][k], rough=.12), back=mat(tex='Limestone' if not k else 'Planks', size=3, tint=[(.9, .8, .68), (.75, .52, .36)][k], rough=.25), tiles=False); light((1, .88, .7), 14); counter(-1.5, 1.5, 5.0, 5.6, mat(tex='Limestone', size=2, tint=(.4, .38, .36), rough=.2), h=1.05); [box(x - .55, x + .55, 6.95, 6.99, 0, 2.5, mat((.62, .6, .56), .22, 1.)) for x in (-2.6, 2.6)]; [box(x - .006, x + .006, 6.94, 6.96, 0, 2.5, mat((.05, .05, .05), .4)) for x in (-2.6, 2.6)]
    picture(0, 6.93, 2.9, 1.9, .5, words([['MERIDIAN TRUST', 'ONE GRAND'][k]], [(200, 176, 140), (30, 28, 27)][k], [(50, 40, 30), (232, 206, 160)][k], 1200, 320)); [(put('sofa_02', a * 2.6, 2.6, 0, -90 * a, 1.1), put('mid_century_lounge_chair', a * 1.4, 3.7, 0, -30 * a), put('modern_coffee_table_01', a * 1.6, 2.6, 0)) for a in (-1, 1)]; [pendant(x, 5.2, 2.7, e=30) for x in (-1, 0, 1)]; plants([(-3.6, 6.2, 1.6), (3.6, 6.2, 1.6), (-3.6, 1.6, 1.4)]); [box(x - .25, x + .25, 1.2, 1.7, 0, HI, mat(tex='Limestone', size=2, tint=(.8, .76, .7), rough=.2)) for x in (-2.9, 2.9)] if k == 0 else None; near(); plants([(-3.1, .5, 1.7), (3.1, .5, 1.7), (-2.4, .5, 1.3)])
def shoot(name):
    reset(name); f = name.rstrip('0123456789'); fn = globals()[f]; fn(int(name[len(f):]) - 1) if name != f else fn(); near(False)
    c = D.cameras.new('c'); c.lens = 20; c.sensor_width = 36; c.sensor_fit = 'HORIZONTAL'; cam = D.objects.new('c', c); s.collection.objects.link(cam); s.camera = cam; cam.location = (0, -W * 20 / 18, HI / 2); cam.rotation_euler = (math.pi / 2, 0, 0); c.clip_start = W * 20 / 18 + .015; s.world = D.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    s.render.engine = 'CYCLES'; s.cycles.samples = SPP; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.cycles.sample_clamp_indirect = 4; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; s.render.resolution_x = WIDE; s.render.resolution_y = int(WIDE * HI / (2 * W)); s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = float(os.environ.get('EV', '-.3')); s.render.film_transparent = True; s.render.use_persistent_data = True
    for p, end in ((False, ''), (True, '_near'))[bool(os.environ.get('NEARONLY')):]:
        for o in s.collection.objects:
            if o.type in ('MESH', 'FONT'): n_ = bool(o.get('near', False)); o.visible_camera = n_ == p; o.hide_render = n_ and not p   # the room is lit as if the display were not there, or its shadow shows as a black hole from the side
        s.render.resolution_percentage = 67 if p else 100; s.render.image_settings.color_mode = 'RGBA' if p else 'RGB'; s.render.filepath = f'{OUT}/{name}{end}.png'; bpy.ops.render.render(write_still=True)
    print('DONE', name, flush=True)
for n in sys.argv[5].split(',') if sys.argv[5] != 'all' else SHOPS + HOMES + OFFICES + LOBBIES: shoot(n)
