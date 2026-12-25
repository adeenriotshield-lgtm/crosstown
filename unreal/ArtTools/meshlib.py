"""A small mesh builder in plain numpy: metres, Z up, UVs in metres so textures keep their real size.
Front of every facade piece faces -Y. Triangles are counter-clockwise from outside."""
import math, struct
import numpy as np

class Mesh:
    def __init__(s): s.parts = {}                       # material -> list of (verts, normals, uvs, tris)
    def raw(s, mat, v, n, uv, t):
        s.parts.setdefault(mat, []).append((np.asarray(v, float).reshape(-1, 3), np.asarray(n, float).reshape(-1, 3), np.asarray(uv, float).reshape(-1, 2), np.asarray(t, int).reshape(-1, 3))); return s
    def quad(s, mat, a, b, c, d, uv=None):
        p = np.array([a, b, c, d], float); n = np.cross(p[1] - p[0], p[2] - p[0]); l = np.linalg.norm(n)
        if l < 1e-12: n = np.cross(p[2] - p[0], p[3] - p[0]); l = np.linalg.norm(n) or 1
        n /= l; return s.raw(mat, p, np.repeat(n[None], 4, 0), planar(p, n) if uv is None else uv, [[0, 1, 2], [0, 2, 3]])
    def poly(s, mat, pts):                              # flat convex polygon
        p = np.array(pts, float); n = np.cross(p[1] - p[0], p[2] - p[0]); n /= np.linalg.norm(n) or 1
        return s.raw(mat, p, np.repeat(n[None], len(p), 0), planar(p, n), [[0, i, i + 1] for i in range(1, len(p) - 1)])
    def box(s, mat, x0, x1, y0, y1, z0, z1, skip=''):   # skip: any of x X y Y z Z (low / high faces)
        P = lambda x, y, z: (x, y, z)
        if 'y' not in skip: s.quad(mat, P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1))
        if 'Y' not in skip: s.quad(mat, P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1))
        if 'x' not in skip: s.quad(mat, P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1))
        if 'X' not in skip: s.quad(mat, P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1))
        if 'Z' not in skip: s.quad(mat, P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1))
        if 'z' not in skip: s.quad(mat, P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z0))
        return s
    def tube(s, mat, path, radii, seg=12, cap=True):    # round section swept along a path, smooth shaded
        p = np.array(path, float); r = np.broadcast_to(radii, len(p)).astype(float)
        t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
        up = np.array([0, 0, 1.]) if abs(t[0][2]) < .9 else np.array([1., 0, 0])
        u = np.cross(up, t[0]); u /= np.linalg.norm(u); rings, nor = [], []
        a = np.linspace(0, 2 * math.pi, seg + 1)
        for i in range(len(p)):
            u = u - t[i] * u.dot(t[i]); u /= np.linalg.norm(u); w = np.cross(t[i], u)
            d = np.cos(a)[:, None] * u + np.sin(a)[:, None] * w; nor.append(d); rings.append(p[i] + d * r[i])
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        uv = [[a[j] * max(r.max(), .05), L[i]] for i in range(len(p)) for j in range(seg + 1)]
        q = seg + 1; f = []
        for i in range(len(p) - 1):
            for j in range(seg): k = i * q + j; f += [[k, k + 1, k + q + 1], [k, k + q + 1, k + q]]
        s.raw(mat, np.concatenate(rings), np.concatenate(nor), uv, f)
        if cap:
            if r[0] > 1e-4: s.poly(mat, rings[0][:-1][::-1])
            if r[-1] > 1e-4: s.poly(mat, rings[-1][:-1])
        return s
    def cyl(s, mat, x, y, z0, z1, r0, r1=None, seg=16, cap=True): return s.tube(mat, [(x, y, z0), (x, y, z1)], [r0, r0 if r1 is None else r1], seg, cap)
    def add(s, o, pos=(0, 0, 0), yaw=0, scale=1, remat=None):
        c, k = math.cos(yaw), math.sin(yaw); R = np.array([[c, -k, 0], [k, c, 0], [0, 0, 1]])
        for m, L in o.parts.items():
            for v, n, uv, t in L: s.raw((remat or {}).get(m, m), v * scale @ R.T + pos, n @ R.T, uv, t)
        return s
    def merged(s):
        out = {}
        for m, L in s.parts.items():
            k = np.cumsum([0] + [len(p[0]) for p in L[:-1]])
            out[m] = tuple(np.concatenate([p[i] for p in L]) for i in range(3)) + (np.concatenate([p[3] + o for p, o in zip(L, k)]),)
        return out
    def tris(s): return sum(len(p[3]) for L in s.parts.values() for p in L)

def planar(p, n):
    a = np.abs(n)
    if a[2] > .7: return p[:, [0, 1]]
    if a[0] > a[1]: return np.stack([p[:, 1] * np.sign(n[0]), -p[:, 2]], 1)
    return np.stack([-p[:, 0] * np.sign(n[1]), -p[:, 2]], 1)

def write(path, mesh, collide):
    """Unreal reads this: centimetres, Y flipped. The mirror keeps triangle order right for Unreal's left-handed axes."""
    M = mesh.merged(); f = open(path, 'wb'); f.write(struct.pack('<4sii', b'CTM1', len(M), collide))
    for m, (v, n, uv, t) in M.items():
        b = m.encode(); f.write(struct.pack('<i', len(b)) + b + struct.pack('<ii', len(v), len(t)))
        f.write((v * [100, -100, 100]).astype('<f4').tobytes() + (n * [1, -1, 1]).astype('<f4').tobytes() + uv.astype('<f4').tobytes() + t.astype('<i4').tobytes())
    f.close()

def read(path):
    """The opposite of write: name -> (positions in metres, normals, uvs, triangles), Z up and right-handed, plus the collision kind."""
    D = open(path, 'rb').read(); parts, collide = struct.unpack_from('<ii', D, 4); at = 12; out = {}
    for _ in range(parts):
        k = struct.unpack_from('<i', D, at)[0]; name = D[at + 4:at + 4 + k].decode(); at += 4 + k; nv, nt = struct.unpack_from('<ii', D, at); at += 8; g = []
        for w in (3, 3, 2): g.append(np.frombuffer(D, '<f4', nv * w, at).reshape(-1, w).astype(float)); at += nv * w * 4
        t = np.frombuffer(D, '<i4', nt * 3, at).reshape(-1, 3); at += nt * 12; out[name] = (g[0] * [.01, -.01, .01], g[1] * [1, -1, 1], g[2], t)
    return out, collide
