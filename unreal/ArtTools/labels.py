"""Packaging, billboards and little posters, made with photographs of scanned things from Poly Haven (CC0).
python labels.py <folder with one glTF folder per model> <folder for the photographs>"""
import sys, os, math, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
H = os.path.dirname(os.path.abspath(__file__)) + '/..'; font = lambda s: ImageFont.truetype(H + '/Content/Fonts/BebasNeue-Regular.ttf', int(s))
SHOTS = {'croissant': (25, 40), 'carrot_cake': (35, 20), 'strawberry_chocolate_cake': (35, 20), 'food_apple_01': (20, 0), 'food_avocado_01': (70, 30), 'food_kiwi_01': (70, 30), 'food_lime_01': (70, 40), 'food_pomegranate_01': (25, 0), 'lemon': (20, 60), 'yellow_onion': (15, 0), 'Camera_01': (22, 20), 'boombox': (12, 22),
         'sofa_02': (14, 24), 'mid_century_lounge_chair': (14, 30), 'vintage_electric_kettle': (15, 30), 'tea_set_01': (30, 10), 'potted_plant_02': (12, 0), 'Television_01': (12, 24), 'round_spectacles': (20, 20), 'Ukulele_01': (6, 12), 'vintage_suitcase': (14, 18), 'wine_bottles_01': (5, 0), 'gamepad': (50, 20), 'bananas': (35, 0)}
def shoot(src, out):
    import bpy; from mathutils import Vector
    for n, (el, az) in SHOTS.items():
        f = f'{out}/{n}.png'
        if os.path.isfile(f): continue
        bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=f'{src}/{n}/{n}.gltf'); L = [o for o in bpy.data.objects if o.type == 'MESH']
        if n in ('bananas', 'gamepad'): L = [max(L, key=lambda o: len(o.data.vertices))]; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'MESH' and o not in L]
        bpy.context.view_layer.update(); P = [o.matrix_world @ v.co for o in L for v in o.data.vertices]; a, e = math.radians(az), math.radians(el); d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); r = Vector((math.cos(a), math.sin(a), 0)); u = d.cross(r)
        X = [p.dot(r) for p in P]; Y = [p.dot(u) for p in P]; w, h = max(X) - min(X), max(Y) - min(Y); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h) * 1.04; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o
        o.location = r * (max(X) + min(X)) / 2 + u * (max(Y) + min(Y)) / 2 + d * 20; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.8, .85, 1, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .8
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 3.2; l.data.angle = .3; l.data.color = (1, .95, .86); l.rotation_euler = (.75, .35, a + .4); s.collection.objects.link(l)
        s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.render.resolution_x = s.render.resolution_y = 768; s.render.filepath = f; bpy.ops.render.render(write_still=True)
def photo(P, n, size): im = Image.open(f'{P}/{n}.png'); im = im.crop(im.getbbox()); k = size / max(im.size); return im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)
def stick(A, im, x, y, shade=.5):
    b = Image.new('RGBA', A.size, (0, 0, 0, 0)); s = Image.new('RGBA', im.size, (0, 0, 0, 0)); s.putalpha(im.getchannel('A').point(lambda v: int(v * shade))); b.paste(s, (int(x - im.width / 2 + im.width * .03), int(y - im.height / 2 + im.height * .06))); b = b.filter(ImageFilter.GaussianBlur(im.width * .03)); A.alpha_composite(b); A.alpha_composite(im, (int(x - im.width / 2), int(y - im.height / 2))) if x - im.width / 2 >= 0 and y - im.height / 2 >= 0 else A.paste(im, (int(x - im.width / 2), int(y - im.height / 2)), im)
def ramp(w, h, a, b, tilt=0.):
    y, x = np.mgrid[0:h, 0:w]; t = np.clip(y / h * (1 - tilt) + x / w * tilt, 0, 1)[..., None]; return Image.fromarray((np.array(a) * (1 - t) + np.array(b) * t).clip(0, 255).astype('u1')).convert('RGBA')
def fit(d, t, w, s):
    while d.textlength(t, font(s)) > w: s *= .95
    return font(s)
