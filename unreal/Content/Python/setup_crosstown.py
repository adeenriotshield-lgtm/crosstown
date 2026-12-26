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
        if name.startswith('T_Sky'):   # always whole and sharp
            tex.set_editor_property('never_stream', True)
            tex.set_editor_property('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)
            tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_BC7)
        if name.endswith('_N'):
            tex.set_editor_property('srgb', False)
            tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_NORMALMAP)
        elif name.endswith(('_ORM', '_M', '_H')):
            tex.set_editor_property('srgb', False)
            tex.set_editor_property('compression_settings', unreal.TextureCompressionSettings.TC_MASKS)


RELIEF = '''float3 v = TransformWorldVectorToTangent(Parameters.TangentToWorld, Parameters.CameraVector);
float fade = saturate((2200 - Far) / 900); if (fade <= 0 || v.z < 0.08) return UV;
float2 go = -v.xy / max(v.z, 0.28) * %(deep)g * fade; float mip = max(0, log2(max(1e-3, Far * 0.00125 / %(texel)g)));
float was = 0; float gap = 0; float at = 0; [loop] for (int i = 1; i <= 14; i++) { at = i / 14.0; float down = 1 - Texture2DSampleLevel(Tex, TexSampler, UV + go * at, mip).r; float now = at - down; if (now >= 0) { at -= (1 / 14.0) * now / max(1e-4, now - gap); break; } gap = now; }
return UV + go * saturate(at);'''
ROOM = '''float3 v = TransformWorldVectorToTangent(Parameters.TangentToWorld, Parameters.CameraVector); float door = step(1.5, UV.x); UV.x -= 2 * door;
float3 d = float3(-v.xy, max(v.z, 0.05)); float2 box = float2(%(w)g, 1.5); float2 half_ = float2(%(half)g, %(high)g); float2 p = (UV - 0.5) * 2 * half_; p.x += (frac(Rnd * 41.3) - 0.5) * (box.x - half_.x);
d.xy += 0.00013; float2 side = (sign(d.xy) * box - p) / d.xy; float t = min(min(side.x, side.y), %(deep)g / d.z);
float k = floor(Rnd * %(n)g); %(pick)s float turn = k < %(flip)d && frac(Rnd * 77.7) > 0.5 ? -1 : 1; float2 at = float2(fmod(k, %(c)d), floor(k / %(c)d));'''
FAR = ROOM + '''
float3 hit = float3(p + d.xy * t, d.z * t); float2 s = hit.xy * %(cam)g / (%(cam)g + hit.z) / box; s.x *= turn; s = clamp(s * 0.5 + 0.5, 0.009, 0.991); return (s + at) / float2(%(c)d, %(r)d);'''
# what stands just behind the glass is a second picture with gaps in it, on a plane of its own. The third number says whether the ray gets that far
CLOSE = ROOM + '''
float2 q = p + d.xy * 0.34 / d.z; float2 s = q * %(cam)g / (%(cam)g + 0.34) / box; s.x *= turn; float2 e = saturate((1 - abs(s)) * 60); s = clamp(s * 0.5 + 0.5, 0.009, 0.991); return float3((s + at) / float2(%(c)d, %(r)d), (1 - door) * e.x * e.y);'''
BLIND = '''float kind = frac(Rnd * 191.7); float drop = frac(Rnd * 23.9) * 0.75; float3 cloth = lerp(float3(0.62, 0.58, 0.5), float3(0.42, 0.45, 0.5), frac(Rnd * 11.3)); float lamp = dot(Room, 0.333);
float day = lerp(0.16, 0.012, Night); float soft = saturate((Far - 700) / 1500);
if (kind < 0.4 && UV.y < drop) { float slat = lerp(smoothstep(0, 0.25, frac(UV.y * 30)) * (1.1 - 0.5 * frac(UV.y * 30)), 0.75, soft); return cloth * (day * (0.45 + 0.6 * slat) + lamp * 0.5 * slat); }
float wide = 0.1 + 0.2 * frac(Rnd * 67.1); float edge = min(UV.x, 1 - UV.x) + 0.012 * sin(UV.y * 5 + Rnd * 40);
if (kind > 0.6 && edge < wide) { float at = edge * 70 + 0.6 * sin(UV.y * 2.3 + Rnd * 9); float fold = 0.74 + (0.16 * sin(at) + 0.07 * sin(at * 2.7 + 1) + 0.05 * sin(at * 0.43 + Rnd * 20)) * (1 - 0.7 * soft); return cloth * (day + lamp * 0.6) * fold * smoothstep(0, 0.012, wide - edge + 0.004); }
return Room;'''


