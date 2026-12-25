"""Renders Downtown with Cycles. python preview.py rooms <textures folder>   or   python preview.py <view> <out.png> <width> <height> <samples> <day|dusk|night> [place 0-7]"""
import sys, os, math, time
import numpy as np, bpy
from mats import MATS
import json
for f in ('cars', 'props'): MATS.update(json.load(open(os.path.dirname(os.path.abspath(__file__)) + f'/../Art/materials_{f}.json')))
D = bpy.data; HERE = os.path.dirname(os.path.abspath(__file__)); TEX = HERE + '/../Art/Textures/'
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def cycles(w, h, spp):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 3; s.cycles.glossy_bounces = 3; s.cycles.sample_clamp_indirect = 6; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .03
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; s.view_settings.view_transform = 'AgX'; return s
class N:
    """Tiny helper for building node trees."""
    def __init__(s, tree): s.t = tree
    def __call__(s, kind, props=None, **inp):
        n = s.t.nodes.new(kind)
        for k, v in (props or {}).items(): setattr(n, k, v)
        for k, v in inp.items():
            k = int(k[1:]) if k[0] == '_' else k.replace('__', ' '); s.link(v, n.inputs[k])
        return n
    def link(s, v, sock):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, sock)
        else: sock.default_value = v if not isinstance(v, tuple) or len(v) == getattr(sock, '__len__', lambda: 4)() or sock.type != 'RGBA' else (*v, 1)
    def math(s, op, a, b=0.): return s('ShaderNodeMath', {'operation': op}, _0=a, _1=b).outputs[0]
    def mul(s, a, b): n = s('ShaderNodeMix', {'data_type': 'RGBA', 'blend_type': 'MULTIPLY'}); n.inputs[0].default_value = 1; s.link(a, n.inputs[6]); s.link(b, n.inputs[7]); return n.outputs[2]
def image(p, data=False):
    i = D.images.load(p, check_existing=True); 
    if data: i.colorspace_settings.name = 'Non-Color'
    return i
