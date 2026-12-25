"""The detailed vehicles, from open models. python hdcars.py <Project Chrono data/vehicle folder> <CarConcept.glb>
Chrono: BSD licence. CarConcept: Khronos glTF sample, body by Unity Fan (public domain). See Art/CREDITS.md.
Fills KIT with the bodies and their wheels, and CARS with where the wheels go. Bodies stand on z = 0, midway between the axles, facing +X."""
import sys, os, math, json
import numpy as np, bpy
from PIL import Image
from meshlib import Mesh
from mats import MATS, T, F
KIT, CARS = {}, {}
H = os.path.dirname(os.path.abspath(__file__)) + '/..'
def load(path, prep=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if path.endswith('.obj'): bpy.ops.wm.obj_import(filepath=path, forward_axis='Y', up_axis='Z')
    else: bpy.ops.import_scene.gltf(filepath=path)
    if prep: prep()
    out = []; dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.visible_get(): continue
        me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); n = len(me.loops); M = np.array(o.matrix_world); L = np.zeros(n, int); me.loops.foreach_get('vertex_index', L)
        co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; no = np.zeros(n * 3); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3) @ np.linalg.inv(M[:3, :3]); no /= np.linalg.norm(no, axis=1, keepdims=True) + 1e-9
        uv = np.zeros(n * 2)
        if me.uv_layers.active: me.uv_layers.active.data.foreach_get('uv', uv)
        k = len(me.loop_triangles); t = np.zeros(k * 3, int); me.loop_triangles.foreach_get('loops', t); mi = np.zeros(k, int); me.loop_triangles.foreach_get('material_index', mi); t = t.reshape(-1, 3)
        if np.linalg.det(M[:3, :3]) < 0: t = t[:, ::-1]
        for i in np.unique(mi): out.append((o.name, o.material_slots[i].material.name if len(o.material_slots) else '', co[L], no, uv.reshape(-1, 2) * [1, -1] + [0, 1], t[mi == i]))
    return out
def build(parts, pick, at=(0, 0, 0), scale=1., yaw=0.):
    """pick(object, material) gives our material, or None to leave the piece out."""
    m = Mesh(); c, s = math.cos(yaw), math.sin(yaw); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    for ob, mat, v, n, uv, t in parts:
        q = pick(ob, mat)
        if not q: continue
        u, inv = np.unique(t.ravel(), return_inverse=True); m.raw(q, (v[u] - at) * scale @ R.T, n[u] @ R.T, uv[u], inv.reshape(-1, 3))
    return m
def wheel(parts, pick, radius):   # centred, axle on Y, outside is +Y
    P = np.concatenate([v[np.unique(t)] for _, _, v, _, _, t in parts]); c = (P.min(0) + P.max(0)) / 2; r = (P[:, 2].max() - P[:, 2].min()) / 2; return build(parts, pick, c, radius / r)
def picture(name, src, change=None, size=2048):
    a = Image.open(src).convert('RGB').resize((size, size), Image.LANCZOS); a = change(a) if change else a; a.save(f'{H}/Art/Textures/T_{name}_BC.jpg', quality=90)
def pbr(name, stem, change=None):   # base colour plus roughness and metalness in the packing the materials use
    picture(name, stem + '_BaseColor.jpg', change); r, m = (np.asarray(Image.open(f'{stem}_{k}.jpg').convert('L').resize((2048, 2048))) for k in ('Roughness', 'Metallic')); Image.fromarray(np.stack([np.full_like(r, 255), r, m], -1)).save(f'{H}/Art/Textures/T_{name}_ORM.jpg', quality=88)
    n = Image.open(stem + '_Normal.jpg').convert('RGB').resize((2048, 2048)) if os.path.isfile(stem + '_Normal.jpg') else Image.new('RGB', (64, 64), (128, 128, 255)); n.save(f'{H}/Art/Textures/T_{name}_N.jpg', quality=90)
def paint(m, test, new, old='CarPaint'):   # repaint the triangles whose middle passes the test
    P = m.parts[old]; m.parts[old] = []
    for v, n, uv, t in P:
        q = test(v[t].mean(1)); [m.parts.setdefault(k, []).append((v, n, uv, t[w])) for k, w in ((old, ~q), (new, q)) if w.any()]
    return m
def car(name, m, base, track, radius, wheel): KIT[name] = (m, 1); CARS[name] = dict(base=round(base * 100, 1), track=round(track * 100, 1), radius=round(radius * 100, 1), wheel=wheel)
def onwheels(m, w, axles, track, radius):   # parked vehicles that never move carry their wheels
    for x in axles:
        for s in (1, -1): m.add(w, (x, s * track, radius), 0 if s > 0 else math.pi)
    return m