PATCHES = '''float2 p = At * %g; float sum = 0; float amp = 0.5;
for (int i = 0; i < 4; i++) { float2 c = floor(p); float2 f = frac(p); f = f * f * (3 - 2 * f); float4 h = frac(sin(float4(dot(c, float2(12.99, 78.23)), dot(c + float2(1, 0), float2(12.99, 78.23)), dot(c + float2(0, 1), float2(12.99, 78.23)), dot(c + 1, float2(12.99, 78.23)))) * 43758.5);
sum += amp * lerp(lerp(h.x, h.y, f.x), lerp(h.z, h.w, f.x), f.y); amp *= 0.5; p = p * 2.03 + 17.1; } return saturate((sum / 0.9375 - 0.5) * 2 + 0.5);'''
ROAD = '''float2 p = Pos.xy / 100; float3 o = float3(1, 0, 0); float px = Far * 0.000012; float near = saturate((9000 - Far) / 4000);
float2 cell = float2(9.3, 4.7); float2 id = floor(p / cell); float r = frac(sin(dot(id, float2(12.99, 78.23))) * 43758.5);
if (r < 0.2) { float2 f = frac(p / cell) * cell; float2 a = cell * float2(0.08 + r, 0.14); float2 b = cell * float2(0.6 + r * 1.7, 0.8); float2 e = min(f - a, b - f); float d = min(e.x, e.y); float in_ = smoothstep(-px, px + 0.01, d); o.x *= lerp(1, r < 0.12 ? 0.72 : 1.16, in_); o.x *= 1 - 0.45 * near * smoothstep(0.03 + px, 0.0, abs(d)); }
id = floor(p / 2.7); r = frac(sin(dot(id, float2(39.35, 11.14))) * 24634.6); if (r < 0.16) { float d = length(frac(p / 2.7) - 0.5 + 0.03 * sin(p.yx * 23)); float s = smoothstep(0.05 + r, 0.02, d); o.x *= 1 - 0.38 * s; o.y += 0.5 * s; }
if (near > 0) { float2 q = p / 3.6 + 0.11 * sin(p.yx * 2.1) + 0.035 * sin(p.yx * 7.3 + 1) + 0.012 * sin(p.yx * 19 + p.xy * 5) + 0.006 * sin(p.yx * 47 - p.xy * 13); float2 c = floor(q); float2 f = frac(q); float n1 = 9; float n2 = 9;
for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float2 g = float2(x, y); float2 h = frac(sin(float2(dot(c + g, float2(127.1, 311.7)), dot(c + g, float2(269.5, 183.3)))) * 43758.5); float d = length(g + h - f); if (d < n1) { n2 = n1; n1 = d; } else if (d < n2) n2 = d; }
float w = 0.004 + 0.009 * saturate(Worn + 0.4 * sin(p.x * 3.1) * sin(p.y * 2.3)); float k = smoothstep(w + px, w * 0.4, n2 - n1) * near * smoothstep(0.42, 0.6, Worn) * saturate(w / (w + px * 0.6) * 1.2); o.x *= 1 - 0.55 * k; o.y += 0.5 * k; }
o.y = saturate(o.y); o.z = smoothstep(0.5, 0.74, Worn) * Night; return o;'''
GUM = '''float2 p = Pos.xy / 100; float2 q = p / 0.31; float2 id = floor(q); float r = frac(sin(dot(id, float2(12.99, 78.23))) * 43758.5); float r2 = frac(r * 731.7); float s = 0;
if (r < 0.2) { float d = length(frac(q) - 0.3 - 0.4 * float2(r2, frac(r2 * 57.3))) * 0.31; float px = Far * 0.000012; s = smoothstep(0.018 + px, 0.012 - px * 0.5, d) * saturate(1 - Far / 3500) * (0.3 + 0.35 * r2); }
return (1 - s) * lerp(0.8, 1.08, Worn);'''
LAWN = 'float dry = saturate((Worn - 0.45) * 1.6); float g = dot(Col, float3(0.3, 0.59, 0.11)); return lerp(lerp(g.xxx, Col, 0.8) * float3(0.86, 0.95, 0.8), g * float3(1.25, 1.06, 0.62), dry * 0.75) * lerp(0.82, 1.08, Worn);'
BLADE = '''float dry = saturate((Worn - 0.45) * 1.6) * 0.7; dry = max(dry, step(0.86, UV.x)); float3 c = lerp(float3(0.085, 0.13, 0.03), float3(0.16, 0.19, 0.055), UV.x);
return lerp(c, float3(0.31, 0.26, 0.13), dry) * lerp(0.6, 1.2, UV.y);'''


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

    def pins(self, *names):
        pins = []
        for n in names:
            i = unreal.CustomInput()
            i.set_editor_property('input_name', n)
            pins.append(i)
        return pins

    def code(self, code, size, **inputs):
        pins = self.pins(*inputs)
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

    def worn(self, at, fine=6):
        """Big soft patches, 0 to 1, that never repeat. at is where, fine is how many patches there are in one unit of it."""
        return self.code(PATCHES % fine, 1, At=at)

    def night(self):
        return self.node(unreal.MaterialExpressionCollectionParameter, collection=LIB.load_asset('/Game/City/MPC_City'), parameter_name='Night')

    def done(self, uses=('MATUSAGE_INSTANCED_STATIC_MESHES', 'MATUSAGE_NANITE')):
        for u in uses:
            MEL.set_material_usage(self.m, getattr(unreal.MaterialUsage, u))
        MEL.recompile_material(self.m)