def material(name, d, night):
    m = D.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = N(t); out = n('ShaderNodeOutputMaterial'); b = n('ShaderNodeBsdfPrincipled'); t.links.new(b.outputs[0], out.inputs[0]); uv = n('ShaderNodeUVMap').outputs[0]
    tint = (*d.get('tint', (1, 1, 1)), 1); it = n('ShaderNodeAttribute', {'attribute_type': 'INSTANCER', 'attribute_name': 'tint'}).outputs['Color'] if d.get('inst') or d.get('paint') else None
    if d.get('tex') and not d.get('car'):
        c = uv
        if d.get('size'): c = n('ShaderNodeNewGeometry').outputs['Position']
        if d.get('size') == 2:   # walls: use the two axes that lie in the surface
            q = n('ShaderNodeSeparateXYZ', Vector=c); w = n('ShaderNodeSeparateXYZ', Vector=n('ShaderNodeVectorMath', {'operation': 'ABSOLUTE'}, _0=n('ShaderNodeNewGeometry').outputs['Normal']).outputs[0]); up = n.math('GREATER_THAN', w.outputs[2], .7); side = n.math('GREATER_THAN', w.outputs[0], w.outputs[1]); mixf = lambda f, a, b: n.math('ADD', n.math('MULTIPLY', n.math('SUBTRACT', 1., f), a), n.math('MULTIPLY', f, b))
            c = n('ShaderNodeCombineXYZ', X=mixf(up, mixf(side, q.outputs[0], q.outputs[1]), q.outputs[0]), Y=mixf(up, q.outputs[2], q.outputs[1])).outputs[0]
        c = n('ShaderNodeVectorMath', {'operation': 'SCALE'}, _0=c, Scale=1 / d['tile']).outputs[0]; im = lambda k, dt: n('ShaderNodeTexImage', {'image': image(f"{TEX}T_{d['tex']}_{k}.jpg", dt)}, Vector=c).outputs[0]
        col = im('BC', 0); o = n('ShaderNodeSeparateColor', Color=im('ORM', 1)); nn = n('ShaderNodeSeparateColor', Color=im('N', 1)); fl = n('ShaderNodeCombineColor', Red=nn.outputs[0], Green=n.math('SUBTRACT', 1., nn.outputs[1]), Blue=nn.outputs[2])
        big = n('ShaderNodeTexNoise', Scale=.045, Vector=n('ShaderNodeNewGeometry').outputs['Position']).outputs[0]; col = n.mul(col, n('ShaderNodeValToRGB', Fac=big).outputs[0])
        ramp = [x for x in t.nodes if x.type == 'VALTORGB'][0].color_ramp; ramp.elements[0].color = (.7, .7, .7, 1); ramp.elements[1].color = (1.15, 1.13, 1.1, 1); ramp.elements[0].position = .3; ramp.elements[1].position = .7
        col = n.mul(col, tint); col = n.mul(col, it) if it else col; n.link(col, b.inputs['Base Color']); n.link(o.outputs[1], b.inputs['Roughness']); n.link(o.outputs[2], b.inputs['Metallic'])
        if not d.get('leaf'): n.link(n('ShaderNodeNormalMap', Color=fl.outputs[0], Strength=.9).outputs[0], b.inputs['Normal'])
        else:
            b.inputs['Roughness'].default_value = .45; tr = n('ShaderNodeBsdfTranslucent', Color=col); a = n('ShaderNodeMixShader', Fac=.35, _1=b.outputs[0], _2=tr.outputs[0]); t.links.new(a.outputs[0], out.inputs[0])
    elif d.get('car'):
        c = n('ShaderNodeCombineXYZ', X=n('ShaderNodeSeparateXYZ', Vector=uv).outputs[0], Y=n.math('SUBTRACT', 1., n('ShaderNodeSeparateXYZ', Vector=uv).outputs[1])).outputs[0]; im = lambda k, dt: n('ShaderNodeTexImage', {'image': image(f"{TEX}T_{d['tex']}_{k}.jpg" if not d.get('plain') or k != 'BC' or os.path.isfile(f"{TEX}T_{d['tex']}_BC.jpg") else f"{TEX}T_{d['tex']}.jpg", dt)}, Vector=c).outputs[0]; col = im('BC', 0); n.link(n.mul(col, it) if d.get('paint') and it else col, b.inputs['Base Color'])
        if d.get('cut'): n.link(im('M', 1), b.inputs['Alpha'])
        if not d.get('plain'): o = n('ShaderNodeSeparateColor', Color=im('ORM', 1)); n.link(o.outputs[1], b.inputs['Roughness']); n.link(o.outputs[2], b.inputs['Metallic'])
    elif d.get('clear'): b.inputs['Alpha'].default_value = .12; b.inputs['Roughness'].default_value = .03
    elif d.get('atlas'):
        g = n('ShaderNodeAttribute', {'attribute_type': 'INSTANCER', 'attribute_name': 'rnd'}).outputs['Fac']; C, R = d['cols'], d['rows']; k = n.math('FLOOR', n.math('MULTIPLY', g, C * R * .9999)); s = n('ShaderNodeSeparateXYZ', Vector=uv)
        u = n.math('DIVIDE', n.math('ADD', s.outputs[0], n.math('MODULO', k, C)), C); v = n.math('SUBTRACT', 1., n.math('DIVIDE', n.math('ADD', s.outputs[1], n.math('FLOOR', n.math('DIVIDE', k, C))), R)); im = n('ShaderNodeTexImage', {'image': image(f"{TEX}T_{d['atlas']}.jpg")}, Vector=n('ShaderNodeCombineXYZ', X=u, Y=v).outputs[0]).outputs[0]
        r2 = n.math('FRACT', n.math('MULTIPLY', g, 57.31)); r3 = n.math('FRACT', n.math('MULTIPLY', g, 913.7)); lit = n.math('LESS_THAN', r2, d['lit'] if night else 0.); e = n.math('MULTIPLY', n.math('ADD', n.math('MULTIPLY', lit, n.math('ADD', .35, r3)), .035 if not d.get('flat') else .25), d['glow'] * (.5 if night < 1 else .3) if night else (.9 if not d.get('flat') else 3.5))
        b.inputs['Base Color'].default_value = (.01, .012, .014, 1); b.inputs['Roughness'].default_value = .04 if not d.get('flat') else .4; b.inputs['Specular IOR Level'].default_value = .9 if not d.get('flat') else .3; n.link(n.mul(im, tint), b.inputs['Emission Color']); n.link(e, b.inputs['Emission Strength'])
        if name == 'Glass': b.inputs['Metallic'].default_value = .85; b.inputs['Base Color'].default_value = (.32, .4, .47, 1)
        if not d.get('flat'): # panes are never perfectly flat
            c = n('ShaderNodeVectorMath', {'operation': 'ADD'}, _0=n('ShaderNodeNewGeometry').outputs['Normal'], _1=n('ShaderNodeVectorMath', {'operation': 'SCALE'}, _0=n('ShaderNodeVectorMath', {'operation': 'SUBTRACT'}, _0=n('ShaderNodeTexWhiteNoise', {'noise_dimensions': '1D'}, W=g).outputs['Color'], _1=(.5, .5, .5)).outputs[0], Scale=.022).outputs[0]).outputs[0]; n.link(n('ShaderNodeVectorMath', {'operation': 'NORMALIZE'}, _0=c).outputs[0], b.inputs['Normal'])
    else:
        c = tint; n.link(n.mul(c, it) if it else c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = d['rough']; b.inputs['Metallic'].default_value = d['metal']
        if d.get('wave'): n.link(n('ShaderNodeBump', Strength=.35, Distance=.4, Height=n('ShaderNodeTexNoise', Vector=n('ShaderNodeNewGeometry').outputs['Position'], Scale=.35, Detail=6., Roughness=.6).outputs[0]).outputs[0], b.inputs['Normal'])
        if d.get('coat'): b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .03
        if d.get('glow'): b.inputs['Emission Color'].default_value = tint; b.inputs['Emission Strength'].default_value = d['glow'] * (.6 if night else 0) if d.get('night') else d['glow'] * .5
    return m
def blender_mesh(name, mesh, mats):
    M = mesh.merged(); V = np.concatenate([p[0] for p in M.values()]); NO = np.concatenate([p[1] for p in M.values()]); U = np.concatenate([p[2] for p in M.values()]); k = np.cumsum([0] + [len(p[0]) for p in M.values()][:-1]); T = np.concatenate([p[3] + o for p, o in zip(M.values(), k)]); mi = np.concatenate([np.full(len(p[3]), i) for i, p in enumerate(M.values())])
    me = D.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype('f4').ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.ravel().astype('i4')); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype='i4')); me.polygons.foreach_set('material_index', mi.astype('i4')); me.uv_layers.new(name='UVMap').data.foreach_set('uv', U[T.ravel()].astype('f4').ravel())
    for m in M: me.materials.append(mats[m])
    me.update(); me.validate(); me.normals_split_custom_set_from_vertices(NO.tolist()); return D.objects.new(name, me)
