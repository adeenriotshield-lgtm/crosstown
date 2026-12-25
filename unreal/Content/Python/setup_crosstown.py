"""Brings the art into Unreal: textures, materials, meshes, sounds, people and an empty level. Setup.bat runs it. Safe to run again."""
import json
import os
import traceback
import unreal

ROOT = unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir())
ART = os.path.join(ROOT, 'Art')
TOOLS = unreal.AssetToolsHelpers.get_asset_tools()
LIB = unreal.EditorAssetLibrary
MEL = unreal.MaterialEditingLibrary
P = unreal.MaterialProperty


def textures():
    folder = os.path.join(ART, 'Textures')
    tasks = []
    for f in sorted(os.listdir(folder)):
        t = unreal.AssetImportTask()
        for k, v in dict(filename=os.path.join(folder, f), destination_path='/Game/City/Textures', automated=True, replace_existing=True, save=False, factory=unreal.TextureFactory()).items():
            t.set_editor_property(k, v)
        tasks.append(t)
    TOOLS.import_asset_tasks(tasks)
    for f in sorted(os.listdir(folder)):
        name = os.path.splitext(f)[0]
        tex = LIB.load_asset('/Game/City/Textures/' + name)
        if not tex:
            raise RuntimeError('texture did not import: ' + name)
        if name.endswith('_N'):
            tex.set_editor_property('srgb', False)
            tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_NORMALMAP)
        elif name.endswith(('_ORM', '_M')):
            tex.set_editor_property('srgb', False)
            tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_MASKS)


class Graph:
    """Small helper for building one material."""
    def __init__(self, name):
        path = '/Game/City/Materials/M_' + name
        self.m = LIB.load_asset(path) if LIB.does_asset_exist(path) else TOOLS.create_asset('M_' + name, '/Game/City/Materials', unreal.Material, unreal.MaterialFactoryNew())
        MEL.delete_all_material_expressions(self.m)
        self.y = 0

    def node(self, cls, **props):
        self.y += 160
        e = MEL.create_material_expression(self.m, cls, -600, self.y)
        for k, v in props.items():
            e.set_editor_property(k, v)
        return e

    def link(self, a, b, *pins, out=''):
        for pin in pins:
            if MEL.connect_material_expressions(a, out, b, pin):
                return
        raise RuntimeError('%s: cannot connect to %s' % (self.m.get_name(), pins))

    def out(self, e, prop, out=''):
        if not MEL.connect_material_property(e, out, prop):
            raise RuntimeError('%s: cannot connect %s' % (self.m.get_name(), prop))

    def code(self, code, size, **inputs):
        pins = []
        for n in inputs:
            i = unreal.CustomInput()
            i.set_editor_property('input_name', n)
            pins.append(i)
        kind = {1: unreal.CustomMaterialOutputType.CMOT_FLOAT1, 2: unreal.CustomMaterialOutputType.CMOT_FLOAT2, 3: unreal.CustomMaterialOutputType.CMOT_FLOAT3}[size]
        e = self.node(unreal.MaterialExpressionCustom, code=code, output_type=kind, inputs=pins)
        for n, src in inputs.items():
            self.link(src, e, n)
        return e

    def sample(self, tex, uv, kind=None):
        e = self.node(unreal.MaterialExpressionTextureSample, texture=LIB.load_asset('/Game/City/Textures/' + tex))
        if kind is not None:
            e.set_editor_property('sampler_type', kind)
        self.link(uv, e, 'UVs', 'Coordinates')
        return e

    def night(self):
        return self.node(unreal.MaterialExpressionCollectionParameter, collection=LIB.load_asset('/Game/City/MPC_City'), parameter_name='Night')

    def done(self, uses=('MATUSAGE_INSTANCED_STATIC_MESHES', 'MATUSAGE_NANITE')):
        for u in uses:
            MEL.set_material_usage(self.m, getattr(unreal.MaterialUsage, u))
        MEL.recompile_material(self.m)