# the same two eyes sit in the same corner of every face texture
EYE = 'float eye = smoothstep(0.0572, 0.052, length(UV - float2(0.263, 0.932)));'
FLESH = 'lerp(dot(Tex.rgb, float3(0.3, 0.59, 0.11)).xxx, Tex.rgb, 0.86) * 0.88'
PORES = EYE + ''' float2 p = UV * 620; float near = saturate((260 - Far) / 160); float2 b = 0; for (int i = 0; i < 2; i++) { float2 c = floor(p); float2 f = frac(p); f = f * f * (3 - 2 * f); float4 h = frac(sin(float4(dot(c, float2(12.99, 78.23)), dot(c + float2(1, 0), float2(12.99, 78.23)), dot(c + float2(0, 1), float2(12.99, 78.23)), dot(c + 1, float2(12.99, 78.23)))) * 43758.5);
b += float2(lerp(h.y - h.x, h.w - h.z, f.y), lerp(h.z - h.x, h.w - h.y, f.x)); p = p * 1.9 + 7; } return normalize(lerp(float3(Nor.xy + b * 0.055 * near, Nor.z), float3(0, 0, 1), eye));'''
WEAVE = 'float near = saturate((220 - Far) / 140); float2 p = UV * 3100; float2 b = float2(cos(p.x), cos(p.y)) * 0.1 * near * (1 - Mask.b); return normalize(float3(Nor.xy + b, Nor.z));'
# hair leans the way its spring says, more towards the tips, and stirs a little in the air
SWAY = 'float l = Free.x * Free.x; float t = View.GameTime; float p = Free.y * 5 + Free.x * 9; return Sway * l + float3(sin(t * 1.9 + p), cos(t * 1.4 + p * 1.3), 0.25 * sin(t * 2.7 + p)) * 0.4 * l;'
COMB = 'float2 a = float2(dot(Tex.rgb, 0.333), dot(Next.rgb, 0.333)); return normalize(float3(clamp((a.x - a.y) / max(0.02, a.x + a.y), -0.6, 0.6) * 1.3, 0, 1));'
FIBRE = 'float near = saturate((230 - Far) / 160); float p = UV.x * 88 + UV.y * 52; return normalize(float3((cos(p) * 0.42 + cos(p * 2.7 + 1.3) * 0.3) * near, sin(UV.y * 60) * 0.08 * near, 1));'
DYE = '''float lum = dot(Tex.rgb, float3(0.3, 0.59, 0.11)); float3 c = lerp(Tex.rgb, Paint.rgb * clamp(lum / %g, 0.15, 1.9), Mask.r * Paint.a); c = lerp(c, Trousers.rgb * clamp(lum / %g, 0.15, 1.9), Mask.g * Trousers.a); return lerp(c, FLESH, Mask.b);'''.replace('FLESH', FLESH)
STRANDS = 'float n = InterleavedGradientNoise(Parameters.SvPosition.xy, View.StateFrameIndexMod8); return saturate(A * 1.25) > 0.06 + n * 0.86 ? 1 : 0;'


