"""Replaces the made-up surfaces with real scanned ones from Poly Haven (polyhaven.com, CC0: free for any use).
Run after textures.py: python scans.py <textures folder> [names]"""
import io, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
OUT = sys.argv[1]
SCANS = {'Asphalt': 'asphalt_04', 'Pavement': 'asphalt_06', 'Concrete': 'plastered_wall_04', 'Brick': 'factory_brick', 'Limestone': 'sandstone_blocks_08', 'Stucco': 'white_stucco', 'Roof': 'gravel_floor', 'Grass': 'leafy_grass', 'Bark': 'palm_tree_bark', 'Sand': 'dense_sand', 'Planks': 'brown_planks_09', 'Iron': 'corrugated_iron_03'}
if sys.argv[2:]: SCANS = {k: SCANS[k] for k in sys.argv[2:]}   # only these
def get(job):
    name, scan, ours, theirs = job
    r = urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{scan}/{scan}_{theirs}_2k.jpg', headers={'User-Agent': 'asset-fetch/1.0'})
    im = Image.open(io.BytesIO(urllib.request.urlopen(r, timeout=60).read())).convert('RGB').resize((2048, 2048))
    if name == 'Pavement':  # cut 1.5 m slab joints into the scanned concrete
        n = 2048; y, x = np.mgrid[0:n, 0:n] / n; dx, dy = ((x * 2 + .5) % 1 - .5) / 2, ((y * 2 + .5) % 1 - .5) / 2; w = .0032
        j = np.clip(1.4 - np.minimum(abs(dx), abs(dy)) / w, 0, 1); a = np.asarray(im, float) / 255
        slab = np.random.default_rng(4).uniform(.92, 1.06, (2, 2))[(y * 2).astype(int) % 2, (x * 2).astype(int) % 2]
        if ours == 'BC': a = a * (slab * (1 - .62 * j))[..., None]
        if ours == 'ORM': a[..., 0] *= 1 - .7 * j
        if ours == 'N':
            for c, d in ((0, dx), (1, dy)): a[..., c] += np.where(abs(d) < w * 1.4, -np.sign(d) * .3 * (abs(d) > w * .3), 0)
        im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
    im.save(f'{OUT}/T_{name}_{ours}.jpg', quality=90); return name, ours
list(ThreadPoolExecutor(6).map(get, [(n, s, a, b) for n, s in SCANS.items() for a, b in (('BC', 'diff'), ('N', 'nor_dx'), ('ORM', 'arm'))])); print('ok')
