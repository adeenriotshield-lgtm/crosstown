/* What a turn based fight looks like: who you are up against, the scene, and the moves on screen. The rules are in war.js. */
(function (root) {
  'use strict';
  const { mk, box, oval, line, label, sh, h2 } = root.Paint, G = root.Game, WR = root.War, Pe = root.People, Th = root.Things;
  const BOSS = [
    { skin: '#74462e', hair: '#1c1416', top: '#1f3a7a', pants: '#1c1a2c', style: 'fedora', hat: '#16204a', trim: '#7ab0ff', coat: '#22386e', inner: '#e8e0d4', chain: 1 },
    { skin: '#e3b088', hair: '#c83a78', top: '#8a1f5e', pants: '#3a1a34', style: 'long', shades: 1, chain: 1, skirt: '#a8327e' },
    { skin: '#d49a70', hair: '#d8d0c8', top: '#0f6b6d', pants: '#26323c', style: 'beard', stripe: '#e8e0d4', chain: 1 }
  ];
  /** The look of somebody in a gang. f: {n, st, boss} */
  function look(c, f) {
    if (f.boss) return BOSS[c]; const col = G.CREWS[c].color, s = [...f.n].reduce((a, q) => a * 31 + q.charCodeAt(0) >>> 0, 7), skin = Pe.SKIN[1 + s % 6], hair = ['#2a1c20', '#5b3420', '#8a4f28', '#1c1416'][s >> 3 & 3];
    return f.st0 === 'tough' ? { skin, hair, top: col, pants: '#2a2636', style: s & 1 ? 'bald' : 'beard', chain: 1 } : f.st0 === 'shooter' ? { skin, hair, top: '#2a2636', pants: '#3a3450', style: 'cap', hat: col, shades: 1 } : { skin, hair, top: '#3a3450', pants: '#2a2636', style: 'beanie', hat: col, stripe: col };
  }
  /** Small signs: a bird, a paw and an anchor */
  function mark(g, c, x, y, col) {
    if (c === 0) { box(g, x + 5, y, 3, 3, col); box(g, x + 8, y + 1, 4, 1, col); box(g, x + 5, y + 3, 2, 4, col); box(g, x, y + 6, 8, 3, col); box(g, x - 1, y + 7, 2, 1, col); box(g, x + 4, y + 9, 1, 4, col); }
    if (c === 1) { oval(g, x + 5, y + 8, 4, 3, col); for (const [a, b] of [[0, 4], [3, 1], [7, 1], [10, 4]]) oval(g, x + a, y + b, 1, 2, col); }
    if (c === 2) { oval(g, x + 5.5, y + 1.5, 1.5, 1.5, col); box(g, x + 5, y + 2, 2, 10, col); box(g, x + 2, y + 4, 8, 2, col); box(g, x, y + 8, 2, 3, col); box(g, x + 10, y + 8, 2, 3, col); box(g, x + 1, y + 11, 10, 2, col); }
  }
  /* the symbols for your own gang come after the three rivals: star, crown, lightning, skull, flame, dice */
  const MARK = [['.....##.....', '.....##.....', '....####....', '############', '.##########.', '..########..', '..########..', '.####..####.', '.##......##.'], ['#....##....#', '##..####..##', '###.####.###', '############', '############', '############', '............', '############'], ['......####..', '.....####...', '....####....', '...########.', '......####..', '.....####...', '....###.....', '...##.......', '..#.........'], ['..########..', '.##########.', '##..####..##', '##..####..##', '#####..#####', '.##########.', '..########..', '..#.#..#.#..', '..#.#..#.#..'], ['.....##.....', '....###.....', '....####....', '..#.#####...', '.##.######..', '.#########..', '.###..####..', '.##....###..', '..###.###...'], ['############', '#..######..#', '#..######..#', '############', '#####..#####', '#####..#####', '############', '#..######..#', '#..######..#', '############']];
  const bits = (g, i, x, y, col) => MARK[i].forEach((r, j) => [...r].forEach((q, k) => { if (q === '#') box(g, x + k, y + j, 1, 1, col); }));
  /** A flag to show in menus */
  const flags_ = {}, flag = (col, mk_) => flags_[col + mk_] || (flags_[col + mk_] = mk(24, 24, g => { box(g, 1, 1, 22, 19, '#33213a'); box(g, 2, 2, 20, 17, col); box(g, 2, 2, 20, 1, sh(col, 1.4)); box(g, 18, 2, 4, 17, sh(col, -1)); if (mk_[0] === 'c') mark(g, +mk_[1], 6, 5, '#fff2d0'); else bits(g, mk_, 6, 6, '#fff2d0'); for (let i = 0; i < 4; i++) { box(g, 2 + i, 19 + i, 10 - i * 2, 1, col); box(g, 12 + i, 19 + i, 10 - i * 2, 1, col); } }));
  /** Somebody in your gang, always the same face */
  const member = (m, col) => { const q = k => h2(m.f % 9973, k, 31), skin = Pe.SKIN[1 + (q(1) * 6 | 0)], hair = ['#2a1c20', '#5b3420', '#8a4f28', '#1c1416', '#c8a050', '#b04a2a'][q(2) * 6 | 0], a = q(3) * 3 | 0; return { n: m.n, skin, hair, pants: ['#2a2636', '#3a3450', '#3f4a5a'][q(4) * 3 | 0], ...(m.st === 'tough' ? { top: col, style: ['bald', 'beard', 'short'][a], chain: 1 } : m.st === 'shooter' ? { top: col, style: ['cap', 'long', 'band'][a], hat: '#2a2636', shades: 1 } : { top: '#3a3450', style: ['beanie', 'bun', 'scarf'][a], hat: col, stripe: col }) }; };
  /** Your flags over theirs, once a stronghold is yours */
  const over_ = {}, over = (t, col, m) => over_[t.c.width + col + m] || (over_[t.c.width + col + m] = { ...t, lit: null, c: mk(t.c.width, t.c.height, g => { const w = t.c.width, H = t.c.height; for (const x of [6, w - 26]) { box(g, x, H - 77, 20, 34, col); box(g, x, H - 77, 20, 2, sh(col, 1.4)); box(g, x + 16, H - 77, 4, 34, sh(col, -1.2)); for (let i = 0; i < 5; i++) { box(g, x + i, H - 43 + i, 10 - i * 2, 1, col); box(g, x + 10 + i, H - 43 + i, 10 - i * 2, 1, col); } if (m >= 0) bits(g, m, x + 4, H - 67, '#fff2d0'); } }) });
  /** The pole on a street corner, and the flag on it: yours with a symbol, or a rival's */
  let pole_ = null; const pole = () => pole_ || (pole_ = Th.O(56, 74, g => { box(g, 26, 2, 3, 70, '#33213a'); box(g, 27, 3, 1, 68, '#b8b0c0'); oval(g, 27.5, 3, 3, 3, '#ffd85a'); box(g, 22, 68, 11, 5, '#6a6474'); box(g, 22, 68, 11, 1, '#a09aa8'); }, 10, 6)), hung_ = {};
  const hung = (col, m, c) => hung_[col + m + c] || (hung_[col + m + c] = { ...pole(), c: mk(56, 74, g => { box(g, 29, 6, 27, 21, '#33213a'); box(g, 29, 7, 26, 19, col); box(g, 29, 7, 26, 2, sh(col, 1.4)); box(g, 50, 7, 5, 19, sh(col, -1.2)); box(g, 53, 14, 3, 5, '#33213a'); if (m >= 0) bits(g, m, 34, 11, '#fff2d0'); else mark(g, c, 34, 11, '#fff2d0'); }) });
  /** A stronghold from the street. t: the building it takes over */
  function dress(t, c) {
    const col = G.CREWS[c].color, g = t.c.getContext('2d'), w = t.c.width, H = t.c.height, m = w >> 1;
    for (const x of [6, w - 26]) { box(g, x - 1, H - 78, 22, 40, '#33213a'); box(g, x, H - 77, 20, 34, col); box(g, x, H - 77, 20, 2, sh(col, 1.4)); box(g, x + 16, H - 77, 4, 34, sh(col, -1.2)); for (let i = 0; i < 5; i++) { box(g, x + i, H - 43 + i, 10 - i * 2, 1, col); box(g, x + 10 + i, H - 43 + i, 10 - i * 2, 1, col); } mark(g, c, x + 4, H - 68, '#fff2d0'); box(g, x - 3, H - 79, 26, 3, '#8a8690'); }
    box(g, m - 13, H - 36, 26, 35, '#33213a'); box(g, m - 11, H - 34, 22, 33, '#7a8088'); box(g, m - 11, H - 34, 22, 1, '#b8c0c8'); box(g, m - 1, H - 34, 1, 33, '#4a5058'); for (const y of [H - 28, H - 14]) box(g, m - 11, y, 22, 3, '#5a6068'); for (const [x, y] of [[-9, -31], [7, -31], [-9, -5], [7, -5]]) box(g, m + x, H + y, 2, 2, '#d8dce0'); box(g, m - 7, H - 24, 5, 3, '#1c1626'); box(g, m + 6, H - 20, 2, 5, '#ffd85a');
    for (let x = 4; x < w - 4; x += 6) { box(g, x, t.top !== undefined ? t.top : 0, 1, 3, '#b8c0c8'); } return t;
  }

  const bgs = {};
  function back(w, h, type, c) {
    const k = type + c; if (bgs[k]) return bgs[k]; const col = G.CREWS[c].color;
    return bgs[k] = mk(w, h, g => {
      if (type === 'fort') { const wall = sh(col, -2.6); box(g, 0, 0, w, 66, wall); for (let x = 0; x < w; x += 20) for (let y = 0; y < 66; y += 10) { box(g, x + (y / 10 % 2) * 10, y, 1, 10, sh(wall, -.8)); box(g, x, y, 20, 1, sh(wall, -.8)); } for (const x of [30, 140, 250]) { box(g, x, 0, 24, 40, col); box(g, x + 19, 0, 5, 40, sh(col, -1.2)); for (let i = 0; i < 6; i++) { box(g, x + i, 40 + i, 12 - i * 2, 1, col); box(g, x + 12 + i, 40 + i, 12 - i * 2, 1, col); } mark(g, c, x + 6, 12, '#fff2d0'); } box(g, 0, 62, w, 4, sh(wall, -1.5)); for (let y = 66; y < h; y++) box(g, 0, y, w, 1, (y - 66) % 16 === 0 ? '#5a4a5a' : y & 1 ? '#7d6a74' : '#79666f'); }
      else { box(g, 0, 0, w, 66, '#f09a78'); box(g, 0, 0, w, 22, '#8a5a9a'); box(g, 0, 22, w, 18, '#c8708a'); for (let i = 0; i < 10; i++) { const b = 18 + h2(i, 3, 9) * 34; box(g, i * 32, 62 - b, 30, b, i % 2 ? '#5a4478' : '#4c3a6a'); for (let y = 5; y < b - 4; y += 8) for (let x = 4; x < 26; x += 8) if (h2(i * 9 + x, y, 2) > .5) box(g, i * 32 + x, 62 - b + y, 4, 5, '#ffe08a'); } box(g, 0, 62, w, 4, '#a89ab4'); box(g, 0, 66, w, h, '#8a7a94'); for (let x = 0; x < w; x += 24) box(g, x, 66, 1, h, '#7a6a86'); for (let y = 78; y < h; y += 20) box(g, 0, y, w, 1, '#7a6a86'); }
      oval(g, 222, 97, 46, 8, 'rgba(40,16,60,.35)'); oval(g, 70, 132, 62, 12, 'rgba(40,16,60,.35)');
    });
  }
  const big = (g, img, x, y, z) => { g.imageSmoothingEnabled = false; g.drawImage(img, Math.round(x), Math.round(y), img.width * z, img.height * z); };
  const ghost = img => img.white_ || (img.white_ = mk(img.width, img.height, g => { g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, img.width, img.height); }));
  /** One picture of the fight. b: the fight, v: what is shown now {i, foe, step, u: 0..1 through the step}, my: your walker */
  function draw(c, b, v, my, t) {
    const g = c.getContext('2d'), w = c.width, h = c.height, s = v.step, u = v.u, f = b.foes[v.i], a = Pe.walker(look(b.c, f)), out = v.foe <= 0; g.drawImage(back(w, h, b.type, b.c), 0, 0);
    const mine = s && s.who === 'me', hit = s && s.kind === 'hit', lunge = q => Math.sin(Math.min(1, q * 1.6) * Math.PI), m = s && s.move && WR.MOVES[s.move], bob = Math.sin(t / 320) * 1.2;
    let fx = 192, fy = 101 - 96 + bob * .6, mx = 22, my_ = 130 - 100 - bob * .6, flashF = 0, flashM = 0;
    if (s && !mine && (hit || s.kind === 'miss') && !s.gun && s.name) { fx -= lunge(u) * 44; fy += lunge(u) * 12; } if (mine && m && m.k === 'hands') { mx += lunge(u) * 62; my_ -= lunge(u) * 14; }
    if (s && s.kind === 'swap') my_ += (1 - Math.min(1, u * 1.8)) * 110; if (hit && u > .35 && u < .75) { const j = (t / 40 | 0) % 2; if (mine) { flashF = j; fx += j * 4; } else { flashM = j; mx -= j * 4; } } if (s && s.kind === 'burn') flashF = (t / 60 | 0) % 2 * .5; if (s && s.kind === 'next' || v.enter) fx += (1 - Math.min(1, u * 1.6)) * 120;
    if (s && s.kind === 'miss' && !mine === false && u > .3) fx += lunge((u - .3) * 1.4) * 14; if (s && s.kind === 'run' && mine) mx -= u * 120;
    const drop = s && s.kind === 'down' && v.step.who === 'foe' ? u : out ? 1 : 0; if (drop < 1) { g.save(); g.globalAlpha = 1 - drop * .8; if (drop) { g.beginPath(); g.rect(0, 0, w, 101); g.clip(); fy += drop * 90; } big(g, flashF ? ghost(a.down[0]) : a.down[0], fx, fy, 3); g.restore(); }
    const fell = s && (s.kind === 'lost' || s.kind === 'fell') ? u : b.done === 'lost' ? 1 : 0; if (!(b.done === 'ran' && !s && b.type !== 'x')) big(g, flashM ? ghost(my.up[0]) : my.up[0], mx, my_ + fell * 110, 4);
    if (m && mine && u < .7) {
      if (m.k === 'guns') { if (u < .3) { box(g, 104, 58, 12, 6, '#ffd85a'); box(g, 112, 59, 8, 4, '#fff'); } const n = s.move === 'shotgun' ? 5 : 2; for (let i = 0; i < n; i++) { const q = Math.min(1, u * 2.6 + i * .06); if (s.move === 'flare') oval(g, 108 + q * 110, 60 - q * 14, 5, 5, i ? '#fff2b0' : '#ff7a3c'); else box(g, 108 + q * 110, 60 - q * 14 + (i - n / 2) * 5 * q, 9, 2, '#fff2b0'); } }
      if (m.k === 'tricks') { const col = { sand: '#e8c878', taser: '#8ae0ff', fire: '#ff8a3c', smoke: '#d890e8' }[s.move]; for (let i = 0; i < 16; i++) { const q = Math.min(1, u * 2.2), r = q * 26, an = i * .9 + t / 300; if (s.move === 'taser') { if (i < 6) line(g, 104 + i * 18 * q, 60 - i * 2 + (i % 2 ? 5 : -5), 104 + (i + 1) * 18 * q, 58 - i * 2 + (i % 2 ? -5 : 5), i % 2 ? '#fff' : col); } else { const x = 104 + q * 116 + Math.cos(an) * r * (h2(i, 1, 4) * .9), y = 60 - Math.sin(q * 3.1) * 26 - q * 10 + Math.sin(an) * r * .7; oval(g, x, y, 2 + h2(i, 2, 4) * 4 * q, 2 + h2(i, 3, 4) * 4 * q, i % 3 ? col : '#fff2d0'); } } }
      if (m.k === 'hands' && u > .3) { const q = (u - .3) * 2.5, col = s.move === 'midnight' ? '#7ab0ff' : '#fff2b0'; for (let i = 0; i < 8; i++) { const an = i * .785; line(g, 222 + Math.cos(an) * q * 12, 38 + Math.sin(an) * q * 12, 222 + Math.cos(an) * q * 26, 38 + Math.sin(an) * q * 26, col, 2); } }
    }
    if (s && !mine && s.gun && u < .6) { if (u < .25) { box(g, 184, 44, 10, 5, '#ffd85a'); box(g, 180, 45, 6, 3, '#fff'); } for (let i = 0; i < 3; i++) box(g, 184 - Math.min(1, u * 2.4 + i * .08) * 110, 46 + u * 60 + i * 5, 8, 2, '#fff2b0'); }
    if (b.foe.burn && !out && !(s && s.kind === 'next')) for (let i = 0; i < 7; i++) { const q = (t / 700 + i / 7) % 1; oval(g, fx + 14 + i * 6, 94 - q * 34, 3 - q * 2, 4 - q * 3, q < .4 ? '#ffd85a' : '#ff7a3c'); }
    if (b.foe.stun && !out) for (let i = 0; i < 3; i++) { const an = t / 260 + i * 2.1; box(g, fx + 30 + Math.cos(an) * 20, fy + 8 + Math.sin(an) * 5, 3, 3, '#ffd85a'); }
    if (s && s.kind === 'heal') for (let i = 0; i < 6; i++) { const y = 118 - u * 60 - i * 7, x = 34 + i * 11; box(g, x, y, 7, 3, '#8ee07a'); box(g, x + 2, y - 2, 3, 7, '#8ee07a'); }
    if (s && s.n && u > .35) { const x = mine || s.kind === 'burn' ? 224 : 64, y = (mine || s.kind === 'burn' ? 26 : 44) - (u - .35) * 22; for (const [q, r] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) label(g, '-' + s.n, x + q * 2, y + r * 2, '#33213a', s.crit ? 4 : 3); label(g, '-' + s.n, x, y, s.e > 1 ? '#ffd85a' : s.e < 1 ? '#c8c0d0' : mine ? '#fff' : '#ff8a7a', s.crit ? 4 : 3); }
    else if (s && s.kind === 'miss' && u > .35) { const x = mine ? 224 : 64, y = 30; for (const [q, r] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) label(g, 'MISS', x + q, y + r, '#33213a', 2); label(g, 'MISS', x, y, '#fff', 2); }
  }
  /** Inside a stronghold: they wait along the carpet, the boss at the end. i: how many are down */
  const HANG = [[52, 122], [124, 122], [52, 92], [124, 92], [36, 106], [140, 106], [36, 136], [140, 136]];
  const SPOTS = [[52, 126], [124, 116], [52, 100], [124, 90], [88, 74]];
  function room(put, g, o, L) {
    const c = o.c, col = o.color, RW = 176; box(g, 74, 54, 28, 98, sh(col, -1)); box(g, 76, 54, 24, 98, col); for (let y = 58; y < 150; y += 8) box(g, 78, y, 20, 1, sh(col, 1));
    for (const x of [14, 46, 114, 146]) { box(g, x, 6, 18, 34, '#33213a'); box(g, x + 1, 6, 16, 32, col); box(g, x + 13, 6, 4, 32, sh(col, -1.2)); if (o.mark >= 0) bits(g, o.mark, x + 2, 14, '#fff2d0'); else mark(g, c, x + 3, 13, '#fff2d0'); }
    put(Th.O(44, 40, q => { box(q, 0, 0, 44, 39, '#5a2f22'); box(q, 3, 3, 38, 26, col); box(q, 3, 3, 38, 2, sh(col, 1.4)); box(q, 0, 22, 7, 17, '#8a4a2c'); box(q, 37, 22, 7, 17, '#8a4a2c'); box(q, 7, 28, 30, 7, sh(col, -1)); for (const x of [0, 40]) box(q, x, 0, 4, 4, '#ffd85a'); }, 44, 8), 88, 62);
    if (c === 0) for (const x of [16, 160]) put(Th.crate(), x, 76); if (c === 1) for (const x of [16, 160]) put(Th.planter(x), x, 78); if (c === 2) for (const x of [14, 162]) { put(Th.barrel('#3f7fb0'), x, 74); put(Th.barrel('#e8a03c'), x, 146); }
    for (const x of [20, 156]) { put(Th.O(8, 22, q => { box(q, 3, 6, 2, 15, '#5a5468'); oval(q, 3.5, 4, 3, 4, '#ff9a4a'); oval(q, 3.5, 5, 1.5, 2, '#fff2b0'); }, 6, 3), x, 112); L.push([x, 94, 40, '#ffb060']); }
    // what you built: bunks, a punching bag, bars on the door
    if (o.held && o.up) { for (let i = 0; i < o.up.bed; i++) put(Th.O(24, 34, q => { box(q, 0, 0, 24, 33, '#5a2f22'); for (const y of [3, 18]) { box(q, 2, y, 20, 10, o.color); box(q, 2, y, 20, 2, sh(o.color, 1.3)); box(q, 3, y + 1, 6, 5, '#fff2d0'); } box(q, 2, 14, 20, 2, '#8a4a2c'); }, 24, 8), i ? 160 : 16, 150); if (o.up.gym) for (let i = 0; i < o.up.gym; i++) put(Th.O(12, 36, q => { box(q, 5, 0, 2, 8, '#5a5468'); box(q, 1, 8, 10, 22, '#33213a'); box(q, 2, 9, 8, 20, '#c8453c'); box(q, 2, 9, 3, 20, '#e8705c'); box(q, 2, 16, 8, 2, '#fff2d0'); }, 8, 4), i ? 126 : 50, 76); for (let i = 0; i < o.up.door; i++) { box(g, 60 - i * 7, 148, 5, 8, '#33213a'); box(g, 61 - i * 7, 149, 3, 6, '#b8b0c0'); box(g, 111 + i * 7, 148, 5, 8, '#33213a'); box(g, 112 + i * 7, 149, 3, 6, '#b8b0c0'); } }
    if (o.held) return void o.people.forEach((p, i) => put({ c: Pe.walker(p).down[0], x: 10, y: 30, w: 14, h: 6 }, HANG[i][0], HANG[i][1]));
    o.team.forEach((f, i) => { const a = Pe.walker(look(c, f)); if (i < o.i) return void put({ c: Pe.flat(look(c, f)), x: 16, y: 14, w: 0, h: 0 }, SPOTS[i][0], SPOTS[i][1]); put({ c: a.down[0], x: 10, y: 30, w: 14, h: 6 }, SPOTS[i][0], SPOTS[i][1]); }); void RW;
  }
  /** What your armor looks like: in a list, and on you */
  const WEAR = [null, { coat: '#7a4426', inner: '#e8d49a', top: '#7a4426' }, { coat: '#6a7484', inner: '#a8b4c4', top: '#6a7484' }, { coat: '#26304e', inner: '#4a5a86', top: '#26304e', pants: '#1f2438' }, { coat: '#2a2d36', inner: '#e8b53c', top: '#2a2d36', pants: '#23252e', style: 'police', hat: '#23252e' }, { coat: '#e0a82e', inner: '#fff0b0', top: '#e0a82e', pants: '#5a3a20', chain: 1 }], plates_ = [];
  const plate = i => plates_[i] || (plates_[i] = Th.O(16, 16, g => { const w = WEAR[i], c = w.coat; box(g, 1, 1, 5, 5, c); box(g, 10, 1, 5, 5, sh(c, -1)); box(g, 3, 3, 10, 12, c); box(g, 10, 3, 3, 12, sh(c, -1)); box(g, 6, 1, 4, 3, '#33213a'); box(g, 3, 4, 2, 9, sh(c, 1.2)); box(g, 6, 6, 4, 6, w.inner); box(g, 3, 13, 10, 1, sh(c, -1.8)); }).c);
  const wear = (who, i) => i ? { ...who, ...WEAR[i] } : who;
  root.Arena = { bits, pole, hung, flag, member, over, HANG, plate, wear, look, mark, dress, draw, room, SPOTS };
})(window);