def instancer():
    g = D.node_groups.new('inst', 'GeometryNodeTree'); g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('Object', in_out='INPUT', socket_type='NodeSocketObject'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    n = N(g); i = n('NodeGroupInput'); o = n('NodeGroupOutput'); a = lambda k: n('GeometryNodeInputNamedAttribute', {'data_type': 'FLOAT_VECTOR'}, Name=k).outputs[0]
    ip = n('GeometryNodeInstanceOnPoints', Points=n('GeometryNodeMeshToPoints', Mesh=i.outputs[0]).outputs[0], Instance=n('GeometryNodeObjectInfo', Object=i.outputs[1]).outputs['Geometry'], Rotation=a('rot'), Scale=a('scl')); g.links.new(ip.outputs[0], o.inputs[0]); return g
def city(night, place=3):
    import kit, places, layout; bpy.ops.wm.read_factory_settings(use_empty=True)
    layout.build(place); mats = {k: material(k, v, night) for k, v in MATS.items()}; g = instancer(); lib = D.collections.new('lib'); rng = np.random.default_rng(5)
    for name, L in layout.INST.items():
        src = blender_mesh(name, kit.KIT[name][0], mats); lib.objects.link(src); A = np.array(L); me = D.meshes.new('p_' + name); me.vertices.add(len(A)); me.vertices.foreach_set('co', A[:, :3].astype('f4').ravel()); rot = np.zeros((len(A), 3), 'f4'); rot[:, 2] = A[:, 3]
        for k, t, v in (('rot', 'FLOAT_VECTOR', rot), ('scl', 'FLOAT_VECTOR', A[:, 4:7]), ('tint', 'FLOAT_VECTOR', A[:, 7:10])): me.attributes.new(k, t, 'POINT').data.foreach_set('vector', v.astype('f4').ravel())
        me.attributes.new('rnd', 'FLOAT', 'POINT').data.foreach_set('value', rng.random(len(A)).astype('f4')); ob = D.objects.new('p_' + name, me); bpy.context.scene.collection.objects.link(ob); md = ob.modifiers.new('i', 'NODES'); md.node_group = g; ident = [s.identifier for s in g.interface.items_tree if s.name == 'Object'][0]
        try: md[ident] = src
        except Exception: getattr(md.properties.inputs, ident).value = src
    return layout
def world(kind):
    if os.environ.get('SKY') and kind != 'night':   # a photographed sky, turned so its sun is at el, az
        w = D.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); n = N(t); az, el, u = {'day': (235, 32, .6), 'dusk': (262, 3.2, .61)}[kind]
        d = n('ShaderNodeTexCoord').outputs['Generated']; turn = math.radians(90 - az) - (.5 - u) * math.tau; r = n('ShaderNodeVectorRotate', {'rotation_type': 'Z_AXIS'}, Vector=d, Angle=-turn).outputs[0]; bg = n('ShaderNodeBackground', Color=n('ShaderNodeTexEnvironment', {'image': image(os.environ['SKY'])}, Vector=r).outputs[0], Strength=1.15); t.links.new(bg.outputs[0], n('ShaderNodeOutputWorld').inputs[0])
        l = D.lights.new('sun', 'SUN'); l.energy = {'day': 5.2, 'dusk': 2.6}[kind]; l.color = {'day': (1, .93, .82), 'dusk': (1, .5, .22)}[kind]; l.angle = .01; ob = D.objects.new('sun', l); ob.rotation_euler = (math.radians(90 - el), 0, math.radians(180 - az)); bpy.context.scene.collection.objects.link(ob); return
    w = D.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); n = N(t); el, az = {'day': (32, 235), 'dusk': (3.2, 262), 'night': (-4, 262)}[kind]
    sky = n('ShaderNodeTexSky', {'sky_type': 'MULTIPLE_SCATTERING', 'sun_elevation': math.radians(max(el, 1.5)), 'sun_rotation': math.radians(az), 'sun_disc': False, 'aerosol_density': 1.6 if kind != 'day' else 1.1})
    d = n('ShaderNodeTexCoord').outputs['Generated']; s = n('ShaderNodeSeparateXYZ', Vector=d); z = n.math('ADD', n.math('MAXIMUM', s.outputs[2], 0.), .12); p = n('ShaderNodeCombineXYZ', X=n.math('DIVIDE', s.outputs[0], z), Y=n.math('DIVIDE', s.outputs[1], n.math('MULTIPLY', z, .45))).outputs[0]
    c = n('ShaderNodeTexNoise', Vector=p, Scale=.42, Detail=9., Roughness=.62, Distortion=.35).outputs[0]; r = n('ShaderNodeValToRGB', Fac=c); r.color_ramp.elements[0].position = .5; r.color_ramp.elements[1].position = .74; r.color_ramp.elements[1].color = (.75, .75, .75, 1)
    cl = {'day': (6.5, 6.4, 6.3), 'dusk': (1.9, .78, .42), 'night': (.05, .06, .09)}[kind]; mx = n('ShaderNodeMix', {'data_type': 'RGBA'}); n.link(r.outputs[0], mx.inputs[0]); n.link(sky.outputs[0], mx.inputs[6]); n.link((*cl, 1), mx.inputs[7]); bg = n('ShaderNodeBackground', Color=mx.outputs[2], Strength={'day': .22, 'dusk': .55, 'night': .06}[kind]); o = n('ShaderNodeOutputWorld'); t.links.new(bg.outputs[0], o.inputs[0])
    if kind != 'night':
        l = D.lights.new('sun', 'SUN'); l.energy = {'day': 5.2, 'dusk': 2.6}[kind]; l.color = {'day': (1, .93, .82), 'dusk': (1, .5, .22)}[kind]; l.angle = .01; ob = D.objects.new('sun', l); ob.rotation_euler = (math.radians(90 - el), 0, math.radians(180 - az)); bpy.context.scene.collection.objects.link(ob)