def person(name, d):
    """Skin, wet eyes, hair and clothes. 'Paint' dyes the top and 'Trousers' the trousers; their alpha is how much."""
    g = Graph(name)
    m = g.m
    kind = d['person']   # cloth, skin, hair or twist
    uv = g.node(unreal.MaterialExpressionTextureCoordinate)
    far = g.node(unreal.MaterialExpressionPixelDepth)
    number = lambda v: g.node(unreal.MaterialExpressionConstant, r=v)
    if kind in ('hair', 'twist'):
        free = g.node(unreal.MaterialExpressionTextureCoordinate, coordinate_index=1)
        sway = g.code(SWAY, 3, Free=free, Sway=g.node(unreal.MaterialExpressionVectorParameter, parameter_name='Sway', default_value=unreal.LinearColor(0, 0, 0, 0)))
    if kind == 'twist':   # modelled strands: dark at the roots, with fine fibres up close
        g.out(g.code('return float3(%g, %g, %g) * lerp(0.3, 1.15, saturate(Free.y * 1.4));' % tuple(d['tint']), 3, Free=free), P.MP_BASE_COLOR)
        g.out(g.code(FIBRE, 3, UV=uv, Far=far), P.MP_NORMAL)
        g.out(number(d['rough']), P.MP_ROUGHNESS)
        g.out(g.code('return 0.24 * saturate(Free.y * 1.6);', 1, Free=free), P.MP_SPECULAR)
        g.out(sway, P.MP_WORLD_POSITION_OFFSET)
        return g.done(('MATUSAGE_SKELETAL_MESH',))
    t = 'T_' + d['tex']
    tex = g.sample(t + '_BC', uv)
    bump = g.sample(t + '_N', uv, unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL) if d.get('normal') else None
    if kind == 'hair':   # each strand fades out softly instead of being cut
        m.set_editor_property('two_sided', False)   # every strip is modelled twice, once facing each way: drawing both sides of both makes them fight
        m.set_editor_property('blend_mode', unreal.BlendMode.BLEND_MASKED)
        m.set_editor_property('opacity_mask_clip_value', 0.4)
        m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
        e = g.node(unreal.MaterialExpressionCustom, code=STRANDS, output_type=unreal.CustomMaterialOutputType.CMOT_FLOAT1, inputs=g.pins('A'))
        g.link(tex, e, 'A', out='A')
        g.out(e, P.MP_OPACITY_MASK)
        g.out(g.code('return Tex.rgb * lerp(0.38, 1.12, saturate(Free.y));', 3, Tex=tex, Free=free), P.MP_BASE_COLOR)
        g.out(g.code('return Tex.rgb * 0.45 * saturate(Free.y);', 3, Tex=tex, Free=free), P.MP_SUBSURFACE_COLOR)
        g.out(g.code(COMB, 3, Tex=tex, Next=g.sample(t + '_BC', g.code('return UV + float2(0.0016, 0);', 2, UV=uv))), P.MP_NORMAL)
        g.out(number(.5), P.MP_ROUGHNESS)
        g.out(g.code('return 0.2 * saturate(Free.y);', 1, Free=free), P.MP_SPECULAR)
        g.out(sway, P.MP_WORLD_POSITION_OFFSET)
    elif kind == 'skin':   # light passes a little way into skin, and eyes are smooth and wet
        m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_PREINTEGRATED_SKIN)
        g.out(g.code('return %s;' % FLESH, 3, Tex=tex), P.MP_BASE_COLOR)
        g.out(g.code(EYE + ' return Tex.rgb * float3(0.24, 0.07, 0.045) * (1 - eye);', 3, Tex=tex, UV=uv), P.MP_SUBSURFACE_COLOR)
        g.out(number(.35), P.MP_OPACITY)
        g.out(g.code(EYE + ' float g = dot(Tex.rgb, float3(0.3, 0.59, 0.11)); return lerp(lerp(0.6, 0.43, saturate(Worn)) + 0.12 * saturate(0.12 - g) / 0.12, 0.04, eye);', 1, Tex=tex, UV=uv, Worn=g.worn(uv, 14)), P.MP_ROUGHNESS)
        g.out(g.code(EYE + ' float g = dot(Tex.rgb, float3(0.3, 0.59, 0.11)); return lerp(0.42 * lerp(0.3, 1, saturate(g / 0.045)), 0.6, eye);', 1, Tex=tex, UV=uv), P.MP_SPECULAR)   # short hair painted on the scalp must not shine like skin
        if bump:
            g.out(g.code(PORES, 3, Nor=bump, UV=uv, Far=far), P.MP_NORMAL)
    else:
        m.set_editor_property('two_sided', True)
        if d.get('mask'):
            mask = g.sample(t + '_M', uv, unreal.MaterialSamplerType.SAMPLERTYPE_MASKS)
            dye = [g.node(unreal.MaterialExpressionVectorParameter, parameter_name=n, default_value=unreal.LinearColor(1, 1, 1, 0)) for n in ('Paint', 'Trousers')]
            e = g.node(unreal.MaterialExpressionCustom, code=DYE % tuple(max(.01, v) for v in d['usual']), output_type=unreal.CustomMaterialOutputType.CMOT_FLOAT3, inputs=g.pins('Tex', 'Mask', 'Paint', 'Trousers'))
            for n, src, o in (('Tex', tex, ''), ('Mask', mask, ''), ('Paint', dye[0], 'RGBA'), ('Trousers', dye[1], 'RGBA')):
                g.link(src, e, n, out=o)
            m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_CLOTH)   # a soft light edge, as threads give
            g.out(e, P.MP_BASE_COLOR)
            g.out(g.code('return Col * 0.6 + 0.012;', 3, Col=e), P.MP_SUBSURFACE_COLOR)
            if hasattr(P, 'MP_CUSTOM_DATA0'):   # how much of it is cloth
                MEL.connect_material_property(g.code('return (1 - Mask.b) * 0.55;', 1, Mask=mask), '', P.MP_CUSTOM_DATA0)
            g.out(g.code('return lerp(%g, 0.52, Mask.b);' % d['rough'], 1, Mask=mask), P.MP_ROUGHNESS)
            if bump:
                g.out(g.code(WEAVE, 3, Nor=bump, Mask=mask, UV=uv, Far=far), P.MP_NORMAL)
        else:
            g.out(tex, P.MP_BASE_COLOR, 'RGB')
            g.out(number(d['rough']), P.MP_ROUGHNESS)
            if bump:
                g.out(bump, P.MP_NORMAL)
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
        if d.get('cut'):   # leaves drawn on cards
            m.set_editor_property('blend_mode', unreal.BlendMode.BLEND_MASKED)
            g.out(g.sample(t + '_M', uv, unreal.MaterialSamplerType.SAMPLERTYPE_MASKS), P.MP_OPACITY_MASK, 'R')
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
        flat = None
        if d.get('relief'):   # the eye sees into the joints: follow the view ray down the scanned height, near the camera only
            at = g.code(RELIEF % {'deep': d['relief'] / d['tile'], 'texel': d['tile'] * 100 / 2048}, 2, UV=at, Tex=g.node(unreal.MaterialExpressionTextureObject, texture=LIB.load_asset('/Game/City/Textures/' + t + '_H'), sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_MASKS), Far=g.node(unreal.MaterialExpressionPixelDepth))
        big = g.sample(t + '_BC', g.code('return UV * 0.137 + 0.31;', 2, UV=at))
        col = g.code('return Tex.rgb * %s * Inst.rgb * lerp(0.78, 1.18, saturate(dot(Big.rgb, 0.333) / max(0.02, dot(Tex.rgb, 0.333)) * 0.5));' % tint, 3, Tex=g.sample(t + '_BC', at), Inst=inst, Big=big)
        orm = g.sample(t + '_ORM', at, unreal.MaterialSamplerType.SAMPLERTYPE_MASKS)
        if d.get('wall'):   # rain streaks, soot under the ledges, splash near the pavement, and big faded patches
            pos, up = g.node(unreal.MaterialExpressionWorldPosition), g.node(unreal.MaterialExpressionVertexNormalWS)
            side = 'float3 n = abs(Up); float s = n.x > n.y ? Pos.y : Pos.x; '
            run = g.worn(g.code(side + 'return float2(s / 420, Pos.z / 4200);', 2, Pos=pos, Up=up), 22)
            patch = g.worn(g.code(side + 'return float2(s, Pos.z) / 2600 + 0.37;', 2, Pos=pos, Up=up))
            dirt = g.code(side + 'float r = saturate((0.42 - Run) * 2.4); float p = Patch; float low = saturate(1 - (Pos.z - 16) / 190); float splash = low * low * (0.55 + 0.45 * p); float d = saturate(r * 0.42 * (0.4 + 0.6 * p) + splash * 0.55 + (1 - p) * 0.16); return n.z > 0.7 ? 0.25 + 0.2 * p : d;', 1, Pos=pos, Up=up, Run=run, Patch=patch)
            col = g.code('float g = dot(Col, float3(0.3, 0.59, 0.11)); float3 aged = lerp(g.xxx, Col, 0.72) * float3(0.52, 0.47, 0.41); return lerp(Col * lerp(0.88, 1.08, Patch), aged, Dirt * %g);' % d['wall'], 3, Col=col, Dirt=dirt, Patch=patch)
            g.out(g.code('return saturate(Orm.g + Dirt * 0.18);', 1, Orm=orm, Dirt=dirt), P.MP_ROUGHNESS)
        elif d.get('sheen'):   # asphalt: repairs, oil spots and tar-sealed cracks by day, and damp low spots that mirror the lights after dark
            pos, night = g.node(unreal.MaterialExpressionWorldPosition), g.night()
            road = g.code(ROAD, 3, Pos=pos, Far=g.node(unreal.MaterialExpressionPixelDepth), Worn=g.worn(g.code('return Pos.xy / 2300;', 2, Pos=pos)), Night=night)
            g.out(g.code('return lerp(lerp(Orm.g * lerp(1, 0.62, Night), 0.4, Road.y), 0.07, Road.z);', 1, Orm=orm, Road=road, Night=night), P.MP_ROUGHNESS)
            col = g.code('return Col * Road.x * lerp(1, 0.8, Night) * lerp(1, 0.6, Road.z);', 3, Col=col, Road=road, Night=night)
            flat = g.code('return normalize(lerp(N, float3(0, 0, 1), Road.z * 0.92));', 3, N=g.sample(t + '_N', at, unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL), Road=road)
        else:
            g.out(orm, P.MP_ROUGHNESS, 'G')
        if d.get('gum') or d.get('lawn'):
            pos = g.node(unreal.MaterialExpressionWorldPosition); worn = g.worn(g.code('return Pos.xy / 2300;', 2, Pos=pos))
            col = g.code(LAWN, 3, Col=col, Worn=worn) if d.get('lawn') else g.code('return Col * Gum;', 3, Col=col, Gum=g.code(GUM, 1, Pos=pos, Far=g.node(unreal.MaterialExpressionPixelDepth), Worn=worn))
        if d.get('petal'):   # the leaf scan, only for its shading, in a real jacaranda's violet
            col = g.code('return float3(0.33, 0.235, 0.5) * lerp(0.5, 1.15, saturate(dot(Col, float3(1.4, 2.8, 0.6))));', 3, Col=col)
        g.out(col, P.MP_BASE_COLOR)
        g.out(flat or g.sample(t + '_N', at, unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL), P.MP_NORMAL)
        g.out(orm, P.MP_AMBIENT_OCCLUSION, 'R')
        g.out(orm, P.MP_METALLIC, 'B')
        if d.get('night'):   # far windows that light up after dark
            g.out(g.code('return Tex.rgb * Night * 1.6;', 3, Tex=g.sample('T_' + d['night'], at), Night=g.night()), P.MP_EMISSIVE_COLOR)
        if d.get('leaf'):
            g.out(g.code('return Col * %s;' % ('0.35' if d.get('petal') else 'float3(0.9, 1.1, 0.4) * 0.6'), 3, Col=col), P.MP_SUBSURFACE_COLOR)
    elif d.get('atlas'):    # windows, shops and signs: one picture per pane, picked at random
        rnd = g.node(unreal.MaterialExpressionPerInstanceRandom)
        if name in ('M_Shop', 'M_ShopName', 'Shop', 'ShopName'):   # the game says which shop this is
            rnd = g.code('return Dealt > 0 ? Dealt : Rnd;', 1, Dealt=g.node(unreal.MaterialExpressionPerInstanceCustomData, data_index=3, const_default_value=0.0), Rnd=rnd)
        c, r = d['cols'], d['rows']
        cell = g.code('float k = floor(Rnd * %g); return float2((UV.x + fmod(k, %d)) / %d, (UV.y + floor(k / %d)) / %d);' % (c * r * .9999, c, c, c, r), 2, UV=uv, Rnd=rnd)
        if d.get('room'):   # a real room behind the glass: where the view ray meets its walls, floor or ceiling
            w, deep, cam, half, high = d['room']
            first, count = d.get('cells', (0, c * r))
            pick = 'k += %d;' % first
            if d.get('names'):   # the room that belongs to the name over the window: both use the same random number
                count = len(d['names'])
                pick = 'const float N[%d] = {%s}; k = N[(int)k];' % (count, ', '.join(str(n) for n in d['names']))
            v = dict(w=w, deep=deep, cam=cam, half=half, high=high, n=count * .9999, c=c, r=r, pick=pick, flip=d.get('flip', 0))
            cell = g.code(FAR % v, 2, UV=uv, Rnd=rnd)
            near = g.code(CLOSE % v, 3, UV=uv, Rnd=rnd)
            close = g.sample('T_' + d['atlas'] + 'Near', g.code('return At.xy;', 2, At=near))
        if d.get('flat'):
            glow = 'return Tex.rgb * %s * %g * lerp(0.5, 0.25, Night);' % (tint, d['glow'])
        else:
            glow = 'float on = step(frac(Rnd * 57.31), %g); float dim = 0.35 + frac(Rnd * 913.7); return Tex.rgb * %s * lerp(%g, on * dim * %g, Night);' % (d['lit'], tint, d.get('day', .22), d['glow'] * .16)
        tex = g.sample('T_' + d['atlas'], cell)
        if d.get('room'):   # daylight falls on what is near the glass
            e = g.node(unreal.MaterialExpressionCustom, code='return lerp(Tex, Close.rgb * lerp(1.7, 1.1, Night), Close.a * At.z);', output_type=unreal.CustomMaterialOutputType.CMOT_FLOAT3, inputs=g.pins('Tex', 'Close', 'At', 'Night'))
            for n, src, o in (('Tex', tex, ''), ('Close', close, 'RGBA'), ('At', near, ''), ('Night', g.night(), '')):
                g.link(src, e, n, out=o)
            tex = e
        light = g.code(glow, 3, Tex=tex, Rnd=rnd, Night=g.night())
        if d.get('blind'):   # blinds drawn part of the way, or curtains at the sides
            light = g.code(BLIND, 3, Room=light, UV=uv, Rnd=rnd, Night=g.night(), Far=g.node(unreal.MaterialExpressionPixelDepth))
        g.out(light, P.MP_EMISSIVE_COLOR)
        mirror = name == 'Glass'
        g.out(g.node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(.32, .4, .47, 1) if mirror else unreal.LinearColor(.01, .012, .014, 1)), P.MP_BASE_COLOR)
        g.out(g.node(unreal.MaterialExpressionConstant, r=.4 if d.get('flat') else .05), P.MP_ROUGHNESS)
        g.out(g.node(unreal.MaterialExpressionConstant, r=.85 if mirror else 0), P.MP_METALLIC)
        if not d.get('flat'):   # panes are never perfectly flat, which breaks up the reflections
            g.out(g.code('return normalize(float3((frac(Rnd * 317.1) - 0.5) * 0.022, (frac(Rnd * 731.9) - 0.5) * 0.022, 1));', 3, Rnd=rnd), P.MP_NORMAL)
    elif d.get('ring'):   # the soft light over a place to use, fading out as it rises
        m.set_editor_property('blend_mode', unreal.BlendMode.BLEND_ADDITIVE)
        m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
        m.set_editor_property('two_sided', True)
        paint = g.node(unreal.MaterialExpressionVectorParameter, parameter_name='Paint', default_value=unreal.LinearColor(1, 1, 1, 1))
        g.out(g.code('float h = saturate(1 - UV.y / 0.9); return Paint.rgb * (h * h * 0.35 + smoothstep(0.96, 1, h) * 1.5) * lerp(2.2, 0.25, Night);', 3, UV=uv, Paint=paint, Night=g.night()), P.MP_EMISSIVE_COLOR)
    else:
        if d.get('blade'):   # grass: dark at the root, drier in the same patches as the ground under it
            blade = g.code(BLADE, 3, UV=uv, Worn=g.worn(g.code('return Pos.xy / 2300;', 2, Pos=g.node(unreal.MaterialExpressionWorldPosition))))
            g.out(blade, P.MP_BASE_COLOR)
            g.out(g.code('return Col * 0.7;', 3, Col=blade), P.MP_SUBSURFACE_COLOR)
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
            on = g.node(unreal.MaterialExpressionScalarParameter, parameter_name='On', default_value=0.0)   # set on cars that are driven
            g.out(g.code('return %s * (Paint.rgb * Glow * %s + On);' % (tint, 'Night * 0.3' if d.get('night') else '0.3' if d.get('always') else 'lerp(1, 0.25, Night)'), 3, On=on, Glow=glow, Paint=paint, Night=g.night()), P.MP_EMISSIVE_COLOR)
    g.done(('MATUSAGE_INSTANCED_STATIC_MESHES',) if d.get('clear') or d.get('ring') else ('MATUSAGE_INSTANCED_STATIC_MESHES', 'MATUSAGE_NANITE'))


