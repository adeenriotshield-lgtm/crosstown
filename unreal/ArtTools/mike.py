"""Mike, the player, and people on the street remade from him. Model and rig: "Mike Rig" by lucky3d1 on BlendSwap, CC BY 4.0. See Art/CREDITS.md.
python mike.py <makehuman data> <asset packs> <bones.json> <mike.blend>   Run it after people.py; it adds to Art/people.json."""
import sys, io, json, urllib.request
BLEND = sys.argv.pop(4)
import numpy as np, bpy
from PIL import Image, ImageFilter
from people import B, H, UB, UC, turn, fit3, spin, split, normals, save, norm
TEX = H + '/Art/Textures/'
FACE = ('head', 'c_skull', 'c_eye', 'jaw', 'tong', 'c_chin', 'c_teeth', 'c_lips', 'c_cheek', 'c_nose', 'c_ear')
FINGER = ('thumb', 'index', 'middle', 'ring', 'pinky')
def bone(n):   # which mannequin bone each of the rig's bones moves with, and a finer name for its turn
    k, _, s = n.rpartition('.'); s = '_' + s
    if n.startswith(FACE): return 'head', 'head'
    one = {'root.x': 'pelvis', 'spine_01.x': 'spine_02', 'c_spine_01_bend.x': 'spine_02', 'spine_02.x': 'spine_04', 'c_spine_02_bend.x': 'spine_04', 'neck.x': 'neck_01', 'c_neck_01.x': 'neck_01'}
    if n in one: return one[n], 'trunk'
    side = {'shoulder': 'clavicle', 'c_arm_twist_offset': 'upperarm', 'arm_stretch': 'upperarm', 'forearm_stretch': 'lowerarm', 'forearm_twist': 'lowerarm_twist_01', 'hand': 'hand', 'c_fist': 'hand', 'thigh_twist': 'thigh', 'thigh_stretch': 'thigh', 'leg_stretch': 'calf', 'leg_twist': 'calf', 'foot': 'foot', 'toes_01': 'ball'}
    if k in side: return side[k] + s, side[k] + s
    k = k.replace('c_', '')
    for f in FINGER:
        if k == f + '1_base': return f'{f}_metacarpal{s}', 'hand' + s
        if k.startswith(f): return f'{f}_0{k[len(f)]}{s}', f'{f}_0{k[len(f)]}{s}'