VIEWS = {  # position, look-at, lens
    'street': ((-59, -46, 1.75), (60, -38, 16), 24), 'park': ((28, -36.5, 2.2), (-60, 6, 27), 22), 'above': ((-215, -205, 88), (20, 20, 40), 30), '0street': ((-59, -46, 1.75), (60, -38, 14), 24), '1sign': ((-53, 95, 2.4), (-51, 430, 72), 26), '2top': ((-46, -40, 2.4), (10, 8, 12), 24), '4pier': ((-272, -46, 2.6), (-345, 4, 9), 22), '4above': ((-150, -140, 60), (-330, 40, 0), 24), '5beach': ((-262, 34, 2.4), (-262, 200, 3), 22), '6quad': ((-46, -42, 2.2), (30, 20, 12), 22), '7port': ((92, -251, 2.4), (-40, -279, 18), 20), 'over': ((-420, -420, 230), (20, 20, 0), 24),
    'shop': None, '0far': ((-51, -58, 1.8), (-51, 300, 40), 28), '0high': ((-215, -260, 130), (-60, 300, 60), 24), '0lawn': ((-20, -40, 1.7), (40, 25, 3), 24),
    'car': ((49.6, -46.5, 1.5), (43.5, -36, .9), 30), 'avenue': ((52.5, -112, 2.0), (49, 60, 26), 22)}
