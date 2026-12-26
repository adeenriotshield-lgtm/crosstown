/* The eight neighborhoods: what the ground is, what stands where, and where people and cars can go. Tiles are 16 pixels. */
(function (root) {
  'use strict';
  const { mk, rng, rgb, sh, mix, box, dot, oval, line, h2, noise, label } = root.Paint, T = root.Things, B = root.Buildings, ES = root.Estate;
  const TS = 16, W = 92, GRASS = 0, WALK = 1, ROAD = 2, SAND = 3, DIRT = 4, PLAZA = 5, WOOD = 6, WATER = 7, YARD = 8, COURT = 9;
  const V = [18, 70], RW = 4, MAIN = 24, MH = 5, BACK = 46; // road positions in tiles
  const ROW = 336; // where the shop fronts stand

  const LOOK = [
    { grass: '#8aa84a', walk: '#d8c8b0', walls: ['#e8c08a', '#d8886a', '#a8c8b0', '#e8d4a0', '#c8705a'], styles: ['stucco', 'stucco', 'brick'], trees: ['palm', 'jacaranda', 'tree'], floors: [0, 1] },
    { grass: '#86a848', walk: '#c8b8b8', walls: ['#d8a878', '#b8705a', '#e0b8a0', '#a890b8', '#e8cfa0'], styles: ['stucco', 'deco', 'brick'], trees: ['palm', 'palm', 'jacaranda'], floors: [1, 2], stars: 1 },
    { grass: '#74a848', walk: '#d0c4a8', walls: ['#c8a878', '#a8b890', '#d8c8a0'], styles: ['siding', 'stucco'], trees: ['tree', 'tree', 'pine'], floors: [0, 1] },
    { grass: '#7aa04a', walk: '#c4bcc0', walls: ['#a8604a', '#8fa8b8', '#d8c8a8', '#7a8fa8', '#b8907a'], styles: ['glass', 'brick', 'deco', 'glass'], trees: ['tree', 'jacaranda'], floors: [3, 5] },
    { grass: '#8cb050', walk: '#e0d0b0', walls: ['#a8d0d0', '#f0c8a0', '#f0e0c0', '#e8a898', '#b8d0a8'], styles: ['stucco', 'siding', 'deco'], trees: ['palm'], floors: [1, 2] },
    { grass: '#8cac50', walk: '#dcc8b0', walls: ['#e8a090', '#8fc0c0', '#e8c870', '#b8a0d0', '#e8d8b8'], styles: ['stucco', 'brick', 'siding'], trees: ['palm', 'palm', 'tree'], floors: [0, 1] },
    { grass: '#70a84c', walk: '#d0c0b0', walls: ['#b8684e', '#c87a5a', '#e0c8a0', '#a85a48'], styles: ['brick', 'brick', 'deco'], trees: ['tree', 'tree', 'jacaranda'], floors: [1, 2] },
    { grass: '#889a50', walk: '#b8b4b0', walls: ['#8a98a0', '#a86a50', '#b8a88a', '#6a8a90'], styles: ['metal', 'brick', 'metal'], trees: ['tree', 'palm'], floors: [0, 1] }
  ];
  // left of the Metro and right of it, nearest first: [kind, name, width, colour]
  const SHOPS = [
    { l: [['shark', 'Quick loans', 150, '#3f7fb0'], ['stash', 'U-Store', 150, '#e8a03c']], r: [['dealer', 'Smoke shop', 150, '#4f8a6a'], ['bank', 'Bank', 150, '#7a5bb0']] },
    { l: [['bags', 'Luggage', 150, '#c8702c'], ['', 'Records', 150, '#3f3a58']], r: [['dealer', 'Smoke shop', 150, '#4f8a6a'], ['pub', 'The pub', 150, '#8a2f38']] },
    { l: [['shop', 'Garden center', 150, '#5a8a3e']], r: [['dealer', 'Smoke shop', 150, '#4f8a6a'], ['kitchen', 'Soup kitchen', 150, '#d8783c']] },
    { l: [['shop', 'Corner store', 128, '#d8584a'], ['cityhall']], r: [['dealer', 'Smoke shop', 150, '#4f8a6a'], ['doctor', 'Doctor', 150, '#3fa3a0']] },
    { l: [['casino', 'Casino', 150, '#c83a78'], ['', 'Surf shop', 150, '#3fa3a0']], r: [['dealer', 'Smoke shop', 150, '#4f8a6a'], ['', 'Ice cream', 150, '#e88ab0']] },
    { l: [['gym', 'Muscle gym', 150, '#e8a03c'], ['', 'Boards', 150, '#7a5bb0']], r: [['dealer', 'Smoke shop', 150, '#4f8a6a'], ['guns', 'Gun shop', 150, '#5a6470']] },
    { l: [['shop', 'Pharmacy', 150, '#3f9a6a'], ['', 'Books', 150, '#8a5c34']], r: [['dealer', 'Smoke shop', 150, '#4f8a6a'], ['doctor', 'Doctor', 150, '#3fa3a0']] },
    { l: [['lab', 'Import export', 150, '#5a6a7a'], ['alley'], ['', 'Fish', 104, '#3f7fb0']], r: [['dealer', 'Smoke shop', 150, '#4f8a6a'], ['homes', 'Apartments', 150, '#b0603a']] }
  ];
  const COAST = { 4: 'beach', 5: 'beach', 7: 'port' };

  /* ---------- the ground ---------- */
  function ground(kind, H, look, f) {
    const PW = W * TS, PH = H * TS, c = mk(PW, PH), g = c.getContext('2d'), im = g.createImageData(PW, PH), D = new Uint32Array(im.data.buffer);
    const u = h => { const [r, a, b] = rgb(h); return (255 << 24) | (b << 16) | (a << 8) | r; }, ramp = (h, ...s) => s.map(x => u(sh(h, x)));
    const G = ramp(look.grass, -.75, -.35, 0, .45, 1), S = ramp('#ecd098', -.5, -.2, 0, .5, 1), E = ramp('#c09a68', -.7, -.3, 0, .4, .8), A = ramp('#6a6478', -.5, -.2, 0, .2, .5), Y = ramp('#a8a4a4', -.5, -.2, 0, .3, .7), WK = look.walk;
    const WS = ramp(WK, -.9, -.35, -.12, 0, .3, .9), PL = ramp(mix(WK, '#e8b088', .4), -1, -.4, -.1, .25, .8), WD = ramp('#b8875a', -1.5, -.5, 0, .4, .9), CT = ramp('#5f9a78', -.4, -.1, 0, .2), CURB = u(sh(WK, 1.2)), CD = u(sh(WK, -2.2)), GUT = u('#4a4460'), WT = u('#3f9ab0');
    const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : kind[y * W + x], soft = k => k === GRASS || k === SAND || k === DIRT;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const tx = x >> 4, ty = y >> 4, ix = x & 15, iy = y & 15, r = h2(x, y, 1); let k = kind[ty * W + tx], v;
      if (soft(k) && (ix < 5 || ix > 10 || iy < 5 || iy > 10)) { const q = at((x + (noise(x / 5, y / 5, 3) - .5) * 13) >> 4, (y + (noise(x / 5, y / 5, 4) - .5) * 13) >> 4); if (q >= 0 && soft(q)) k = q; }
      if (k === GRASS) { const n = noise(x / 26, y / 26, 7) * .7 + noise(x / 9, y / 9, 8) * .3, b = h2(x, y >> 1, 5); let i = n < .36 ? 1 : n < .64 ? 2 : 3; if (b < .09) i--; else if (b > .93) i++; if (h2(x >> 1, y >> 2, 9) < .05 && (x + y) % 2) i = Math.max(0, i - 1); v = G[Math.max(0, Math.min(4, i))]; }
      else if (k === SAND) { const n = noise(x / 22, y / 13, 12), w = Math.sin(y * .7 + noise(x / 16, y / 16, 13) * 7); v = S[r < .03 ? 0 : r > .975 ? 4 : w > .93 ? 1 : n > .6 ? 3 : 2]; }
      else if (k === DIRT) { const n = noise(x / 12, y / 12, 14); v = E[r < .05 ? 0 : r > .96 ? 4 : n < .4 ? 1 : n > .68 ? 3 : 2]; }
      else if (k === ROAD) { const n = noise(x / 30, y / 30, 15); v = A[r < .05 ? 0 : r > .965 ? 4 : n < .38 ? 1 : n > .7 ? 3 : 2]; if (iy < 4 && at(tx, ty - 1) !== ROAD && at(tx, ty - 1) >= 0) v = iy < 2 ? CD : GUT; else if (iy > 14 && at(tx, ty + 1) !== ROAD && at(tx, ty + 1) >= 0) v = GUT; else if (ix < 2 && at(tx - 1, ty) !== ROAD && at(tx - 1, ty) >= 0) v = GUT; else if (ix > 14 && at(tx + 1, ty) !== ROAD && at(tx + 1, ty) >= 0) v = GUT; }
      else if (k === WALK) { const t = h2(tx, ty, 21); v = ix === 15 || iy === 15 ? WS[0] : ix === 0 || iy === 0 ? WS[4] : r < .03 ? WS[1] : t < .18 ? WS[2] : t > .86 ? WS[4] : WS[3]; const e = 2; if ((iy >= 16 - e && at(tx, ty + 1) === ROAD) || (iy < e && at(tx, ty - 1) === ROAD) || (ix < e && at(tx - 1, ty) === ROAD) || (ix >= 16 - e && at(tx + 1, ty) === ROAD)) v = CURB; }
      else if (k === PLAZA) { const a = x & 7, b = y & 7, t = h2(x >> 3, y >> 3, 22); v = a === 7 || b === 7 ? PL[0] : a === 0 || b === 0 ? PL[3] : ((x >> 3) + (y >> 3)) % 2 ? (t < .3 ? PL[1] : PL[2]) : t > .7 ? PL[4] : PL[3]; }
      else if (k === WOOD) { const p = y >> 3, b = y & 7, o = h2(p, x + p * 37 >> 6, 23); v = b === 7 ? WD[0] : (x + p * 37) % 64 === 0 ? WD[1] : b === 0 ? WD[4] : r < .08 ? WD[1] : o < .4 ? WD[2] : o > .8 ? WD[3] : WD[2]; }
      else if (k === YARD) { const n = noise(x / 24, y / 24, 24); v = (x % 64 === 0 || y % 64 === 0) ? Y[0] : r < .04 ? Y[1] : n < .4 ? Y[1] : n > .7 ? Y[3] : Y[2]; }
      else if (k === COURT) v = CT[r < .05 ? 0 : r > .95 ? 3 : 2];
      else v = WT;
      D[y * PW + x] = v;
    }
    g.putImageData(im, 0, 0);
    // grass leaning over hard edges, and a shadow under it
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) { const k = at(tx, ty), X = tx * 16, Yy = ty * 16; if (k !== GRASS) continue; const c1 = sh(look.grass, -1), c2 = sh(look.grass, .2); if (![GRASS, SAND, DIRT, -1].includes(at(tx, ty + 1))) for (let i = 0; i < 16; i++) { const l = 1 + (h2(X + i, Yy, 31) * 4 | 0); box(g, X + i, Yy + 16, 1, l, c2); dot(g, X + i, Yy + 16 + l, c1); } if (![GRASS, SAND, DIRT, -1].includes(at(tx, ty - 1))) for (let i = 0; i < 16; i++) { const l = h2(X + i, Yy, 32) * 3 | 0; box(g, X + i, Yy - l, 1, l, c2); } if (h2(tx, ty, 33) < .3) { const x = X + 3 + (h2(tx, ty, 34) * 9 | 0), y = Yy + 5 + (h2(tx, ty, 35) * 8 | 0); for (const q of [-2, 0, 2]) { box(g, x + q, y - (q ? 2 : 3), 1, q ? 3 : 4, sh(look.grass, -1.2)); dot(g, x + q + (q < 0 ? -1 : q > 0 ? 1 : 0), y - (q ? 3 : 4), sh(look.grass, 1)); } } else if (h2(tx, ty, 36) < .05) { const x = X + 6, y = Yy + 7, q = ['#f4efe6', '#ffd85a', '#f0a0b8'][h2(tx, ty, 37) * 3 | 0]; box(g, x - 1, y, 3, 1, q); box(g, x, y - 1, 1, 3, q); dot(g, x, y, '#f0a03c'); } }
    // cracks and gum on the pavement
    for (let i = 0; i < 90; i++) { const x = f.int(0, PW - 20), y = f.int(0, PH - 20), k = at(x >> 4, y >> 4); if (k === WALK || k === YARD || k === ROAD) { let a = x, b = y; for (let n = f.int(4, 11); n--;) { if (at(a >> 4, b >> 4) !== k) break; dot(g, a, b, k === ROAD ? '#4f4860' : sh(WK, -1.2)); a += f.int(-1, 2); b += f.int(0, 1); } } }
    return c;
  }
  function marks(g, H, coast) {
    const w = '#e8e4dc', y = '#e8b84a', bottom = coast ? BACK + RW : H, RV = [[0, MAIN], [MAIN + MH, BACK]]; if (!coast) RV.push([BACK + RW, H]);
    const HX = [[0, V[0]], [V[0] + RW, V[1]], [V[1] + RW, W]];
    for (const [a, b] of HX) for (const m of [MAIN * 16 + 32, (BACK + 2) * 16]) for (let x = a * 16 + (a ? 24 : 0); x < b * 16 - (b < W ? 26 : 0); x += 1) { box(g, x, m - 2, 1, 1, y); box(g, x, m + 1, 1, 1, y); }
    for (const [a, b] of HX) for (let x = a * 16 + 40; x < b * 16 - 40; x += 58) box(g, x, (MAIN + MH) * 16 - 16, 1, 14, 'rgba(232,228,220,.65)');
    for (const v of V) for (const [a, b] of RV) for (let q = a * 16 + (a ? 24 : 0); q < b * 16 - (b < H ? 26 : 0); q++) { box(g, (v + 2) * 16 - 2, q, 1, 1, y); box(g, (v + 2) * 16 + 1, q, 1, 1, y); }
    const zebra = (x, yy, ww, hh, side) => { for (let i = 3; i < (side ? hh : ww) - 3; i += 9) { if (side) box(g, x, yy + i, ww, 5, w); else box(g, x + i, yy, 5, hh, w); } for (let i = 0; i < 40; i++) dot(g, x + (h2(x, i, 41) * ww | 0), yy + (h2(yy, i, 42) * hh | 0), '#a8a2b0'); };
    for (const v of V) for (const [r, h] of [[MAIN, MH], [BACK, RW]]) { zebra(v * 16 + 2, r * 16 - 20, 60, 16); if (r * 16 + h * 16 < bottom * 16 - 8) zebra(v * 16 + 2, (r + h) * 16 + 4, 60, 16); zebra(v * 16 - 20, r * 16 + 2, 16, h * 16 - 4, 1); zebra((v + RW) * 16 + 4, r * 16 + 2, 16, h * 16 - 4, 1); }
    for (const [x, yy] of [[500, 416], [1000, 408], [300, 600], [1150, 640], [620, 770], [930, 760]]) { oval(g, x, yy, 7, 5, '#4a4460'); oval(g, x, yy - 1, 6, 4, '#7a7488'); for (let i = -4; i < 5; i += 2) box(g, x + i, yy - 3, 1, 5, '#5a5470'); }
  }
  function water(kind, H, y0, port) { // six pictures of the sea, with foam where it meets the sand
    const h = H * TS - y0, wet = (x, y) => kind[(y >> 4) * W + (x >> 4)] === WATER;
    return [0, 1, 2, 3, 4, 5].map(k => mk(W * TS, h, g => {
      const a = k / 6 * 6.283;
      for (let y = 0; y < h; y += 1) { const d = Math.min(1, y / 130); g.fillStyle = mix('#58bcc8', '#2f78a0', Math.floor(d * 7) / 7); g.fillRect(0, y, W * TS, 1); }
      for (let i = 0; i < W * h / 14; i++) { const x = h2(i, 1, 51) * W * 16 | 0, y = 14 + h2(i, 2, 52) * (h - 16) | 0, s = Math.sin(a + h2(i, 3, 53) * 6.283); if (s > .1) { const l = 3 + (s * 7 | 0); box(g, x + (s * 3 | 0), y, l, 1, y < 60 ? '#a8e4e4' : '#6ab4cc'); if (s > .8) box(g, x + 2, y - 1, l - 4, 1, '#e0f8f4'); } else if (s < -.6) box(g, x, y, 6, 1, y < 60 ? '#44a4b4' : '#28688e'); }
      for (let x = 0; x < W * TS; x++) { const e = 5 + Math.sin(a) * 3 + Math.sin(x / 23) * 2.500 + Math.sin(x / 9 + a) * 1.200 | 0; if (port) { box(g, x, 0, 1, 4, '#d0c8c0'); box(g, x, 4, 1, 12, x % 24 ? '#6a6474' : '#4a4460'); box(g, x, 16, 1, 2, '#2a5a78'); if (h2(x >> 2, k, 55) < .6) box(g, x, 18, 1, 1, '#c8ecec'); continue; } box(g, x, 0, 1, e, '#d8bc84'); box(g, x, e, 1, 2, '#f8fcf4'); box(g, x, e + 2, 1, 1, '#b8ecec'); const e2 = e + 11 + (Math.sin(a + 2 + x / 31) * 3 | 0); if (h2(x >> 2, k, 54) < .7) box(g, x, e2, 1, 1, '#d8f4f0'); }
      for (let ty = y0 >> 4; ty < H; ty++) for (let tx = 0; tx < W; tx++) if (kind[ty * W + tx] !== WATER) g.clearRect(tx * 16, ty * 16 - y0, 16, 16);
    }));
  }

  /* ---------- building a neighborhood ---------- */
  const kept = new Map();
  function build(at) {
    if (kept.has(at)) return kept.get(at);
    const coast = COAST[at], H = coast ? 78 : 64, kind = new Uint8Array(W * H), look = LOOK[at], f = rng(100 + at * 17), objs = [], spots = [], flat = [], lights = [], parked = [], hangs = [], mine = ES.LIST.filter(p => p.at === at), dyn = [];
    const fill = (x, y, w, h, k) => { for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) kind[j * W + i] = k; };
    const C4 = 4, SW = W * 4, solid = new Uint8Array(SW * H * 4);
    const block = (x, y, w, h) => { for (let j = Math.floor(y / 4); j < Math.ceil((y + h) / 4); j++) for (let i = Math.floor(x / 4); i < Math.ceil((x + w) / 4); i++) if (i >= 0 && j >= 0 && i < SW && j < H * 4) solid[j * SW + i] = 1; };
    const put = (t, x, y, more) => { const o = Object.assign({ t, x: Math.round(x), y: Math.round(y) }, more); objs.push(o); if (t.w && t.h && !(more && more.ghost)) block(o.x - t.w / 2, o.y - t.h, t.w, t.h); if (t.light) lights.push([o.x + t.light[0], o.y + t.light[1], t.light[2], t.light[3]]); if (t.glow) lights.push([o.x, o.y - 14, Math.min(110, t.w * .62), t.glow]); return o; };
    const spot = (k, x, y, name, more) => { const s = Object.assign({ k, x, y, name }, more); spots.push(s); return s; };
    const plant = (x, y, s) => { const k = f.pick(look.trees), t = k === 'palm' ? T.palm(f.int(1, 5), 1 + f.int(0, 2) * .12) : k === 'jacaranda' ? T.jacaranda(f.int(1, 3)) : k === 'pine' ? T.tree(f.int(1, 4), '#4a8048', 1.150) : T.tree(f.int(1, 5), ['#5f9440', '#6f9c3c', '#578c48'][f.int(0, 2)], s || 1); if (k === 'jacaranda') flat.push(['petals', x, y]); return put(t, x, y); };
    // clear of anything already standing there
    const open = (x, y, r = 14) => { for (let j = y - r; j <= y + 4; j += 4) for (let i = x - r; i <= x + r; i += 4) { if (i < 4 || j < 4 || i > W * 16 - 4 || j > H * 16 - 4 || solid[(j >> 2) * SW + (i >> 2)] || kind[(j >> 4) * W + (i >> 4)] === ROAD || kind[(j >> 4) * W + (i >> 4)] === WATER) return false; } return spots.every(s => Math.hypot(s.x - x, s.y - y) > 34); };
    const scatter = (x0, y0, x1, y1, n, fn, r) => { for (let i = 0, k = 0; i < n * 8 && k < n; i++) { const x = f.int(x0, x1), y = f.int(y0, y1); if (kind[(y >> 4) * W + (x >> 4)] === GRASS && open(x, y, r)) { fn(x, y); k++; } } };

    // a property: the way in, the sign in front of it (drawn by the world, since it changes), and what fixing it up adds
    const own = (p, x, y, w) => { spot('prop', x, y + 6, p.name, { door: 1, id: p.id }); dyn.push({ sign: p.id, x: x + 31, y: y + 12 }); if (p.k === 'shop') dyn.push({ guard: p.id, x: x - 27, y: y + 14 }); for (const [n, d] of [[1, -1], [2, 1]]) dyn.push({ plus: p.id, n, x: x + d * (d > 0 ? 54 : 36), y: y + 3 }); dyn.push({ plus: p.id, n: 3, x: x - 17, y: y + 8, lamp: 1 }, { plus: p.id, n: 3, x: x + 17, y: y + 8, lamp: 1 }); };
    // a corner lot with one big place on it, and a garden round homes
    const lot = (x0, x1, y, fn) => { const p = mine.find(p => p.lot && p.y === y && p.x > x0 && p.x < x1); if (!p) return fn && fn(); const x = (x0 + x1) >> 1, t = B.estate(p, 200); put(t, x, y); own(p, x + (t.dx || 0), y, t.w); const e = t.w / 2 + 6; if (p.k === 'home' && !p.tall) for (const s of [-1, 1]) { const room = (x1 - x0) / 2 - e, k = Math.floor(room / 16) * 16; if (k >= 16) put(T.hedge(k), x + s * (e + k / 2), y); if (room > 30) { plant(x + s * (e + room / 2), y - 40); put(T.flowers(3 + s), x + s * (e + 12), y - 14); } } else for (const s of [-1, 1]) put(T.planter(s + 4), x + s * (e + 14), y); };

    // pavements, then roads on top
    const vEnd = coast ? BACK + RW : H;
    for (const v of V) fill(v - 2, 0, RW + 4, vEnd + 2, WALK);
    fill(0, MAIN - 3, W, MH + 5, WALK); fill(0, BACK - 2, W, RW + 4, WALK);
    for (const v of V) fill(v, 0, RW, vEnd, ROAD); fill(0, MAIN, W, MH, ROAD); fill(0, BACK, W, RW, ROAD);
    if (coast === 'beach') { fill(0, 52, W, 3, WOOD); fill(0, 55, W, 12, SAND); fill(0, 67, W, H - 67, WATER); }
    if (coast === 'port') { fill(0, 52, W, 11, YARD); fill(0, 63, W, H - 63, WATER); }

    // the street of shops, with the Metro in the middle
    put(T.metro(), 736, ROW + 2); spot('metro', 736, ROW + 6, 'Metro'); const start = { x: 736, y: ROW + 26 };
    fill(43, 14, 6, 7, PLAZA);
    const row = (list, dir) => {
      let x = dir < 0 ? 692 : 780; const S = SHOPS[at];
      for (const [k, name, w, c] of list) {
        if (k === 'alley') { const X = x + dir * 24; fill((X >> 4) - 1, 8, 3, 13, YARD); spot('alley', X, ROW - 34, 'Dark alley'); put(T.dumpster(), X, ROW - 90); put(T.crate(), X + 10, ROW - 62); lights.push([X, ROW - 100, 34, '#8a9ad0']); x += dir * 50; continue; }
        if (k === 'cityhall') { const L = B.LAND.cityhall(), X = x + dir * 86; put(L, X, ROW); spot('office', X, ROW + 6, 'City office', { door: 1 }); x += dir * 176; continue; }
        const X = x + dir * w / 2, n = k === 'dealer' ? Math.min(2, look.floors[1]) : f.int(look.floors[0], look.floors[1]), port = k === 'lab';
        put(B.building({ w: w - 2, n: at === 7 && k !== 'homes' ? 1 : k === 'homes' ? 2 : n, wall: port ? '#7a8f98' : look.walls[spots.length % look.walls.length], style: port ? 'metal' : look.styles[(spots.length + 1) % look.styles.length], seed: at * 31 + spots.length * 7, tank: at === 3 || at === 0 ? spots.length % 2 : 0, board: !k && at !== 3 ? [name, c] : 0, shop: { k: k || 'shop', name, c } }), X, ROW);
        const p = !k && mine.find(p => p.shut === name); if (k) spot(k, X, ROW + 6, name, { door: 1 }); else if (p) own(p, X, ROW, w); else spot('shut', X, ROW + 6, name);
        x += dir * w;
      }
      return x;
    };
    const lx = row(SHOPS[at].l, -1), rx = row(SHOPS[at].r, 1);
    if (SHOPS[at].l.length < 2) { scatter(392, 120, lx - 14, ROW - 6, 9, plant, 16); scatter(392, 120, lx - 14, ROW - 4, 8, (x, y) => put(T.bush(f.int(1, 6)), x, y), 10); }
    for (const [x, y] of at === 1 ? [[702, 272], [772, 272]] : [[704, 268], [770, 262], [738, 236]]) plant(x, y);
    if (root.Gang.CORNERS[at]) { spot('corner', 410, 350, 'Street corner', { at }); put(root.Arena.pole(), 410, 348); dyn.push({ turf: at, x: 410, y: 348.2 }); } spot('dealer', 800, 352, 'Dealer'); spot('crew', 668, 352, 'Crew');

    // buildings on the other blocks
    const fillRow = (x0, x1, y, shut) => { let x = x0; while (x1 - x > 84) { const w = Math.min(x1 - x, f.int(88, 128)); if (x1 - x - w < 84 && x1 - x - w > 0) { const q = x1 - x; if (q <= 150) { put(B.building(one(q - 2)), x + q / 2, y); break; } } put(B.building(one(w - 2)), x + w / 2, y); x += w; } };
    let most = 9; const one = w => ({ w, n: Math.min(most, f.int(look.floors[0], look.floors[1]) + (at === 3 ? 1 : 0)), wall: f.pick(look.walls), style: f.pick(look.styles), seed: f.int(1, 9999), shut: f.chance(.35), tank: f.chance(.3), roof: f.pick(['#8a7a86', '#9a8078', '#7a8088']), door: f.pick(['#a8503c', '#3f7a8a', '#4f7a4a', '#7a5bb0']) });
    const homes = (x0, x1, y) => { for (let x = x0; x + 96 <= x1; x += 118) { const w = f.pick([92, 104]); put(B.house({ w, wall: f.pick(look.walls), roof: f.pick(['#c8583c', '#b06a48', '#8a6a7a', '#c87a4a']), seed: f.int(1, 999), flip: f.chance(.5), door: f.pick(['#3f7a8a', '#a8503c', '#d8a03c', '#4f7a4a']) }), x + 54, y); const px = x + 54; put(T.bush(f.int(1, 6)), px - w / 2 + 6, y + 6); put(T.mailbox(), px + w / 2 + 6, y + 10); } };
    if (at === 1) { put(B.LAND.theatre(), 1344, ROW); fillRow(4, 252, ROW); put(B.LAND.hill(), 736, 236, { back: 1 }); }
    else if (at === 2) { lot(1220, 1468, ROW); for (const [a, b] of [[8, 248], [1220, 1464]]) { scatter(a, 40, b, ROW - 12, 11, plant, 16); scatter(a, 60, b, ROW - 8, 9, (x, y) => put(T.bush(f.int(1, 6)), x, y), 10); } }
    else for (const [a, b] of [[4, 252], [1220, 1468]]) lot(a, b, ROW, () => fillRow(a, b, ROW));
    // the far side of the block, behind the shops
    if (at !== 2) for (const [a, b] of [[4, 252], [388, 1084], [1220, 1468]]) { if (at === 1 && a === 388) { scatter(a, 60, b, 190, 0, plant); continue; } if (at === 3) { most = 1; fillRow(a, b, 128); most = 9; } else if (at === 7) { for (let x = a + 46; x + 40 < b; x += 90) if (f.chance(.7) && Math.abs(x - 520) > 70) put(T.container(f.pick(['#d95d4a', '#3f7fb0', '#e8a03c', '#4f9a6a', '#7a5bb0'])), x, 100); } else homes(a + 4, b, 122); scatter(a + 14, 40, b - 14, ROW - 100, (b - a) / 60 | 0, plant, 16); }
    else scatter(720, 40, 1080, 220, 16, plant, 15);
    most = 3;
    for (const [a, b] of [[4, 252], [1220, 1468]]) if (at === 0 || at === 6) lot(a, b, 690, () => homes(a + 2, b, 690)); else if (at === 2) { lot(a, b, 690); scatter(a + 4, 520, b - 4, 690, 9, plant, 16); } else lot(a, b, 700, () => fillRow(a, b, 700));
    // the other properties take the place of a building in their row
    const fort = root.War.FORTS.findIndex(q => q.at === at), took = new Set(); for (const p of mine.concat(fort < 0 ? [] : [{ ...root.War.FORTS[fort], fort: 1 }])) if (!p.lot && !p.shut) { let o = null; for (const q of objs) if (q.t.tall && q.y === p.y && !took.has(q) && (!o || Math.abs(q.x - p.x) < Math.abs(o.x - p.x))) o = q; const t = p.fort ? root.Arena.dress(B.building({ w: Math.min(118, o.t.c.width - 2), n: 2, wall: '#5a5468', style: 'brick', seed: 40 + at, trim: '#8a8690', plain: 1, door: '#5a6068' }), fort) : B.estate(p, o.t.c.width - 2); took.add(o); o.t = t; if (p.fort) { spot('fort', o.x, p.y + 6, p.name, { door: 1, c: fort }); dyn.push({ hold: fort, on: t, x: o.x, y: o.y + .2 }); } else own(p, o.x + (t.dx || 0), p.y, t.w); }
    // the garage, the car lot and the chop shop take a building too
    const auto = { 0: ['garage', 'Your garage', 'Garage', 1265, ROW, '#4f7a8a'], 3: ['carlot', 'Car lot', 'Cars', 187, 700, '#c8583c'], 7: ['chop', 'Chop shop', 'Tires', 1275, 700, '#5a5468'] }[at];
    if (auto) { const [k, name, sign, X, Y, c] = auto; let o = null; for (const q of objs) if (q.t.tall && q.y === Y && !took.has(q) && (!o || Math.abs(q.x - X) < Math.abs(o.x - X))) o = q; took.add(o); o.t = B.building({ w: o.t.c.width - 2, n: 1, wall: at === 7 ? '#7a8f98' : '#c8b8a0', style: at === 7 ? 'metal' : 'brick', seed: 61 + at, shop: { k: 'cars', name: sign, c } }); spot(k, o.x, Y + 6, name, { door: 1 }); }
    // the Old Man's tower
    if (at === 3) { let o = null; for (const q of objs) if (q.t.tall && q.y === ROW && !took.has(q) && (!o || q.x < o.x)) o = q; const t = root.Arena.tower(B.building({ w: o.t.c.width - 2, n: 5, wall: '#3a3458', style: 'deco', seed: 88, trim: '#c8a03c', plain: 1, roof: '#5a4a7a', door: '#c8a03c' })); took.add(o); o.t = t; spot('king', o.x, ROW + 6, 'The Summit', { door: 1 }); dyn.push({ king: 1, on: t, x: o.x, y: o.y + .2 }); }
    // the block across from the Metro: every neighborhood keeps its best thing here. Pixels 384 to 1088 across, 496 to 704 down.
    const path = (x, y, w, h, k = PLAZA) => fill(x, y, w, h, k);
    if (at === 0) { path(24, 31, 44, 13); fill(25, 32, 12, 11, GRASS); fill(56, 32, 11, 11, GRASS); put(T.kiosk(), 736, 612); fill(39, 34, 0, 0, 0); fill(26, 33, 10, 9, COURT); put(T.hoopwall(), 496, 556); spot('courts', 496, 590, 'Handball courts'); flat.push(['court', 418, 560, 156, 108]); put(T.statue(), 940, 640); for (const x of [650, 820]) { put(T.bench(), x, 566); put(T.planter(x), x, 640); } put(T.taco(), 850, 690); }
    if (at === 1) { path(24, 31, 44, 13); fill(26, 33, 13, 9, GRASS); fill(53, 33, 13, 9, GRASS); put(T.fountain(), 736, 616); for (const x of [656, 816]) { put(T.planter(x), x, 560); put(T.bench(), x, 640); put(T.table('#d9668a'), x, 690); } put(T.sign('Star walk', '#7a3a6a'), 660, 520); }
    if (at === 2) { fill(24, 31, 44, 13, GRASS); path(44, 31, 4, 13, DIRT); path(30, 40, 32, 3, DIRT); path(39, 35, 14, 6, PLAZA); put(B.LAND.observatory(), 736, 640); lights.push([736, 560, 90, '#ffe0a0']); put(B.LAND.trailhead(), 470, 660); block(428, 652, 8, 8); block(502, 652, 8, 8); fill(27, 31, 4, 13, DIRT); spot('track', 470, 668, 'Hiking trail'); put(T.table('#5a8a3e'), 960, 600); put(T.table('#e8a03c'), 1020, 650); }
    if (at === 3) { path(24, 31, 44, 13); put(T.fountain(), 736, 620); put(T.statue(), 560, 620); put(T.statue(), 912, 620); for (const x of [470, 650, 822, 1000]) { put(T.planter(x), x, 548); put(T.bench(), x, 590); put(T.planter(x + 1), x, 680); } put(T.taco(), 1010, 660); }
    if (at === 4) { path(24, 31, 44, 13); fill(25, 32, 9, 11, GRASS); fill(58, 32, 9, 11, GRASS); const S = B.LAND.stand(); put(S, 640, 590); spot('burgers', 640, 604, 'Burger stand'); for (const [x, y] of [[600, 660], [680, 660], [820, 570], [880, 640]]) put(T.table(f.pick(['#e04a3c', '#3fa3a0', '#e8a03c'])), x, y); put(T.fountain(), 780, 670); }
    if (at === 5) { path(24, 31, 44, 13); fill(25, 32, 8, 11, GRASS); fill(35, 33, 16, 9, YARD); flat.push(['bowl', 640, 604]); for (const [x, y] of [[850, 560], [910, 600], [860, 650]]) put(T.rack(), x, y); fill(52, 33, 8, 10, SAND); for (const x of [1000, 1020, 1040]) put(T.surf(f.pick(['#3fa3a0', '#e04a3c', '#f0b040'])), x, 560); put(T.table('#7a5bb0'), 1020, 650); }
    if (at === 6) { fill(24, 31, 44, 13, GRASS); path(43, 31, 6, 13); path(36, 40, 20, 3); put(B.LAND.college(), 736, 654); spot('college', 736, 662, 'College', { door: 1 }); path(30, 31, 3, 13, PLAZA); path(59, 31, 3, 13, PLAZA); for (const x of [440, 560, 930, 1040]) put(T.bench(), x, 690); put(T.hedge(80), 560, 700); put(T.hedge(80), 912, 700); }
    if (at === 7) { fill(24, 31, 44, 13, YARD); const c = ['#d95d4a', '#3f7fb0', '#e8a03c', '#4f9a6a', '#7a5bb0']; let q = 0; for (const [x, y] of [[440, 560], [530, 560], [440, 614], [900, 560], [990, 560], [1040, 614], [950, 668], [470, 680]]) put(T.container(c[q++ % 5]), x, y); for (const [x, y] of [[640, 560], [660, 562], [646, 580], [820, 620], [838, 622]]) put(f.chance(.5) ? T.crate() : T.barrel(f.pick(c)), x, y); put(T.pole(), 736, 560); }
    if (!coast) { // small gardens to the south
      for (const [a, b] of [[4, 252], [388, 1084], [1220, 1468]]) { if (at === 2) scatter(a + 6, 850, b - 6, 1000, (b - a) / 26 | 0, plant, 15); else if (at === 3) { most = 2; fillRow(a, b, 990); } else homes(a + 4, b, 946); }
      if (at !== 3) for (const [a, b] of [[0, 256], [384, 1088], [1216, 1472]]) for (let x = a; x < b; x += 64) put(T.hedge(64), x + 32, 1020);
    }
    if (coast === 'beach') {
      const pier = at === 4 ? 58 : -1; if (pier > 0) { fill(pier, 52, 14, H - 54, WOOD); const F = B.LAND.ferris(); put(F, 1040, 1080, { spin: 1 }); put(T.taco(), 990, 960); for (let y = 52; y < H - 2; y += 3) for (const x of [pier * 16 + 3, (pier + 14) * 16 - 4]) if (y > 54) put(T.post(), x, y * 16 + 10); block(pier * 16, 67 * 16, 3, 200); block((pier + 14) * 16 - 3, 67 * 16, 3, 200); put(T.table('#e04a3c'), 1090, 1140); put(T.table('#3fa3a0'), 980, 1160); }
      const dry = x => pier < 0 || x < pier * 16 - 30 || x > (pier + 14) * 16 + 30;
      for (const x of [260, 820]) put(T.lifeguard(), x, 1000); for (let x = 40; x < W * 16; x += f.int(60, 105)) { if (!dry(x)) continue; const y = f.int(925, 1040), c = f.pick(['#e04a3c', '#3fa3a0', '#f0b040', '#d9668a', '#3f7fb0']); if (Math.abs(x - 260) < 50 || Math.abs(x - 820) < 50) continue; flat.push(['towel', x, y, c]); put(T.umbrella(c), x + 14, y - 4); }
      for (let x = 60; x < W * 16; x += 130) if (dry(x)) put(T.palm(f.int(1, 5), 1.100), x, 902);
      if (at === 5) for (const [x, y] of [[560, 950], [620, 980], [680, 950]]) put(T.rack(), x, y);
      for (let x = 100; x < W * 16; x += 190) if (dry(x)) put(T.bench(), x, 850);
    }
    if (coast === 'port') { const c = ['#d95d4a', '#3f7fb0', '#e8a03c', '#4f9a6a', '#7a5bb0']; for (const [x, y, n] of [[60, 890, 2], [420, 890, 3], [980, 890, 3], [1260, 890, 2]]) for (let i = 0; i < n; i++) put(T.container(c[(i + x) % 5]), x + i * 88, y); for (const x of [330, 1180]) put(B.LAND.crane(), x, 996); put(B.LAND.ship(), 760, 1150, { ghost: 1 }); block(0, 63 * 16 - 4, W * 16, 6); for (let x = 30; x < W * 16; x += 74) put(T.barrel('#4a4458'), x, 63 * 16 - 6); }
    for (let i = 0; i < W * H; i++) if (kind[i] === WATER) block(i % W * 16, (i / W | 0) * 16, 16, 16);

    for (const [x, y] of [[542, 350], [930, 350], [250, 742], [1230, 742]]) dyn.push({ tag: 1, x, y });
    // the kerb: lamps, trees, bins
    const kerb = (x0, x1, y, o) => { let k = 0; for (let x = x0; x < x1; x += 46, k++) { if (!spots.every(s => Math.abs(s.x - x) > 20 || Math.abs(s.y - y) > 60) || Math.abs(x - 736) < 60 || dyn.some(q => q.sign && Math.abs(q.x - x) < 30 && y > q.y && y - q.y < 60)) continue; const m = k % 6; if (m === 0 || m === 3) { put(T.lamp(), x, y); dyn.push({ ban: 1, x, y: y + .1 }); } else if (m === 1 || m === 4) { if (o) plant(x, y, .9); } else { const t = f.pick([T.bin, T.hydrant, T.newsbox, T.mailbox, T.bin]); if (f.chance(.75)) put(t(), x, y); } } };
    for (const [a, b] of [[14, 246], [398, 1078], [1228, 1462]]) { kerb(a, b, 383, 0); kerb(a + 22, b, 509 - 14, 1); kerb(a + 10, b, 735 - 0, 0); if (!coast) kerb(a, b, 831, 1); else kerb(a, b, 830, 0); }
    for (const v of V) for (const [x, s] of [[v * 16 - 5, 1], [(v + RW) * 16 + 5, 0]]) for (const [a, b] of [[30, 300], [520, 690], ...(coast ? [] : [[850, 990]])]) for (let y = a + s * 24, k = 0; y < b; y += 58, k++) if (k % 2) plant(x, y, .9); else { put(T.lamp(), x, y); dyn.push({ ban: 1, x, y: y + .1 }); }
    for (const v of V) for (const r of [[MAIN, MH], [BACK, RW]]) { put(T.signal(), v * 16 - 7, r[0] * 16 - 2); put(T.signal(), (v + RW) * 16 + 7, (r[0] + r[1]) * 16 + 12); }
    for (const [a, b] of [[4, 250], [390, 1084], [1222, 1466]]) for (const [y0, y1] of [[500, 700]]) if (a !== 390 || at === 2 || at === 6 || at === 0) scatter(a, y0, b, y1, 9, (x, y) => f.chance(.5) ? put(T.flowers(f.int(1, 9)), x, y) : put(T.bush(f.int(1, 8)), x, y), 12);
    if ([0, 1, 4, 5, 6].includes(at)) scatter(390, 520, 1080, 690, 7, plant, 18);
    // two more dealers, further out
    const D2 = [[236, 470], [1240, 470], [430, 808], [1040, 712], [440, 708], [1250, 812], [300 - 58, 712], [900, 808]][at], D3 = [[1050, 712], [440, 808], [1040, 712], [236, 470], [1240, 470], [236, 470], [1240, 470], [440, 712]][at]; for (const [x, y] of [D2, D3]) spot('dealer', x, y, 'Dealer');
    // parked cars, two of them close to the Metro
    for (const x of [600, 890, 480, 1010, 90, 1330]) if (f.chance(.8) || x === 600) parked.push({ x, y: MAIN * 16 + 68, d: 'right', c: f.pick(T.PAINTS), van: f.chance(.15) });
    // ways out of town
    const exits = []; for (const [y, h] of [[MAIN, MH], [BACK, RW]]) { exits.push({ x: 0, y: y * 16, w: 10, h: h * 16, d: 'left' }, { x: W * 16 - 10, y: y * 16, w: 10, h: h * 16, d: 'right' }); } for (const v of V) { exits.push({ x: v * 16, y: 0, w: 64, h: 12, d: 'up' }); if (!coast) exits.push({ x: v * 16, y: H * 16 - 12, w: 64, h: 12, d: 'down' }); put(T.exit(), v * 16 + 32, 62, { ghost: 1 }); block(v * 16 - 8, 54, 4, 8); block(v * 16 + 68, 54, 4, 8); }
    for (const x of [26, W * 16 - 26]) { put(T.sign('Freeway', '#2f7a50'), x, 383); put(T.sign('Freeway', '#2f7a50'), x, 735); }

    // paint it
    const g0 = ground(kind, H, look, f), g = g0.getContext('2d'); marks(g, H, coast);
    if (look.stars) for (let x = 400; x < 1080; x += 32) for (const y of [368, 488]) { const X = x + 7, c = '#e88aa8'; oval(g, X, y, 6, 5, '#4a4458'); for (const [a, b, w] of [[0, -4, 1], [-1, -3, 3], [-5, -1, 11], [-3, 0, 7], [-2, 1, 5], [-3, 2, 3], [1, 2, 3], [-4, 3, 2], [3, 3, 2]]) box(g, X + a, y + b, w, 1, c); }
    for (const q of flat) {
      if (q[0] === 'petals') { for (let i = 0; i < 60; i++) { const a = h2(i, q[1], 61) * 6.283, r = Math.sqrt(h2(i, q[2], 62)) * 30; box(g, q[1] + Math.cos(a) * r, q[2] - 2 + Math.sin(a) * r * .5, 2, 1, i % 3 ? '#a884d8' : '#c8a8f0'); } }
      if (q[0] === 'court') { const [, x, y, w, h] = q; for (const [a, b, c, d] of [[x, y, w, 2], [x, y + h, w, 2], [x, y, 2, h], [x + w, y, 2, h + 2], [x + w / 2, y, 2, h], [x, y + h * .55, w, 2]]) box(g, a, b, c, d, '#f0ecd8'); }
      if (q[0] === 'bowl') { const [, x, y] = q; oval(g, x - 20, y, 66, 34, '#8a868c'); oval(g, x - 20, y + 2, 60, 29, '#c4c0c0'); oval(g, x - 18, y + 6, 46, 19, '#dcd8d4'); oval(g, x + 60, y + 6, 34, 24, '#8a868c'); oval(g, x + 60, y + 8, 29, 19, '#c4c0c0'); label(g, 'VENICE', x - 18, y, '#e04a3c', 2); for (let i = 0; i < 40; i++) oval(g, x + 40 + i, y + 8 + Math.sin(i * .4) * 5, 1, 1, ['#3fa3a0', '#f0b040'][i % 2]); }
      if (q[0] === 'towel') g.drawImage(T.towel(q[3], '#f6f0e2').c, q[1] - 8, q[2] - 20);
    }
    // soft shadows on the ground, leaning right
    g.fillStyle = 'rgba(48,24,80,.26)';
    for (const o of objs) { const t = o.t; if (o.back || (o.ghost && at === 7)) continue; if (t.tall && t.w > 60) { g.fillRect(o.x - t.w / 2, o.y, t.w + 6, 5); g.fillRect(o.x + t.w / 2, o.y - Math.min(t.h, 90), 7, Math.min(t.h, 90)); } else { const w = Math.max(6, Math.min(26, t.c.width * .36)), h = Math.max(2, Math.min(8, w * .36)); for (let y = -h; y <= h; y++) { const q = Math.floor(w * Math.sqrt(Math.max(0, 1 - y * y / (h * h)))); g.fillRect(o.x + 3 - q, o.y - 1 + Math.round(y), q * 2 + 1, 1); } } }
    objs.push(...dyn); objs.sort((a, b) => a.y - b.y);
    const wy = (coast === 'beach' ? 67 : 63) * TS, sea = coast ? water(kind, H, wy, coast === 'port') : null;

    // where people walk: corners joined along the pavements
    const XL = [272, 368, 1104, 1200], YL = [366, 480, 720, 816], nodes = [], id = new Map(), node = (x, y, end) => { const k = x + ',' + y; if (!id.has(k)) { id.set(k, nodes.length); nodes.push({ x, y, end, to: [] }); } return id.get(k); }, link = (a, b) => { nodes[a].to.push(b); nodes[b].to.push(a); };
    for (const y of YL) { const l = [node(-12, y, 1), ...XL.map(x => node(x, y)), node(W * 16 + 12, y, 1)]; for (let i = 1; i < l.length; i++) link(l[i - 1], l[i]); }
    for (const x of XL) { const l = [node(x, -12, 1), ...YL.map(y => node(x, y))]; if (!coast) l.push(node(x, H * 16 + 12, 1)); for (let i = 1; i < l.length; i++) link(l[i - 1], l[i]); }
    // and where cars drive: the middle of each lane
    const lanes = { left: [MAIN * 16 + 16, BACK * 16 + 16], right: [MAIN * 16 + 46, BACK * 16 + 48], down: V.map(v => v * 16 + 16), up: V.map(v => v * 16 + 48) };
    const P = { at, W: W * TS, H: H * TS, tw: W, th: H, kind, solid, SW, objs, spots, lights, parked, exits, nodes, lanes, ground: g0, sea, wy, start, coast, look };
    kept.set(at, P); if (kept.size > 3) kept.delete(kept.keys().next().value);
    return P;
  }
  root.Places = { build, W, TS, V, RW, MAIN, MH, BACK, ROW, SHOPS };
})(window);