def make(V, concept):
    # sedan, police car and taxi
    P = load(V + '/sedan/sedan_chassis_vis.obj'); S = {'001': 'CarPaint', '002': 'Black', '003': 'DarkMetal', '004': 'CarGlass', '005': 'Black', '006': 'Chrome', '007': 'HeadLight', '008': 'TailLight'}; pk = lambda o, m: S.get(m[-3:], 'DarkMetal')
    at = (0, 0, -.165); R = .345; rim = load(V + '/sedan/sedan_rim.obj'); tyre = load(V + '/sedan/sedan_tire.obj'); w = wheel([('tyre', *p[1:]) for p in tyre] + rim, lambda o, m: 'Tyre' if o == 'tyre' else 'Alloy', R); KIT['SM_WheelSedan'] = (w, 0)
    car('SM_CarSedan', build(P, pk, at), 1.388, .8, R, 'SM_WheelSedan')
    m = build(P, pk, at); paint(m, lambda c: (abs(c[:, 1]) > .6) & (c[:, 0] > -.98) & (c[:, 0] < .92) & (c[:, 2] > .36), 'PoliceWhite'); paint(m, lambda c: (c[:, 2] > 1.45) & (c[:, 0] < .3) & (c[:, 0] > -1.3), 'PoliceWhite')
    top = max(v[:, 2].max() for L in m.parts.values() for v, *_ in L); m.box('Black', -.52, -.2, -.58, .58, top + .015, top + .05)
    for s, k in ((-1, 'PoliceBlue'), (1, 'PoliceRed')): m.box(k, -.5, -.22, *sorted((s * .16, s * .58)), top + .05, top + .15); m.tube('Chrome', [(.86, s * .84, 1.0), (1.02, s * .9, 1.06)], .05, 14)
    m.box('SignWhite', -.5, -.22, -.15, .15, top + .05, top + .14)
    for y in (-.36, .36): m.tube('Black', [(2.42, y, .34), (2.52, y, .6), (2.46, y, .86)], .032, 10)
    for z in (.42, .62, .82): m.tube('Black', [(2.5, -.62, z), (2.53, 0, z), (2.5, .62, z)], .028, 10)
    car('SM_CarPolice', m, 1.388, .8, R, 'SM_WheelSedan')
    m = build(P, pk, at); m.box('Black', -.42, -.1, -.34, .34, top + .012, top + .04); m.box('TaxiGlow', -.36, -.16, -.3, .3, top + .04, top + .2); car('SM_CarTaxi', m, 1.388, .8, R, 'SM_WheelSedan')
    # SUV
    D = V + '/Nissan_Patrol/'; X = D + 'textures/Nissan_Chassis_OBJ_0331_Nissan_'; P = load(D + 'suv_chassis_white.obj'); pbr('CarPaintSuv', X + 'Chassis'); picture('CarPaintSuv', D + 'textures/Nissan_Chassis_BaseColor_White.jpg'); pbr('SuvTrim', X + 'Exterior'); pbr('SuvWheel', X + 'Wheel'); picture('SuvLight', X + 'Lights_BaseColor.jpg', size=512)
    for k in ('Trim', 'Wheel'): MATS['Suv' + k] = dict(car=1, tex='Suv' + k)
    MATS['CarPaintSuv'] = dict(car=1, tex='CarPaintSuv', paint=1); MATS['SuvLight'] = dict(car=1, tex='SuvLight', plain=1)
    k = .93; S = {'lambert2SG': 'SuvLight', 'lambert3SG': 'SuvLight', 'lambert4SG': 'SuvLight', 'lambert5SG': 'CarPaintSuv', 'lambert6SG': 'SuvTrim', 'lambert7SG': 'SuvWheel', 'lambert8SG': 'Black'}
    KIT['SM_WheelSuv'] = (wheel(load(D + 'suv_tire.obj') + load(D + 'suv_rim.obj'), lambda o, m: 'SuvWheel', .41), 0)
    m = build(P, lambda o, m: S.get(m.split('.')[0], 'Black'), (-1.627, 0, -.36), k)
    for q in ('SuvTrim', 'SuvLight'): paint(m, lambda c: (abs(c[:, 1]) < .15) & (c[:, 2] > .78) & (c[:, 2] < .96) & (c[:, 0] > 2.0) & (c[:, 0] < 2.32), 'Black', q)   # no badge
    car('SM_CarSUV', m, 1.673 * k, .86, .41, 'SM_WheelSuv')
    # box truck, parked
    D = V + '/truck/'; X = D + 'textures/Truck_Texturing_Truck_'; P = load(D + 'truck_chassis.obj'); pbr('CarPaintTruck', X + 'Chassis'); pbr('TruckTrailer', X + 'Wheel_Tire_Trailer'); MATS['CarPaintTruck'] = dict(car=1, tex='CarPaintTruck', paint=1); MATS['TruckTrailer'] = dict(car=1, tex='TruckTrailer')
    S = {'lambert10SG': 'TruckTrailer', 'lambert11SG': 'CarPaintTruck', 'lambert12SG': 'Black'}; k = .78; wt = wheel(load(D + 'truck_tire.obj') + load(D + 'truck_rim.obj'), lambda o, m: 'TruckTrailer', .5 * k)
    KIT['SM_Truck'] = (onwheels(build(P, lambda o, m: S.get(m.split('.')[0], 'Black'), (-4.0, 0, -.5), k), wt, [(x + 4.0) * k for x in (0, -5.946, -7.2)], 1.12 * k, .5 * k), 1)
    # city bus in orange, waiting at stops
    D = V + '/citybus/'; X = D + 'textures/Bus_Texturing_Bus_'
    def orange(im):
        a = np.array(im, float) / 255
        for x0, y0, x1, y1 in ((.385, .505, .512, .552), (.738, .59, .796, .648), (.04, .652, .202, .674), (.35, .645, .392, .674), (.84, .45, .894, .592)): a[int(y0 * 2048):int(y1 * 2048), int(x0 * 2048):int(x1 * 2048)] = .92   # no lettering
        r, g, b = a[..., 0], a[..., 1], a[..., 2]; blue = (b > r + .15) & (b > g + .05); l = a.max(-1); a[blue] = (l[blue] / max(np.median(l[blue]), .01))[:, None] * np.array([.86, .3, .03]); return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
    pbr('Bus', X + 'Chassis', orange); pbr('BusWheel', X + 'Tire_Wheel'); MATS['Bus'] = dict(car=1, tex='Bus'); MATS['BusWheel'] = dict(car=1, tex='BusWheel'); wb = wheel(load(D + 'CityBusTire.obj') + load(D + 'CityBusRim.obj'), lambda o, m: 'BusWheel', .5)
    KIT['SM_Bus'] = (onwheels(build(load(D + 'CityBus_Vis.obj'), lambda o, m: 'Bus', (-3.592, 0, .02)), wb, (3.592, -3.592), 1.1, .5), 1)
    # sports car
    def pick(o, m):
        if o.startswith(('Interior', 'Engine', 'Axles', 'Mesh_', 'Wheel', 'BodyWindshieldWipers')) or 'HoodInterior' in o: return None
        return {'Paint 1 Carmine': 'CarPaint', 'Paint 2 Carmine': 'GlossBlack', 'Glass': 'CarGlass', 'Mirror': 'Chrome', 'Headlight': 'HeadLight', 'Brakelight': 'TailLight', 'Signallight': 'SignalWalk', 'License': 'Plate'}.get(m, 'Black')
    P = load(concept); q = [p for p in P if p[0] in ('Mesh_93', 'WheelRearLRim')]; w = Mesh(); C = np.concatenate([p[2][np.unique(p[5])] for p in q if p[0] == 'Mesh_93']); c = (C.min(0) + C.max(0)) / 2
    KIT['SM_WheelSport'] = (build(q, lambda o, m: {'Rim1': 'DarkMetal', 'Rim2': 'Chrome'}.get(m, 'Tyre'), c, 1, math.pi / 2), 0)
    m = build(P, pick, (0, -.086, 0), 1, math.pi / 2); m.box('Black', -1.0, 1.0, -.7, .7, .62, .84); car('SM_CarSport', m, 1.401, .97, .385, 'SM_WheelSport')
MATS['PoliceWhite'] = F((.82, .82, .8), .28, .1, coat=1); MATS['GlossBlack'] = F((.015, .015, .017), .16, .2, coat=1); MATS['Alloy'] = F((.42, .43, .45), .3, .9); MATS['TaxiGlow'] = F((1, .85, .45), .4, glow=6)

if __name__ == '__main__':
    from meshlib import write
    before = json.loads(json.dumps(MATS)); [before.pop(k) for k in ('PoliceWhite', 'GlossBlack', 'TaxiGlow', 'Alloy')]; make(*sys.argv[1:3]); os.makedirs(H + '/Art/Meshes', exist_ok=True)
    for n, (m, c) in KIT.items(): write(f'{H}/Art/Meshes/{n}.ctm', m, c); print(n, m.tris(), 'triangles', sorted(m.parts), flush=True)
    json.dump({k: v for k, v in MATS.items() if k not in before}, open(H + '/Art/materials_cars.json', 'w'), indent=1); json.dump(CARS, open(H + '/Content/Data/cars.json', 'w'), indent=1); print(CARS)