def person(name, d):
    """Skin, clothes, eyes and hair. 'Paint' recolours the cloth where the mask is white."""
    g = Graph(name)
    m = g.m
    kind = d['person']
    uv = g.node(unreal.MaterialExpressionTextureCoordinate)
    t = 'T_' + d['tex']
    tex = g.sample(t + '_BC', uv)
    if kind == 'hair':
        m.set_editor_property('two_sided', True)
        m.set_editor_property('blend_mode', unreal.BlendMode.BLEND_MASKED)
        m.set_editor_property('opacity_mask_clip_value', 0.4)
        g.out(tex, P.MP_OPACITY_MASK, 'A')
    if kind == 'cloth':
        m.set_editor_property('two_sided', True)
    if d.get('mask'):
        paint = g.node(unreal.MaterialExpressionVectorParameter, parameter_name='Paint', default_value=unreal.LinearColor(1, 1, 1, 1))
        g.out(g.code('return Tex.rgb * lerp(float3(1, 1, 1), Paint.rgb, Mask.r);', 3, Tex=tex, Paint=paint, Mask=g.sample(t + '_M', uv, unreal.MaterialSamplerType.SAMPLERTYPE_MASKS)), P.MP_BASE_COLOR)
    else:
        g.out(g.code('return lerp(dot(Tex.rgb, float3(0.3, 0.59, 0.11)).xxx, Tex.rgb, 0.8) * 0.85;', 3, Tex=tex) if kind == 'skin' else tex, P.MP_BASE_COLOR, '' if kind == 'skin' else 'RGB')
    if d.get('normal'):
        g.out(g.sample(t + '_N', uv, unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL), P.MP_NORMAL)
    if kind == 'skin':   # light passes a little way into skin
        m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_PREINTEGRATED_SKIN)
        g.out(g.code('return Tex.rgb * float3(0.22, 0.07, 0.045);', 3, Tex=tex), P.MP_SUBSURFACE_COLOR)
        g.out(g.node(unreal.MaterialExpressionConstant, r=.35), P.MP_OPACITY)
    g.out(g.node(unreal.MaterialExpressionConstant, r=d['rough']), P.MP_ROUGHNESS)
    g.done(('MATUSAGE_SKELETAL_MESH',))


