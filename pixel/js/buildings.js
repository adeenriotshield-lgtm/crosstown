/* Buildings and landmarks. Each is a thing with c (by day), lit (what glows at night) and how much ground it blocks. */
(function (root) {
  'use strict';
  const { mk, rng, sh, mix, box, dot, oval, line, outline, text, label, wide } = root.Paint, T = root.Things, K = T.K;
  const GH = 46, FH = 30;

  function wallTex(g, x, y, w, h, c, style, f) {
    box(g, x, y, w, h, c);
    if (style === 'brick') { const d = sh(c, -.7), m = sh(c, -.35), l = sh(c, .55); for (let r = 0, yy = y; yy < y + h; yy += 4, r++) { box(g, x, yy + 3, w, 1, d); for (let xx = x + (r % 2) * 4; xx < x + w; xx += 8) { box(g, xx, yy, 1, 3, d); const q = f(); if (q < .16) box(g, xx + 1, yy, Math.min(7, x + w - xx - 1), 3, m); else if (q > .9) box(g, xx + 1, yy, Math.min(7, x + w - xx - 1), 3, l); } } }
    if (style === 'stucco') { for (let i = 0; i < w * h / 34; i++) { const X = x + f.int(0, w - 2), Y = y + f.int(0, h - 1); box(g, X, Y, 2, 1, f() < .5 ? sh(c, .5) : sh(c, -.35)); } }
    if (style === 'siding') { for (let yy = y + 3; yy < y + h; yy += 5) { box(g, x, yy, w, 1, sh(c, -.7)); box(g, x, yy + 1, w, 1, sh(c, .5)); } }
    if (style === 'deco') { for (let xx = x + 4; xx < x + w - 3; xx += 22) { box(g, xx, y, 5, h, sh(c, .7)); box(g, xx + 5, y, 1, h, sh(c, -.8)); } }
    if (style === 'metal') { for (let xx = x; xx < x + w; xx += 5) { box(g, xx, y, 1, h, sh(c, -.8)); box(g, xx + 1, y, 1, h, sh(c, .6)); } }
  }
  function window_(g, L, x, y, w, h, trim, f, extra) {
    box(g, x - 1, y - 1, w + 2, h + 2, trim); box(g, x - 2, y + h + 1, w + 4, 2, sh(trim, .8)); box(g, x - 2, y + h + 3, w + 4, 1, 'rgba(40,20,60,.35)');
    box(g, x, y, w, h, '#3f6480'); box(g, x, y, w, 2, '#2c4860'); for (let i = 0; i < Math.min(w, h) - 3; i++) { dot(g, x + 1 + i, y + h - 3 - i, '#8fc4d4'); if (i > 1) dot(g, x + 1 + i, y + h - 1 - i, '#6fa8bc'); }
    const cur = f() < .45 ? f.pick(['#f0e4cc', '#e8a088', '#a8c8b8', '#e8cc80']) : 0; if (cur) { box(g, x, y + 1, 3, h - 1, cur); box(g, x + w - 3, y + 1, 3, h - 1, sh(cur, -.7)); }
    box(g, x + (w >> 1), y, 1, h, sh(trim, -.6)); if (h > 12) box(g, x, y + (h >> 1), w, 1, sh(trim, -.6));
    if (f() < .55) { const c = f.pick(['#ffd878', '#ffe6a0', '#ffc860', '#ffd878', '#a8d8f0']); box(L, x, y, w, h, c); if (cur) { box(L, x, y + 1, 3, h - 1, mix(c, cur, .5)); box(L, x + w - 3, y + 1, 3, h - 1, mix(c, cur, .5)); } box(L, x + (w >> 1), y, 1, h, '#8a6240'); if (h > 12) box(L, x, y + (h >> 1), w, 1, '#8a6240'); }
    if (extra === 'box') { box(g, x - 1, y + h, w + 2, 4, '#a8603c'); for (let i = 0; i < w; i += 2) { box(g, x + i, y + h - 2, 2, 2, f.pick(['#5f9a46', '#f0607a', '#ffd85a', '#5f9a46'])); } }
    if (extra === 'ac') { box(g, x + 1, y + h - 6, w - 2, 8, '#d0ccc8'); for (let i = 0; i < 3; i++) box(g, x + 2, y + h - 4 + i * 2, w - 5, 1, '#8a8690'); box(g, x + w - 3, y + h - 6, 2, 8, '#a8a4a8'); }
  }
  function awning(g, x, y, w, c, c2 = '#f6f0e2') { for (let i = 0; i < w; i++) { const k = Math.floor(i / 6) % 2 ? c2 : c; box(g, x + i, y, 1, 3, sh(k, .7)); box(g, x + i, y + 3, 1, 7, k); const drop = (i % 6 === 0 || i % 6 === 5) ? 0 : 2; box(g, x + i, y + 10, 1, drop + 1, sh(k, -.9)); } box(g, x, y + 14, w, 3, 'rgba(40,16,60,.28)'); }
  function door(g, L, x, y, c, w = 18) { box(g, x - 2, y - 2, w + 4, 34, sh(c, -2.4)); box(g, x, y, w, 32, c); box(g, x + 2, y + 2, w - 4, 15, '#3f6480'); for (let i = 0; i < 9; i++) dot(g, x + 4 + i, y + 13 - i, '#8fc4d4'); box(g, x + w - 4, y + 19, 2, 4, '#ffd85a'); box(g, x + 2, y + 24, w - 4, 5, sh(c, -.8)); box(L, x + 2, y + 2, w - 4, 15, '#ffdf90'); }
  // What stands in a shop's window
  const SHOW = {
    dealer: (g, x, y, w) => { const G = Object.values(T.goods); for (let i = 0; i * 17 + 16 < w; i++) g.drawImage(G[(i * 3 + 2) % G.length], x + i * 17, y - 1); },
    bank: (g, x, y, w) => { for (let i = 0; i + 12 < w; i += 13) { box(g, x + i + 2, y + 6, 8, 10, '#ffd85a'); box(g, x + i + 2, y + 6, 8, 2, '#fff2b0'); box(g, x + i + 2, y + 11, 8, 1, '#c98d2c'); } },
    shark: (g, x, y, w) => { label(g, 'CASH', x + w / 2, y + 2, '#8ee07a', w > 32 ? 2 : 1); label(g, 'TODAY', x + w / 2, y + 13, '#f4efe6'); },
    stash: (g, x, y, w) => { for (let i = 0; i + 12 < w; i += 13) for (let j = 0; j < 2; j++) { box(g, x + i, y + 1 + j * 8, 11, 7, '#d0a068'); box(g, x + i + 5, y + 1 + j * 8, 1, 7, '#f0e0b0'); } },
    pub: (g, x, y, w) => { for (let i = 0; i + 8 < w; i += 9) { const c = ['#4f9a6a', '#c8702c', '#e8c869', '#8a2f38'][(i / 9) % 4]; box(g, x + i + 2, y + 5, 5, 11, c); box(g, x + i + 3, y + 1, 3, 4, c); box(g, x + i + 3, y + 6, 1, 6, '#fff'); } },
    bags: (g, x, y, w) => { for (let i = 0; i + 13 < w; i += 15) { const c = ['#a8683c', '#3f7fb0', '#d95d4a'][(i / 15) % 3]; box(g, x + i + 1, y + 5, 12, 11, c); box(g, x + i + 4, y + 2, 6, 3, sh(c, -1.6)); box(g, x + i + 5, y + 3, 4, 2, '#3f6480'); box(g, x + i + 1, y + 9, 12, 1, sh(c, -1.4)); } },
    guns: (g, x, y, w) => { for (let i = 0; i + 15 < w; i += 17) g.drawImage(T.UI.gun, x + i, y); },
    cars: (g, x, y, w) => { const a = T.car(['#e04a3c', '#3f7fb0', '#f0b040'][x % 3], 'hatch').right; g.drawImage(a, x + (w - 34) / 2, y - 2, 34, 21); },
    shop: (g, x, y, w) => { for (let i = 0; i + 14 < w; i += 16) g.drawImage(T.parts[(i / 16) % 11 + 2] || T.parts[3], x + i, y - 1); },
    doctor: (g, x, y, w) => { const c = x + w / 2; box(g, c - 3, y + 1, 6, 15, '#e04a3c'); box(g, c - 8, y + 6, 15, 5, '#e04a3c'); },
    casino: (g, x, y, w) => { for (let i = 0; i + 13 < w; i += 15) { box(g, x + i + 1, y + 1, 11, 15, '#e04a3c'); box(g, x + i + 2, y + 4, 9, 5, '#fff'); label(g, '777', x + i + 7, y + 4, '#d62828'); } },
    kitchen: (g, x, y, w) => { for (let i = 0; i + 13 < w; i += 15) { box(g, x + i + 1, y + 9, 12, 6, '#e8e0d4'); box(g, x + i + 2, y + 8, 10, 2, '#e8a03c'); box(g, x + i + 5, y + 2, 1, 4, '#fff'); box(g, x + i + 8, y + 3, 1, 4, '#fff'); } },
    gym: (g, x, y, w) => { for (let i = 0; i + 15 < w; i += 17) { box(g, x + i, y + 7, 15, 2, '#d0d0d8'); box(g, x + i + 1, y + 3, 3, 10, '#241c2c'); box(g, x + i + 11, y + 3, 3, 10, '#241c2c'); } },
    college: (g, x, y, w) => { for (let i = 0; i < w - 4; i += 4) box(g, x + i, y + 4 + (i % 3), 3, 12 - (i % 3), ['#d95d4a', '#3f7fb0', '#4f9a6a', '#e8a03c', '#7a5bb0'][(i / 4) % 5]); },
    office: (g, x, y, w) => { box(g, x + 2, y + 9, w - 6, 7, '#8a5c34'); box(g, x + w / 2 - 5, y + 2, 9, 7, '#2a2438'); box(g, x + w / 2 - 4, y + 3, 7, 5, '#7cc8d8'); },
    lab: (g, x, y, w) => { for (let i = 0; i + 14 < w; i += 16) g.drawImage(T.mixes[(i / 16 * 4 + 4) % 14], x + i, y - 1); },
    homes: (g, x, y, w) => { for (let i = 0; i + 13 < w; i += 15) { box(g, x + i + 1, y + 2, 11, 13, '#f4efe6'); box(g, x + i + 2, y + 3, 9, 6, '#8fc0d0'); box(g, x + i + 4, y + 5, 5, 4, '#d8584a'); box(g, x + i + 3, y + 11, 6, 1, '#8a8690'); } }
  };
  /** A street building. o: w pixels, n floors above the shop, wall, trim, style, rd roof depth, shop {k, name, c}, seed. */
  function building(o) {
    const f = rng(o.seed || 1), w = o.w, n = o.n || 0, rd = o.rd || 34, up = 30, H = up + rd + n * FH + GH, wall = o.wall, trim = o.trim || '#f0e4cc', st = o.style || 'brick', L0 = mk(w, H);
    const c = mk(w, H, g => {
      const L = L0.getContext('2d'); let y = up; const roof = o.roof || '#8a7a86';
      // the roof, seen from above
      box(g, 0, y, w, rd, sh(roof, .3)); for (let i = 0; i < w * rd / 9; i++) dot(g, f.int(2, w - 3), y + f.int(3, rd - 2), f() < .5 ? sh(roof, -.4) : sh(roof, .9));
      box(g, 0, y, w, 4, sh(trim, -.2)); box(g, 0, y, w, 1, sh(trim, 1)); box(g, 0, y, 4, rd, sh(trim, -.3)); box(g, w - 4, y, 4, rd, sh(trim, -1)); box(g, 4, y + 4, w - 8, 3, 'rgba(40,16,60,.35)');
      const ac = (x, yy) => { box(g, x + 2, yy + 13, 18, 3, 'rgba(40,16,60,.35)'); box(g, x, yy, 18, 6, '#dcd6d0'); box(g, x, yy + 6, 18, 8, '#b0aab0'); oval(g, x + 9, yy + 3, 5, 2, '#6a6470'); for (let i = 2; i < 16; i += 3) box(g, x + i, yy + 8, 1, 5, '#7a7480'); box(g, x, yy, 1, 14, '#f0ece4'); };
      if (rd > 24) { ac(10 + f.int(0, 10), y + 8); if (w > 90 && f() < .8) ac(w - 34 - f.int(0, 10), y + 10); }
      if (o.tank) { const x = w * .55 | 0; for (const q of [0, 6, 12, 18]) box(g, x + q, y + 6, 2, 12, '#5a4030'); box(g, x - 1, y - 14, 22, 21, '#a8744a'); box(g, x + 14, y - 14, 7, 21, '#7e5232'); for (let q = 0; q < 22; q += 4) box(g, x + q, y - 14, 1, 21, '#7e5232'); box(g, x - 1, y - 8, 22, 1, '#4a4458'); box(g, x - 1, y + 1, 22, 1, '#4a4458'); for (let q = 0; q < 9; q++) box(g, x + q * 1.2, y - 15 - q, 20 - q * 2.300, 1, '#6a5560'); }
      if (o.board) { const x = w / 2 - 34; for (const q of [8, 56]) box(g, x + q, y - 4, 3, 18, '#4a4458'); box(g, x, y - 28, 68, 26, '#2a2438'); box(g, x + 2, y - 26, 64, 22, o.board[1]); label(g, o.board[0], x + 34, y - 20, '#fff', wide(o.board[0]) * 2 < 62 ? 2 : 1); box(L, x + 2, y - 26, 64, 22, sh(o.board[1], .8)); label(L, o.board[0], x + 34, y - 20, '#fff', wide(o.board[0]) * 2 < 62 ? 2 : 1); }
      y += rd;
      // the wall
      const h = n * FH + GH; wallTex(g, 0, y, w, h, wall, st, f);
      const cols = Math.max(1, Math.floor((w - 12) / (st === 'glass' ? 16 : 23))), gap = (w - 6) / cols;
      if (st === 'glass') for (let r = 0; r < n * 2; r++) for (let i = 0; i < cols; i++) { const x = 4 + i * gap, yy = y + 6 + r * FH / 2, q = f(); box(g, x, yy, gap - 2, FH / 2 - 2, q < .3 ? '#8fc4d8' : q < .7 ? '#6ba6c4' : '#5490b2'); box(g, x, yy, gap - 2, 1, '#c8ecf2'); if (q < .5) for (let z = 0; z < 7; z++) dot(g, x + 3 + z, yy + 9 - z, '#d8f2f6'); if (f() < .42) box(L, x, yy, gap - 2, FH / 2 - 2, f.pick(['#ffe6a0', '#ffd878', '#fff2c8'])); }
      else for (let r = 0; r < n; r++) for (let i = 0; i < cols; i++) window_(g, L, Math.round(3 + gap * (i + .5) - 6), y + 9 + r * FH, 12, 15, trim, f, f() < .16 ? 'box' : f() < .14 ? 'ac' : 0);
      if (st === 'brick' && n > 1 && w > 80 && !o.plain) { const x = Math.round(3 + gap * .5 - 10); for (let r = 0; r < n; r++) { const yy = y + 25 + r * FH; box(g, x, yy, 32, 2, '#3a3344'); box(g, x, yy - 9, 32, 1, '#3a3344'); for (let q = 0; q < 33; q += 4) box(g, x + q, yy - 9, 1, 9, '#3a3344'); if (r) line(g, x + 4, yy - 2, x + 26, yy - FH + 2, '#3a3344', 2); } }
      box(g, 0, y, w, 5, trim); box(g, 0, y, w, 1, sh(trim, 1)); box(g, 0, y + 4, w, 1, sh(trim, -1.4)); box(g, 0, y + 5, w, 2, 'rgba(40,16,60,.35)'); if (st !== 'glass') for (let q = 3; q < w - 3; q += 7) box(g, q, y + 5, 3, 2, trim);
      // the ground floor
      const gy = H - GH, s = o.shop; box(g, 0, gy - 2, w, 3, trim); box(g, 0, gy, w, 1, sh(trim, -1.6));
      if (s) {
        const cc = s.c || '#d8584a', dx = Math.round(w / 2 - 9), ww = dx - 14; box(g, 0, gy + 1, w, GH - 1, sh(cc, -1.7)); box(g, 0, gy + 1, w, 1, sh(cc, -.6));
        for (const x of [6, dx + 24]) { box(g, x - 1, gy + 16, ww + 2, 23, sh(trim, -.2)); box(g, x, gy + 17, ww, 21, '#2c4860'); box(L, x, gy + 17, ww, 21, '#ffdf90'); for (const q of [g, L]) (SHOW[s.k] || SHOW.shop)(q, x + 2, gy + 21, ww - 2); g.fillStyle = 'rgba(200,236,242,.28)'; for (let i = 0; i < 18; i++) { g.fillRect(x + 4 + i, gy + 36 - i, 4, 1); } }
        door(g, L, dx, H - 32, sh(cc, -.2)); awning(g, 3, gy + 5, w - 6, cc);
        // the name board
        const nm = s.name.toUpperCase(), k = wide(nm) * 2 < w - 14 ? 2 : 1, bw = wide(nm) * k + 14, bx = Math.round(w / 2 - bw / 2), by = gy - 13; for (const q of [g, L]) { box(q, bx - 1, by - 1, bw + 2, 18, K); box(q, bx, by, bw, 16, q === L ? sh(cc, -1.4) : sh(cc, -2)); box(q, bx, by, bw, 1, sh(cc, 1)); box(q, bx, by + 15, bw, 1, sh(cc, .4)); label(q, nm, w / 2, by + (k === 2 ? 3 : 6), q === L ? '#fff6d0' : '#ffeec0', k); }
      } else if (o.shut) { for (let x = 6; x + 34 < w; x += 42) { box(g, x, gy + 10, 34, 34, '#8a8690'); for (let q = gy + 10; q < H - 2; q += 3) box(g, x, q, 34, 1, '#6a6470'); const gc = f.pick(['#e04a3c', '#3fa3a0', '#f0b040', '#d9668a', '#7a5bb0']); for (let q = 0; q < 26; q++) oval(g, x + 4 + q, gy + 27 + Math.sin(q * .7) * 5, 2, 2, q % 9 < 5 ? gc : '#f4efe6'); } }
      else { door(g, L, Math.round(w / 2 - 9), H - 32, o.door || '#a8503c'); box(g, w / 2 - 14, H - 36, 28, 3, trim); for (const x of [10, w - 26]) if (w > 70) window_(g, L, x, H - 32, 16, 18, trim, f, 'box'); }
      // the light comes from the left
      box(g, 0, y, 1, h, sh(wall, 1)); g.fillStyle = 'rgba(40,16,70,.2)'; g.fillRect(w - 5, y, 5, h); g.fillRect(0, H - 3, w, 3);
      g.fillStyle = K; g.fillRect(0, up, 1, H - up); g.fillRect(w - 1, up, 1, H - up); g.fillRect(0, up, w, 1);
    });
    return { c, lit: L0, x: w / 2 | 0, y: H, w, h: Math.min(rd + 24, 60), top: up, tall: 1, glow: o.shop ? o.shop.c || '#ffd890' : 0 };
  }
  /** A house with a tiled roof. */
  function house(o) {
    const f = rng(o.seed || 1), w = o.w || 96, H = 84, L0 = mk(w, H), c = mk(w, H, g => {
      const L = L0.getContext('2d'), wall = o.wall, r = o.roof || '#c8583c'; wallTex(g, 5, 42, w - 10, 41, wall, o.style || 'stucco', f); box(g, 5, 42, 1, 41, sh(wall, 1)); g.fillStyle = 'rgba(40,16,70,.2)'; g.fillRect(w - 10, 42, 5, 41); g.fillRect(5, 44, w - 10, 4);
      for (let y = 0; y < 44; y++) { const i = y < 34 ? Math.max(0, 9 - y * .28) : 0; box(g, i, y, w - i * 2, 1, r); } for (let y = 2; y < 42; y += 5) for (let x = (y % 2) * 3 - 2; x < w; x += 6) { const i = Math.max(0, 9 - y * .28); if (x > i && x < w - i - 5) { box(g, x, y, 5, 1, sh(r, .9)); box(g, x, y + 3, 5, 1, sh(r, -1)); box(g, x + 5, y, 1, 4, sh(r, -1.2)); } } box(g, 8, 0, w - 16, 2, sh(r, 1.2)); box(g, 0, 41, w, 3, sh(r, -1.6)); box(g, w - 26, -2, 10, 14, '#b88a70'); box(g, w - 27, 0, 12, 3, '#d8b098');
      const dx = w * (o.flip ? .3 : .62) | 0; door(g, L, dx - 9, H - 32, o.door || '#3f7a8a'); box(g, dx - 13, H - 2, 26, 2, '#d8cbb4'); window_(g, L, (o.flip ? w * .62 : w * .22) - 6 | 0, H - 32, 20, 15, '#f6f0e2', f, 'box'); if (w > 124) window_(g, L, (o.flip ? w * .82 : w * .42) - 6 | 0, H - 32, 14, 15, '#f6f0e2', f);
      g.fillStyle = K; for (const x of [4, w - 5]) g.fillRect(x, 44, 1, 40);
    });
    const oc = outline(c, K); return { c: oc, lit: mk(w + 2, H + 2, g => g.drawImage(L0, 1, 1)), x: w / 2 | 0, y: H, w: w - 8, h: 34, tall: 1 };
  }
  const tiles = (g, x, y, w, h, r, slope = .28) => { const cut = q => Math.max(0, Math.round((h * .8 - q) * slope)); for (let q = 0; q < h; q++) box(g, x + cut(q), y + q, w - cut(q) * 2, 1, r); for (let q = 2; q < h - 2; q += 5) for (let i = (q % 2) * 3 - 2; i < w; i += 6) { const e = cut(q); if (i > e && i < w - e - 5) { box(g, x + i, y + q, 5, 1, sh(r, .9)); box(g, x + i, y + q + 3, 5, 1, sh(r, -1)); box(g, x + i + 5, y + q, 1, 4, sh(r, -1.2)); } } box(g, x + cut(0), y, w - cut(0) * 2, 2, sh(r, 1.2)); box(g, x, y + h - 3, w, 3, sh(r, -1.6)); };
  const rail = (g, x, y, w, c = '#f6f0e2') => { box(g, x, y, w, 2, c); box(g, x, y + 9, w, 2, sh(c, -.8)); for (let i = 0; i < w; i += 4) box(g, x + i, y + 2, 2, 7, c); box(g, x, y + 11, w, 2, 'rgba(40,16,60,.3)'); };
  /** The bigger homes: two floors, and with size a tower, a balcony, wings and columns. t: 2 family house, 3 villa, 4 mansion */
  function manor(o) {
    const f = rng(o.seed || 1), t = o.t, w = o.w, wall = o.wall, r = o.roof, trim = '#f6f0e2', rf = t > 3 ? 44 : 36, H = rf + 66 + (t > 2 ? 10 : 0), L0 = mk(w, H), mid = w >> 1;
    const c = mk(w, H, g => {
      const L = L0.getContext('2d'), top = H - 66, win = (x, y, ww = 14, h = 16, e = 0) => window_(g, L, x | 0, y | 0, ww, h, trim, f, e);
      wallTex(g, 5, top - 4, w - 10, 70, wall, o.style || 'stucco', f); g.fillStyle = 'rgba(40,16,70,.2)'; g.fillRect(w - 10, top, 5, 66); g.fillRect(5, top, w - 10, 5); box(g, 5, top + 31, w - 10, 3, trim); box(g, 5, top + 34, w - 10, 1, sh(wall, -1.4));
      tiles(g, 0, top - rf, w, rf, r); box(g, w - 30, top - rf - 2, 10, 14, '#b88a70'); box(g, w - 31, top - rf, 12, 3, '#d8b098'); if (t > 3) { box(g, 20, top - rf - 2, 10, 14, '#b88a70'); box(g, 19, top - rf, 12, 3, '#d8b098'); }
      const n = t === 2 ? 3 : t === 3 ? 5 : 8; for (let i = 0; i < n; i++) { const x = 5 + (w - 10) * (i + .5) / n - 7; if (Math.abs(x + 7 - mid) > (t > 2 ? 24 : 8) || t === 2) win(x, top + 9); if (Math.abs(x + 7 - mid) > 18) win(x, H - 27, 14, 16, 'box'); }
      if (t > 2) { // the middle comes forward
        const m = t > 3 ? 74 : 56, x = mid - m / 2; wallTex(g, x, top - 6, m, 72, sh(wall, .5), o.style || 'stucco', f); box(g, x, top - 6, 1, 72, sh(wall, 1.4)); box(g, x + m - 3, top - 6, 3, 72, sh(wall, -.8));
        for (let i = 0; i < 22; i++) box(g, mid - (m / 2 + 4) * (i + 1) / 22, top - 28 + i, (m + 8) * (i + 1) / 22, 1, i > 19 ? trim : i % 5 === 4 ? sh(r, -1) : r); for (let i = 0; i < 22; i++) { box(g, mid - (m / 2 + 4) * (i + 1) / 22, top - 28 + i, 3, 1, trim); box(g, mid + (m / 2 + 4) * (i + 1) / 22 - 3, top - 28 + i, 3, 1, trim); }
        if (t > 3) { oval(g, mid - 1, top - 14, 5, 5, trim); oval(g, mid - 1, top - 14, 3, 3, '#ffd85a'); } for (const q of [-1, 0, 1]) { const X0 = mid - 6 + q * (m / 3.2); arch(g, L, X0 | 0, top + 2, 12, 24); }
        rail(g, x - 2, top + 20, m + 4); if (t > 3) for (let i = 0; i < 4; i++) { const X0 = x + 2 + i * (m - 10) / 3; box(g, X0, top + 34, 6, 32, trim); box(g, X0 + 4, top + 34, 2, 32, sh(trim, -.8)); box(g, X0 - 1, top + 33, 8, 3, sh(trim, .8)); box(g, X0 - 1, H - 3, 8, 3, sh(trim, -.4)); }
      } else rail(g, mid - 18, top + 24, 36);
      door(g, L, mid - 9, H - 32, o.door || '#7a4a30'); box(g, mid - 16, H - 2, 32, 2, '#d8cbb4'); for (const q of [-17, 15]) { box(g, mid + q, H - 27, 3, 5, '#ffd85a'); box(L, mid + q - 1, H - 28, 5, 7, '#fff2b0'); }
      g.fillStyle = K; for (const x of [4, w - 5]) g.fillRect(x, top, 1, 66);
    });
    return { c: outline(c, K), lit: mk(w + 2, H + 2, g => g.drawImage(L0, 1, 1)), x: w / 2 | 0, y: H, w: w - 8, h: 44, tall: 1, glow: t > 2 ? '#ffd890' : 0 };
  }
  /** What a property looks like (p is a line of the list in property.js). w: the room there is for it. */
  function estate(p, w) {
    const s = [...p.id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7), q = (a, i) => a[(s >>> i) % a.length], roof = q(['#c8583c', '#4f7a8a', '#b06a48', '#7a5a7a', '#3f7a6a'], 3), wall = q(['#f0dcb8', '#e8b8a0', '#b8d4c8', '#f0e4d0', '#e8cc88', '#c8c8e0'], 5), dr = q(['#3f7a8a', '#a8503c', '#d8a03c', '#4f7a4a'], 7); let t;
    if (p.tall) t = p.k === 'home' ? building({ w: Math.min(w, p.t > 3 ? 120 : 126), n: p.tall, wall: p.t > 3 ? '#7ab0c0' : '#b8604a', style: p.t > 3 ? 'glass' : 'brick', seed: s % 999, tank: p.t < 4, plain: 1, roof: p.t > 3 ? '#5f9a56' : '#8a7a86', door: '#c8a03c', trim: '#f6e8c8' }) : building({ w: 150, n: p.tall, wall: '#5f88a8', style: 'glass', seed: s % 999, shop: { k: 'office', name: p.name, c: p.c }, trim: '#f6e8c8' });
    else if (p.k === 'home') { if (p.t === 1) { t = house({ w: Math.min(w, 100), wall, roof, seed: s % 999, flip: s & 8, door: dr, style: s & 4 ? 'siding' : 'stucco' }); t.dx = (Math.min(w, 100) * (s & 8 ? .3 : .62) | 0) - (Math.min(w, 100) >> 1); } else t = manor({ t: p.t, w: p.t === 2 ? Math.min(w, 108) : p.t === 3 ? 156 : 212, wall: p.t > 3 ? '#f4ead8' : wall, roof, seed: s % 999, door: dr }); }
    else if (p.type === 'Warehouse') t = building({ w: 200, n: 1, wall: '#8aa0a8', style: 'metal', seed: s % 999, shop: { k: 'stash', name: 'Pier 9', c: p.c }, rd: 40 });
    else t = building({ w: Math.min(w, 128), n: p.t, wall: q(['#c87a5a', '#e0c8a0', '#a85a48', '#8fb0a8'], 4), style: q(['brick', 'deco', 'stucco'], 6), seed: s % 999, shop: { k: 'shop', name: p.name, c: p.c } });
    return t;
  }
  const lm = (w, h, fn, bw, bh, more) => { const L = mk(w, h), c = mk(w, h, g => fn(g, L.getContext('2d'), rng(w))); return { c: outline(c, K), lit: mk(w + 2, h + 2, g => g.drawImage(L, 1, 1)), x: w / 2 | 0, y: h, w: bw, h: bh, tall: 1, ...more }; };
  const arch = (g, L, x, y, w, h, c = '#2c4860') => { oval(g, x + w / 2 - .5, y + w / 2, w / 2 - .5, w / 2, c); box(g, x, y + w / 2, w, h - w / 2, c); if (L) { oval(L, x + w / 2 - .5, y + w / 2, w / 2 - .5, w / 2, '#ffdf90'); box(L, x, y + w / 2, w, h - w / 2, '#ffdf90'); } };
  const LAND = {
    theatre: () => lm(176, 190, (g, L, f) => {
      const c = '#c8453c'; wallTex(g, 0, 30, 176, 160, '#d8a878', 'stucco', f); for (const x of [0, 40, 128, 168]) { box(g, x, 30, 8, 160, '#e8c89a'); box(g, x + 6, 30, 2, 160, '#b08058'); }
      for (let i = 0; i < 30; i++) box(g, 88 - 14 - i * 1.300, 34 - 30 + i, 28 + i * 2.600, 1, i % 5 === 0 ? '#2f7a6a' : '#4fa890'); box(g, 84, 0, 8, 6, '#ffd85a'); box(g, 0, 30, 176, 6, '#4fa890'); box(g, 0, 36, 176, 2, '#2f6a5a');
      for (let i = 0; i < 5; i++) arch(g, L, 50 + i * 16, 48, 11, 34, '#3a4a70'); for (const x of [12, 146]) { arch(g, L, x, 60, 18, 40, '#8a2f38'); box(g, x + 4, 72, 10, 20, '#ffd85a'); }
      box(g, 76, 40, 24, 60, c); for (let i = 0; i < 6; i++) label(g, 'PALACE'[i], 88, 44 + i * 9, '#fff2b0', 1); box(L, 76, 40, 24, 60, '#f0604c'); for (let i = 0; i < 6; i++) label(L, 'PALACE'[i], 88, 44 + i * 9, '#fff8d0', 1);
      for (const q of [g, L]) { box(q, 30, 108, 116, 30, '#2a2438'); box(q, 34, 112, 108, 20, '#fff6d8'); label(q, 'TONIGHT', 88, 114, '#d62828', 1); label(q, 'THE SEQUEL', 88, 122, '#2a2438', 1); for (let x = 31; x < 145; x += 5) { box(q, x, 109, 2, 2, (x / 5 | 0) % 2 ? '#ffd85a' : '#ff9a5a'); box(q, x, 134, 2, 2, (x / 5 | 0) % 2 ? '#ff9a5a' : '#ffd85a'); } }
      box(g, 50, 144, 76, 46, '#4a2a3a'); for (let i = 0; i < 4; i++) { box(g, 53 + i * 18, 150, 16, 40, '#8a2f38'); box(g, 56 + i * 18, 153, 10, 22, '#f0c878'); box(L, 56 + i * 18, 153, 10, 22, '#ffe6a0'); } for (const x of [12, 150]) { box(g, x, 146, 16, 28, '#2a2438'); box(g, x + 2, 148, 12, 24, x > 90 ? '#3fa3a0' : '#f0806a'); box(g, x + 4, 154, 8, 8, '#ffd85a'); }
    }, 176, 60, { glow: '#ff9a5a' }),
    cityhall: () => lm(168, 236, (g, L, f) => {
      const c = '#f0e2c8', d = sh(c, -.9); wallTex(g, 0, 150, 168, 86, c, 'stucco', f); box(g, 0, 150, 168, 5, sh(c, .8)); box(g, 0, 155, 168, 2, d); for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) if (i < 4 || i > 8) { box(g, 6 + i * 12.300, 163 + r * 24, 7, 16, '#3f6480'); box(g, 6 + i * 12.300, 163 + r * 24, 7, 2, '#2c4860'); if (f() < .5) box(L, 6 + i * 12.300, 163 + r * 24, 7, 16, '#ffdf90'); }
      box(g, 52, 48, 64, 104, c); box(g, 102, 48, 14, 104, d); for (let i = 0; i < 6; i++) { box(g, 57 + i * 9.500, 56, 4, 92, '#4a708c'); for (let y = 60; y < 146; y += 9) { box(g, 57 + i * 9.500, y, 4, 2, d); if (f() < .5) box(L, 57 + i * 9.500, y + 2, 4, 6, '#ffdf90'); } } box(g, 48, 44, 72, 6, sh(c, .8)); box(g, 58, 26, 52, 18, c); box(g, 98, 26, 12, 18, d); for (let i = 0; i < 5; i++) box(g, 63 + i * 9, 29, 4, 15, '#4a708c'); for (let i = 0; i < 20; i++) box(g, 84 - 25 + i * 1.200, 26 - i, 50 - i * 2.400, 1, i % 4 ? '#d8c8a8' : '#b8a488'); box(g, 82, 0, 4, 8, '#ffd85a'); box(L, 58, 26, 52, 18, 'rgba(255,190,90,.6)');
      for (let i = 0; i < 7; i++) { box(g, 56 + i * 9, 190, 4, 38, sh(c, .9)); box(g, 59 + i * 9, 190, 1, 38, d); } box(g, 50, 184, 68, 7, sh(c, .5)); label(g, 'CITY OFFICE', 84, 166, '#8a6a4a'); box(g, 74, 200, 20, 30, '#7a4a30'); box(g, 83, 200, 2, 30, '#4a2a20'); box(L, 74, 200, 20, 30, '#ffcf80'); for (let i = 0; i < 3; i++) box(g, 48 - i * 3, 228 + i * 3, 72 + i * 6, 3, i % 2 ? '#d8c8a8' : '#e8dcc0');
    }, 168, 66, { glow: '#ffd890' }),
    observatory: () => lm(220, 128, (g, L, f) => {
      const c = '#f2e8d6', d = sh(c, -.9), gr = '#6fa898'; const dome = (x, y, r) => { for (let i = 0; i < r; i++) { const w = Math.sqrt(r * r - (r - i) * (r - i)); box(g, x - w, y + i, w * 2, 1, gr); box(g, x + w * .35, y + i, w * .65, 1, sh(gr, -1.1)); box(g, x - w * .7, y + i, w * .25, 1, sh(gr, 1.1)); } box(g, x - r - 2, y + r, r * 2 + 4, 4, c); };
      wallTex(g, 10, 74, 200, 54, c, 'stucco', f); box(g, 10, 70, 200, 6, sh(c, .7)); box(g, 10, 76, 200, 2, d); dome(28, 50, 18); dome(192, 50, 18); box(g, 70, 44, 80, 84, c); box(g, 136, 44, 14, 84, d); box(g, 66, 40, 88, 6, sh(c, .7)); dome(110, 4, 36); box(g, 106, 0, 8, 38, '#3a3448'); box(g, 108, 0, 4, 38, '#5a5470');
      for (let i = 0; i < 3; i++) arch(g, L, 80 + i * 21, 78, 14, 44); for (let i = 0; i < 4; i++) { box(g, 16 + i * 13, 88, 6, 24, '#3f6480'); box(g, 156 + i * 13, 88, 6, 24, '#3f6480'); box(L, 16 + i * 13, 88, 6, 24, '#ffdf90'); box(L, 156 + i * 13, 88, 6, 24, '#ffdf90'); } label(g, 'OBSERVATORY', 110, 56, '#8a6a4a', 1); box(g, 60, 122, 100, 3, '#d8c8a8'); box(g, 56, 125, 108, 3, '#c8b898');
    }, 216, 52, { glow: '#ffd890' }),
    college: () => lm(224, 176, (g, L, f) => {
      const b = '#c87a52', c = '#f0dcb8'; for (const x of [40, 146]) { wallTex(g, x, 26, 38, 150, b, 'brick', f); box(g, x + 30, 26, 8, 150, 'rgba(40,16,70,.22)'); box(g, x - 2, 22, 42, 6, c); for (let i = 0; i < 22; i++) box(g, x + 19 - (20 - i * .1) * (i / 22), i, (20 - i * .1) * (i / 22) * 2, 1, i % 4 ? '#a8503c' : '#8a3a30'); for (let r = 0; r < 3; r++) for (const q of [8, 21]) arch(g, L, x + q, 36 + r * 28, 9, 19); box(g, x, 118, 38, 4, c); }
      wallTex(g, 0, 96, 224, 80, b, 'brick', f); box(g, 0, 84, 224, 14, '#b85a40'); for (let x = 0; x < 224; x += 5) box(g, x, 84, 1, 14, '#8a3a30'); box(g, 0, 96, 224, 4, c); for (let i = 0; i < 4; i++) { arch(g, L, 8 + i * 17, 112, 11, 26); arch(g, L, 153 + i * 17, 112, 11, 26); }
      box(g, 78, 62, 68, 114, '#d08a60'); for (let i = 0; i < 24; i++) box(g, 112 - i * 1.600, 40 + i, i * 3.200, 1, i % 5 ? '#d08a60' : '#b06a48'); for (let i = 0; i < 24; i++) { box(g, 112 - i * 1.600 - 2, 40 + i, 3, 1, c); box(g, 112 + i * 1.600, 40 + i, 3, 1, c); } oval(g, 111.500, 78, 11, 11, c); oval(g, 111.500, 78, 9, 9, '#4a708c'); oval(L, 111.500, 78, 9, 9, '#ffb870'); for (let i = 0; i < 9; i++) { box(g, 111, 70 + i * 2, 1, 1, c); box(g, 103 + i * 2, 78, 1, 1, c); } box(g, 76, 96, 72, 4, c); for (let i = 0; i < 3; i++) { oval(g, 92 + i * 20, 138, 9, 9, c); box(g, 83 + i * 20, 138, 19, 38, c); arch(g, L, 86 + i * 20, 134, 13, 42, '#4a2a30'); } label(g, 'COLLEGE', 112, 104, '#8a3a30', 2);
    }, 224, 56, { glow: '#ffd890' }),
    ferris: () => { const spokes = 10, R = 62, cab = ['#e04a3c', '#f0b040', '#3fa3a0', '#7a5bb0', '#4f9a6a'], frames = [], lits = []; for (let k = 0; k < 6; k++) { const L = mk(152, 160), LG = L.getContext('2d'), c = mk(152, 160, g => { for (const s of [-1, 1]) { line(g, 75, 72, 75 + s * 34, 156, '#4a4458', 4); line(g, 74, 72, 74 + s * 34, 156, '#6a6480', 2); } for (let i = 0; i < 80; i++) { const a = i / 80 * 6.283; for (const r of [R, R - 7]) box(g, 75 + Math.cos(a) * r - 1, 72 + Math.sin(a) * r - 1, 2, 2, '#f4efe6'); } for (let i = 0; i < 120; i++) { const a = i / 120 * 6.283; box(g, 75 + Math.cos(a) * R - 1, 72 + Math.sin(a) * R, 2, 1, '#d8d0c8'); box(LG, 75 + Math.cos(a) * R - 1, 72 + Math.sin(a) * R - 1, 2, 2, ['#ff6a8a', '#ffe06a', '#6ae0ff'][((i / 6 | 0) + k) % 3]); } for (let i = 0; i < spokes; i++) { const a = (i + k / 6) / spokes * 6.283; line(g, 75, 72, 75 + Math.cos(a) * R, 72 + Math.sin(a) * R, '#e8e0d4', 1); line(LG, 75, 72, 75 + Math.cos(a) * R, 72 + Math.sin(a) * R, i % 2 ? '#ff9ab0' : '#9ae0ff', 1); } for (let i = 0; i < spokes; i++) { const a = (i + k / 6) / spokes * 6.283, x = 75 + Math.cos(a) * R | 0, y = 72 + Math.sin(a) * R | 0, q = cab[i % 5]; box(g, x - 5, y, 11, 3, sh(q, 1)); box(g, x - 4, y + 3, 9, 3, '#8fc0d0'); box(g, x - 5, y + 6, 11, 5, q); box(g, x + 3, y + 6, 3, 5, sh(q, -1.2)); } oval(g, 75, 72, 6, 6, '#ffd85a'); oval(g, 75, 72, 3, 3, '#e04a3c'); }); frames.push(outline(c, K)); lits.push(mk(154, 162, g => g.drawImage(L, 1, 1))); } return { c: frames[0], lit: lits[0], frames, lits, x: 76, y: 158, w: 80, h: 12, tall: 1, glow: '#ff9ab0' }; },
    ship: () => lm(300, 116, (g, L) => { for (let i = 0; i < 40; i++) box(g, 4 + i * .8, 74 + i, 292 - i * 1.200, 1, i > 28 ? '#b83a30' : i > 26 ? '#f4efe6' : '#2a2c44'); box(g, 4, 72, 292, 3, '#f4efe6'); box(g, 40, 52, 214, 20, '#f4efe6'); box(g, 60, 38, 170, 14, '#f4efe6'); box(g, 200, 52, 54, 20, '#d8cfc4'); for (let x = 46; x < 250; x += 9) { box(g, x, 58, 4, 4, '#3f6480'); box(L, x, 58, 4, 4, '#ffdf90'); } for (let x = 66; x < 226; x += 8) { box(g, x, 42, 5, 4, '#3f6480'); if (x % 3) box(L, x, 42, 5, 4, '#ffdf90'); } for (let x = 20; x < 284; x += 10) { box(g, x, 84, 3, 3, '#8fa0b8'); box(L, x, 84, 3, 3, '#ffd070'); } for (const x of [86, 134, 182]) { box(g, x, 10, 20, 28, '#e0583c'); box(g, x + 14, 10, 6, 28, '#a83a30'); box(g, x, 10, 20, 7, '#2a2438'); } box(g, 30, 14, 2, 58, '#8a6a4a'); box(g, 262, 14, 2, 58, '#8a6a4a'); }, 296, 40),
    crane: () => lm(150, 190, (g, L) => { const c = '#f08a3c', d = sh(c, -1.3); for (const x of [30, 96]) { box(g, x, 60, 8, 130, c); box(g, x + 6, 60, 2, 130, d); box(g, x - 3, 184, 14, 6, K); } for (let y = 70; y < 170; y += 34) { line(g, 38, y, 96, y + 34, d, 2); line(g, 96, y, 38, y + 34, c, 2); box(g, 34, y, 66, 3, c); } box(g, 0, 50, 150, 10, c); box(g, 0, 58, 150, 2, d); for (let x = 4; x < 148; x += 8) line(g, x, 51, x + 6, 57, d); line(g, 66, 10, 4, 50, d, 2); line(g, 66, 10, 146, 50, d, 2); box(g, 62, 6, 8, 46, c); box(g, 64, 0, 4, 6, '#e04a3c'); box(L, 64, 0, 4, 6, '#ff5a4a'); box(g, 14, 60, 1, 40, K); box(g, 26, 60, 1, 40, K); box(g, 8, 98, 26, 12, '#3f7fb0'); box(g, 8, 98, 26, 2, '#8fc0e0'); }, 96, 14),
    hill: () => lm(620, 118, (g, L, f) => { const c = '#8a9a5a'; for (let x = 0; x < 620; x++) { const e = Math.min(1, x / 90, (619 - x) / 90), h = Math.round((34 + Math.sin(x / 90) * 14 + Math.sin(x / 37 + 1) * 6 + Math.max(0, 40 - Math.pow((x - 310) / 46, 2) * 1.200)) * e - 30 * (1 - e)); box(g, x, 118 - h - 30, 1, h + 30, c); box(g, x, 118 - h - 30, 1, 3, sh(c, 1)); for (let i = 0; i < 9; i++) { const y = 118 - f.int(0, h + 26); dot(g, x, y, f() < .5 ? sh(c, -.8) : sh(c, .7)); } } for (let i = 0; i < 70; i++) { const x = f.int(8, 600), y = f.int(64, 112); oval(g, x, y, f.int(4, 8), 4, sh('#5f8a46', -.8)); oval(g, x - 1, y - 1, f.int(3, 6), 3, '#5f8a46'); } [...'HOLLYWOOD'].forEach((q, i) => { const x = 204 + i * 24, y = 38 + Math.round(Math.sin(i * 1.7) * 2) + Math.abs(i - 4) * 2; box(g, x + 4, y + 20, 2, 9, '#8a7a6a'); box(g, x + 13, y + 20, 2, 9, '#8a7a6a'); text(g, q, x + 2, y + 2, '#a89a90', 4); text(g, q, x, y, '#fffaf0', 4); text(L, q, x, y, '#fffaf0', 4); }); }, 620, 60),
    stand: () => lm(104, 88, (g, L) => { // the burger stand
      const c = '#e04a3c'; box(g, 4, 36, 96, 51, '#fff2d8'); box(g, 4, 62, 96, 25, c); for (let x = 4; x < 100; x += 8) for (let y = 74; y < 87; y += 4) if ((x / 8 + y / 4 | 0) % 2) box(g, x, y, 8, 4, '#f4efe6'); box(g, 10, 44, 84, 18, '#4a2a3a'); box(L, 10, 44, 84, 18, '#ffdf90'); box(g, 6, 61, 92, 3, '#d8d0c8'); awning(g, 0, 32, 104, c); for (const q of [g, L]) { oval(q, 52, 16, 26, 12, '#e8a850'); box(q, 26, 16, 53, 4, '#6aa84a'); box(q, 28, 19, 49, 5, '#7a4028'); box(q, 27, 23, 51, 2, '#ffd85a'); box(q, 28, 25, 49, 7, '#d8963c'); for (const [x, y] of [[40, 8], [50, 6], [60, 9], [46, 11], [66, 12]]) box(q, x, y, 2, 2, '#fff2c8'); } g.drawImage(root.People.walker({ skin: '#e3b088', hair: '#5b3420', top: '#f4efe6', style: 'paper', apron: '#e04a3c' }).down[0], 0, 0, 20, 18, 42, 44, 20, 18); label(g, 'BURGERS', 52, 66, '#fff2b0', 1); }, 100, 34, { glow: '#ffb070' }),
    trailhead: () => T.O(90, 66, g => { const c = '#9a6a42'; for (const x of [4, 78]) { box(g, x, 6, 8, 59, c); box(g, x + 6, 6, 2, 59, sh(c, -1.4)); box(g, x - 3, 56, 14, 9, '#a8a0a0'); } box(g, 0, 8, 90, 18, sh(c, .3)); box(g, 0, 8, 90, 2, sh(c, 1.4)); box(g, 0, 23, 90, 3, sh(c, -1.4)); label(g, 'HIKING TRAIL', 45, 14, '#fff2d0'); }, 0, 0)
  };
  root.Buildings = { building, house, estate, LAND, GH, FH };
})(window);