hsv = lambda h, s, v: tuple(int(c * 255) for c in colorsys.hsv_to_rgb(h % 1, s, v))
# name, small line, photograph, colour
GOODS = [('SUNRISE', 'TOASTED OATS', 'food_apple_01', .09), ('LUNA', 'WHOLE MILK', None, .58), ('EL PATO', 'HOT SAUCE', 'food_lime_01', .02), ('PALMA', 'LEMON SODA', 'lemon', .15), ('BREA', 'BUTTER COOKIES', 'croissant', .62), ('MESA', 'COLA', None, .99), ('VERDE', 'AVOCADO DIP', 'food_avocado_01', .3), ('ROSA', 'POMEGRANATE TEA', 'food_pomegranate_01', .95),
         ('DAWN BAY', 'WASHING POWDER', None, .55), ('KIWI KID', 'FRUIT CHEWS', 'food_kiwi_01', .24), ('OLD MILL', 'CAKE MIX', 'carrot_cake', .07), ('SOLANA', 'CORN CHIPS', None, .13), ('NORTH PIER', 'SMOKED TUNA', None, .6), ('CASA BLANCA', 'BLACK BEANS', None, .0), ('HIGHLAND', 'DARK COFFEE', 'tea_set_01', .06), ('MINTY', 'CHEWING GUM', None, .45),
         ('BERRY LANE', 'CHOCOLATE CAKE', 'strawberry_chocolate_cake', .93), ('GOLDEN', 'BANANA BREAD', 'bananas', .14), ('PACIFIC', 'SEA SALT', None, .52), ('TIO LEO', 'ONION SOUP', 'yellow_onion', .1), ('FROST', 'ICE CREAM', None, .56), ('ALTA', 'RICE', None, .33), ('CANYON', 'TRAIL MIX', 'food_apple_01', .05), ('NIGHT OWL', 'ENERGY', None, .75),
         ('LIMON', 'DISH SOAP', 'food_lime_01', .2), ('MORNING', 'ORANGE TEA', 'vintage_electric_kettle', .08), ('PLAZA', 'PASTA SHELLS', None, .61), ('RED BARN', 'TOMATOES', None, .98), ('BLOOM', 'PLANT FOOD', 'potted_plant_02', .36), ('SPARK', 'BATTERIES', None, .16), ('SILK', 'TISSUES', None, .54), ('ARROYO', 'PEANUTS', None, .11)]
