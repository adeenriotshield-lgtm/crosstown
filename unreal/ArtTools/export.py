"""Writes everything Unreal needs: Art/Meshes/*.ctm, Art/materials.json and Content/Data/place0-7.*. Run: python export.py"""
import json, os
import kit, places, stores, layout
from mats import MATS
from meshlib import write
H = os.path.dirname(os.path.abspath(__file__)) + '/..'; os.makedirs(H + '/Art/Meshes', exist_ok=True)
ALL = set(MATS) | {k for f in ('cars', 'props') for k in json.load(open(H + f'/Art/materials_{f}.json'))}; SCANS = set(json.load(open(H + '/ArtTools/props.json'))) | {n for n in kit.KIT if n.startswith(('SM_Car', 'SM_Wheel', 'SM_Bus', 'SM_Truck')) and n != 'SM_BusStop'}   # made by hdprops.py and hdcars.py
for n, (m, c) in kit.KIT.items():
    if n in SCANS: continue
    write(f'{H}/Art/Meshes/{n}.ctm', m, c); assert not set(m.parts) - ALL, (n, set(m.parts) - ALL)
stores.pictures(H + '/Art/Textures'); places.picture(H + '/Art/Textures/T_Signs.jpg'); json.dump(MATS, open(H + '/Art/materials.json', 'w'), indent=1); layout.write(H + '/Content/Data'); print(len(kit.KIT), 'meshes', sum(map(len, layout.INST.values())), 'placed')