SKY = '''float3 v = normalize(Pos - Cam); float up = asin(clamp(v.z, -1, 1)) / 1.5707963; float2 uv = float2(frac(atan2(v.y, v.x) / 6.2831853 + Turn), 1 - clamp(up, 0.002, 1));
float3 day = Texture2DSampleLevel(Day, DaySampler, uv, 0).rgb; float3 eve = Texture2DSampleLevel(Set, SetSampler, uv, 0).rgb; float3 dusk = Texture2DSampleLevel(Dusk, DuskSampler, uv, 0).rgb;
day = lerp(dot(day, float3(0.3, 0.59, 0.11)).xxx, day, 0.8); float3 c = day * Mix.x + eve * Mix.y + dusk * Mix.z; float hot = saturate(dot(v, normalize(ToSun)));
c += float3(1, 0.82, 0.6) * (pow(hot, 900) * 1.5 + pow(hot, 60) * 0.12) * saturate(1 - Mix.w); c += float3(1, 0.93, 0.82) * smoothstep(0.99995, 0.99998, hot) * 60 * step(0, ToSun.z) * saturate(1 - Mix.w);
float3 g = v * 190; float3 id = floor(g); float r = frac(sin(dot(id, float3(12.9898, 78.233, 37.719))) * 43758.5453); float d = length(frac(g) - 0.5); float star = step(0.994, r) * smoothstep(0.22, 0.02, d) * saturate(v.z * 3);
float3 night = lerp(float3(0.022, 0.017, 0.016), float3(0.0025, 0.0035, 0.0075), saturate(sqrt(max(v.z, 0)) * 1.5)) + dusk * 0.004 + star * 0.12 * frac(r * 917);
return c * Power + night * Mix.w;'''


