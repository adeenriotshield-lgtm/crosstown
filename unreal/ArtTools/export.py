"""Writes everything Unreal needs: Art/Meshes/*.ctm, Art/materials.json and Content/Data/place0-7.*. Run: python export.py"""
import json, os
import kit, cars, places, layout
from mats import MATS
from meshlib import write
H = os.path.dirname(os.path.abspath(__file__)) + '/..'; os.makedirs(H + '/Art/Meshes', exist_ok=True)
for n, (m, c) in kit.KIT.items(): write(f'{H}/Art/Meshes/{n}.ctm', m, c); assert not set(m.parts) - set(MATS), (n, set(m.parts) - set(MATS))
places.picture(H + '/Art/Textures/T_Signs.jpg'); json.dump(MATS, open(H + '/Art/materials.json', 'w'), indent=1); layout.write(H + '/Content/Data'); print(len(kit.KIT), 'meshes', sum(map(len, layout.INST.values())), 'placed')