def material(name, d):
    if d.get('person'):
        return person(name, d)
    g = Graph(name)
    m = g.m
    tint = 'float3(%g, %g, %g)' % tuple(d.get('tint', (1, 1, 1)))
    if d.get('inst') or d.get('paint'):
        inst = g.node(unreal.MaterialExpressionPerInstanceCustomData3Vector, data_index=0, const_default_value=unreal.LinearColor(1, 1, 1, 1))
        paint = g.node(unreal.MaterialExpressionVectorParameter, parameter_name='Paint', default_value=unreal.LinearColor(1, 1, 1, 1))
        inst = g.code('return Inst.rgb * Paint.rgb;', 3, Inst=inst, Paint=paint)
    else:
        inst = g.node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(1, 1, 1, 1))
    uv = g.node(unreal.MaterialExpressionTextureCoordinate)
    if d.get('leaf'):
        m.set_editor_property('two_sided', True)
        m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
    if d.get('car'):   # scans, cars and printed boxes: their own pictures, laid out by their maker
        t = 'T_' + d['tex']
        tex = g.sample(t + ('_BC' if LIB.does_asset_exist('/Game/City/Textures/' + t + '_BC') else ''), uv)
        g.out(g.code('return Tex.rgb * %s * Inst.rgb;' % tint, 3, Tex=tex, Inst=inst), P.MP_BASE_COLOR)
        if d.get('plain'):
            g.out(g.node(unreal.MaterialExpressionConstant, r=.45), P.MP_ROUGHNESS)
        else:
            orm = g.sample(t + '_ORM', uv, unreal.MaterialSamplerType.SAMPLERTYPE_MASKS)
            g.out(g.sample(t + '_N', uv, unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL), P.MP_NORMAL)
            g.out(orm, P.MP_AMBIENT_OCCLUSION, 'R')
            g.out(orm, P.MP_ROUGHNESS, 'G')
            g.out(orm, P.MP_METALLIC, 'B')
        if d.get('leaf'):
            g.out(g.code('return Col.rgb * float3(0.9, 1.1, 0.4) * 0.6;', 3, Col=tex), P.MP_SUBSURFACE_COLOR)
        if d.get('paint'):
            m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_CLEAR_COAT)
    elif d.get('clear'):   # shop windows you can see through
        m.set_editor_property('blend_mode', unreal.BlendMode.BLEND_TRANSLUCENT)
        m.set_editor_property('two_sided', True)
        m.set_editor_property('translucency_lighting_mode', unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
        g.out(g.node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(.02, .03, .03, 1)), P.MP_BASE_COLOR)
        g.out(g.node(unreal.MaterialExpressionConstant, r=.05), P.MP_ROUGHNESS)
        g.out(g.node(unreal.MaterialExpressionConstant, r=.14), P.MP_OPACITY)
    elif d.get('tex'):
        if d.get('size'):   # stretched pieces take their pattern from the ground position
            if d['size'] == 2:   # walls use the two directions that lie in the surface
                at = g.code('float3 n = abs(Up); float2 p = n.z > 0.7 ? Pos.xy : (n.x > n.y ? Pos.yz : Pos.xz); return p / %g;' % (d['tile'] * 100), 2, Pos=g.node(unreal.MaterialExpressionWorldPosition), Up=g.node(unreal.MaterialExpressionVertexNormalWS))
            else:
                at = g.code('return Pos.xy / %g;' % (d['tile'] * 100), 2, Pos=g.node(unreal.MaterialExpressionWorldPosition))
        else:
            at = g.code('return UV / %g;' % d['tile'], 2, UV=uv)
        t = 'T_' + d['tex']
        big = g.sample(t + '_BC', g.code('return UV * 0.137 + 0.31;', 2, UV=at))
        col = g.code('return Tex.rgb * %s * Inst.rgb * lerp(0.78, 1.18, saturate(dot(Big.rgb, 0.333) / max(0.02, dot(Tex.rgb, 0.333)) * 0.5));' % tint, 3, Tex=g.sample(t + '_BC', at), Inst=inst, Big=big)
        orm = g.sample(t + '_ORM', at, unreal.MaterialSamplerType.SAMPLERTYPE_MASKS)
        g.out(col, P.MP_BASE_COLOR)
        g.out(g.sample(t + '_N', at, unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL), P.MP_NORMAL)
        g.out(orm, P.MP_AMBIENT_OCCLUSION, 'R')
        g.out(orm, P.MP_ROUGHNESS, 'G')
        g.out(orm, P.MP_METALLIC, 'B')
        if d.get('leaf'):
            g.out(g.code('return Col * float3(0.9, 1.1, 0.4) * 0.6;', 3, Col=col), P.MP_SUBSURFACE_COLOR)
    elif d.get('atlas'):    # windows, shops and signs: one picture per pane, picked at random
        rnd = g.node(unreal.MaterialExpressionPerInstanceRandom)
        c, r = d['cols'], d['rows']
        cell = g.code('float k = floor(Rnd * %g); return float2((UV.x + fmod(k, %d)) / %d, (UV.y + floor(k / %d)) / %d);' % (c * r * .9999, c, c, c, r), 2, UV=uv, Rnd=rnd)
        if d.get('flat'):
            glow = 'return Tex.rgb * %s * %g * lerp(0.5, 0.25, Night);' % (tint, d['glow'])
        else:
            glow = 'float on = step(frac(Rnd * 57.31), %g); float dim = 0.35 + frac(Rnd * 913.7); return Tex.rgb * %s * lerp(0.22, on * dim * %g, Night);' % (d['lit'], tint, d['glow'] * .16)
        g.out(g.code(glow, 3, Tex=g.sample('T_' + d['atlas'], cell), Rnd=rnd, Night=g.night()), P.MP_EMISSIVE_COLOR)
        mirror = name == 'Glass'
        g.out(g.node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(.32, .4, .47, 1) if mirror else unreal.LinearColor(.01, .012, .014, 1)), P.MP_BASE_COLOR)
        g.out(g.node(unreal.MaterialExpressionConstant, r=.4 if d.get('flat') else .05), P.MP_ROUGHNESS)
        g.out(g.node(unreal.MaterialExpressionConstant, r=.85 if mirror else 0), P.MP_METALLIC)
        if not d.get('flat'):   # panes are never perfectly flat, which breaks up the reflections
            g.out(g.code('return normalize(float3((frac(Rnd * 317.1) - 0.5) * 0.022, (frac(Rnd * 731.9) - 0.5) * 0.022, 1));', 3, Rnd=rnd), P.MP_NORMAL)
    else:
        g.out(g.code('return %s * Inst.rgb;' % tint, 3, Inst=inst), P.MP_BASE_COLOR)
        g.out(g.node(unreal.MaterialExpressionConstant, r=d['rough']), P.MP_ROUGHNESS)
        g.out(g.node(unreal.MaterialExpressionConstant, r=d['metal']), P.MP_METALLIC)
        if d.get('wave'):    # the sea: seven sets of ripples running in different directions, calmer far away
            g.out(g.code('float2 p = Pos.xy * 0.01; float2 s = 0; float f = 0.35; float h = 0.085; float a = 0.4; for (int i = 0; i < 7; i++) { float2 w = float2(cos(a), sin(a)); s += w * cos(dot(p, w) * f + T * sqrt(f * 9.8)) * h; f *= 1.73; h *= 0.86; a += 2.1; } return normalize(float3(-s * saturate(9000 / max(Far, 1)), 1));', 3, Pos=g.node(unreal.MaterialExpressionWorldPosition), T=g.node(unreal.MaterialExpressionTime), Far=g.node(unreal.MaterialExpressionPixelDepth)), P.MP_NORMAL)
        if d.get('coat'):
            m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_CLEAR_COAT)
        if 'glow' in d:
            glow = g.node(unreal.MaterialExpressionScalarParameter, parameter_name='Glow', default_value=d['glow'])
            paint = g.node(unreal.MaterialExpressionVectorParameter, parameter_name='Paint', default_value=unreal.LinearColor(1, 1, 1, 1))
            g.out(g.code('return %s * Paint.rgb * Glow * %s;' % (tint, 'Night * 0.3' if d.get('night') else '0.3' if d.get('always') else 'lerp(1, 0.25, Night)'), 3, Glow=glow, Paint=paint, Night=g.night()), P.MP_EMISSIVE_COLOR)
    g.done(('MATUSAGE_INSTANCED_STATIC_MESHES',) if d.get('clear') else ('MATUSAGE_INSTANCED_STATIC_MESHES', 'MATUSAGE_NANITE'))