def read(shape):
    """Every part of Mike standing in his rest pose, as (material, points, uv, corners, uv corners, weights)."""
    bpy.ops.wm.open_mainfile(filepath=BLEND, load_ui=False, use_scripts=False); rig = bpy.data.objects['mike_rig']; out = []; use = {b.name for b in rig.data.bones if b.use_deform}
    for o in [o for o in bpy.data.objects if o.name.startswith('mike_') and o.type == 'MESH' and o.name != 'mike_eye_ref']:
        for m in list(o.modifiers):
            if m.type in ('ARMATURE', 'CORRECTIVE_SMOOTH'): o.modifiers.remove(m)
            elif m.type == 'SUBSURF': m.show_viewport = True; m.levels = {'mike_body': 1, 'mike_jeans': 1}.get(o.name, 2)
            else: m.show_viewport = True
        if not any(m.type == 'SUBSURF' for m in o.modifiers) and 'eye' not in o.name: o.modifiers.new('s', 'SUBSURF').levels = 1
        if k := o.data.shape_keys:
            k.animation_data_clear()
            for b in k.key_blocks: b.value = {'00_modif': 1, 'hide': 1}.get(b.name, shape.get(b.name.split('.')[0], 0))
        dg = bpy.context.evaluated_depsgraph_get(); dg.update(); e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world);
        n = len(me.vertices); V = np.zeros(n * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; W = np.zeros((n, len(UB))); fine = {}
        for v in me.vertices:
            for g in v.groups:
                q = o.vertex_groups[g.group].name
                if q in use and g.weight > 0: fine.setdefault(q, np.zeros(n))[v.index] += g.weight
        tot = sum(fine.values()); lost = tot < 1e-6; assert lost.mean() < .02, (o.name, lost.mean()); fine = {k: x / np.maximum(tot, 1e-6) for k, x in fine.items()}
        if lost.any(): near = np.array([np.argmin(((V[~lost] - V[i]) ** 2).sum(1)) for i in np.where(lost)[0]]); [x.__setitem__(np.where(lost)[0], x[~lost][near]) for x in fine.values()]
        k = len(me.loop_triangles); t = np.zeros(k * 3, int); me.loop_triangles.foreach_get('loops', t); f = np.zeros(k * 3, int); me.loop_triangles.foreach_get('vertices', f); mi = np.zeros(k, int); me.loop_triangles.foreach_get('material_index', mi)
        for i in np.unique(mi):
            m = o.material_slots[i].material.name; u = np.zeros(len(me.loops) * 2); layer = me.uv_layers.get(m) or (me.uv_layers[0] if len(me.uv_layers) else None)
            if layer: layer.data.foreach_get('uv', u)
            out.append((o.name, m, V, u.reshape(-1, 2), f.reshape(-1, 3)[mi == i], t.reshape(-1, 3)[mi == i], fine))
    return out, {b.name: (np.array(rig.matrix_world @ b.head_local), np.array(rig.matrix_world @ b.tail_local)) for b in rig.data.bones}
AX = np.diag([1., -1., 1.])   # Blender (left, back, up) to Unreal's (left, front, up)
U = lambda n: B[n][:3]
def make(name, look, shape={}, wide=1., deep=1., head=1., hairy=1.):
    parts, bones = read(shape); h = {k: AX @ a for k, (a, b) in bones.items()}; R = {'trunk': np.eye(3), 'head': np.eye(3)}; P = {}
    S = (np.linalg.norm(U('thigh_l') - U('calf_l')) + np.linalg.norm(U('calf_l') - U('foot_l'))) / (np.linalg.norm(h['thigh_twist.l'] - h['leg_stretch.l']) + np.linalg.norm(h['leg_stretch.l'] - h['foot.l']))
    fat = np.array([wide, deep, 1.]); mid = np.array([0, h['spine_01.x'][1], 0]); grow = lambda X: (X - mid) * fat + mid   # stockier or slimmer, joints included
    h = {k: grow(v) for k, v in h.items()}
    J = {'pelvis': h['root.x'] * [1, 1, 0] + [0, 0, h['thigh_twist.l'][2] + .024]}; a, b = J['pelvis'], h['neck.x']
    for q in ('spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05', 'neck_01'): t = (U(q)[2] - U('pelvis')[2]) / (U('neck_01')[2] - U('pelvis')[2]); J[q] = a + (b - a) * t
    J['head'] = h['head.x']; J['neck_02'] = (h['neck.x'] + h['head.x']) / 2; move = {'trunk': (np.zeros(3), np.zeros(3)), 'head': (h['head.x'], h['head.x'])}   # fine name: rest joint, posed joint
    for s in ('l', 'r'):
        z = '_' + s; at = lambda n: h[n + '.' + s]
        def go(rest, end, bone_, to, base, parent): R[bone_] = turn(R[parent] @ (end - rest), U(to) - U(bone_)) @ R[parent]; p = base[1] + R[parent] @ (rest - base[0]); move[bone_] = (rest, p); J[bone_] = p; return move[bone_]
        c = go(at('shoulder'), at('c_arm_twist_offset'), 'clavicle' + z, 'upperarm' + z, move['trunk'], 'trunk'); u = go(at('c_arm_twist_offset'), at('forearm_stretch'), 'upperarm' + z, 'lowerarm' + z, c, 'clavicle' + z); f = go(at('forearm_stretch'), at('hand'), 'lowerarm' + z, 'hand' + z, u, 'upperarm' + z)
        full = R['lowerarm' + z]; w = [q + '1' for q in FINGER[1:]]; hand = fit3(np.array([at(q) - at('hand') for q in w]), np.array([U(f'{q}_01{z}') - U('hand' + z) for q in FINGER[1:]]))
        ax = norm(U('hand' + z) - U('lowerarm' + z)); d = hand @ full.T; t = np.arctan2(ax @ np.array([d[2, 1] - d[1, 2], d[0, 2] - d[2, 0], d[1, 0] - d[0, 1]]), np.trace(d) - ax @ d @ ax); R['lowerarm' + z] = spin(ax, t * .2) @ full; R['lowerarm_twist_01' + z] = spin(ax, t * .7) @ full; move['lowerarm_twist_01' + z] = f
        R['hand' + z] = hand; H_ = (at('hand'), f[1] + full @ (at('hand') - f[0])); move['hand' + z] = H_; J['hand' + z] = H_[1]
        for q in FINGER:
            j = [at(q + '1'), at(f'c_{q}2'), at(f'c_{q}3')]; e = go(j[0], j[1], f'{q}_01{z}', f'{q}_02{z}', H_, 'hand' + z); e = go(j[1], j[2], f'{q}_02{z}', f'{q}_03{z}', e, f'{q}_01{z}'); R[f'{q}_03{z}'] = R[f'{q}_02{z}']; p = e[1] + R[f'{q}_02{z}'] @ (j[2] - e[0]); move[f'{q}_03{z}'] = (j[2], p); J[f'{q}_03{z}'] = p
            if q != 'thumb': J[f'{q}_metacarpal{z}'] = H_[1] + (J[f'{q}_01{z}'] - H_[1]) * .35
        g = go(at('thigh_twist'), at('leg_stretch'), 'thigh' + z, 'calf' + z, move['trunk'], 'trunk'); g = go(at('leg_stretch'), at('foot'), 'calf' + z, 'foot' + z, g, 'thigh' + z)
        q = U('ball' + z) - U('foot' + z); o = at('toes_01') - at('foot'); R['foot' + z] = R['ball' + z] = spin(np.array([0, 0, 1.]), np.arctan2(o[0], o[1]) - np.arctan2(q[0], q[1])); p = g[1] + R['calf' + z] @ (at('foot') - g[0]); move['foot' + z] = (at('foot'), p); J['foot' + z] = p
        p = p + R['foot' + z] @ (at('toes_01') - at('foot')); move['ball' + z] = (at('toes_01'), p); J['ball' + z] = p
    drop = U('thigh_l') - J['thigh_l'] * S; drop[0] = 0; low = 0; out = []
    for ob, mat, V, uv, F, FT, fine in parts:
        X0 = grow(V @ AX); X = np.zeros_like(X0); W = np.zeros((len(V), len(UB)))
        if ob in ('mike_hair', 'mike_eye_ball.l', 'mike_eye_ball.r', 'mike_teeth', 'mike_tong') or mat == 'head': c = h['head.x'] + [0, 0, .08]; k = 1 / fat; hw = sum((x for q, x in fine.items() if bone(q)[0] == 'head'), np.zeros(len(V)))[:, None]; Y = (X0 - c) * k * head + c; X0 = X0 + (Y - X0) * hw   # heads keep their own shape
        if ob == 'mike_hair' and hairy != 1: c = h['head.x'] + [0, 0, .1]; X0 = c + (X0 - c) * hairy
        for q, x in fine.items(): to, turned = bone(q); a, p = move[turned]; W[:, UC.get(to, UC['head'])] += x; X += x[:, None] * (p + (X0 - a) @ R[turned].T)
        X = X * S + drop; NX = normals(X, F)
        if not uv.any() or mat not in ('head', 'chest', 'legs_arms', 'eyes'):   # cloth: weave laid around the body, 1 repeat every 22 cm
            c = X[F].mean(1); fn = np.abs(np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]])); side = fn[:, 0] > fn[:, 1]; top = fn[:, 2] > fn[:, :2].max(1) * 1.6; q = X[F]; uv = np.where(top[:, None, None], q[..., [0, 1]], np.where(side[:, None, None], q[..., [1, 2]], q[..., [0, 2]])).reshape(-1, 2) / 22; FT = np.arange(len(uv)).reshape(-1, 3)
        uv, i = np.unique(np.round(uv, 5), axis=0, return_inverse=True); out.append((look[mat], *split(X, NX, uv, F, i.ravel()[FT], W)))
    low = min(p[1][:, 2].min() for p in out); out = [(m, v - [0, 0, low], *r) for m, v, *r in out]; J = {k: v * S + drop - [0, 0, low] for k, v in J.items()}
    both = {}
    for p in out: both.setdefault(p[0], []).append(p)
    out = [(m, np.concatenate([p[1] for p in L]), np.concatenate([p[2] for p in L]), np.concatenate([p[3] for p in L]), np.concatenate([p[4] + o for p, o in zip(L, np.cumsum([0] + [len(p[1]) for p in L]))]), np.concatenate([p[5] for p in L])) for m, L in both.items()]
    save(name, out, J); return out
