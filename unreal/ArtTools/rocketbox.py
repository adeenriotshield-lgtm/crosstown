"""Everyone in the game. Models: Microsoft Rocketbox avatars, MIT licence (Art/CREDITS.md).
python rocketbox.py <makehuman data> <asset packs> <bones.json> <Rocketbox's Assets/Avatars folder> [names]
Each person is stood in the mannequin's rest pose, so every mannequin animation fits. Writes Art/People, their textures and Art/people.json."""
import sys, os, glob, json
SRC = sys.argv.pop(4); ONLY = sys.argv[4:]; del sys.argv[4:]
import numpy as np, bpy
from PIL import Image
from people import B, H, UB, UC, turn, fit3, split, normals, save, norm, spin
TEX = H + '/Art/Textures/'; FINGER = ('thumb', 'index', 'middle', 'ring', 'pinky')
CAST = dict(Player='Adults/Male_Adult_12', Hoodie='Adults/Male_Adult_18', Fro='Adults/Male_Adult_04', Tee='Adults/Male_Adult_16', Jacket='Adults/Male_Adult_07', Long='Adults/Male_Adult_09', Worker='Professions/Delivery_Male_01', Suit='Professions/Business_Male_04',
    Pink='Adults/Female_Adult_01', Purple='Adults/Female_Adult_03', Grey='Adults/Female_Adult_08', Denim='Adults/Female_Adult_07', Green='Adults/Female_Adult_17', Office='Professions/Business_Female_04', Officer='Professions/Police_Male_03', OfficerB='Professions/Security_Male_01')
AX = np.diag([1., -1., 1.]); U = lambda n: B[n][:3]
def bone(n):   # which mannequin bone it moves with, and whose turn it takes
    n = n.replace('Bip01 ', ''); one = {'Pelvis': ('pelvis', 'trunk'), 'Spine': ('spine_02', 'trunk'), 'Spine1': ('spine_03' if 'spine_03' in UC else 'spine_04', 'trunk'), 'Spine2': ('spine_04', 'trunk'), 'Neck': ('neck_01', 'trunk')}
    if n in one: return one[n]
    if n[:2] not in ('L ', 'R '): return 'head', 'head'
    s = '_' + n[0].lower(); k = n[2:]
    if k.startswith('Finger'): q = f'{FINGER[int(k[6])]}_0{int(k[7:] or 0) + 1}{s}'; return q, q
    q = {'Clavicle': 'clavicle', 'UpperArm': 'upperarm', 'Forearm': 'lowerarm', 'Hand': 'hand', 'Thigh': 'thigh', 'Calf': 'calf', 'Foot': 'foot', 'Toe0': 'ball'}[k] + s; return q, q