def collection():
    path = '/Game/City/MPC_City'
    c = LIB.load_asset(path) if LIB.does_asset_exist(path) else TOOLS.create_asset('MPC_City', '/Game/City', unreal.MaterialParameterCollection, unreal.MaterialParameterCollectionFactoryNew())
    if not len(c.get_editor_property('scalar_parameters')):
        s = unreal.CollectionScalarParameter()
        s.set_editor_property('parameter_name', 'Night')
        s.set_editor_property('default_value', 0.0)
        c.set_editor_property('scalar_parameters', [s])
    LIB.save_loaded_asset(c, False)


def meshes():
    folder = os.path.join(ART, 'Meshes')
    solid = ('SM_Marker', 'SM_StoreGlass')
    for f in sorted(os.listdir(folder)):
        name = os.path.splitext(f)[0]
        if not unreal.CtImport.import_mesh(os.path.join(folder, f), '/Game/City/Meshes', name, '/Game/City/Materials', name not in solid):
            raise RuntimeError('mesh did not import: ' + name)


def sounds():
    folder = os.path.join(ART, 'Sounds')
    tasks = []
    for f in sorted(os.listdir(folder)):
        t = unreal.AssetImportTask()
        for k, v in dict(filename=os.path.join(folder, f), destination_path='/Game/City/Sounds', automated=True, replace_existing=True, save=False, factory=unreal.SoundFactory()).items():
            t.set_editor_property(k, v)
        tasks.append(t)
    TOOLS.import_asset_tasks(tasks)
    for f in sorted(os.listdir(folder)):
        name = os.path.splitext(f)[0]
        wav = LIB.load_asset('/Game/City/Sounds/' + name)
        if not wav:
            raise RuntimeError('sound did not import: ' + name)
        if name[2:] in ('engine', 'skid', 'siren', 'city', 'waves', 'night'):
            wav.set_editor_property('looping', True)
            wav.set_editor_property('virtualization_mode', unreal.VirtualizationMode.PLAY_WHEN_SILENT)