def package(P, k):   # one label, 512 square: four families of layout, two colourings of every product
    n, sub, pic, hue = GOODS[k % 32]; alt = k >= 32; hue += .07 * alt; r = np.random.default_rng(k); kind = (k * 7 + k // 32) % 4; dark, mid, pale = hsv(hue, .85, .36), hsv(hue, .72, .74), hsv(hue, .16, .95); Q = 512
    if kind == 0: A = ramp(Q, Q, mid, dark, .3); ink, sec = 'white', pale
    elif kind == 1: A = ramp(Q, Q, (250, 247, 240), pale); ink, sec = dark, mid
    elif kind == 2: A = ramp(Q, Q, pale, (246, 243, 236)); ImageDraw.Draw(A).rectangle((0, 0, Q, 190), mid); ink, sec = 'white', dark
    else: A = ramp(Q, Q, dark, (16, 16, 20)); ink, sec = pale, mid
    d = ImageDraw.Draw(A)
    if pic:
        if kind in (0, 3): g = Image.new('RGBA', (Q, Q), (0, 0, 0, 0)); ImageDraw.Draw(g).ellipse((40, 170, 472, 560), (*pale, 90)); A.alpha_composite(g.filter(ImageFilter.GaussianBlur(40)))
        stick(A, photo(P, pic, 290), 256, 330)
    else:   # a drawn band, waves or rays instead of a photograph
        if kind == 1: [d.ellipse((256 - q, 345 - q, 256 + q, 345 + q), c) for q, c in ((118, mid), (100, pale), (84, dark))]
        elif kind == 3: [d.polygon([(256, 350), (256 + 420 * math.cos(a), 350 + 420 * math.sin(a)), (256 + 420 * math.cos(a + .13), 350 + 420 * math.sin(a + .13))], (*mid,)) for a in np.arange(0, 6.28, .3927)]; d.ellipse((176, 270, 336, 430), pale); d.rectangle((0, 0, Q, 196), dark)
        else: [d.line([(x, 300 + j * 34 + 22 * math.sin(x / 70 + j * .5)) for x in range(0, Q + 8, 8)], (mid, pale, dark)[j % 3], 20) for j in range(5)]
        d.text((256, 350), n[0], ink if kind != 2 else 'white', font(130), anchor='mm', stroke_width=4, stroke_fill=dark)
    d = ImageDraw.Draw(A); d.text((256, 88), n, ink, fit(d, n, 440, 150), anchor='mm'); d.text((256, 166), sub, sec if kind != 2 else pale, fit(d, sub, 400, 48), anchor='mm'); d.rectangle((0, 468, Q, Q), dark if kind != 3 else mid); d.text((24, 491), ('NET WT 12 OZ', '1 PINT', '16 OZ', '340 G')[k % 4], 'white', font(30), anchor='lm')
    if r.random() < .3: x = 432; d.ellipse((x - 62, 176, x + 62, 300), (214, 34, 30)); d.text((x, 240), ('NEW', '2 FOR 1', 'VALUE', '+20%')[k % 4], 'white', font(38), anchor='mm')
    return A.convert('RGB')
ADS = [('PALMVIEW', 'HOMES FROM THE LOW NINES', 'sofa_02', (226, 214, 196), (176, 150, 122), (52, 34, 26)), ('SEÑOR LIMÓN', 'COLD. SOUR. OURS.', 'lemon', (250, 214, 60), (240, 160, 30), (40, 60, 24)), ('KESTREL 35', 'SEE THE CITY AGAIN', 'Camera_01', (34, 36, 40), (10, 10, 12), (240, 236, 226)), ('MOTHER MARIA’S', 'CAKE BEFORE NOON', 'strawberry_chocolate_cake', (246, 214, 214), (226, 150, 150), (110, 16, 26)),
       ('LOUD', '98.6 LOS ANGELES', 'boombox', (236, 84, 40), (150, 24, 40), (255, 238, 214)), ('SLOW MORNINGS', 'TEA BY HIGHLAND', 'vintage_electric_kettle', (196, 214, 206), (110, 146, 138), (20, 46, 44)), ('SUNSET OPTICAL', 'TWO PAIRS, ONE PRICE', 'round_spectacles', (120, 196, 220), (40, 110, 160), (255, 255, 255)), ('SIT DOWN', 'THE BIG CHAIR SALE', 'mid_century_lounge_chair', (244, 240, 230), (214, 204, 186), (180, 50, 24))]
def ad(P, k, w=2048, h=752):
    n, sub, pic, a, b, ink = ADS[k]; A = ramp(w, h, a, b, .5); im = photo(P, pic, 640 if pic not in ('sofa_02', 'boombox', 'round_spectacles') else 940); x = w * (.76 if k % 2 == 0 else .24); stick(A, im, x, h * .52, .45); d = ImageDraw.Draw(A); X = w * (.05 if k % 2 == 0 else .46); d.text((X, h * .42), n, ink, fit(d, n, w * .46, 330), anchor='lm'); d.text((X + 6, h * .68), sub, ink, fit(d, sub, w * .4, 90), anchor='lm'); return A.convert('RGB')
def posters(P, out):
    A = Image.new('RGB', (4096, 4096)); [A.paste(package(P, k), (k % 8 * 512, k // 8 * 512)) for k in range(64)]; A.save(out + '/T_Products.jpg', quality=90); B = Image.new('RGB', (4096, 3008)); [B.paste(ad(P, k), (k % 2 * 2048, k // 2 * 752)) for k in range(8)]; B.save(out + '/T_Posters.jpg', quality=90)
if __name__ == '__main__': shoot(*sys.argv[1:3]); posters(sys.argv[2], H + '/Art/Textures')