def read(path):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=path); rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); out = []
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        me = o.data; me.calc_loop_triangles(); M = np.array(o.matrix_world); n = len(me.vertices); V = np.zeros(n * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; fine = {}
        for v in me.vertices:
            for g in v.groups:
                if g.weight > 0: fine.setdefault(o.vertex_groups[g.group].name, np.zeros(n))[v.index] += g.weight
        tot = sum(fine.values()); assert (tot > 1e-6).all(); fine = {k: x / tot for k, x in fine.items()}
        k = len(me.loop_triangles); t, f, mi = np.zeros(k * 3, int), np.zeros(k * 3, int), np.zeros(k, int); me.loop_triangles.foreach_get('loops', t); me.loop_triangles.foreach_get('vertices', f); me.loop_triangles.foreach_get('material_index', mi); u = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', u)
        for i in np.unique(mi): out.append((o.material_slots[i].material.name, V, u.reshape(-1, 2), f.reshape(-1, 3)[mi == i], t.reshape(-1, 3)[mi == i], fine))
    return out, {b.name.replace('Bip01 ', ''): AX @ np.array(rig.matrix_world @ b.head_local) for b in rig.data.bones}
def make(name, folder):
    parts, h = read(glob.glob(f'{SRC}/{folder}/Export/' + folder.split('/')[1] + '.fbx')[0]); R = {'trunk': np.eye(3), 'head': np.eye(3)}; d = lambda a, b: np.linalg.norm(h[a] - h[b])
    S = (np.linalg.norm(U('thigh_l') - U('calf_l')) + np.linalg.norm(U('calf_l') - U('foot_l'))) / (d('L Thigh', 'L Calf') + d('L Calf', 'L Foot'))
    J = {'pelvis': h['Pelvis'] * [0, 1, 1] + [0, 0, .01]}; a, b = J['pelvis'], h['Neck']
    for q in ('spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05', 'neck_01'): t = (U(q)[2] - U('pelvis')[2]) / (U('neck_01')[2] - U('pelvis')[2]); J[q] = a + (b - a) * t
    J['head'] = h['Head']; J['neck_02'] = (h['Neck'] + h['Head']) / 2; move = {'trunk': (np.zeros(3), np.zeros(3)), 'head': (h['Head'], h['Head'])}   # rest joint, posed joint
    for s in ('l', 'r'):
        z = '_' + s; at = lambda n: h[s.upper() + ' ' + n]
        def go(rest, end, bone_, to, base, parent): R[bone_] = turn(R[parent] @ (end - rest), U(to) - U(bone_)) @ R[parent]; p = base[1] + R[parent] @ (rest - base[0]); move[bone_] = (rest, p); J[bone_] = p; return move[bone_]
        c = go(at('Clavicle'), at('UpperArm'), 'clavicle' + z, 'upperarm' + z, move['trunk'], 'trunk'); u = go(at('UpperArm'), at('Forearm'), 'upperarm' + z, 'lowerarm' + z, c, 'clavicle' + z); f = go(at('Forearm'), at('Hand'), 'lowerarm' + z, 'hand' + z, u, 'upperarm' + z)
        full = R['lowerarm' + z]; hand = fit3(np.array([at(f'Finger{i}') - at('Hand') for i in range(1, 5)]), np.array([U(f'{q}_01{z}') - U('hand' + z) for q in FINGER[1:]]))
        ax = norm(U('hand' + z) - U('lowerarm' + z)); D = hand @ full.T; t = np.arctan2(ax @ np.array([D[2, 1] - D[1, 2], D[0, 2] - D[2, 0], D[1, 0] - D[0, 1]]), np.trace(D) - ax @ D @ ax); R['lowerarm' + z] = spin(ax, t * .2) @ full; R['lowerarm_twist_01' + z] = spin(ax, t * .7) @ full; move['lowerarm_twist_01' + z] = f
        R['hand' + z] = hand; H_ = (at('Hand'), f[1] + full @ (at('Hand') - f[0])); move['hand' + z] = H_; J['hand' + z] = H_[1]
        for i, q in enumerate(FINGER):
            j = [at(f'Finger{i}{k}') for k in ('', 1, 2)]; e = go(j[0], j[1], f'{q}_01{z}', f'{q}_02{z}', H_, 'hand' + z); e = go(j[1], j[2], f'{q}_02{z}', f'{q}_03{z}', e, f'{q}_01{z}'); R[f'{q}_03{z}'] = R[f'{q}_02{z}']; p = e[1] + R[f'{q}_02{z}'] @ (j[2] - e[0]); move[f'{q}_03{z}'] = (j[2], p); J[f'{q}_03{z}'] = p
            if q != 'thumb': J[f'{q}_metacarpal{z}'] = H_[1] + (J[f'{q}_01{z}'] - H_[1]) * .35
        g = go(at('Thigh'), at('Calf'), 'thigh' + z, 'calf' + z, move['trunk'], 'trunk'); g = go(at('Calf'), at('Foot'), 'calf' + z, 'foot' + z, g, 'thigh' + z)
        q = U('ball' + z) - U('foot' + z); o = at('Toe0') - at('Foot'); R['foot' + z] = R['ball' + z] = spin(np.array([0, 0, 1.]), np.arctan2(o[0], o[1]) - np.arctan2(q[0], q[1])); p = g[1] + R['calf' + z] @ (at('Foot') - g[0]); move['foot' + z] = (at('Foot'), p); J['foot' + z] = p
        p = p + R['foot' + z] @ (at('Toe0') - at('Foot')); move['ball' + z] = (at('Toe0'), p); J['ball' + z] = p + [0, 0, .02]
    drop = U('thigh_l') - J['thigh_l'] * S; drop[0] = 0; out = []; X = None
    for mat, V, uv, F, FT, fine in parts:
        X0 = V @ AX; X = np.zeros_like(X0); W = np.zeros((len(V), len(UB)))
        for q, x in fine.items():
            to, turned = bone(q); jobs = [(to, turned, x)]
            if to.startswith('lowerarm'): p, e = (h[q.replace('Bip01 ', '').replace('Forearm', k)] for k in ('Forearm', 'Hand')); t = np.clip((X0 - p) @ (e - p) / ((e - p) @ (e - p)), 0, 1) ** 1.5; w = 'lowerarm_twist_01' + to[-2:]; jobs = [(to, turned, x * (1 - t)), (w, w, x * t)]
            for to, turned, x in jobs: a, p = move[turned]; W[:, UC.get(to, UC['head'])] += x; X += x[:, None] * (p + (X0 - a) @ R[turned].T)
        X = X * S + drop; out.append((mat, *split(X, normals(X, np.concatenate([p[3] for p in parts if p[1] is V])), uv, F, FT, W)))
    low = min(p[1][:, 2].min() for p in out); out = [(m, v - [0, 0, low], *r) for m, v, *r in out]; J = {k: v * S + drop - [0, 0, low] for k, v in J.items()}
    save(name, [(skin(p[0], folder), *p[1:]) for p in out], J)
MATS = {}
def skin(mat, folder):
    mat = mat.replace('equpiment', 'equipment'); n = 'Rb_' + mat; kind = 'hair' if 'opacity' in mat else 'skin' if 'head' in mat else 'cloth'
    if n in MATS: return n
    f = lambda k: Image.open(next(q for q in sorted(glob.glob(f'{SRC}/{folder}/Textures/*_{k}.tga'), reverse=True) if q.endswith(f'/{mat}_{k}.tga') or q.endswith('_' + mat.split('_')[1] + f'_{k}.tga'))); a = f('color'); MATS[n] = dict(person=kind, rough=.55 if kind != 'cloth' else .8, tex=n, mask=False)
    if kind == 'hair': a.convert('RGBA').resize((1024, 1024), Image.LANCZOS).save(f'{TEX}T_{n}_BC.png'); return n
    a.convert('RGB').save(f'{TEX}T_{n}_BC.jpg', quality=88); b = np.array(f('normal').convert('RGB').resize((1024, 1024), Image.LANCZOS)); b[..., 1] = 255 - b[..., 1]; Image.fromarray(b).save(f'{TEX}T_{n}_N.jpg', quality=88); MATS[n]['normal'] = 1; return n
if __name__ == '__main__':
    for n, f in CAST.items():
        if not ONLY or n in ONLY: make(n, f)
    if not ONLY: json.dump(dict(people={n: dict(sex='female' if 'Female' in f else 'male', tint=(1, 1, 1), hair=(1, 1, 1), size=.94 if 'Female' in f else .93) for n, f in CAST.items()}, materials=MATS), open(H + '/Art/people.json', 'w'), indent=1)