def shopview(L):   # in front of the first shop, or inside with a minus kind
    k = int(os.environ.get('SHOP', 0)); i, a, b, w, c, d = L.SHOPS[k]; s = 1 if b > d else -1; o = float(os.environ.get('BACK', 12)); return (c + (4 if o > 4 else .4), d - s * (3.2 + o - 3), 1.9), (c, d + s * 2, 1.7), 20
def shoot(view, out, w, h, spp, kind, place=3):
    t0 = time.time(); L = city({'day': 0, 'dusk': .6, 'night': 1}[kind], place); s = cycles(w, h, spp); world(kind); p, q, lens = VIEWS[view] or shopview(L); c = D.cameras.new('c'); c.lens = lens; c.clip_end = 12000; o = D.objects.new('c', c); s.collection.objects.link(o); s.camera = o; from mathutils import Vector
    o.location = p; o.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    if kind != 'day':
        for x, y, z in L.LAMPS:
            if math.hypot(x - p[0], y - p[1]) < 170: l = D.lights.new('l', 'SPOT'); l.energy = 1500 if kind == 'night' else 700; l.color = (1, .66, .36); l.spot_size = 2.5; l.spot_blend = .8; l.shadow_soft_size = .3; b = D.objects.new('l', l); b.location = (x, y, z); s.collection.objects.link(b)
    s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = {'day': 0, 'dusk': .7, 'night': 1.4}[kind]; s.render.filepath = out; print('built', round(time.time() - t0), flush=True); bpy.ops.render.render(write_still=True); print('done', round(time.time() - t0), flush=True)