MATS = {}
def tex(name, im, kind, rough, normal=None, mask=False):
    im.convert('RGB').save(f'{TEX}T_{name}_BC.jpg', quality=90); MATS[name] = dict(person=kind, rough=rough, tex=name, mask=mask)
    if mask: Image.new('RGB', (64, 64), 'white').save(f'{TEX}T_{name}_M.jpg')
    if normal: normal.save(f'{TEX}T_{name}_N.jpg', quality=90); MATS[name]['normal'] = 1
def fabric(slug): return [Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{slug}/{slug}_{k}_1k.jpg', headers={'User-Agent': 'asset-fetch/1.0'}), timeout=60).read())).convert('RGB') for k in ('diff', 'nor_dx')]
srgb = lambda c: tuple(int(255 * (x * 12.92 if x < .0031 else 1.055 * x ** (1 / 2.4) - .055)) for x in c)
def weave(im, colour):   # the scan's light and dark, in our colour (linear)
    l = np.asarray(im.convert('L'), float); l = np.clip(l / l.mean(), .5, 1.6)[..., None]; return Image.fromarray(np.clip(np.array(srgb(colour)) * l, 0, 255).astype('uint8'))
def picture(name, size):
    i = bpy.data.images[name]; w, h = i.size; a = np.zeros(w * h * 4, 'f4'); i.pixels.foreach_get(a); return Image.fromarray((np.clip(a.reshape(h, w, 4)[::-1, :, :3], 0, 1) * 255).astype('uint8')).resize((size, size), Image.LANCZOS)
def toned(im, tone):   # another skin: same freckles, brows and lips
    a = np.asarray(im, float) / 255; return Image.fromarray((np.clip(a ** tone[3] * np.array(tone[:3]), 0, 1) * 255).astype('uint8'))
def looks():
    bpy.ops.wm.open_mainfile(filepath=BLEND, load_ui=False, use_scripts=False); pics = {k: picture(k + '_diff', s) for k, s in (('head', 2048), ('chest', 1024), ('legs_arms', 2048))}; eye = picture('eye', 512); knit, kn = fabric('cotton_jersey'); denim, dn = fabric('denim_fabric'); out = {}
    tex('MikeEye', eye, 'eye', .08); tex('MikeMouth', Image.new('RGB', (16, 16), srgb((.3, .07, .055))), 'cloth', .35); tex('MikeTeeth', Image.new('RGB', (16, 16), srgb((.72, .7, .62))), 'cloth', .25); tex('MikeShirt', weave(knit, (.62, .62, .62)), 'cloth', .88, kn, True); tex('MikeSole', Image.new('RGB', (16, 16), srgb((.5, .49, .45))), 'cloth', .7)
    for who, tone, hair, jeans, shoe in (('Mike', (1, 1, 1, 1), (.07, .028, .012), (.018, .05, .11), (.012, .026, .067)), ('Rico', (.86, .74, .62, 1.12), (.008, .006, .005), (.02, .021, .025), (.5, .49, .47)), ('Marcus', (.56, .42, .34, 1.25), (.006, .005, .004), (.12, .1, .07), (.03, .03, .033)), ('Sal', (1, .93, .88, 1.05), (.32, .31, .3), (.055, .06, .07), (.09, .045, .02))):
        for k, im in pics.items(): tex(f'{who}Skin{k.title().replace("_", "")}', toned(im, tone), 'skin', .5)
        tex(who + 'Hair', weave(denim, hair), 'cloth', .5); tex(who + 'Jeans', weave(denim, jeans), 'cloth', .85, dn); tex(who + 'Shoe', weave(denim, shoe), 'cloth', .75, dn)
        out[who] = dict(head=who + 'SkinHead', chest=who + 'SkinChest', legs_arms=who + 'SkinLegsArms', eyes='MikeEye', hair=who + 'Hair', teeth='MikeTeeth', mouth='MikeMouth', shirt='MikeShirt', jeans=who + 'Jeans', shoes_top=who + 'Shoe', shoes_back='MikeSole', shoes_lace='MikeSole')
    return out
if __name__ == '__main__':
    L = looks(); J = json.load(open(H + '/Art/people.json'))
    make('Player', L['Mike']); make('Rico', L['Rico'], wide=1.1, deep=1.16, head=.95); make('Marcus', L['Marcus'], wide=1.05, deep=1.0, head=.93, hairy=.955); make('Sal', L['Sal'], wide=1.14, deep=1.34, head=.97)
    J['materials'].update(MATS); c = lambda t, s=1.: dict(sex='male', tint=t, hair=(1, 1, 1), size=s); J['people'].update(Player=c((.02, .16, .09)), Rico=c((.45, .06, .04), .97), Marcus=c((.75, .5, .06), 1.02), Sal=c((.2, .28, .42), .96)); json.dump(J, open(H + '/Art/people.json', 'w'), indent=1)