def people():
    """Brings in the people. They borrow the skeleton and the animations of Unreal's own mannequin, which Setup.bat copies in."""
    names = {}
    for a in LIB.list_assets('/Game/Characters', recursive=True, include_folder=False):
        names[a.split('/')[-1].split('.')[0]] = a.split('.')[0]
    full = lambda n, end='': names[n] + '.' + n + end
    pick = lambda *want: next((n for n in want if n in names), None)
    like = pick('SKM_Manny_Simple', 'SKM_Manny')
    if not like:
        raise RuntimeError("Unreal's mannequin is missing from /Game/Characters")
    bodies = []
    for name, d in json.load(open(os.path.join(ART, 'people.json')))['people'].items():
        if not unreal.CtImport.import_person(os.path.join(ART, 'People', name + '.ctp'), '/Game/City/People', 'SKM_' + name, '/Game/City/Materials', LIB.load_asset(names[like])):
            raise RuntimeError('person did not import: ' + name)
        bodies.append({'name': name, 'mesh': '/Game/City/People/SKM_%s.SKM_%s' % (name, name), 'size': d['size'], 'tint': d['tint']})
    anim = pick('ABP_Unarmed', 'ABP_Manny')
    punch = pick('MM_Attack_01', 'MM_Attack_02')
    find = lambda n: full(n) if n in names else ''
    json.dump({'bodies': bodies, 'anim': full(anim, '_C') if anim else '', 'punch': full(punch) if punch else '', 'fire': find('MM_Pistol_Fire'), 'aim': find('MF_Pistol_Idle_ADS')}, open(os.path.join(ROOT, 'Content', 'Data', 'characters.json'), 'w'), indent=1)


def materials():
    for f in ('materials.json', 'materials_cars.json', 'materials_props.json', 'people.json'):
        d = json.load(open(os.path.join(ART, f)))
        for k, v in d.get('materials', d).items():
            material(k, v)


def level():
    if not LIB.does_asset_exist('/Game/Maps/Downtown'):
        world = unreal.EditorLoadingAndSavingUtils.new_blank_map(False)
        unreal.EditorLoadingAndSavingUtils.save_map(world, '/Game/Maps/Downtown')


try:
    steps = (('textures', textures), ('settings', collection), ('materials', materials), ('meshes', meshes), ('sounds', sounds), ('people', people), ('level', level))
    for title, step in steps:
        unreal.log('Crosstown setup: ' + title)
        step()
    LIB.save_directory('/Game/City', False, True)
    open(os.path.join(ROOT, 'Saved', 'setup.txt'), 'w').write('ok')
    unreal.log('Crosstown setup: finished')
except Exception:
    unreal.log_error('Crosstown setup failed: ' + traceback.format_exc())
    open(os.path.join(ROOT, 'Saved', 'setup.txt'), 'w').write(traceback.format_exc())
