/* People: walking sprites (16 wide, 4 steps, 3 views) and the large faces used in conversations. */
(function (root) {
  'use strict';
  const { mk, sh, box, dot, oval, line, map, outline, flip, rng } = root.Paint;
  const W = 20, H = 32, OX = 2, OY = 3; // room round the figure for hats and big hair

  const HEAD = {
    down: ['....kkkkkkkk....', '...khhhhhhhhk...', '..khhiiihhhhhk..', '..khiihhhhhhhk..', '..khhhhhhhhhHk..', '..khhShhhhShHk..', '..khSssssssSHk..', '..kssessssessk..', '..kssessssessk..', '..kcsssssssscK..', '...kSssmmssSk...', '....kkSSSSkk....'],
    up: ['....kkkkkkkk....', '...khhhhhhhhk...', '..khhiiihhhhhk..', '..khiihhhhhhhk..', '..khhhhhhhhhHk..', '..khhhhhhhhhHk..', '..khhhhhhhhhHk..', '..kshhhhhhhHsk..', '..kSHhhhhhhHSk..', '..kSHHhhhhHHSk..', '...kHHHHHHHHk...', '....kkSSSSkk....'],
    side: ['....kkkkkkk.....', '...khhhhhhhkk...', '..khhiiihhhhhk..', '..khiihhhhhhhk..', '..khhhhhhhhhSk..', '..khhhhhhSssssk.', '..khhhhhSsssssk.', '..kHhhSssssessk.', '..kHhhSssssessk.', '..kHHhSsssscssk.', '...kHHSssssmk...', '....kkkSSSkk....']
  };
  const BODY = {
    down: ['...kttlltttTk...', '..kttllttttTtk..', '..ktTlltttTTtk..', '..ktTlttttTTtk..', '..ktTlttttTTtk..', '..ksTttttTTTsk..', '..kSkttttTTkSk..', '...kkxxxxxxkk...'],
    up: ['...kttttttTTk...', '..kttlttttTTtk..', '..ktTlttttTTtk..', '..ktTttttTTTtk..', '..ktTttttTTTtk..', '..ksTttttTTTsk..', '..kSktttTTTkSk..', '...kkxxxxxxkk...'],
    side: ['....kltttTTk....', '....klttttTk....', '....klTttTTk....', '....klTttTTk....', '....klTttTTk....', '....ktTssTTk....', '....kttSSTTk....', '....kxxxxxxk....']
  };
  const LEGS = {
    down: [['...kpppppppPk...', '...kpppPpppPk...', '...kpppkkppPk...', '...kpppkkppPk...', '...kppPkkpPPk...', '...kbbbkkbbbk...', '...kkkk..kkkk...'],
      ['...kpppppppPk...', '...kpppPpppPk...', '...kppPkkppPk...', '...kbbbkkppPk...', '...kkkkkkpPPk...', '........kbbbk...', '........kkkkk...'],
      ['...kpppppppPk...', '...kpppPpppPk...', '...kpppkkpPPk...', '...kpppkkbbbk...', '...kppPkkkkkk...', '...kbbbk........', '...kkkkk........']],
    side: [['....kpppppPk....', '....kppppPPk....', '....kppppPPk....', '....kpppPPPk....', '....kppPPPPk....', '....kbbbbbbk....', '....kkkkkkkk....'],
      ['....kpppppPk....', '...kpppppPPPk...', '...kpppkkPPPk...', '..kpppk..kPPPk..', '..kppPk..kPPPk..', '..kbbbbk.kbbbbk.', '...kkkk...kkkk..'],
      ['....kpppppPk....', '....kppppPPk....', '....kpppPPPk....', '....kPPppPPk....', '....kbbkppPk....', '....kkkkbbbbk...', '.......kkkkk....']]
  };
  LEGS.up = LEGS.down;
  const STEP = [0, 1, 0, 2];

  function pal(o) {
    const s = o.skin, h = o.cut === 'buzz' ? root.Paint.mix(o.skin, o.hair, .62) : o.hair, t = o.top, p = o.pants || '#3b4a6b', k = o.line || '#3a2233';
    return { k, K: k, s, S: sh(s, -1.3), c: sh(s === '#5f3a28' ? s : root.Paint.mix(s, '#e0604f', .28), 0), h, H: sh(h, -1.4), i: sh(h, 1.3), t, T: sh(t, -1.3), l: sh(t, 1.2), p, P: sh(p, -1.3), b: o.shoes || '#4b3226', e: '#2a1626', m: sh(s, -2.4), x: o.belt || sh(p, -.8) };
  }
  // Hats, hair and coats go on after the plain figure. y is where the head starts.
  function dress(g, o, dir, f, q) {
    const b = f % 2 ? 1 : 0, X = OX, Y = OY + b, st = o.style, cu = o.cut || st, bd = o.beard || (st === 'beard' ? 'full' : ''), on = !!o.cut && st !== 'short', D = dir === 'down', U = dir === 'up', S = dir === 'side', k = q.k, R = (x, y, w, h, c) => box(g, X + x, Y + y, w, h, c);
    if (cu === 'bald') { R(4, 1, 8, 1, q.s); R(3, 2, S ? 9 : 10, 5, q.s); R(4, 2, 3, 1, sh(o.skin, 1.2)); R(3, 6, 1, 4, q.H); if (!S) R(12, 6, 1, 4, q.H); if (U) R(3, 7, 10, 3, q.h); if (S) R(3, 6, 3, 4, q.h); }
    if (cu === 'long') { if (D) { R(2, 7, 2, 9, q.h); R(12, 7, 2, 9, q.H); R(1, 8, 1, 7, k); R(14, 8, 1, 7, k); R(2, 16, 2, 1, k); R(12, 16, 2, 1, k); R(2, 9, 1, 5, q.i); } if (U) { R(2, 6, 12, 10, q.h); R(11, 6, 3, 10, q.H); R(1, 7, 1, 9, k); R(14, 7, 1, 9, k); R(2, 16, 12, 1, k); R(4, 8, 2, 6, q.i); } if (S) { R(2, 6, 4, 10, q.h); R(2, 12, 4, 4, q.H); R(1, 7, 1, 9, k); R(2, 16, 4, 1, k); R(3, 7, 1, 6, q.i); } }
    if (cu === 'bun' && !on) { const x = S ? 3 : 8; oval(g, X + x, Y - 1, 3, 2.4, k); oval(g, X + x, Y - 1, 2, 1.6, q.h); dot(g, X + x - 1, Y - 2, q.i); }
    if (cu === 'fro' && !on) { for (const [x, y, r] of [[8, 3, 7.4]]) { oval(g, X + x - .5, Y + y - 1, r, 5.2, k); oval(g, X + x - .5, Y + y - 1, r - 1, 4.3, q.h); oval(g, X + x - 2, Y + y - 2, r - 4, 2, q.i); } if (D) { R(4, 5, 8, 2, q.s); R(4, 5, 1, 1, q.h); R(11, 5, 1, 1, q.h); } if (S) { R(8, 5, 5, 2, q.s); } }
    if (bd === 'full') { if (D) { R(3, 9, 10, 1, q.h); R(4, 10, 8, 2, q.h); R(5, 12, 6, 1, q.H); R(7, 10, 2, 1, q.m); } if (S) { R(6, 9, 7, 1, q.h); R(6, 10, 6, 2, q.h); R(7, 12, 4, 1, q.H); } }
    if (st === 'scarf') { const c = o.hat || '#d6457a'; R(3, 1, 10, 4, c); R(4, 0, 8, 1, c); R(3, 4, 10, 1, sh(c, -1.4)); R(4, 1, 4, 1, sh(c, 1.4)); if (U || S) R(2, 5, S ? 4 : 12, 7, c); if (D) { R(2, 5, 1, 7, c); R(13, 5, 1, 7, sh(c, -1.4)); } }
    if (cu === 'mohawk') { R(4, 1, 8, 1, q.s); R(3, 2, S ? 9 : 10, 5, q.s); if (U) R(3, 6, 10, 4, q.s); if (S) R(3, 6, 4, 4, q.s); R(4, 2, 1, 1, sh(o.skin, 1.2)); if (!on) { if (S) { R(3, -3, 9, 1, k); R(2, -2, 1, 7, k); R(12, -2, 1, 4, k); R(3, -2, 9, 4, q.h); R(3, 2, 2, 5, q.h); R(4, -2, 5, 1, q.i); } else { R(6, -4, 4, 1, k); R(5, -3, 1, 4, k); R(10, -3, 1, 4, k); R(6, -3, 4, U ? 12 : 8, q.h); R(9, -3, 1, U ? 12 : 8, q.H); R(6, -3, 1, 5, q.i); } } }
    if (cu === 'fro' && on) { if (!S) { R(1, 5, 2, 5, q.h); R(13, 5, 2, 5, q.H); R(0, 5, 1, 5, k); R(15, 5, 1, 5, k); R(1, 10, 2, 1, k); R(13, 10, 2, 1, k); } else { R(1, 5, 4, 6, q.h); R(0, 5, 1, 6, k); R(1, 11, 4, 1, k); } }
    if (cu === 'pony') { if (U) { R(6, 5, 4, 10, q.h); R(9, 5, 1, 10, q.H); R(5, 6, 1, 9, k); R(10, 6, 1, 9, k); R(6, 15, 4, 1, k); R(6, 5, 4, 1, '#e0404c'); } if (S) { R(0, 4, 3, 9, q.h); R(0, 9, 3, 4, q.H); R(-1, 5, 1, 8, k); R(0, 13, 3, 1, k); R(2, 4, 1, 2, '#e0404c'); } if (D) { R(12, 9, 2, 6, q.h); R(13, 9, 1, 6, q.H); R(14, 9, 1, 6, k); R(12, 15, 2, 1, k); R(12, 9, 2, 1, '#e0404c'); } }
    if (bd === 'mustache') { if (D) { R(6, 9, 4, 1, q.h); R(5, 10, 1, 1, q.h); R(10, 10, 1, 1, q.H); } if (S) R(9, 9, 4, 1, q.h); }
    if (bd === 'goatee') { if (D) { R(6, 10, 4, 2, q.h); R(7, 10, 2, 1, q.m); } if (S) R(8, 10, 4, 2, q.h); }
    const cap = st === 'cap' || st === 'hat' || st === 'beanie' || st === 'police' || st === 'paper' || st === 'fedora' || st === 'band' ? o.hat || o.top : 0;
    if (st === 'cap') { R(3, 0, 10, 4, cap); R(4, -1, 8, 1, k); R(2, 1, 1, 4, k); R(13, 1, 1, 4, k); R(4, 0, 4, 1, sh(cap, 1.4)); R(3, 3, 10, 1, sh(cap, -1.2)); if (D) { R(3, 4, 10, 2, sh(cap, -1.8)); R(3, 6, 10, 1, k); } if (S) { R(9, 4, 7, 1, sh(cap, -1.8)); R(9, 5, 7, 1, k); } }
    if (st === 'police') { R(2, 0, 12, 3, cap); R(3, -1, 10, 1, k); R(1, 0, 1, 3, k); R(14, 0, 1, 3, k); R(3, 0, 6, 1, sh(cap, 1.2)); R(3, 3, 10, 2, '#1c1626'); if (D) { R(7, 1, 2, 2, '#ffd85a'); R(3, 5, 10, 1, '#0f0b16'); } if (S) { R(9, 5, 6, 1, '#0f0b16'); R(11, 1, 1, 2, '#ffd85a'); } }
    if (st === 'beanie') { R(3, 0, 10, 5, cap); R(4, -1, 8, 1, k); R(2, 1, 1, 5, k); R(13, 1, 1, 5, k); R(4, 0, 4, 2, sh(cap, 1.2)); R(3, 4, 10, 2, sh(cap, -1.2)); for (let i = 3; i < 13; i += 2) R(i, 4, 1, 2, sh(cap, -2)); }
    if (st === 'hat' || st === 'fedora') { R(4, -2, 8, 5, cap); R(5, -3, 6, 1, k); R(3, -2, 1, 5, k); R(12, -2, 1, 5, k); R(5, -2, 2, 3, sh(cap, 1.3)); R(4, 2, 8, 1, o.trim || '#d62828'); R(1, 3, 14, 1, cap); R(1, 4, 14, 1, sh(cap, -2)); R(0, 3, 1, 2, k); R(15, 3, 1, 2, k); }
    if (st === 'paper') { R(4, -1, 8, 4, '#f6f1e4'); R(4, 3, 8, 1, '#cfc6b4'); R(5, -2, 6, 1, k); R(3, -1, 1, 5, k); R(12, -1, 1, 5, k); R(4, 1, 8, 1, '#d62828'); }
    if (st === 'band') { R(3, 3, 10, 2, cap); R(3, 4, 10, 1, sh(cap, -1.2)); }
    if (o.crown) { const z = st === 'police' || st === 'beanie' || st === 'cap' ? -3 : -1; R(3, z, 10, 4, '#ffd85a'); R(3, z + 3, 10, 1, '#c98d2c'); for (const i of [3, 7, 11]) { R(i, z - 2, 2, 2, '#ffd85a'); R(i, z - 3, 2, 1, k); } R(2, z - 2, 1, 6, k); R(13, z - 2, 1, 6, k); R(5, z, 2, 1, k); R(9, z, 2, 1, k); R(7, z + 1, 2, 1, '#e0404c'); }
    if (o.glasses) { if (D) { R(4, 7, 3, 1, '#241626'); R(9, 7, 3, 1, '#241626'); R(4, 9, 3, 1, '#241626'); R(9, 9, 3, 1, '#241626'); R(7, 7, 2, 1, '#241626'); R(4, 8, 1, 1, '#d8ecf2'); R(9, 8, 1, 1, '#d8ecf2'); } if (S) { R(6, 7, 7, 1, '#241626'); R(9, 9, 4, 1, '#241626'); } }
    if (o.shades) { if (D) { R(4, 7, 3, 2, '#17101c'); R(9, 7, 3, 2, '#17101c'); R(7, 7, 2, 1, '#17101c'); R(4, 7, 1, 1, '#6a7fa0'); } if (S) { R(6, 7, 5, 1, '#17101c'); R(10, 7, 3, 2, '#17101c'); } }
    // the front of the body
    const y0 = 12;
    if (o.kind) { // what the player picked to wear
      const c = o.top, d = sh(c, -1.3), l = sh(c, 1.2), u = o.two, ud = sh(u, -1.2), w = o.kind, bare = w === 'tee' ? 3 : w === 'jersey' ? 1 : 9;
      if (bare < 9) { if (S) { R(6, y0 + bare, 2, 6 - bare, q.s); R(7, y0 + bare, 1, 6 - bare, q.S); } else { R(3, y0 + bare, 1, 6 - bare, q.s); R(12, y0 + bare, 1, 6 - bare, q.S); } }
      if (w === 'tee') { if (D) { R(6, y0, 4, 1, u); R(6, y0 + 3, 4, 2, u); } }
      if (w === 'stripe') { for (const i of [1, 3, 5]) R(5, y0 + i, 6, 1, u); if (!S) for (const i of [1, 3]) { R(3, y0 + i, 1, 1, u); R(12, y0 + i, 1, 1, ud); } }
      if (w === 'jersey') { if (S) R(5, y0, 1, 6, u); else { R(5, y0, 1, 7, u); R(10, y0, 1, 7, ud); R(7, y0 + 2, 2, 1, u); R(8, y0 + 3, 1, 3, u); } }
      if (w === 'flannel') { for (const i of [1, 4]) R(S ? 5 : 3, y0 + i, S ? 6 : 10, 1, u); for (const x of S ? [6, 9] : [5, 10]) R(x, y0, 1, 7, ud); if (D) R(7, y0, 2, 3, '#f4efe6'); }
      if (w === 'hoodie') { if (D) { R(4, y0, 8, 1, l); R(6, y0, 4, 1, ud); R(6, y0 + 1, 1, 3, u); R(9, y0 + 1, 1, 3, u); R(5, y0 + 5, 6, 1, d); } if (U) { R(4, y0 - 1, 8, 4, d); R(5, y0 - 1, 6, 3, l); } if (S) { R(3, y0 - 1, 4, 3, d); R(3, y0 - 1, 3, 2, l); } }
      if (w === 'jacket') { if (D) { R(6, y0, 4, 7, u); R(9, y0, 1, 7, ud); R(5, y0, 1, 2, l); R(10, y0, 1, 2, l); R(4, y0 + 6, 2, 1, sh(c, -2.4)); R(10, y0 + 6, 2, 1, sh(c, -2.4)); } if (U) R(4, y0 + 6, 8, 1, sh(c, -2.4)); if (S) { R(9, y0 + 1, 2, 5, u); R(5, y0 + 6, 5, 1, sh(c, -2.4)); } }
      if (w === 'suit') { if (D) { R(6, y0, 4, 3, '#f4efe6'); R(5, y0, 1, 4, l); R(10, y0, 1, 4, d); R(6, y0 + 3, 1, 1, l); R(9, y0 + 3, 1, 1, d); R(7, y0, 2, 5, u); R(8, y0, 1, 5, ud); } if (S) R(9, y0, 2, 2, '#f4efe6'); }
    }
    if (o.apron && !U) { const c = o.apron; if (D) { R(5, y0 + 2, 6, 8, c); R(6, y0, 1, 2, c); R(9, y0, 1, 2, c); R(9, y0 + 2, 2, 8, sh(c, -1)); } else R(8, y0 + 2, 3, 8, c); }
    if (o.tie && D) { R(6, y0, 4, 1, '#f4efe6'); R(7, y0, 2, 1, '#f4efe6'); R(7, y0 + 1, 2, 4, o.tie); }
    if (o.badge && D) R(9, y0 + 2, 2, 2, '#ffd85a');
    if (o.chain && D) { R(6, y0, 1, 1, '#ffd85a'); R(9, y0, 1, 1, '#ffd85a'); R(7, y0 + 1, 2, 1, '#ffd85a'); }
    if (o.stripe && !S) for (let i = 1; i < 6; i += 2) R(5, y0 + i, 6, 1, o.stripe);
    if (o.coat) { // the trench coat: open collar, belt, tails to the knee
      const c = o.coat, d = sh(c, -1.3), l = sh(c, 1.2);
      if (D) { R(3, 18, 10, 5, c); R(10, 18, 3, 5, d); R(2, 19, 1, 4, k); R(13, 19, 1, 4, k); R(3, 23, 4, 1, k); R(9, 23, 4, 1, k); R(7, 19, 2, 5, q.P); R(4, 17, 8, 1, sh(c, -2.6)); R(7, 17, 2, 1, '#e8c35a'); R(6, 12, 4, 1, o.inner || '#d62828'); R(7, 13, 2, 2, o.inner || '#d62828'); R(5, 12, 1, 3, l); R(10, 12, 1, 3, d); R(3, 19, 1, 3, l); }
      if (U) { R(3, 18, 10, 5, c); R(10, 18, 3, 5, d); R(2, 19, 1, 4, k); R(13, 19, 1, 4, k); R(3, 23, 10, 1, k); R(8, 19, 1, 4, d); R(4, 17, 8, 1, sh(c, -2.6)); R(4, 12, 8, 1, l); }
      if (S) { R(4, 18, 8, 5, c); R(9, 18, 3, 5, d); R(3, 19, 1, 4, k); R(12, 19, 1, 4, k); R(3, 22, 1, 2, k); R(4, 23, 8, 1, k); R(5, 17, 6, 1, sh(c, -2.6)); R(10, 12, 2, 2, o.inner || '#d62828'); R(4, 19, 1, 3, l); }
    }
    if (o.skirt && S && o.legs) { R(4, 19, 8, 4, o.skirt); R(9, 19, 3, 4, sh(o.skirt, -1.2)); R(3, 20, 1, 3, k); R(12, 20, 1, 3, k); }
    if (o.skirt && !S) { R(4, 19, 8, 4, o.skirt); R(9, 19, 3, 4, sh(o.skirt, -1.2)); R(3, 20, 1, 3, k); R(12, 20, 1, 3, k); }
  }
  const made = new Map();
  /** All the pictures of one person: {down: [4], up: [4], right: [4], left: [4]}, feet at the bottom middle. */
  function walker(o) {
    const key = JSON.stringify(o); if (made.has(key)) return made.get(key);
    const q = pal(o), out = {};
    for (const dir of ['down', 'up', 'side']) out[dir] = STEP.map((leg, f) => mk(W, H, g => {
      const b = f % 2 ? 1 : 0; // the head and body drop a pixel on each step
      map(g, !o.legs ? LEGS[dir][leg] : LEGS[dir][leg].map((r, y) => y < (o.legs === 'shorts' ? 3 : 1) ? r : r.replace(/p/g, 's').replace(/P/g, 'S')), q, OX, OY + 20);
      map(g, BODY[dir], q, OX, OY + 12 + b); map(g, HEAD[dir], q, OX, OY + b);
      if (f % 2 && dir !== 'side') { const a = f === 1 ? 2 : 13, z = OX + a; box(g, z, OY + 18, 1, 2, 'rgba(0,0,0,0)'); }
      dress(g, o, dir, f, q);
    }));
    out.right = out.side; out.left = out.side.map(flip); made.set(key, out); return out;
  }
  // Lying on the ground
  const flat = o => { const s = walker(o).down[0]; return mk(H, W, g => { g.translate(H, 0); g.rotate(Math.PI / 2); g.drawImage(s, 0, 0); }); };

  const SKIN = ['#f0c8a4', '#e3b088', '#d49a70', '#b9784f', '#96603f', '#74462e', '#5f3a28'], HAIR = ['#2a1c20', '#3d2618', '#5b3420', '#8a4f28', '#c98d3c', '#e8c869', '#8d8480', '#b0402c', '#3a4a7a', '#7a3a6a'], TOPS = ['#d95d4a', '#e8a03c', '#4f9a6a', '#3f7fb0', '#7a5bb0', '#d9668a', '#f0e4cc', '#4a4458', '#3fa3a0', '#c9d05a', '#b0603a', '#8fb7d9'], PANTS = ['#3b4a6b', '#4a4152', '#6b5340', '#2f3b46', '#8a7a62', '#56688a', '#3d5a48'];
  function someone(f, night) { // a passer-by
    const o = { skin: f.pick(SKIN), hair: f.pick(HAIR), top: f.pick(TOPS), pants: f.pick(PANTS), shoes: f.pick(['#4b3226', '#e8e0d4', '#2a2230', '#8a3a30']), style: f.pick(['short', 'short', 'long', 'long', 'bun', 'fro', 'cap', 'beanie', 'beard', 'hat', 'bald', 'band']) };
    o.hat = f.pick(TOPS); if (f.chance(.14)) o.glasses = 1; else if (f.chance(night ? .02 : .16)) o.shades = 1; if (f.chance(.2)) o.stripe = f.pick(['#f0e4cc', '#3a3348', '#e8c869']); if (o.style === 'long' && f.chance(.35)) o.skirt = f.pick(TOPS);
    return o;
  }
  const PLAYER = { skin: '#d79b74', hair: '#3b2a1c', top: '#c79a5b', pants: '#3a3550', shoes: '#2c1f2a', coat: '#c79a5b', inner: '#d62828', style: 'fedora', hat: '#5a4358', trim: '#d62828' };
  function me(who, look) { // your first life shows, until you pick your own clothes
    if (look) return outfit(look);
    const o = { ...PLAYER };
    if (who === 'Boxer') { o.style = 'band'; o.hat = '#d62828'; }
    if (who === 'Bike courier') { o.style = 'cap'; o.hat = '#2a9d98'; o.inner = '#2a9d98'; }
    if (who === 'College dropout') { o.style = 'short'; o.glasses = 1; o.inner = '#3f7fb0'; }
    return o;
  }
  /* ---------- the look a player puts together ---------- */
  const LOOK = {
    skin: ['#f6d8bc', '#f0c8a4', '#e3b088', '#d79b74', '#b9784f', '#96603f', '#74462e', '#5f3a28'],
    eyes: ['#5a3a2a', '#2f6fb0', '#3f8a4a', '#8a8f98', '#c8862c', '#7a4ab0'],
    cut: [['short', 'Short'], ['buzz', 'Buzz'], ['fro', 'Afro'], ['long', 'Long'], ['pony', 'Ponytail'], ['bun', 'Bun'], ['mohawk', 'Mohawk'], ['bald', 'Bald']],
    hair: ['#1c1416', '#3b2a1c', '#5b3420', '#8a4f28', '#c98d3c', '#f0d88a', '#b0402c', '#9a949c', '#f0ecf4', '#3f7fe0', '#e0609a', '#3fb07a'],
    beard: [['', 'None'], ['mustache', 'Mustache'], ['goatee', 'Goatee'], ['full', 'Full']],
    kind: [['coat', 'Long coat'], ['tee', 'T-shirt'], ['stripe', 'Striped'], ['jersey', 'Jersey'], ['flannel', 'Flannel'], ['hoodie', 'Hoodie'], ['jacket', 'Jacket'], ['suit', 'Suit']],
    legs: [['', 'Pants'], ['shorts', 'Shorts'], ['skirt', 'Skirt']],
    hat: [['', 'None'], ['fedora', 'Fedora'], ['cap', 'Cap'], ['beanie', 'Beanie'], ['band', 'Headband'], ['scarf', 'Headscarf']],
    eyewear: [['', 'None'], ['glasses', 'Glasses'], ['shades', 'Shades']],
    dye: ['#c79a5b', '#f4efe6', '#8a8f98', '#2a2636', '#d62828', '#8a2f38', '#e8783c', '#f0c040', '#4f9a46', '#2a9d98', '#3f7fb0', '#2f3f7a', '#7a4ab0', '#e0609a', '#7a4a2c', '#3a3550']
  };
  /** The outfit your first life comes with, as something you can change */
  function basic(who) {
    const o = me(who), hat = ['fedora', 'cap', 'band'].includes(o.style) ? o.style : '';
    return { skin: o.skin, eyes: LOOK.eyes[0], cut: 'short', hair: o.hair, beard: '', kind: 'coat', top: o.top, two: o.inner, legs: '', pants: o.pants, shoes: o.shoes, hat, hatc: o.hat, eyewear: o.glasses ? 'glasses' : '', chain: 0, arm: 1 };
  }
  function outfit(l) {
    const o = { skin: l.skin, eyes: l.eyes, hair: l.hair, cut: l.hat === 'scarf' && l.cut !== 'long' ? 'short' : l.cut, beard: l.beard, style: l.hat || 'short', hat: l.hatc, trim: l.two, top: l.top, two: l.two, pants: l.pants, shoes: l.shoes, legs: l.legs };
    if (l.kind === 'coat') { o.coat = l.top; o.inner = l.two; } else o.kind = l.kind; if (l.legs === 'skirt') o.skirt = l.pants; if (l.eyewear) o[l.eyewear] = 1; if (l.chain) o.chain = 1; return o;
  }
  function surprise(l) {
    const p = a => { const v = a[Math.random() * a.length | 0]; return Array.isArray(v) ? v[0] : v; }, n = { ...l };
    for (const k of ['skin', 'eyes', 'cut', 'hair', 'kind', 'legs']) n[k] = p(LOOK[k]); for (const k of ['top', 'two', 'pants', 'shoes', 'hatc']) n[k] = p(LOOK.dye); while (n.two === n.top) n.two = p(LOOK.dye);
    n.beard = Math.random() < .3 ? p(LOOK.beard) : ''; n.hat = Math.random() < .5 ? p(LOOK.hat) : ''; n.eyewear = Math.random() < .35 ? p(LOOK.eyewear) : ''; n.chain = Math.random() < .25 ? 1 : 0; return n;
  }
  const COP = { skin: '#d49a70', hair: '#2a1c20', top: '#3a5a96', pants: '#26355c', shoes: '#17121c', style: 'police', hat: '#2b4377', badge: 1, belt: '#17121c' };
  const DEALERS = [
    { n: 'Chuy', skin: '#b9784f', hair: '#2a1c20', top: '#8a2f38', pants: '#2f3b46', style: 'beanie', hat: '#2f3040', chain: 1 },
    { n: 'Roxy', skin: '#e3b088', hair: '#c83a78', top: '#2f2a3a', pants: '#4a4152', style: 'long', shades: 1 },
    { n: 'Sage', skin: '#d49a70', hair: '#5b3420', top: '#5f8a4a', pants: '#6b5340', style: 'beard', stripe: '#e8d49a' },
    { n: 'Marcus', skin: '#74462e', hair: '#1c1416', top: '#4a4458', pants: '#2a2838', style: 'fedora', hat: '#3a3448', trim: '#e8c35a', tie: '#c83a3a' },
    { n: 'Coral', skin: '#c98a62', hair: '#7c2740', top: '#f0806a', pants: '#e8dcc4', style: 'bun', shades: 1 },
    { n: 'Dutch', skin: '#f0c8a4', hair: '#e8c869', top: '#3fa3a0', pants: '#56688a', style: 'long', stripe: '#f0e4cc' },
    { n: 'Preston', skin: '#eac3a0', hair: '#8a4f28', top: '#2f6a8a', pants: '#8a7a62', style: 'short', glasses: 1, tie: '#e8c35a' },
    { n: 'Tina', skin: '#96603f', hair: '#2a1c20', top: '#e0803a', pants: '#3b4a6b', style: 'cap', hat: '#e8c35a' }
  ];

  /* ---------- faces, 48 x 48 ---------- */
  const faces = new Map();
  function face(o) {
    const key = 'F' + JSON.stringify(o); if (faces.has(key)) return faces.get(key);
    const s = o.skin, s1 = sh(s, -1), s2 = sh(s, -2), sl = sh(s, 1), h = o.hair, h1 = sh(h, -1.4), hl = sh(h, 1.3), t = o.coat || o.top, t1 = sh(t, -1.3), tl = sh(t, 1.1), k = '#3a2233', st = o.style, cu = o.cut || st, bd = o.beard || (st === 'beard' ? 'full' : ''), on = !!o.cut && st !== 'short', w = o.kind, two = o.two || '#fff', bz = root.Paint.mix(s, h, .62);
    const c = outline(mk(48, 48, g => {
      const R = (x, y, w, h_, c_) => box(g, x, y, w, h_, c_);
      if (cu === 'long') { oval(g, 24, 22, 16, 18, h1); R(8, 22, 32, 20, h1); R(9, 22, 6, 18, h); R(33, 22, 6, 18, h1); R(10, 20, 2, 16, hl); }
      if (st === 'scarf') { const u = o.hat || '#d6457a'; oval(g, 24, 22, 16, 19, sh(u, -1.4)); R(8, 24, 32, 16, sh(u, -1.4)); R(8, 24, 5, 14, u); }
      if (cu === 'bun' && !on) { oval(g, 24, 4, 7, 4.5, h1); oval(g, 23, 3.5, 5.5, 3.2, h); R(20, 2, 3, 1, hl); }
      if (cu === 'pony') { R(35, 20, 6, 20, h1); R(35, 20, 4, 19, h); R(36, 22, 1, 14, hl); R(34, 19, 6, 3, '#e0404c'); }
      if (w === 'hoodie') { oval(g, 24, 38, 16, 8, t1); oval(g, 23, 37, 14.5, 6.5, tl); }
      // shoulders
      oval(g, 24, 47, 20, 10, t1); oval(g, 22, 47, 18, 9.4, t); R(5, 45, 4, 3, tl); for (let i = 0; i < 9; i++) dot(g, 8 + i, 40 - Math.floor(i / 2.2), tl);
      R(19, 33, 10, 8, s1); R(19, 36, 10, 2, s2);
      if (o.coat || w === 'jacket') { R(17, 38, 14, 10, o.coat ? o.inner || '#d62828' : two); for (let i = 0; i < 10; i++) { R(13, 38 + i, 4 + Math.floor(i * .7), 1, tl); R(31 - Math.floor(i * .7), 38 + i, 4 + Math.floor(i * .7), 1, t1); } }
      else if (w === 'suit') { for (let i = 0; i < 9; i++) R(17 + i * .6, 39 + i, 14 - i * 1.2, 1, '#f4efe6'); for (let i = 0; i < 9; i++) { R(14 + i * .6, 39 + i, 3, 1, tl); R(31 - i * .6, 39 + i, 3, 1, t1); } R(22, 40, 4, 8, two); R(24, 40, 2, 8, sh(two, -1.2)); }
      else if (o.tie) { for (let i = 0; i < 9; i++) R(18 + i * .5, 39 + i, 12 - i, 1, '#f4efe6'); R(22, 40, 4, 8, o.tie); R(24, 40, 2, 8, sh(o.tie, -1.2)); }
      else { oval(g, 24, 39, 6, 3, s1); }
      if (w === 'tee') { for (let i = 0; i < 13; i++) R(18 + i, 41 + (i > 2 && i < 10 ? 1 : 0), 1, 1, two); R(20, 45, 8, 3, two); }
      if (w === 'stripe') for (const y of [43, 46]) { R(y > 44 ? 6 : 9, y, y > 44 ? 34 : 29, 1, two); }
      if (w === 'jersey') { R(5, 43, 5, 5, s); R(36, 43, 5, 5, s1); R(10, 41, 2, 7, two); R(34, 41, 2, 7, two); R(21, 43, 6, 2, two); R(25, 45, 2, 3, two); }
      if (w === 'flannel') { for (const y of [43, 46]) R(8, y, 31, 1, two); for (const x of [11, 16, 31, 36]) R(x, 41, 1, 7, sh(two, -1.2)); R(20, 40, 8, 5, '#f4efe6'); oval(g, 24, 39, 5, 2, s1); }
      if (w === 'hoodie') { R(19, 41, 1, 6, two); R(28, 41, 1, 6, two); }
      if (o.stripe) for (let y = 42; y < 48; y += 3) R(8, y, 32, 1, o.stripe);
      if (o.badge) { R(33, 41, 4, 4, '#ffd85a'); R(35, 42, 2, 3, '#c98d2c'); }
      if (o.chain) for (let i = 0; i < 9; i++) R(16 + i * 2, 38 + (i < 5 ? i : 8 - i), 2, 1, '#ffd85a');
      if (o.apron) { R(15, 42, 18, 6, o.apron); R(15, 37, 2, 6, o.apron); R(31, 37, 2, 6, o.apron); }
      // head
      R(11, 20, 3, 7, s1); R(34, 20, 3, 7, s2); R(12, 21, 1, 4, s);
      oval(g, 24, 21, 11.5, 14, s1); oval(g, 23, 20.500, 10.500, 13.4, s); R(14, 15, 3, 7, sl); oval(g, 24, 33, 5, 2, s1);
      R(15, 26, 4, 2, root.Paint.mix(s, '#e0604f', .3)); R(29, 26, 4, 2, root.Paint.mix(s1, '#e0604f', .3));
      // eyes, nose, mouth
      const ey = 21, eye = x => { R(x, ey, 5, 5, '#fff8ec'); R(x, ey, 5, 1, k); R(x + 1, ey + 1, 3, 4, o.eyes || '#5a3a2a'); R(x + 2, ey + 1, 2, 3, '#21121c'); dot(g, x + 1, ey + 1, '#fff'); R(x, ey + 5, 5, 1, s2); };
      eye(16); eye(27); const br = cu === 'bald' || cu === 'bun' ? h1 : sh(h, -1.8); R(15, 18, 6, 1, br); R(27, 18, 6, 1, br); R(16, 17, 4, 1, br); R(28, 17, 4, 1, br);
      R(24, 23, 1, 4, s1); R(22, 27, 4, 1, s2); dot(g, 22, 26, sl);
      if (bd !== 'full') { R(20, 30, 8, 1, '#7a3440'); R(19, 29, 1, 1, s2); R(28, 29, 1, 1, s2); R(21, 31, 6, 1, sh(s, -.5)); if (o.lips) { R(21, 30, 6, 2, o.lips); } }
      // hair
      if (bd === 'mustache') { R(18, 28, 12, 2, h1); R(18, 28, 6, 1, h); R(16, 29, 3, 2, h1); R(29, 29, 3, 2, h1); }
      if (bd === 'goatee') { R(20, 32, 8, 4, h1); R(20, 32, 6, 3, h); R(18, 29, 2, 5, h); R(28, 29, 2, 5, h1); R(18, 28, 12, 1, h1); }
      if (cu === 'buzz') { oval(g, 24, 11.5, 11.5, 6, sh(bz, -1)); oval(g, 23, 11, 10.5, 5.2, bz); R(12, 12, 2, 9, bz); R(34, 12, 2, 9, sh(bz, -1)); R(15, 15, 18, 2, s); }
      if (cu === 'mohawk') { R(16, 9, 5, 2, sl); if (!on) { R(20, 0, 9, 14, h1); R(20, 0, 6, 13, h); R(21, 0, 2, 9, hl); R(22, 13, 5, 3, h); } }
      if (!['bald', 'scarf', 'buzz', 'mohawk'].includes(cu)) { oval(g, 24, 11, 12.500, 7.500, h1); oval(g, 23, 10, 11.500, 6.500, h); R(11, 11, 3, 10, h); R(34, 11, 3, 10, h1); for (let i = 0; i < 6; i++) { const l = [3, 5, 2, 4, 5, 3][i]; R(14 + i * 3.4, 14, 3, l, i > 3 ? h1 : h); } R(15, 7, 8, 1, hl); R(13, 9, 5, 1, hl); R(17, 11, 9, 1, hl); }
      if (cu === 'bald') { R(16, 9, 7, 2, sl); R(10, 17, 3, 8, h); R(35, 17, 3, 8, h1); }
      if (cu === 'fro' && on) { oval(g, 9, 21, 5, 8, h); oval(g, 39, 21, 5, 8, h1); }
      if (cu === 'fro' && !on) { oval(g, 24, 9, 17, 10, h1); oval(g, 23, 8, 15.500, 8.500, h); oval(g, 19, 5, 7, 3, hl); oval(g, 19.500, 6, 6, 2.6, h); R(14, 15, 20, 3, s); R(8, 14, 4, 9, h); R(36, 14, 4, 9, h1); }
      if (bd === 'full') { oval(g, 24, 32, 10.500, 7, h1); oval(g, 23, 31.500, 9.500, 6.2, h); R(14, 24, 2, 8, h); R(32, 24, 2, 8, h1); oval(g, 23.500, 25.500, 6.500, 3.500, s); R(22, 27, 4, 1, s2); R(18, 28, 12, 2, h1); R(21, 31, 6, 2, '#7a3440'); R(21, 31, 6, 1, '#f6ead8'); eye(16); eye(27); R(24, 23, 1, 3, s1); }
      if (cu === 'long') { R(11, 12, 3, 20, h); R(34, 12, 3, 20, h1); R(12, 14, 1, 14, hl); }
      if (st === 'scarf') { const u = o.hat || '#d6457a'; oval(g, 24, 11, 13, 8, sh(u, -1.3)); oval(g, 23, 10, 12, 7, u); R(13, 15, 22, 2, sh(u, -2)); R(15, 6, 8, 1, sh(u, 1.4)); for (let i = 0; i < 5; i++) R(14 + i * 4.500, 12 - (i % 2), 2, 2, '#ffd85a'); R(10, 27, 2, 4, '#ffd85a'); R(36, 27, 2, 4, '#ffd85a'); }
      const u = o.hat || o.top;
      if (st === 'cap') { oval(g, 24, 9, 13, 8, sh(u, -1.3)); oval(g, 23, 8.500, 12, 7.2, u); R(16, 4, 8, 1, sh(u, 1.4)); R(10, 14, 28, 3, sh(u, -2)); R(10, 14, 24, 1, u); }
      if (st === 'police') { R(9, 4, 30, 7, sh(u, -1.2)); R(11, 2, 26, 3, u); R(9, 5, 26, 4, u); R(12, 11, 24, 4, '#1c1626'); R(10, 15, 28, 2, '#0f0b16'); R(21, 5, 6, 6, '#ffd85a'); R(23, 7, 3, 3, '#c98d2c'); R(13, 3, 8, 1, sh(u, 1.3)); }
      if (st === 'beanie') { oval(g, 24, 9, 13, 9, sh(u, -1.3)); oval(g, 23, 8.500, 12, 8.2, u); R(11, 12, 27, 5, sh(u, -1)); for (let i = 12; i < 38; i += 3) R(i, 12, 1, 5, sh(u, -2)); R(16, 3, 7, 1, sh(u, 1.4)); }
      if (st === 'hat' || st === 'fedora') { R(14, 0, 20, 11, sh(u, -1.2)); R(14, 0, 14, 11, u); R(16, 0, 5, 7, sh(u, 1.2)); R(14, 8, 20, 3, o.trim || '#d62828'); R(6, 11, 36, 3, u); R(6, 13, 36, 2, sh(u, -2)); }
      if (st === 'band') { R(12, 12, 24, 4, u); R(12, 15, 24, 1, sh(u, -1.4)); R(14, 12, 8, 1, sh(u, 1.4)); }
      if (st === 'paper') { R(13, 2, 22, 10, '#f6f1e4'); R(28, 2, 7, 10, '#d8cfbc'); R(13, 8, 22, 2, '#d62828'); }
      if (o.crown) { R(11, 7, 26, 8, '#ffd85a'); R(11, 13, 26, 2, '#c98d2c'); for (const i of [11, 22, 33]) { R(i, 2, 4, 5, '#ffd85a'); R(i, 2, 4, 1, '#fff2b0'); } R(15, 5, 2, 2, '#ffd85a'); R(31, 5, 2, 2, '#ffd85a'); R(12, 8, 10, 1, '#fff2b0'); for (const [i, c_] of [[15, '#3f7fe0'], [22, '#e0404c'], [29, '#3f7fe0']]) R(i, 9, 4, 3, c_); }
      if (o.glasses) { for (const x of [14, 26]) { R(x, 19, 8, 1, '#241626'); R(x, 27, 8, 1, '#241626'); R(x, 19, 1, 9, '#241626'); R(x + 7, 19, 1, 9, '#241626'); R(x + 1, 20, 2, 1, '#e8f6fa'); } R(22, 22, 4, 1, '#241626'); }
      if (o.shades) { R(14, 20, 9, 6, '#17101c'); R(25, 20, 9, 6, '#17101c'); R(22, 20, 4, 2, '#17101c'); R(15, 21, 4, 1, '#7f97bd'); R(26, 21, 4, 1, '#7f97bd'); }
    }), '#3a2233');
    faces.set(key, c); return c;
  }
  root.People = { walker, flat, someone, face, me, LOOK, basic, surprise, PLAYER, COP, DEALERS, SKIN, HAIR, TOPS, PANTS, W, H };
})(window);