def sky():
    g = Graph('SkyPhoto'); m = g.m
    m.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
    m.set_editor_property('two_sided', True)
    m.set_editor_property('is_sky', True)
    tex = lambda n: g.node(unreal.MaterialExpressionTextureObject, texture=LIB.load_asset('/Game/City/Textures/T_' + n), sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_COLOR)
    par = lambda n, v: g.node(unreal.MaterialExpressionVectorParameter, parameter_name=n, default_value=unreal.LinearColor(*v))
    mix = par('Mix', (1, 0, 0, 0))
    all4 = g.node(unreal.MaterialExpressionAppendVector); g.link(mix, all4, 'A'); g.link(mix, all4, 'B', out='A')
    g.out(g.code(SKY, 3, Pos=g.node(unreal.MaterialExpressionWorldPosition), Cam=g.node(unreal.MaterialExpressionCameraPositionWS), Turn=g.node(unreal.MaterialExpressionScalarParameter, parameter_name='Turn', default_value=0.0),
                 Power=g.node(unreal.MaterialExpressionScalarParameter, parameter_name='Power', default_value=2.0), ToSun=par('ToSun', (0, 0, 1, 0)), Mix=all4, Day=tex('SkyDay'), Set=tex('SkySunset'), Dusk=tex('SkyDusk')), P.MP_EMISSIVE_COLOR)
    g.done(())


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
    steps = (('textures', textures), ('settings', collection), ('materials', materials), ('sky', sky), ('meshes', meshes), ('sounds', sounds), ('people', people), ('level', level))
    for title, step in steps:
        unreal.log('Crosstown setup: ' + title)
        step()
    LIB.save_directory('/Game/City', False, True)
    open(os.path.join(ROOT, 'Saved', 'setup.txt'), 'w').write('ok')
    unreal.log('Crosstown setup: finished')
except Exception:
    unreal.log_error('Crosstown setup failed: ' + traceback.format_exc())
    open(os.path.join(ROOT, 'Saved', 'setup.txt'), 'w').write(traceback.format_exc())