def rooms(folder):
    from PIL import Image, ImageDraw, ImageFont; rng = np.random.default_rng(9)
    def one(kind, w, h, out):
        clear(); s = cycles(w, h, 48); col = lambda c, r=.7, e=0: (lambda m: (setattr(m, 'use_nodes', True), m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].__setattr__('default_value', (*c, 1)), m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].__setattr__('default_value', (*c, 1)), m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].__setattr__('default_value', e), m)[-1])(D.materials.new('m'))
        def box(x0, x1, y0, y1, z0, z1, m): bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); o.data.materials.append(m)
        W, H, Q = 4 if kind == 'shop' else 3, 3, 6 if kind == 'shop' else 4.5; wall = [(.75, .7, .6), (.6, .66, .7), (.8, .78, .74), (.62, .5, .4), (.5, .58, .52)][rng.integers(5)]; w_, warm = col(wall), [(1, .78, .5), (1, .9, .75), (.85, .93, 1)][rng.integers(3)]
        box(-W, W, Q, Q + .1, 0, H, w_); box(-W - .1, -W, 0, Q, 0, H, w_); box(W, W + .1, 0, Q, 0, H, w_); box(-W, W, 0, Q, -.1, 0, col((.25, .2, .16))); box(-W, W, 0, Q, H, H + .1, col((.8, .8, .78)))
        for x in (-W * .5, W * .5):
            for y in (Q * .3, Q * .7): box(x - .6, x + .6, y - .15, y + .15, H - .04, H - .01, col(warm, e=9))
        if kind == 'shop':
            for x in np.arange(-W + .1, W, 1.3): 
                for z in (.3, .9, 1.5, 2.1):
                    box(x, x + 1.2, Q - .4, Q, z, z + .04, col((.4, .3, .2)))
                    for u in np.arange(x + .05, x + 1.1, .17): box(u, u + .12, Q - .32, Q - .1, z + .04, z + rng.uniform(.15, .45), col(tuple(rng.uniform(.05, .9, 3))))
            box(-W + .4, -W + 2.6, 2.2, 2.9, 0, 1.05, col((.3, .18, .1))); 
            for x in (.2, 1.9): box(x, x + 1.2, 1.4, 2.2, 0, .8, col((.7, .68, .62))); [box(u, u + .2, 1.5, 2.1, .8, .8 + rng.uniform(.1, .4), col(tuple(rng.uniform(.05, .9, 3)))) for u in np.arange(x, x + 1, .25)]
        else:
            for x in (-2.2, .3): box(x, x + 1.6, 1.6, 2.4, .7, .76, col((.35, .24, .15))); box(x + .5, x + 1.1, 2, 2.05, .85, 1.25, col((.02, .02, .03) if rng.random() < .5 else (.4, .6, 1), e=.6)); box(x + .5, x + 1, .9, 1.4, .45, 1.1, col((.05, .06, .08)))
            box(-W + .1, -W + 1.3, Q - .4, Q - .02, 0, rng.uniform(1.2, 2.3), col((.3, .22, .16))); box(.4, 2, Q - .05, Q - .01, 1.3, 2.2, col(tuple(rng.uniform(.1, .8, 3))))
            if rng.random() < .55: z = rng.uniform(1, 2.2); [box(-W, W, .02, .05, k, k + .035, col((.75, .72, .66))) for k in np.arange(z, H, .075)]
        c = D.cameras.new('c'); c.lens = 20; c.sensor_width = 36; c.sensor_fit = 'HORIZONTAL'; o = D.objects.new('c', c); s.collection.objects.link(o); s.camera = o; o.location = (0, -W * 20 / 18, 1.5); o.rotation_euler = (math.pi / 2, 0, 0); s.world = D.worlds.new('w'); s.render.filepath = out; bpy.ops.render.render(write_still=True); p = Image.open(out).convert('RGB'); return p.crop(((p.width - p.height) // 2, 4, (p.width + p.height) // 2, p.height - 4)).resize((512, 512))   # the middle of the room, so a tall pane shows no stretching
    A = Image.new('RGB', (2048, 1024)); [A.paste(one('room', 1024, 512, '/tmp/room.png'), (k % 4 * 512, k // 4 * 512)) for k in range(8)]; A.save(folder + '/T_Rooms.jpg', quality=92)
    A = Image.new('RGB', (2048, 512)); [A.paste(one('shop', 1360, 510, '/tmp/room.png'), (k * 512, 0)) for k in range(4)]; A.save(folder + '/T_Shops.jpg', quality=92)
    font = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', s); A = Image.new('RGB', (2048, 1024)); d = ImageDraw.Draw(A)
    for k, (bg, fg, a, b) in enumerate((((214, 40, 40), 'white', 'CROSSTOWN', 'Ride the Metro'), ((245, 196, 60), (30, 24, 20), 'TACO MERIDIAN', 'Two hundred trucks. One sauce.'), ((18, 70, 92), 'white', 'PALMVIEW', 'The hillside is fine.'), ((238, 232, 220), (30, 40, 90), 'CEDAR LABS', 'Ask someone about it.'))):
        x, y = k % 2 * 1024, k // 2 * 512; d.rectangle((x, y, x + 1024, y + 512), bg); d.ellipse((x + 760, y + 270, x + 1180, y + 690), tuple(int(c * .8) for c in bg)); s = 130
        while d.textlength(a, font(s)) > 900: s -= 4
        d.text((x + 60, y + 130), a, fg, font(s)); d.text((x + 64, y + 300), b, fg, font(56))
    A.save(folder + '/T_Posters.jpg', quality=93); A = Image.new('RGB', (512, 512), (12, 12, 13)); d = ImageDraw.Draw(A); d.ellipse((70, 70, 442, 442), (214, 40, 40)); d.text((256, 256), 'M', 'white', font(270), anchor='mm'); A.save(folder + '/T_Metro.jpg', quality=93)
if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'rooms': rooms(a[1])
    else: shoot(a[0], os.path.abspath(a[1]), int(a[2]), int(a[3]), int(a[4]), a[5], int(a[6]) if len(a) > 6 else 3)
