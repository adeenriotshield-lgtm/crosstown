/* Things: trees, street furniture, cars, what is for sale, and the small pictures in menus.
   A thing is {c: picture, x, y: where its foot is in the picture, w, h: how much ground it blocks}. */
(function (root) {
  'use strict';
  const { mk, rng, sh, mix, box, dot, oval, line, outline, flip, text, label, wide } = root.Paint;
  const K = '#33213a';
  const thing = (c, w = 0, h = 0, more) => Object.assign({ c, x: Math.floor(c.width / 2), y: c.height - 1, w, h }, more);

  /* ---------- plants ---------- */
  function leaves(g, cx, cy, rx, ry, col, f, r0 = 6) {
    const D = sh(col, -2.1), d = sh(col, -1), l = sh(col, 1), L = sh(col, 2), n = Math.round((rx + ry) / 1.7), P = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + f() * .4, q = .62 + f() * .16; P.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, r0 * (.8 + f() * .45)]); }
    for (let i = 0; i < n * .7; i++) { const a = f() * 6.283, q = f() * .5; P.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, r0 * (.8 + f() * .5)]); }
    P.sort((a, b) => a[1] - b[1]);
    for (const p of P) oval(g, p[0], p[1] + 1, p[2], p[2] * .9, D);
    for (const p of P) { const up = (p[1] - cy) / ry, left = (p[0] - cx) / rx, lit = -up - left * .5; oval(g, p[0] - .5, p[1], p[2] - 1.2, p[2] * .9 - 1.4, lit > -.35 ? col : d); if (lit > .05) oval(g, p[0] - 1.5, p[1] - 1.4, p[2] - 3, p[2] - 3.8, l); }
    for (let i = 0; i < rx * ry / 3.2; i++) { const a = f() * 6.283, q = Math.sqrt(f()) * .95, x = Math.round(cx + Math.cos(a) * rx * q), y = Math.round(cy + Math.sin(a) * ry * q), lit = -(y - cy) / ry - (x - cx) / rx * .5 + f() * .5 - .25, c = lit > .55 ? L : lit > .1 ? l : lit > -.4 ? d : D; if (g.getImageData(x, y, 1, 1).data[3]) { dot(g, x, y, c); dot(g, x + 1, y, c); if (f() < .5) dot(g, x, y + 1, c); } }
  }
  function tree(seed, col = '#5f9440', big = 1) {
    const f = rng(seed), w = Math.round(46 * big), h = Math.round(60 * big);
    return thing(outline(mk(w, h, g => {
      const x = w / 2, b = '#7a5236'; box(g, x - 3, h - 20, 6, 19, b); box(g, x + 1, h - 20, 2, 19, sh(b, -1.4)); box(g, x - 3, h - 20, 1, 19, sh(b, 1)); box(g, x - 5, h - 3, 10, 2, b); box(g, x + 2, h - 3, 3, 2, sh(b, -1.4)); for (let y = h - 17; y < h - 4; y += 4) box(g, x - 1 + (y % 3), y, 2, 1, sh(b, -1.4));
      box(g, x - 5, h - 18, 10, 4, sh(b, -2));
      leaves(g, x, h * .39, w * .44, h * .35, col, f, 7 * big);
    }), '#2f2a2c'), 10, 6);
  }
  const jacaranda = seed => { const t = tree(seed, '#9a72c8', 1.12); const f = rng(seed); t.petals = '#b590e0'; return t; };
  function palm(seed, tall = 1) {
    const f = rng(seed), w = 56, h = Math.round(74 * tall + 14), lean = f.int(-4, 4);
    return thing(outline(mk(w, h, g => {
      const x0 = w / 2, y1 = 21, H = h - 2 - y1, t = '#a07a54', at = u => x0 + lean * u * u;
      for (let y = 0; y < H; y++) { const u = y / H, x = at(u), q = y < 5 ? 4 : 3; const ring = y % 5; box(g, x - q / 2, h - 2 - y, q + 1, 1, ring === 0 ? sh(t, -1.6) : t); box(g, x + q / 2, h - 2 - y, 1, 1, sh(t, -1.7)); if (ring > 1) dot(g, x - q / 2, h - 2 - y, sh(t, 1.2)); }
      const cx = at(1), cy = y1, G = '#5f9a46';
      const frond = (a, L, c) => { // an arching rib with leaflets hanging off it
        let x = cx, y = cy, vx = Math.cos(a), vy = Math.sin(a); const hi = sh(c, 1.3), lo = sh(c, -1.5);
        for (let i = 0; i < L; i++) { const u = i / L, drop = Math.max(1, Math.round((1 - Math.abs(u - .45) * 1.5) * 6)); box(g, x, y, 1, drop, i % 2 ? c : lo); box(g, x, y, 1, 1, hi); if (Math.abs(vx) < .55) box(g, x - drop / 2, y, drop, 1, c); x += vx; y += vy; vy += .068; const n = Math.hypot(vx, vy); vx /= n; vy /= n; }
      };
      oval(g, cx, cy + 3, 5, 4, sh(G, -2.4)); for (let i = 0; i < 6; i++) box(g, cx - 5 + i * 2, cy + 4, 1, 4 + (i % 3) * 2, '#a98a52');
      for (const [a, L] of [[2.75, 23], [.4, 23], [2.3, 15], [.85, 15]]) frond(a, L, sh(G, -1.1));
      for (const [a, L] of [[3.35, 25], [-.2, 25], [3.9, 23], [-.76, 23], [4.45, 17], [-1.3, 17]]) frond(a, L, G);
      dot(g, cx, cy, sh(G, 2));
    }), '#33303a'), 6, 5);
  }
  function bush(seed, col = '#5a8f3e', w = 22) { const f = rng(seed); return thing(outline(mk(w, 18, g => { leaves(g, w / 2, 10, w / 2 - 2, 7, col, f, 5); if (f.chance(.5)) { const c = f.pick(['#f0607a', '#ffd85a', '#f4efe6', '#f08a3c']); for (let i = 0; i < 6; i++) { const x = f.int(4, w - 6), y = f.int(4, 13); dot(g, x, y, c); dot(g, x + 1, y, c); dot(g, x, y + 1, sh(c, -1)); } } }), '#2f2a2c'), w - 8, 8); }
  function flowers(seed) { const f = rng(seed); return thing(mk(16, 12, g => { for (let i = 0; i < 9; i++) { const x = f.int(1, 13), y = f.int(3, 10), c = f.pick(['#f0607a', '#ffd85a', '#f4efe6', '#f08a3c', '#b97ae0']); box(g, x + 1, y, 1, 2, '#3f7a3a'); box(g, x, y - 2, 3, 1, c); box(g, x + 1, y - 3, 1, 3, c); dot(g, x + 1, y - 2, '#fff2a8'); } })); }
  function hedge(w) { const f = rng(w); return thing(outline(mk(w, 18, g => { const c = '#4f8a3e'; box(g, 0, 3, w, 14, sh(c, -1.4)); box(g, 0, 1, w, 8, c); for (let i = 0; i < w * 1.8; i++) { const x = f.int(0, w - 2), y = f.int(0, 15); box(g, x, y, 2, 1, y < 7 ? sh(c, f() < .5 ? 1 : 1.8) : sh(c, f() < .5 ? -2 : -.6)); } }), '#2f2a2c'), w, 12); }
  const cactus = () => thing(outline(mk(16, 26, g => { const c = '#5f9a5a'; box(g, 6, 2, 5, 23, c); box(g, 9, 2, 2, 23, sh(c, -1.4)); box(g, 1, 9, 4, 3, c); box(g, 1, 6, 3, 4, c); box(g, 11, 12, 4, 3, sh(c, -1)); box(g, 13, 8, 2, 5, sh(c, -1)); for (let y = 4; y < 24; y += 3) dot(g, 7, y, '#e8f0c0'); box(g, 7, 0, 3, 2, '#f0607a'); }), '#2f2a2c'), 6, 5);

  /* ---------- street furniture ---------- */
  const O = (w, h, fn, bw, bh, more) => thing(outline(mk(w, h, fn), K), bw, bh, more);
  const lamp = () => O(20, 62, g => { const c = '#4a5560'; box(g, 9, 12, 3, 48, c); box(g, 11, 12, 1, 48, sh(c, -1.4)); box(g, 9, 14, 1, 44, sh(c, 1.2)); box(g, 7, 56, 7, 5, c); box(g, 7, 56, 7, 1, sh(c, 1.4)); box(g, 7, 32, 7, 2, sh(c, -1)); box(g, 5, 10, 11, 2, c); box(g, 6, 3, 9, 7, '#ffeeb0'); box(g, 6, 3, 2, 7, '#fff9e0'); box(g, 13, 3, 2, 7, '#f0c870'); box(g, 10, 3, 1, 7, sh(c, 0)); box(g, 7, 1, 7, 2, c); box(g, 10, 0, 1, 1, c); }, 5, 4, { light: [0, -54, 58, '#ffd890'] });
  const bench = () => O(32, 18, g => { const c = '#b0783f'; for (const y of [0, 4]) { box(g, 1, y, 30, 3, c); box(g, 1, y, 30, 1, sh(c, 1.3)); box(g, 1, y + 2, 30, 1, sh(c, -1.4)); } box(g, 0, 8, 32, 4, c); box(g, 0, 8, 32, 1, sh(c, 1.5)); box(g, 0, 11, 32, 1, sh(c, -1.6)); for (const x of [2, 27]) { box(g, x, 12, 3, 5, '#4a5560'); box(g, x + 2, 12, 1, 5, '#2f3640'); } }, 30, 7);
  const bin = () => O(14, 20, g => { const c = '#5b7a68'; box(g, 1, 4, 12, 15, c); box(g, 9, 4, 4, 15, sh(c, -1.3)); box(g, 1, 4, 2, 15, sh(c, 1)); for (let y = 7; y < 18; y += 3) box(g, 1, y, 12, 1, sh(c, -1.8)); oval(g, 6.5, 3, 6, 2.6, sh(c, 1)); oval(g, 6.5, 3, 4, 1.2, '#2a2030'); }, 11, 7);
  const hydrant = () => O(12, 17, g => { const c = '#e04a3c'; box(g, 3, 4, 6, 12, c); box(g, 7, 4, 2, 12, sh(c, -1.4)); box(g, 3, 4, 1, 12, sh(c, 1.4)); box(g, 4, 1, 4, 3, c); box(g, 5, 0, 2, 1, sh(c, 1)); box(g, 1, 7, 10, 3, sh(c, -.6)); box(g, 2, 14, 8, 2, sh(c, -1.4)); box(g, 5, 7, 2, 2, '#ffd85a'); }, 8, 5);
  const newsbox = () => O(14, 21, g => { const c = '#e8a03c'; box(g, 0, 0, 13, 16, c); box(g, 9, 0, 4, 16, sh(c, -1.2)); box(g, 0, 0, 13, 1, sh(c, 1.4)); box(g, 2, 3, 8, 7, '#f4efe6'); box(g, 3, 4, 6, 1, K); box(g, 3, 6, 4, 1, '#a89a90'); box(g, 3, 8, 5, 1, '#a89a90'); box(g, 2, 12, 5, 1, sh(c, -2)); box(g, 2, 16, 2, 4, '#4a4458'); box(g, 9, 16, 2, 4, '#4a4458'); }, 11, 6);
  const mailbox = () => O(15, 22, g => { const c = '#3f6fb0'; box(g, 1, 4, 13, 13, c); box(g, 2, 1, 11, 3, c); box(g, 3, 0, 9, 1, sh(c, 1.3)); box(g, 10, 2, 4, 15, sh(c, -1.3)); box(g, 3, 5, 7, 2, '#1c2438'); box(g, 3, 9, 6, 4, '#f4efe6'); box(g, 2, 17, 2, 4, '#26355c'); box(g, 11, 17, 2, 4, '#26355c'); }, 12, 6);
  const planter = seed => { const f = rng(seed || 1); return O(30, 24, g => { leaves(g, 15, 9, 13, 7, '#5f9a46', f, 5); for (let i = 0; i < 7; i++) { const x = f.int(4, 24), y = f.int(3, 11), c = f.pick(['#f0607a', '#ffd85a', '#f4efe6']); box(g, x, y, 2, 2, c); dot(g, x + 1, y + 1, sh(c, -1)); } const c = '#c97a52'; box(g, 1, 14, 28, 9, c); box(g, 1, 14, 28, 2, sh(c, 1.2)); box(g, 1, 21, 28, 2, sh(c, -1.4)); for (let x = 5; x < 28; x += 6) box(g, x, 17, 2, 3, sh(c, -1)); }, 28, 8); };
  const table = c => O(34, 36, g => { box(g, 16, 14, 2, 18, '#e8e0d4'); for (let i = 0; i < 16; i++) { const y = 3 + Math.round(Math.pow(Math.abs(i - 7.5) / 7.5, 1.8) * 8); box(g, 1 + i * 2, y, 2, 14 - y, Math.floor(i / 2) % 2 ? '#f4efe6' : c); box(g, 1 + i * 2, 13, 2, 1, Math.floor(i / 2) % 2 ? '#cfc6b4' : sh(c, -1.4)); } box(g, 16, 1, 2, 3, K); oval(g, 16.5, 25, 10, 3.500, '#a8825a'); oval(g, 16.5, 24, 10, 3.500, '#d8b07a'); box(g, 15, 28, 4, 6, '#8a6a4a'); box(g, 1, 24, 5, 6, '#b0603a'); box(g, 28, 24, 5, 6, '#b0603a'); box(g, 1, 30, 1, 4, K); box(g, 5, 30, 1, 4, K); box(g, 28, 30, 1, 4, K); box(g, 32, 30, 1, 4, K); box(g, 13, 22, 2, 2, '#fff'); }, 30, 9);
  const busstop = () => O(52, 40, g => { const c = '#4a5560'; box(g, 1, 0, 50, 5, '#3f7fb0'); box(g, 1, 0, 50, 1, '#8fc0e0'); box(g, 1, 4, 50, 1, '#26355c'); for (const x of [2, 48]) box(g, x, 5, 2, 34, c); g.fillStyle = 'rgba(190,225,235,.45)'; g.fillRect(4, 6, 44, 20); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 14; i++) g.fillRect(12 + i, 20 - i, 3, 1); box(g, 32, 8, 13, 17, '#f0806a'); label(g, 'GO', 38.500, 10, '#fff'); box(g, 35, 17, 7, 6, '#ffd85a'); box(g, 6, 28, 26, 3, '#b0783f'); box(g, 6, 28, 26, 1, '#d8a868'); box(g, 9, 31, 2, 7, c); box(g, 27, 31, 2, 7, c); }, 50, 7);
  const cone = () => O(10, 13, g => { const c = '#f08a3c'; for (let y = 0; y < 10; y++) box(g, 5 - Math.ceil((y + 1) / 2.6), y, 2 * Math.ceil((y + 1) / 2.6) - 1, 1, y > 3 && y < 6 ? '#f4efe6' : c); box(g, 0, 10, 10, 2, sh(c, -1)); }, 6, 4);
  const post = () => O(8, 17, g => { const c = '#a87848'; box(g, 1, 0, 6, 16, c); box(g, 5, 0, 2, 16, sh(c, -1.3)); box(g, 1, 0, 6, 2, '#f4efe6'); box(g, 1, 6, 6, 2, '#d8c8a8'); }, 6, 5);
  const crate = () => O(18, 20, g => { const c = '#c08a50'; box(g, 0, 0, 18, 6, sh(c, 1)); box(g, 0, 6, 18, 13, c); for (let x = 0; x < 18; x += 6) box(g, x + 5, 6, 1, 13, sh(c, -1.5)); box(g, 0, 6, 18, 2, sh(c, -.7)); box(g, 0, 17, 18, 2, sh(c, -1.4)); line(g, 1, 16, 16, 8, sh(c, -1), 2); box(g, 2, 2, 14, 1, sh(c, -.8)); }, 18, 11);
  const box2 = () => O(16, 15, g => { const c = '#d0a068'; box(g, 0, 0, 16, 5, sh(c, 1)); box(g, 0, 5, 16, 9, c); box(g, 7, 0, 2, 9, '#f0e0b0'); box(g, 0, 12, 16, 2, sh(c, -1.3)); }, 14, 8);
  const barrel = c => O(15, 20, g => { box(g, 1, 3, 13, 15, c); box(g, 10, 3, 4, 15, sh(c, -1.4)); box(g, 2, 3, 2, 15, sh(c, 1.3)); box(g, 1, 8, 13, 1, sh(c, -2)); box(g, 1, 13, 13, 1, sh(c, -2)); oval(g, 7, 3, 6, 2.4, sh(c, .8)); oval(g, 7, 3, 4, 1.2, sh(c, -1)); }, 12, 7);
  const dumpster = () => O(38, 28, g => { const c = '#4f8a6a'; box(g, 1, 8, 36, 17, c); box(g, 1, 8, 36, 2, sh(c, 1)); for (let x = 5; x < 36; x += 7) box(g, x, 10, 2, 14, sh(c, -1.2)); box(g, 0, 2, 38, 6, sh(c, -1)); box(g, 0, 2, 38, 1, sh(c, .8)); box(g, 18, 2, 2, 6, K); box(g, 4, 25, 4, 3, K); box(g, 30, 25, 4, 3, K); box(g, 8, 0, 7, 3, '#2a2438'); }, 36, 13);
  const signal = () => O(12, 54, g => { const c = '#4a5560'; box(g, 5, 16, 2, 37, c); box(g, 6, 16, 1, 37, sh(c, -1.4)); box(g, 1, 0, 10, 20, '#e8b53c'); box(g, 9, 0, 2, 20, '#b0802c'); [['#e04a3c', 2], ['#7a5a20', 8], ['#2a5a38', 14]].forEach(([k, y]) => box(g, 3, y, 5, 4, k)); box(g, 3, 50, 6, 3, c); }, 5, 4);
  const pole = () => O(40, 86, g => { const c = '#8a6242'; box(g, 18, 0, 4, 85, c); box(g, 21, 0, 1, 85, sh(c, -1.6)); box(g, 2, 8, 36, 3, c); box(g, 2, 10, 36, 1, sh(c, -1.6)); box(g, 7, 17, 26, 3, c); for (const x of [3, 11, 28, 36]) box(g, x, 5, 2, 3, '#8fc0d0'); box(g, 23, 20, 7, 11, '#9aa4a8'); box(g, 28, 20, 2, 11, '#6f7a80'); }, 5, 4);
  const umbrella = c => O(36, 34, g => { box(g, 17, 14, 2, 18, '#e8e0d4'); for (let i = 0; i < 17; i++) { const y = 2 + Math.round(Math.pow(Math.abs(i - 8) / 8, 1.8) * 9), k = Math.floor((i + 1) / 3) % 2; box(g, 1 + i * 2, y, 2, 16 - y - (i % 3 === 2 ? 1 : 0), k ? '#f6f0e2' : c); box(g, 1 + i * 2, 14, 2, 1, k ? '#cfc6b4' : sh(c, -1.4)); } }, 4, 4);
  const towel = (a, b) => thing(mk(16, 26, g => { box(g, 0, 0, 16, 26, a); for (let y = 3; y < 26; y += 6) box(g, 0, y, 16, 2, b); box(g, 0, 25, 16, 1, sh(a, -1.4)); }));
  const container = c => O(82, 46, g => { box(g, 0, 0, 82, 16, sh(c, .9)); for (let x = 3; x < 82; x += 5) box(g, x, 1, 1, 14, sh(c, .2)); box(g, 0, 16, 82, 29, c); for (let x = 2; x < 80; x += 4) { box(g, x, 18, 2, 25, sh(c, -1.1)); dot(g, x - 1, 18, sh(c, 1.2)); } box(g, 0, 16, 82, 2, sh(c, 1.2)); box(g, 0, 43, 82, 2, sh(c, -2.2)); box(g, 30, 25, 24, 10, sh(c, 0)); label(g, 'LONG B', 42, 27, '#f4efe6'); }, 82, 26);
  const fountain = () => O(66, 50, g => { const c = '#d8cbb4'; oval(g, 32.5, 32, 32, 16, sh(c, -1.6)); oval(g, 32.5, 29, 32, 16, c); oval(g, 32.5, 28, 28, 13, sh(c, -1)); oval(g, 32.5, 29, 27, 12, '#4fa8c0'); oval(g, 28, 27, 14, 5, '#7cc8d8'); box(g, 28, 12, 10, 20, c); box(g, 34, 12, 4, 20, sh(c, -1.2)); oval(g, 32.5, 13, 14, 5, sh(c, -1.2)); oval(g, 32.5, 11, 14, 5, c); oval(g, 32.5, 11, 11, 3, '#7cc8d8'); box(g, 30, 2, 5, 9, c); box(g, 33, 2, 2, 9, sh(c, -1.2)); }, 62, 26, { spray: 1 });
  const metro = () => O(76, 66, g => { // stairs down, railings, and a tall sign you can spot from anywhere
    const c = '#d8cbb4'; box(g, 6, 28, 64, 36, sh(c, -1.2)); box(g, 6, 28, 64, 4, c); box(g, 12, 32, 52, 32, '#241a30'); for (let i = 0; i < 7; i++) { box(g, 12, 36 + i * 4, 52, 3, mix('#3a2c48', '#c0b098', i / 7)); box(g, 12, 36 + i * 4, 52, 1, mix('#52425e', '#efe2c8', i / 7)); }
    for (const x of [6, 64]) { box(g, x, 26, 6, 38, c); box(g, x + 4, 26, 2, 38, sh(c, -1.3)); box(g, x, 26, 6, 2, sh(c, 1.2)); } box(g, 37, 34, 2, 30, '#e8b53c'); box(g, 38, 34, 1, 30, '#a87a28');
    box(g, 6, 12, 64, 13, '#2a2438'); box(g, 6, 12, 64, 1, '#5a4f70'); box(g, 6, 23, 64, 2, '#d62828'); label(g, 'METRO', 42, 14, '#fff', 1.6 | 0 || 1); box(g, 8, 24, 3, 6, '#2a2438'); box(g, 65, 24, 3, 6, '#2a2438');
    oval(g, 20, 14, 11, 11, '#fff'); oval(g, 20, 14, 10, 10, '#d62828'); oval(g, 17, 10, 5, 4, '#ec5a50'); oval(g, 20, 14, 10, 10, '#d62828'); for (const [x, y, w, h] of [[14, 9, 3, 11], [23, 9, 3, 11], [17, 10, 1, 3], [18, 12, 1, 3], [19, 13, 2, 3], [21, 12, 1, 3], [22, 10, 1, 3]]) box(g, x, y, w, h, '#fff');
  }, 76, 38, { light: [0, -40, 70, '#ff9a80'], door: 1 });
  const lifeguard = () => O(54, 58, g => { const c = '#5fc3c9'; for (const x of [8, 42]) { box(g, x, 34, 4, 23, '#c08a50'); box(g, x + 3, 34, 1, 23, '#8a5c34'); } line(g, 10, 54, 44, 38, '#c08a50', 2); box(g, 2, 32, 50, 4, '#d8a868'); box(g, 2, 35, 50, 1, '#8a5c34'); box(g, 8, 12, 38, 20, c); box(g, 34, 12, 12, 20, sh(c, -1.2)); for (let y = 15; y < 32; y += 4) box(g, 8, y, 38, 1, sh(c, -.6)); box(g, 13, 16, 14, 9, '#26323a'); box(g, 14, 17, 5, 3, '#8fc0d0'); box(g, 32, 15, 9, 17, sh(c, -2)); for (let i = 0; i < 7; i++) box(g, 4 + i, 12 - i * 1.500, 46 - i * 2, 2, i < 2 ? '#e8e0d4' : '#f4efe6'); box(g, 26, 0, 1, 4, K); box(g, 27, 0, 9, 5, '#e04a3c'); for (const x of [2, 14, 38, 50]) box(g, x, 26, 1, 7, '#f4efe6'); box(g, 2, 26, 12, 1, '#f4efe6'); box(g, 38, 26, 14, 1, '#f4efe6'); }, 40, 14);
  const surf = c => O(12, 38, g => { oval(g, 5.500, 18, 5, 18, c); box(g, 5, 1, 2, 34, '#f4efe6'); oval(g, 3, 14, 1, 8, sh(c, 1.4)); box(g, 1, 24, 10, 3, sh(c, -1.4)); }, 8, 5);
  const taco = () => O(74, 54, g => { const c = '#f0b040'; box(g, 2, 12, 56, 34, c); box(g, 2, 12, 56, 3, sh(c, 1.4)); box(g, 2, 38, 56, 8, '#e04a3c'); box(g, 58, 22, 14, 24, c); box(g, 60, 25, 9, 9, '#7cc0d0'); box(g, 61, 26, 3, 5, '#c8ecf2'); box(g, 58, 38, 14, 8, '#e04a3c'); box(g, 9, 20, 34, 12, '#3a2436'); box(g, 9, 30, 34, 2, '#f4efe6'); for (let i = 0; i < 9; i++) box(g, 7 + i * 4.300, 15, 4.300, 6, i % 2 ? '#f4efe6' : '#3fa36a'); label(g, 'TACOS', 26, 40, '#fff'); for (const x of [12, 58]) { oval(g, x, 47, 6, 6, '#241c2c'); oval(g, x, 47, 3, 3, '#a8a0a8'); } box(g, 16, 6, 20, 6, '#c8b090'); oval(g, 26, 5, 9, 4.500, '#e8c050'); box(g, 18, 6, 17, 2, '#6aa84a'); box(g, 18, 8, 17, 1, '#e04a3c'); box(g, 18, 25, 4, 5, '#d49a70'); box(g, 17, 22, 6, 3, '#f4efe6'); }, 72, 16, { light: [-10, -24, 40, '#ffd890'] });
  const kiosk = () => O(74, 78, g => { // the little plaza bandstand
    const c = '#f0dcb8'; box(g, 4, 64, 66, 12, sh(c, -1.3)); box(g, 4, 62, 66, 4, c); for (let x = 6; x < 70; x += 4) box(g, x, 54, 1, 9, '#3f7a5a'); box(g, 5, 53, 64, 2, '#4f9a6a'); for (const x of [6, 20, 50, 64]) { box(g, x, 28, 4, 36, c); box(g, x + 3, 28, 1, 36, sh(c, -1.6)); } for (let i = 0; i < 20; i++) { const w = 70 - Math.round(Math.pow(i / 20, 1.5) * 58); box(g, 37 - w / 2, 28 - i, w, 1, i % 4 === 0 ? '#a83a30' : '#d8584a'); } for (let i = 0; i < 18; i++) box(g, 24 - i * .6, 10 + i, 2, 1, '#f08a70'); box(g, 35, 2, 4, 7, '#ffd85a'); box(g, 27, 62, 20, 3, sh(c, 1)); box(g, 27, 66, 20, 3, c); box(g, 27, 70, 20, 5, sh(c, -.4)); }, 70, 26);
  const hoopwall = () => O(150, 60, g => { const c = '#d8b088'; box(g, 0, 0, 150, 58, c); box(g, 0, 0, 150, 4, sh(c, 1.4)); for (let y = 10; y < 56; y += 8) for (let x = (y / 8 % 2) * 8; x < 150; x += 16) { box(g, x, y, 1, 8, sh(c, -.7)); box(g, x, y, 16, 1, sh(c, -.7)); } box(g, 0, 53, 150, 5, sh(c, -1.6)); const M = ['#e04a3c', '#f0a03c', '#3fa3a0', '#7a5bb0']; for (let i = 0; i < 26; i++) { box(g, 14 + i * 4, 28 - Math.round(Math.sin(i * .5) * 9), 5, 13, M[i % 4]); } label(g, 'EASTSIDE', 74, 14, '#fff', 2); box(g, 20, 48, 110, 2, '#f4efe6'); }, 150, 12);
  const rack = () => O(40, 30, g => { const c = '#4a4458'; box(g, 2, 0, 3, 29, c); box(g, 35, 0, 3, 29, c); box(g, 0, 8, 40, 2, '#c8c8d0'); for (const x of [0, 4, 33, 37]) box(g, x, 3, 3, 12, '#241c2c'); box(g, 8, 20, 24, 4, '#d95d4a'); box(g, 8, 24, 24, 1, '#7a2a28'); box(g, 11, 24, 2, 5, c); box(g, 27, 24, 2, 5, c); }, 36, 9);
  const statue = () => O(34, 60, g => { const c = '#d8cbb4', b = '#6fa090'; box(g, 2, 40, 30, 19, c); box(g, 22, 40, 10, 19, sh(c, -1.2)); box(g, 0, 38, 34, 4, sh(c, .8)); box(g, 8, 46, 16, 6, '#c9a050'); box(g, 12, 14, 10, 24, b); box(g, 18, 14, 4, 24, sh(b, -1.3)); oval(g, 16.5, 9, 4.500, 5, b); box(g, 7, 16, 5, 12, b); box(g, 22, 8, 4, 12, sh(b, -1)); box(g, 23, 2, 3, 7, b); box(g, 21, 0, 7, 3, '#ffd85a'); }, 30, 12);
  const lantern = () => { const t = O(9, 20, g => { const c = '#4a4458'; box(g, 3, 8, 3, 11, c); box(g, 1, 17, 7, 2, c); box(g, 1, 1, 7, 8, c); box(g, 2, 2, 5, 6, '#ffeeb0'); box(g, 4, 0, 1, 1, c); }, 0, 0); t.lit = mk(11, 22, g => box(g, 3, 3, 5, 6, '#fff2b0')); return t; };
  const board = (t, c, c2 = '#fff') => { const w = Math.max(30, wide(t) + 10); return O(w, 28, g => { box(g, w / 2 - 1, 0, 3, 27, '#8a6242'); box(g, w / 2 + 1, 0, 1, 27, '#5a3a28'); box(g, 0, 3, w, 14, '#f6f0e2'); box(g, 1, 4, w - 2, 12, c); box(g, 1, 4, w - 2, 1, sh(c, 1.4)); box(g, 1, 15, w - 2, 1, sh(c, -1.6)); label(g, t, w / 2, 8, c2); }); };
  const sign = (t, c = '#3f7a5a') => { const w = Math.max(28, wide(t) + 12); return O(w, 30, g => { box(g, w / 2 - 8, 14, 3, 15, '#8a6242'); box(g, w / 2 + 5, 14, 3, 15, '#8a6242'); box(g, 0, 0, w, 15, c); box(g, 0, 0, w, 1, sh(c, 1.4)); box(g, 0, 13, w, 2, sh(c, -1.6)); label(g, t, w / 2, 5, '#fff'); }, 20, 5); };
  const exit = () => O(84, 60, g => { for (const x of [4, 76]) { box(g, x, 12, 4, 47, '#8a949c'); box(g, x + 3, 12, 1, 47, '#5b646c'); } box(g, 0, 0, 84, 26, '#2f7a50'); box(g, 1, 1, 82, 1, '#e8f0e0'); box(g, 1, 24, 82, 1, '#e8f0e0'); box(g, 1, 1, 1, 24, '#e8f0e0'); box(g, 82, 1, 1, 24, '#e8f0e0'); label(g, 'FREEWAY', 42, 5, '#fff', 1); label(g, 'ALL LA', 36, 14, '#ffe9a0', 1); for (let i = 0; i < 4; i++) box(g, 66 + i, 13 + i, 1, 8 - i * 2, '#fff'); });

  /* ---------- cars. Side view faces right. ---------- */
  function car(c, kind = '') {
    const cop = kind === 'cop', taxi = kind === 'taxi', van = kind === 'van' || kind === 'truck', truck = kind === 'truck', pick = kind === 'pick', hatch = kind === 'hatch', cargo = '#e8e0d4', d = sh(c, -1.2), D = sh(c, -2.1), l = sh(c, 1.4), gl = '#7cb4c8', gd = '#4a7a94', gh = '#c8ecf2', T = '#241c2c';
    const door = cop ? '#f4efe6' : c, doord = cop ? '#cfc6c0' : d;
    const side = outline(mk(48, 30, g => {
      const top = van ? 1 : 4;
      box(g, 1, 13, 46, 11, c); box(g, 0, 15, 48, 7, c); box(g, 1, 13, 46, 1, l); box(g, 0, 20, 48, 4, d); box(g, 1, 23, 46, 2, D);
      if (truck) { box(g, 0, 0, 33, 21, cargo); box(g, 0, 0, 33, 2, '#fffaf0'); box(g, 0, 18, 33, 3, sh(cargo, -1.2)); for (const x of [8, 16, 24]) box(g, x, 2, 1, 16, sh(cargo, -.6)); box(g, 33, 4, 9, 10, c); box(g, 33, 4, 9, 1, l); for (let i = 0; i < 6; i++) box(g, 41 + i * .8, 6 + i * 1.300, 2, 9 - i, c); box(g, 35, 6, 7, 7, gl); box(g, 36, 7, 2, 4, gh); }
      else if (pick) { box(g, 1, 12, 21, 4, D); box(g, 1, 11, 21, 1, l); for (let i = 0; i < 9; i++) box(g, 22 - i * .2, top + i, 14 + i * .9, 1, i < 2 ? c : gl); box(g, 22, top, 13, 1, l); box(g, 22, top + 2, 2, 8, c); box(g, 21, 12, 18, 1, c); box(g, 25, top + 3, 3, 4, gh); }
      else if (hatch) { for (let i = 0; i < 9; i++) box(g, 5 - i * .3, top + i, 30 + i * 1.100, 1, i < 2 ? c : gl); box(g, 5, top, 29, 1, l); box(g, 14, top, 2, 9, c); box(g, 25, top, 2, 9, c); box(g, 2, 12, 37, 1, c); box(g, 7, top + 3, 3, 4, gh); box(g, 18, top + 3, 3, 4, gh); box(g, 29, top + 3, 3, 4, gh); }
      else if (van) { box(g, 2, 1, 34, 13, c); box(g, 2, 1, 34, 2, l); for (let i = 0; i < 9; i++) box(g, 36 + i * .7, 2 + i * 1.200, 2, 14 - i, c); box(g, 30, 5, 9, 8, gl); box(g, 31, 6, 3, 4, gh); box(g, 4, 6, 22, 5, sh(c, -.4)); }
      else { for (let i = 0; i < 9; i++) { const y = top + i; box(g, 13 - i * .8, y, 22 + i * 1.500, 1, i < 2 ? c : gl); } box(g, 13, top, 21, 1, l); box(g, 14, top + 1, 20, 1, c); box(g, 23, top, 3, 9, c); box(g, 6, 12, 32, 1, c); box(g, 14, top + 3, 3, 4, gh); box(g, 28, top + 3, 3, 4, gh); box(g, 9, 11, 13, 2, gd); box(g, 26, 11, 10, 2, gd); }
      if (!truck) box(g, 12, 14, 24, 9, door); if (!truck) box(g, 12, 20, 24, 3, doord); if (!truck) box(g, 24, 13, 1, 10, D); if (!truck) box(g, 12, 14, 1, 9, D); box(g, 36, 14, 1, 9, D); if (!truck) box(g, 20, 16, 3, 1, D); if (!truck) box(g, 32, 16, 3, 1, D); if (cop) label(g, 'LAPD'.replace('LA', 'C'), 24, 15, '#26355c');
      if (taxi) for (let i = 0; i < 12; i++) box(g, 12 + i * 2, 18 + (i % 2), 2, 1, T);
      box(g, 45, 15, 3, 3, '#fff2b0'); box(g, 0, 15, 2, 3, '#e04a3c'); box(g, 0, 22, 4, 2, '#a8a0a8'); box(g, 44, 22, 4, 2, '#a8a0a8');
      for (const x of [10, 37]) { oval(g, x, 23, 6, 6, D); oval(g, x, 24, 4.500, 4.500, T); oval(g, x, 24, 2, 2, '#b8b0b8'); dot(g, x - 1, 23, '#fff'); }
      if (cop) { box(g, 19, 2, 5, 2, '#e04a3c'); box(g, 24, 2, 5, 2, '#3f6fe0'); } if (taxi) box(g, 20, 1, 8, 3, '#fff2b0');
    }), K);
    const down = outline(mk(28, 42, g => { // coming towards you
      box(g, 2, 2, 24, 34, c); box(g, 3, 1, 22, 1, l); box(g, 2, 2, 2, 32, l); box(g, 23, 2, 3, 34, d); box(g, 4, 9, 20, 8, c); box(g, 5, 9, 18, 1, l);
      box(g, 4, 17, 20, 7, gl); box(g, 5, 18, 5, 4, gh); box(g, 4, 23, 20, 1, gd); box(g, 4, 4, 20, 4, gd); box(g, 3, 25, 22, 6, c); box(g, 3, 25, 22, 1, l); if (truck) { box(g, 2, 0, 24, 16, cargo); box(g, 2, 0, 24, 2, '#fffaf0'); box(g, 2, 14, 24, 2, sh(cargo, -1)); } else if (pick) { box(g, 4, 2, 20, 9, D); box(g, 4, 2, 20, 1, l); } else if (van) box(g, 4, 3, 20, 14, sh(c, .5));
      box(g, 2, 31, 24, 6, d); box(g, 8, 32, 12, 3, D); box(g, 3, 32, 5, 3, '#fff2b0'); box(g, 20, 32, 5, 3, '#fff2b0'); box(g, 2, 36, 24, 2, '#a8a0a8'); box(g, 11, 36, 6, 2, '#f4efe6'); box(g, 3, 38, 5, 3, T); box(g, 20, 38, 5, 3, T);
      if (cop) { box(g, 7, 11, 7, 3, '#e04a3c'); box(g, 14, 11, 7, 3, '#3f6fe0'); box(g, 9, 26, 10, 4, '#f4efe6'); } if (taxi) box(g, 10, 11, 8, 3, '#fff2b0');
    }), K);
    const up = outline(mk(28, 42, g => { // driving away
      box(g, 2, 2, 24, 34, c); box(g, 2, 2, 2, 32, l); box(g, 23, 2, 3, 34, d); box(g, 3, 1, 22, 1, l); box(g, 3, 2, 22, 7, c); box(g, 5, 9, 18, 4, gd); box(g, 4, 13, 20, 9, c); box(g, 5, 13, 18, 1, l); if (truck) { box(g, 2, 8, 24, 26, cargo); box(g, 2, 8, 24, 2, '#fffaf0'); box(g, 13, 11, 1, 22, sh(cargo, -1)); box(g, 11, 20, 5, 2, '#8a8690'); } else if (pick) { box(g, 4, 18, 20, 15, D); box(g, 4, 18, 20, 1, l); box(g, 2, 32, 24, 4, d); } else if (van) box(g, 4, 9, 20, 15, sh(c, .5));
      if (!truck && !pick) { box(g, 4, 22, 20, 6, gl); box(g, 5, 23, 6, 3, gh); box(g, 4, 27, 20, 1, gd); } box(g, 2, 29, 24, 7, d); box(g, 2, 29, 24, 1, c); box(g, 3, 31, 5, 3, '#e04a3c'); box(g, 20, 31, 5, 3, '#e04a3c'); box(g, 11, 32, 6, 3, '#f4efe6'); box(g, 2, 36, 24, 2, '#a8a0a8'); box(g, 3, 38, 5, 3, T); box(g, 20, 38, 5, 3, T);
      if (cop) { box(g, 7, 15, 7, 3, '#e04a3c'); box(g, 14, 15, 7, 3, '#3f6fe0'); } if (taxi) box(g, 10, 15, 8, 3, '#fff2b0');
    }), K);
    return { right: side, left: flip(side), down, up };
  }
  /** One in a room: seen from the front, and it is in the way */
  const parked = a => ({ c: a.down, x: a.down.width / 2 | 0, y: a.down.height - 1, w: 26, h: 20 });
  const PAINTS = ['#e04a3c', '#3f7fb0', '#f0b040', '#e8e0d4', '#4f9a6a', '#7a5bb0', '#4a4a5c', '#f08a5c', '#8fc0c8', '#d9668a'];

  /* ---------- icons, 16 x 16 ---------- */
  const I = (fn, k = K) => outline(mk(16, 16, fn), k);
  const bag = (g, a, b) => { box(g, 3, 4, 10, 11, a); box(g, 10, 4, 3, 11, sh(a, -1)); box(g, 3, 6, 10, 9, b); box(g, 10, 6, 3, 9, sh(b, -1.2)); box(g, 4, 7, 3, 3, sh(b, 1.6)); box(g, 5, 1, 6, 3, a); box(g, 4, 3, 8, 1, '#d62828'); };
  const jar = (g, c) => { box(g, 4, 1, 8, 3, '#c08a50'); box(g, 4, 1, 8, 1, '#e8bd80'); box(g, 3, 4, 10, 11, '#d8ecf0'); box(g, 4, 6, 8, 8, c); box(g, 9, 6, 3, 8, sh(c, -1.2)); box(g, 4, 6, 2, 6, sh(c, 1.5)); };
  const bottle = (g, c) => { box(g, 6, 0, 4, 2, '#f4efe6'); box(g, 6, 2, 4, 3, sh(c, .8)); box(g, 4, 5, 8, 10, c); box(g, 9, 5, 3, 10, sh(c, -1.2)); box(g, 4, 8, 8, 4, '#f4efe6'); box(g, 5, 9, 5, 1, c); };
  const GOODS = {
    coke: g => bag(g, '#e8f0f4', '#ffffff'), heroin: g => bag(g, '#e8d8c0', '#a8683c'),
    mda: g => { for (const [x, y, a] of [[2, 3, '#f0607a'], [6, 8, '#7a5bb0']]) { box(g, x, y, 9, 5, '#f4efe6'); box(g, x + 1, y - 1, 7, 7, '#f4efe6'); box(g, x, y, 4, 5, a); box(g, x + 1, y - 1, 3, 7, a); box(g, x + 1, y, 6, 1, sh(a, 1.6)); box(g, x + 1, y + 5, 7, 1, sh(a, -1.4)); } },
    acid: g => { box(g, 2, 2, 12, 12, '#ffd85a'); box(g, 2, 13, 12, 1, '#c98d2c'); for (let i = 2; i < 14; i += 4) { box(g, i + 3, 2, 1, 12, '#f0a03c'); box(g, 2, i + 3, 12, 1, '#f0a03c'); } box(g, 5, 5, 2, 2, K); box(g, 9, 5, 2, 2, K); box(g, 5, 10, 6, 1, K); dot(g, 4, 9, K); dot(g, 11, 9, K); },
    pcp: g => { box(g, 6, 1, 4, 2, '#4a4458'); box(g, 5, 3, 6, 12, '#cfe8ee'); box(g, 5, 7, 6, 8, '#6fc05a'); box(g, 9, 7, 2, 8, '#4a9440'); box(g, 6, 4, 1, 9, '#fff'); },
    shrooms: g => { box(g, 6, 8, 5, 7, '#f4e4c4'); box(g, 9, 8, 2, 7, '#d0b48c'); oval(g, 7.500, 6, 7, 4.500, '#a8683c'); oval(g, 6.500, 5, 5, 2.500, '#c98d58'); box(g, 1, 8, 14, 2, '#8a4f2c'); box(g, 4, 4, 2, 2, '#f4e4c4'); box(g, 9, 3, 2, 2, '#f4e4c4'); box(g, 11, 6, 2, 1, '#f4e4c4'); },
    opium: g => { box(g, 7, 8, 2, 8, '#4f8a3e'); box(g, 9, 11, 4, 2, '#4f8a3e'); oval(g, 7.500, 5, 6, 4.500, '#e04a3c'); oval(g, 5, 4, 2.500, 2.500, '#f07a68'); oval(g, 10.500, 6, 2.500, 2.500, '#b03028'); oval(g, 7.500, 5, 2, 2, '#2a1626'); dot(g, 7, 4, '#ffd85a'); },
    hash: g => { box(g, 1, 6, 14, 8, '#8a5c34'); box(g, 1, 3, 14, 4, '#b88450'); box(g, 1, 12, 14, 2, '#5c3a22'); box(g, 6, 3, 1, 11, '#5c3a22'); box(g, 9, 8, 4, 3, '#d8b070'); box(g, 2, 4, 3, 1, '#dcae78'); },
    weed: g => { const c = '#4f9a3e', L = [[7, 8, 7, 0], [7, 9, 2, 3], [7, 9, 13, 3], [7, 10, 1, 8], [7, 10, 14, 8]]; for (const [a, b, x, y] of L) { line(g, a, b, x, y, c, 2); line(g, a, b, x, y, sh(c, 1.4), 1); } box(g, 7, 9, 2, 6, sh(c, -1.2)); box(g, 4, 11, 3, 1, c); box(g, 9, 11, 3, 1, c); },
    peyote: g => { oval(g, 7.500, 9, 6.500, 5.500, '#5f9a6a'); oval(g, 6, 8, 4.500, 3.500, '#86c088'); for (const x of [4, 8, 11]) box(g, x, 5, 1, 9, '#3f7a52'); box(g, 6, 2, 4, 3, '#f08ab0'); box(g, 7, 1, 2, 5, '#f8b8d0'); dot(g, 7, 3, '#ffd85a'); },
    speed: g => { box(g, 4, 1, 8, 3, '#f4efe6'); box(g, 4, 3, 8, 1, '#cfc6b4'); box(g, 3, 4, 10, 11, '#f0a03c'); box(g, 10, 4, 3, 11, '#c0702c'); box(g, 4, 5, 1, 8, '#ffd090'); box(g, 3, 7, 10, 5, '#f4efe6'); for (const [x, y] of [[8, 7], [7, 8], [6, 9], [7, 9], [8, 9], [8, 10], [7, 11]]) dot(g, x, y, '#d62828'); },
    ludes: g => { for (const [x, y] of [[4.500, 5], [10.500, 7], [6, 11]]) { oval(g, x, y + 1, 3.500, 3, '#b8b0c0'); oval(g, x, y, 3.500, 3, '#f4f0f8'); box(g, x - 2, y, 5, 1, '#a8a0b0'); } }
  };
  const goods = {}; for (const k in GOODS) goods[k] = I(GOODS[k]);
  const TRAIT = ['#a8c86a', '#c87a3c', '#e04a3c', '#f4e080', '#f08ab0', '#f0b040', '#4f8ae0', '#7cd0c0', '#ffe84a', '#b590e0', '#f0602c', '#c8ecf8', '#8a4fc0', '#5a7a4a'];
  const mixes = TRAIT.map(c => I(g => jar(g, c)));
  const MIXER = ['#9a7ad0', '#6a4430', '#d8402c', '#f0d860', '#f08ab0', '#e8a02c', '#3f7fe0', '#5fb08a'];
  const parts = [I(g => bag(g, '#e8dcc0', '#e8b53c')), I(g => bag(g, '#e8dcc0', '#7ae0a0')), I(g => bag(g, '#e8dcc0', '#b0c0e8')), ...MIXER.map(c => I(g => bottle(g, c)))];
  const UI = {
    cash: I(g => { box(g, 0, 3, 16, 10, '#5fae5a'); box(g, 0, 12, 16, 1, '#3a7a40'); box(g, 1, 4, 14, 1, '#a8dc90'); oval(g, 7.500, 8, 3, 3, '#c8ecb0'); box(g, 7, 6, 2, 5, '#3a7a40'); }),
    bank: I(g => { box(g, 1, 5, 14, 2, '#e8dcc0'); for (let i = 0; i < 5; i++) box(g, 7 - i * 1.500, i, 2 + i * 3, 1, '#f4ecd8'); for (const x of [2, 6, 10, 13]) box(g, x, 7, 2, 6, '#e8dcc0'); box(g, 1, 13, 14, 2, '#c8b898'); }),
    debt: I(g => { box(g, 3, 1, 10, 13, '#f4efe6'); box(g, 3, 13, 10, 1, '#cfc6b4'); box(g, 5, 3, 6, 1, '#a89a90'); box(g, 5, 5, 6, 1, '#a89a90'); box(g, 5, 8, 6, 3, '#e04a3c'); }),
    energy: I(g => { for (const [x, y, w] of [[8, 0, 4], [7, 2, 4], [6, 4, 4], [4, 6, 8], [7, 8, 4], [6, 10, 4], [5, 12, 3], [5, 14, 1]]) box(g, x, y, w, 2, '#ffd85a'); box(g, 8, 0, 1, 6, '#fff2b0'); }),
    heart: I(g => { oval(g, 4.500, 5, 4, 4, '#e04a3c'); oval(g, 10.500, 5, 4, 4, '#e04a3c'); for (let i = 0; i < 8; i++) box(g, 1 + i, 7 + i, 14 - i * 2, 1, '#e04a3c'); box(g, 3, 3, 3, 2, '#ffb0a0'); }),
    heat: I(g => { oval(g, 7.500, 10, 5, 5, '#f0602c'); for (let i = 0; i < 8; i++) box(g, 8 - i * .5, i, 2 + i * .6, 1, '#f0602c'); oval(g, 7.500, 11, 3, 3.500, '#ffb03c'); oval(g, 7.500, 12, 1.500, 2, '#fff2b0'); }),
    pocket: I(g => { box(g, 2, 4, 12, 11, '#c79a5b'); box(g, 10, 4, 4, 11, '#a67b41'); box(g, 2, 4, 12, 3, '#dcb478'); box(g, 5, 1, 6, 1, '#8a5c34'); box(g, 4, 2, 2, 3, '#8a5c34'); box(g, 10, 2, 2, 3, '#8a5c34'); box(g, 7, 8, 2, 2, '#ffd85a'); }),
    phone: I(g => { box(g, 4, 0, 9, 16, '#3a3448'); box(g, 5, 2, 7, 10, '#7cc8d8'); box(g, 5, 2, 3, 4, '#c8ecf2'); box(g, 7, 13, 3, 1, '#a8a0b8'); }),
    metro: I(g => { oval(g, 7.500, 7.500, 7, 7, '#d62828'); for (const [x, y, w, h] of [[4, 4, 2, 8], [10, 4, 2, 8], [6, 5, 1, 3], [7, 7, 2, 2], [9, 5, 1, 3]]) box(g, x, y, w, h, '#fff'); }),
    crown: I(g => { box(g, 1, 6, 14, 8, '#ffd85a'); box(g, 1, 12, 14, 2, '#c98d2c'); for (const x of [1, 7, 13]) { box(g, x, 2, 2, 5, '#ffd85a'); box(g, x, 2, 2, 1, '#fff2b0'); } box(g, 4, 5, 2, 2, '#ffd85a'); box(g, 10, 5, 2, 2, '#ffd85a'); box(g, 2, 7, 6, 1, '#fff2b0'); box(g, 3, 9, 2, 2, '#3f7fe0'); box(g, 7, 9, 2, 2, '#e0404c'); box(g, 11, 9, 2, 2, '#3f7fe0'); }),
    star: I(g => { for (const [y, a, w] of [[0, 7, 2], [2, 6, 4], [4, 0, 16], [6, 2, 12], [8, 3, 10], [10, 3, 10], [12, 2, 5], [12, 9, 5], [14, 1, 3], [14, 12, 3]]) box(g, a, y, w, 2, '#ffd85a'); box(g, 6, 4, 3, 3, '#fff2b0'); }),
    starOff: I(g => { for (const [y, a, w] of [[0, 7, 2], [2, 6, 4], [4, 0, 16], [6, 2, 12], [8, 3, 10], [10, 3, 10], [12, 2, 5], [12, 9, 5], [14, 1, 3], [14, 12, 3]]) box(g, a, y, w, 2, '#5a4f68'); }),
    gun: I(g => { box(g, 0, 4, 15, 4, '#5a6470'); box(g, 0, 4, 15, 1, '#a0a8b4'); box(g, 2, 8, 4, 7, '#8a5c34'); box(g, 6, 8, 4, 3, '#3a3f48'); }),
    pause: I(g => { box(g, 3, 2, 4, 12, '#f4efe6'); box(g, 9, 2, 4, 12, '#f4efe6'); }),
    stocks: I(g => { box(g, 0, 0, 16, 16, '#26355c'); const p = [12, 10, 11, 7, 8, 4, 2]; for (let i = 0; i < 6; i++) line(g, 1 + i * 2.300, p[i], 1 + (i + 1) * 2.300, p[i + 1], '#8ee07a', 2); }),
    you: I(g => { oval(g, 7.500, 5, 4, 4, '#d79b74'); box(g, 3, 0, 9, 3, '#5a4358'); box(g, 1, 3, 13, 1, '#5a4358'); box(g, 2, 10, 12, 6, '#c79a5b'); box(g, 6, 10, 4, 3, '#d62828'); }),
    map: I(g => { box(g, 1, 2, 14, 12, '#e8dcb0'); box(g, 5, 2, 1, 12, '#c8b880'); box(g, 10, 2, 1, 12, '#c8b880'); line(g, 2, 11, 12, 5, '#e04a3c', 1); box(g, 11, 3, 3, 3, '#e04a3c'); box(g, 2, 3, 3, 3, '#6fae5a'); }),
    fist: I(g => { box(g, 3, 4, 10, 8, '#d79b74'); for (const x of [3, 6, 8, 11]) box(g, x, 3, 2, 5, '#e8b48c'); box(g, 2, 7, 8, 3, '#c08058'); box(g, 5, 12, 6, 4, '#c79a5b'); }),
    talk: I(g => { box(g, 1, 1, 14, 9, '#f4efe6'); box(g, 4, 10, 4, 2, '#f4efe6'); box(g, 4, 12, 2, 2, '#f4efe6'); for (const x of [4, 7, 10]) box(g, x, 5, 2, 2, K); }),
    car: I(g => { box(g, 0, 7, 16, 5, '#e04a3c'); box(g, 3, 3, 9, 4, '#7cb4c8'); box(g, 3, 2, 9, 1, '#e04a3c'); oval(g, 4, 12, 2, 2, '#241c2c'); oval(g, 11, 12, 2, 2, '#241c2c'); })
  };
  root.Things = { thing, tree, jacaranda, palm, bush, flowers, hedge, cactus, lamp, bench, bin, hydrant, newsbox, mailbox, planter, table, busstop, cone, post, crate, box2, barrel, dumpster, signal, pole, umbrella, towel, container, fountain, metro, lifeguard, surf, taco, kiosk, hoopwall, rack, statue, sign, board, lantern, exit, car, parked, PAINTS, goods, mixes, parts, UI, leaves, O, K, TRAIT };
})(window);
