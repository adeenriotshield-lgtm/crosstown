"""Two more cars. python blendcars.py <Golf .blend> <M3 .blend>   Run it after hdcars.py; it adds to its files.
Hatchback: "Volkswagen VW Golf MK4 - Cycles" by Jay-Artist, CC BY 3.0. Coupe: "BMW M3 E46" by BlenderCentral, CC BY-SA 3.0, and so is SM_CarCoupe made from it. Badges removed. See Art/CREDITS.md."""
import sys, math, json, numpy as np, bpy
import hdcars as C
from hdcars import build, wheel, car, KIT, CARS, MATS, H, F
from meshlib import write
def load(path, skip, level):
    bpy.ops.wm.open_mainfile(filepath=path, load_ui=False, use_scripts=False)
    def prep():
        for o in bpy.data.objects:
            if o.type == 'CURVE' or o.name.startswith(skip): o.hide_viewport = True
            for m in o.modifiers:
                m.show_viewport = True
                if m.type == 'SUBSURF': m.levels = level(o)
    return [p for p in gather(prep) if abs(p[2]).max() < 6]   # not the studio around the car
def gather(prep):   # hdcars.load without the import
    import types; src = C.load.__code__; g = dict(C.load.__globals__); fake = types.SimpleNamespace(ops=types.SimpleNamespace(wm=types.SimpleNamespace(read_factory_settings=lambda **k: None, obj_import=lambda **k: None)), data=bpy.data, context=bpy.context); g['bpy'] = fake
    return types.FunctionType(src, g, 'load', C.load.__defaults__)('.obj', prep)
def main(golf, m3):
    lev = lambda o: 1 if len(o.data.polygons) > 1500 else 2
    P = load(golf, ('Studio', 'Plane.001', 'Plane.002', 'Plane.003', 'Plane.005', 'Plane.006', 'Front-logo', 'Rear-VW', 'Rear-Left-Logo', 'Plastic-trim.001', 'Circle'), lev)
    S = {'Carpaint': 'CarPaint', 'Black-plastic': 'Black', 'Chrome': 'Chrome', 'Glass-light-cover': 'Lens', 'Plates': 'Plate', 'Windows-glass': 'CarGlass', 'Rear-lights': 'TailLight', 'Alloys': 'Alloy', 'Brakes': 'DarkMetal', 'Brake-discs': 'Alloy', 'Wheel-nuts': 'DarkMetal', 'New-Tyre': 'Tyre', 'Wing-mirror': 'Chrome', 'Headlight1': 'HeadLight', 'Headlight2': 'HeadLight', 'Clay-Shader-white.001': 'Black', 'Car-undercarriage': 'Black'}
    k = 1.115; z0 = min(p[2][:, 2].min() for p in P if 'Tyre' in p[0]); pk = lambda o, m: S.get(m, 'Black'); isw = lambda p: p[0].startswith('Rear-Left')
    w = [p for p in P if p[0].endswith('.001') and isw(p)]; KIT['SM_WheelHatch'] = (wheel(w, pk, .281 * k), 0); m = build([p for p in P if not isw(p)], pk, (-.035, 0, z0), k, math.pi)   # it was made facing backwards
    m.box('Black', -1.5, 1.5, -.55, .55, .2, .34); car('SM_CarHatch', m, 1.125 * k, .72, .281 * k, 'SM_WheelHatch')
    P = load(m3, ('Grid', 'Plane', 'Raw', 'Brake Class', 'Rim C', 'BMW', 'M3', 'Front Lower Grill Template', 'Back Seat', 'Dash', 'Headrest', 'Seat', 'Steer', 'Interior', 'LF ', 'RF ', 'Rim LF', 'Rim RF', 'RB', 'Rim RR'), lambda o: 2)
    S = {'Car Paint': 'CarPaint', 'Window Glass': 'CarGlass', 'Matte Black': 'Black', 'Super Reflective': 'Chrome', 'Chrome': 'Chrome', 'Rims ': 'DarkMetal', 'Tires': 'Tyre', 'Disk Brake': 'Alloy', 'Brake Caliper': 'RedPaint', 'Headlight Lamps': 'HeadLight', 'Headlight Glass': 'Lens', 'Rearlights Glass Red': 'TailLight', 'Rearlights Glass White': 'Plate', 'Blicker Glow': 'SignalWalk', 'Titanium Blue Super Reflective': 'Chrome', 'Headlight Main Interior': 'DarkMetal'}
    isw = lambda p: p[0] in ('LB Tire', 'Rim LR', 'Rim Nuts LR'); k = .484; tyre = [p for p in P if p[0] == 'LB Tire'][0][2]; r = float(tyre[:, 2].max() - tyre[:, 2].min()) / 2; z0 = tyre[:, 2].min()
    KIT['SM_WheelCoupe'] = (wheel([(p[0], p[1], p[2] @ TURN.T, p[3] @ TURN.T, *p[4:]) for p in P if isw(p)], pk2(S), r * k), 0); skip = ('Rim', 'LB', 'LF', 'Brake')
    m = build([p for p in P if not isw(p) and not p[0].startswith(skip)], pk2(S), (0, -.22, z0), k, math.pi / 2); m.box('Black', -1.7, 1.7, -.6, .6, .19, .42); car('SM_CarCoupe', m, 2.82 * k, .755, r * k, 'SM_WheelCoupe')
TURN = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1.]])
pk2 = lambda S: lambda o, m: S.get(m, 'Black')
if __name__ == '__main__':
    KIT.clear(); CARS.clear(); main(*sys.argv[1:3]); MATS['Lens'] = F((.55, .57, .6), .06, .55)
    for n, (m, c) in KIT.items(): P = np.concatenate([v for L in m.parts.values() for v, *_ in L]); write(f'{H}/Art/Meshes/{n}.ctm', m, c); print(n, m.tris(), 'triangles', P.min(0).round(2), P.max(0).round(2), sorted(m.parts), flush=True)
    f = H + '/Art/materials_cars.json'; d = json.load(open(f)); d['Lens'] = MATS['Lens']; json.dump(d, open(f, 'w'), indent=1); f = H + '/Content/Data/cars.json'; d = json.load(open(f)); d.update(CARS); json.dump(d, open(f, 'w'), indent=1); print(CARS)
