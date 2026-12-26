/* The street: you, other people, cars, police, light and weather, and drawing all of it. */
(function (root) {
  'use strict';
  const { mk, rng, sh, mix, box, dot, oval } = root.Paint, T = root.Things, P = root.People, PL = root.Places, RM = root.Rooms;
  const DV = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, BACKW = { left: 'right', right: 'left', up: 'down', down: 'up' }, R = Math.random, pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const cv = document.getElementById('view'), g = cv.getContext('2d'), dark = document.createElement('canvas'), dg = dark.getContext('2d');
  const W = { place: null, room: null, peds: [], cars: [], fx: [], birds: [], stars: 0, seen: 99, hour: 9, scale: 3, vw: 0, vh: 0, cam: { x: 0, y: 0 }, cool: 0, way: null, comer: null, frozen: false, shake: 0, ready: false, hooks: {}, fade: 0, t: 0 };
  const me = W.me = { x: 0, y: 0, d: 'down', v: 0, f: 0, car: null, path: null, swing: 0, look: P.walker(P.PLAYER), hurt: 0 };
  const carArt = new Map(), art = (c, k, m = '') => { const q = c + k + m; if (!carArt.has(q)) { const a = T.car(c, k); if (m) { const [i, col] = m.split('|'), s = (d, x, y) => root.Arena.bits(a[d].getContext('2d'), +i, x, y, col); s('right', k === 'truck' ? 12 : 19, k === 'truck' || k === 'van' ? 6 : 14); s('left', k === 'truck' ? 26 : 19, k === 'truck' || k === 'van' ? 6 : 14); s('down', 9, k === 'truck' ? 4 : 10); s('up', 9, k === 'truck' ? 12 : 8); } carArt.set(q, a); } return carArt.get(q); };
  /** Your own car, waiting for you by the kerb. o: {id, a}. near: at your side instead of by the Metro */
  W.park = (o, near) => {
    W.cars = W.cars.filter(c => !c.own || c === me.car); if (!o || me.car && me.car.own === o.id) return; const p = W.place, y = PL.MAIN * 16 + 68; let x = near && !W.room ? clamp(me.x, 60, p.W - 60) : 818; for (const v of PL.V) if (x > v * 16 - 30 && x < (v + PL.RW) * 16 + 30) x = v * 16 - 40; if (x < 40) x = 420;
    W.cars = W.cars.filter(c => c === me.car || Math.abs(c.x - x) > 56 || Math.abs(c.y - y) > 30); W.cars.push({ x, y, d: 'right', v: 0, a: o.a, who: 'none', own: o.id }); return { x, y };
  };

  /* ---------- arriving ---------- */
  W.enter = (at, by) => {
    W.place = PL.build(at); W.room = null; W.peds = []; W.cars = []; W.fx = []; W.birds = []; W.stars = 0; W.seen = 99; W.way = null; W.comer = null; W.goons = null; W.siege = null; W.corner = null; trail.length = 0; W.flow = null; me.path = null; me.v = 0; me.room = null;
    const p = W.place, f = rng(at * 5 + 3);
    for (const q of p.parked) W.cars.push({ ...q, x: q.x, y: q.y, v: 0, kind: q.van ? 'van' : '', a: art(q.c, q.van ? 'van' : ''), who: 'none' });
    // people who stay put: dealers and the crew
    W.stand = []; let first = true;
    for (const s of p.spots) {
      if (s.k === 'dealer' && !s.door) { W.stand.push({ x: s.x, y: s.y - 2, d: 'down', a: P.walker(first ? P.DEALERS[at] : P.someone(f)), s }); s.first = first; first = false; }
      if (s.k === 'crew' && !W.classic) { const c = root.Game.CREWS[root.Game.crewAt(at)].color; [[-18, 1], [0, -5], [18, 2]].forEach(([dx, dy], i) => W.stand.push({ x: s.x + dx, y: s.y + dy, d: i === 2 ? 'left' : i ? 'down' : 'right', a: P.walker({ skin: P.SKIN[(at + i * 2) % 7], hair: ['#2a1c20', '#5b3420', '#141113'][i], top: ['#e8dcc8', '#2a2636', '#8a8494'][i], coat: i === 1 ? '#2a2636' : '', inner: c, stripe: i ? '' : c, pants: ['#4a4a5e', '#5b4a3a', '#2f2c40'][i], style: ['beanie', 'band', 'long'][i], hat: c, chain: i === 1, shades: i === 1 }), s })); }
      if (s.k === 'courts' && !W.classic) for (const [dx, dy, d] of [[-40, 22, 'up'], [34, 40, 'up']]) W.stand.push({ x: s.x + dx, y: s.y + dy, d, a: P.walker(P.someone(f)), hop: 1 });
    }
    for (let i = 0; i < 14; i++) spawnPed(true); for (let i = 0; i < 8; i++) spawnCar(true);
    for (let i = 0; i < 9; i++) { const x = 430 + R() * 620, y = 510 + R() * 180; if (free(x, y, 6, 4)) W.birds.push({ x, y, s: 0, z: 0, f: R() < .5, t: R() * 9 }); }
    if (by && by.car) { // rolls in from the edge of town in the same car
      const e = pick(p.exits.filter(e => e.d !== 'down' && e.d !== 'up' || !p.coast || e.d === 'up')), d = BACKW[e.d], [dx, dy] = DV[d], lane = p.lanes[d], c = by.car; c.d = d;
      if (dx) { c.x = e.x + e.w / 2 + dx * 60; c.y = lane.reduce((a, b) => Math.abs(b - e.y - e.h / 2) < Math.abs(a - e.y - e.h / 2) ? b : a); } else { c.y = e.y + e.h / 2 + dy * 60; c.x = lane.reduce((a, b) => Math.abs(b - e.x - 32) < Math.abs(a - e.x - 32) ? b : a); }
      W.cars = W.cars.filter(q => Math.abs(q.x - c.x) > 70 || Math.abs(q.y - c.y) > 60); c.v = 120; W.cars.push(c); me.car = c; me.x = c.x; me.y = c.y;
    } else { const q = by && by.home ? p.spots.find(s => s.id === by.home) : null; me.car = null; me.x = q ? q.x : p.start.x; me.y = q ? q.y + 10 : p.start.y; me.d = 'down'; }
    snap(); W.ready = true;
  };
  const snap = () => { const [x, y] = aim(); W.cam.x = x; W.cam.y = y; };
  const aim = () => { if (W.pan) return [clamp(W.pan.x - W.vw / 2, 0, Math.max(0, W.place.W - W.vw)), clamp(W.pan.y - W.vh / 2, 0, Math.max(0, W.place.H - W.vh))]; const A = W.room || W.place, w = W.vw, h = W.vh; return [A.W <= w ? (A.W - w) / 2 : clamp(me.x - w / 2, 0, A.W - w), A.H <= h ? (A.H - h) / 2 : clamp(me.y - 12 - h / 2, 0, A.H - h)]; };

  /* ---------- what is in the way ---------- */
  function free(x, y, w, h) {
    if (W.room) { if (x - w / 2 < 1 || x + w / 2 > W.room.W - 1 || y > W.room.H - 1 || y - h < 0) return false; return !W.room.solid.some(s => x + w / 2 > s[0] && x - w / 2 < s[0] + s[2] && y > s[1] && y - h < s[1] + s[3]); }
    const p = W.place; if (x - w / 2 < 0 || y - h < 0 || x + w / 2 >= p.W || y >= p.H) return false;
    for (let j = (y - h) >> 2; j <= (y - 1) >> 2; j++) for (let i = (x - w / 2) >> 2; i <= (x + w / 2 - 1) >> 2; i++) if (p.solid[j * p.SW + i]) return false;
    return true;
  }
  const half = d => d === 'left' || d === 'right' ? [23, 8] : [12, 17];
  const hits = (c, x, y, m = 0) => { const [a, b] = half(c.d); return Math.abs(x - c.x) < a + m && Math.abs(y - c.y) < b + m; };
  const walkable = (x, y) => free(x, y, 9, 6) && !W.cars.some(c => c !== me.car && c.v < 12 && hits(c, x, y - 2, 4));
  const tile = (x, y) => clamp(y >> 4, 0, W.place.th - 1) * W.place.tw + clamp(x >> 4, 0, W.place.tw - 1);
  // Steps from every tile to one place: police and dealers walk downhill on it
  function flow(x, y, cars) {
    const p = W.place, n = p.tw * p.th, no = new Uint8Array(n); if (cars) for (const c of W.cars) if (c !== me.car && c.v < 12) { const [a, b] = half(c.d); for (let j = (c.y - b - 6) >> 4; j <= (c.y + b + 8) >> 4; j++) for (let i = (c.x - a - 4) >> 4; i <= (c.x + a + 4) >> 4; i++) if (i >= 0 && j >= 0 && i < p.tw && j < p.th && Math.abs(i * 16 + 8 - c.x) < a + 5 && (Math.abs(j * 16 + 9 - c.y) < b + 5 || Math.abs(j * 16 + 1 - c.y) < b + 5)) no[j * p.tw + i] = 1; }
    const F = new Int16Array(n).fill(-1), q = [tile(x, y)]; F[q[0]] = 0;
    if (!p.pass) { p.pass = new Uint8Array(n); const keep = W.room; W.room = null; for (let i = 0; i < n; i++) p.pass[i] = free(i % p.tw * 16 + 8, (i / p.tw | 0) * 16 + 15, 10, 15) ? 1 : 0; W.room = keep; }
    for (let k = 0; k < q.length; k++) { const c = q[k], cx = c % p.tw; for (const s of [cx > 0 ? -1 : 0, cx < p.tw - 1 ? 1 : 0, -p.tw, p.tw]) { const t = c + s; if (s && t >= 0 && t < n && F[t] < 0 && p.pass[t] && !no[t]) { F[t] = F[c] + 1; q.push(t); } } }
    return F;
  }
  function follow(o, F, sp, dt, tx, ty) {
    const p = W.place, c = tile(o.x, o.y - 3); let bx = tx, by = ty;
    if (F[c] > 1 || F[c] < 0) { let best = F[c] < 0 ? 9999 : F[c], to = -1; for (const s of [-1, 1, -p.tw, p.tw]) { const v = F[c + s]; if (v >= 0 && v < best) { best = v; to = c + s; } } if (to >= 0) { bx = to % p.tw * 16 + 8; by = (to / p.tw | 0) * 16 + 11; } else if (F[c] < 0) { bx = tx; by = ty; } }
    const dx = bx - o.x, dy = by - o.y, l = Math.hypot(dx, dy) || 1, st = Math.min(l, sp * dt); o.x += dx / l * st; o.y += dy / l * st; o.d = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down'; o.f += st / 7;
  }
  // The way to a point, for a tap or a click
  function route(x, y) {
    if (W.room) return [[x, y]];
    const F = flow(x, y, true), p = W.place, out = []; let c = tile(me.x, me.y - 3);
    if (F[c] < 0) { let to = -1; for (const s of [-1, 1, -p.tw, p.tw, -p.tw - 1, -p.tw + 1, p.tw - 1, p.tw + 1]) if (F[c + s] >= 0 && (to < 0 || F[c + s] < F[to])) to = c + s; if (to < 0) return [[x, y]]; c = to; out.push([c % p.tw * 16 + 8, (c / p.tw | 0) * 16 + 11]); }
    while (F[c] > 0) { let to = c; for (const s of [-1, 1, -p.tw, p.tw]) if (F[c + s] >= 0 && F[c + s] < F[to]) to = c + s; if (to === c) break; c = to; out.push([c % p.tw * 16 + 8, (c / p.tw | 0) * 16 + 11]); }
    for (let i = 1; i < out.length - 1;) { const [a, b, d] = [out[i - 1], out[i], out[i + 1]]; if ((a[0] === b[0] && b[0] === d[0]) || (a[1] === b[1] && b[1] === d[1])) out.splice(i, 1); else i++; }
    out[out.length ? out.length - 1 : 0] = [x, y]; return out;
  }
  const inView = (x, y, m = 30) => x > W.cam.x - m && x < W.cam.x + W.vw + m && y > W.cam.y - m && y < W.cam.y + W.vh + m + 30;

  /* ---------- people ---------- */
  function spawnPed(any, cop) {
    const N = W.place.nodes;
    for (let k = 0; k < 14; k++) {
      const a = N[Math.floor(R() * N.length)], b = N[pick(a.to)], u = R(), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u; if (x < 0 || y < 0 || x > W.place.W || y > W.place.H) continue;
      if (!any && inView(x, y)) continue; if (cop && Math.hypot(x - me.x, y - me.y) > 420) continue; if (any && Math.hypot(x - me.x, y - me.y) < 40) continue;
      const o = { x, y, to: N.indexOf(b), from: N.indexOf(a), side: (R() - .5) * 15, sp: 24 + R() * 18, d: 'down', f: R() * 4, a: P.walker(cop ? { ...P.COP, skin: pick(P.SKIN) } : P.someone({ ...helper }, W.night > .4)), cop, wait: 0, scare: 0, down: 0 };
      o.x += Math.abs(b.y - a.y) > 1 ? o.side : 0; o.y += Math.abs(b.x - a.x) > 1 ? o.side * .7 : 0; W.peds.push(o); return o;
    }
  }
  const helper = { pick, chance: p => R() < p };
  function pedStep(o, dt) {
    if (o.down > 0) { o.down -= dt; if (o.down <= 0) o.scare = 6; return; }
    if (o.wait > 0) { o.wait -= dt; return; }
    const N = W.place.nodes, a = N[o.from], b = N[o.to], ver = Math.abs(a.x - b.x) < 2, tx = b.x + (ver ? o.side : 0), ty = b.y + (ver ? 0 : o.side * .7), dx = tx - o.x, dy = ty - o.y, l = Math.hypot(dx, dy), sp = o.scare > 0 ? 95 : o.sp; o.scare -= dt;
    if (l < 3) { if (b.end) { o.gone = 1; return; } const w = b.to.filter(i => i !== o.from); o.from = o.to; o.to = pick(w.length ? w : b.to); if (R() < .06 && o.scare <= 0) o.wait = 1 + R() * 3; return; }
    const mx = dx / l * sp * dt, my = dy / l * sp * dt; if (Math.hypot(o.x + mx * 6 - me.x, o.y + my * 6 - me.y) < 9 && !me.car && o.scare <= 0) { o.wait = .4; return; }
    o.x += mx; o.y += my; o.f += sp * dt / 7; o.d = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down';
  }
  W.say = (o, text) => { o.say = text; o.sayT = 3.2; o.wait = Math.max(o.wait || 0, 3); };
  const scare = (x, y, r) => { for (const o of W.peds) if (!o.cop && Math.hypot(o.x - x, o.y - y) < r) { o.scare = 6; o.wait = 0; if (!o.say) { o.say = pick(['Hey!', '!!', 'Run!', 'Police!']); o.sayT = 1.2; } } };
  function crime(n) { if (W.classic) return; W.stars = Math.min(5, W.stars + n); W.seen = 0; W.hooks.crime && W.hooks.crime(n); }
  W.crime = crime;

  /* ---------- cars ---------- */
  function spawnCar(any, cop) {
    const p = W.place, L = p.lanes;
    for (let k = 0; k < 12; k++) {
      const d = pick(['left', 'right', 'up', 'down']), l = pick(L[d]), hor = d === 'left' || d === 'right', lim = hor ? p.W : p.coast ? PL.BACK * 16 : p.H; const u = any ? R() * lim : R() < .5 ? (d === 'right' || d === 'down' ? -20 : lim + (hor || !p.coast ? 20 : -40)) : R() * lim, x = hor ? u : l, y = hor ? l : u;
      if (!any && inView(x, y, 40)) continue; if (W.cars.some(c => Math.abs(c.x - x) < 64 && Math.abs(c.y - y) < 60)) continue; if (any && Math.hypot(x - me.x, y - me.y) < 60) continue;
      const kind = cop ? 'cop' : R() < .1 ? 'taxi' : R() < .14 ? 'van' : '', c = { x, y, d, v: 40, who: cop ? 'cop' : 'ai', ...(q => ({ c: q, kind, a: art(q, kind) }))(cop ? '#33446e' : kind === 'taxi' ? '#f0b040' : pick(T.PAINTS)), top: 58 + R() * 26, last: -1, wait: 0 }; const z = zone(c); if (z >= 0) continue; W.cars.push(c); return c;
    }
  }
  const zone = c => { const i = PL.V.findIndex(v => c.x > v * 16 && c.x < (v + PL.RW) * 16), j = [[PL.MAIN, PL.MH], [PL.BACK, PL.RW]].findIndex(r => c.y > r[0] * 16 && c.y < (r[0] + r[1]) * 16); return i < 0 || j < 0 ? -1 : i * 2 + j; };
  function carStep(c, dt) {
    const p = W.place, [dx, dy] = DV[c.d]; let want = c.who === 'cop' && W.stars ? 105 : c.top;
    const [ha, hb] = half(c.d), len = (dx ? ha : hb), look = len + 14 + c.v * .35;
    const blocked = (x, y, a, b) => { const ax = x - c.x, ay = y - c.y, f = ax * dx + ay * dy, s = Math.abs(ax * dy) + Math.abs(ay * dx); return f > 2 && f < look + a && s < (dx ? 9 : 12) + b; };
    let stop = false;
    for (const o of W.cars) if (o !== c && blocked(o.x, o.y, dx ? half(o.d)[0] : half(o.d)[1], dx ? half(o.d)[1] - 1 : half(o.d)[0] - 1)) { stop = true; break; }
    if (!stop) for (const o of W.peds) if (!o.cop && blocked(o.x, o.y, 4, 3)) { stop = true; break; }
    if (!stop && !me.car && !W.room && blocked(me.x, me.y - 3, 5, 5)) { stop = true; if (!c.honk && c.wait > .8) { c.honk = 4; W.hooks.sound && W.hooks.sound('honk'); } }
    c.honk = Math.max(0, (c.honk || 0) - dt);
    // wait for whoever is crossing
    const ahead = { x: c.x + dx * (len + 12), y: c.y + dy * (len + 12) }, z = zone(ahead); if (!stop && z >= 0 && zone(c) < 0 && c.wait < 4 && W.cars.some(o => o !== c && o.v > 8 && zone(o) === z && (DV[o.d][0] !== 0) !== (dx !== 0))) stop = true;
    if (stop) { want = 0; c.wait += dt; } else c.wait = Math.max(0, c.wait - dt * 3);
    c.v += clamp(want - c.v, -260 * dt, 70 * dt); if (c.v < 0) c.v = 0;
    const zc = zone(c); if (zc >= 0 && c.last !== zc) {
      c.last = zc; const i = zc >> 1, j = zc & 1, T_ = p.coast && j === 1, opt = []; for (const d of ['left', 'right', 'up', 'down']) { if (d === BACKW[c.d] || (d === 'down' && T_)) continue; const line = d === 'left' || d === 'right' ? p.lanes[d][j] : p.lanes[d][i]; if (d === c.d) opt.push([d, null], [d, null]); else { const now = dx ? (line - c.x) * dx : (line - c.y) * dy; if (now > 0) opt.push([d, line]); } }
      let ch = opt.length ? pick(opt) : [c.d, null]; if (c.who === 'cop' && W.stars) { let best = 1e9; for (const o of opt) { const [a, b] = DV[o[0]], q = Math.hypot(c.x + a * 120 - me.x, c.y + b * 120 - me.y); if (q < best) { best = q; ch = o; } } } c.turn = ch[1] === null ? null : ch;
    } else if (zc < 0) c.last = -1;
    const st = c.v * dt; if (c.turn) { const line = c.turn[1], left = dx ? (line - c.x) * dx : (line - c.y) * dy; if (left <= st) { if (dx) c.x = line; else c.y = line; c.d = c.turn[0]; c.turn = null; return; } }
    c.x += dx * st; c.y += dy * st;
  }
  function drive(c, dt, k) {
    let want = k.x ? (k.x < 0 ? 'left' : 'right') : k.y ? (k.y < 0 ? 'up' : 'down') : null; if (k.x && k.y) want = Math.abs(k.x) > Math.abs(k.y) + .2 ? (k.x < 0 ? 'left' : 'right') : Math.abs(k.y) > Math.abs(k.x) + .2 ? (k.y < 0 ? 'up' : 'down') : c.d === 'left' || c.d === 'right' ? (k.y < 0 ? 'up' : 'down') : (k.x < 0 ? 'left' : 'right');
    const fits = (d, x, y) => { const [a, b] = half(d); return free(x, y + b, a * 2 - 4, b * 2 - 2); };
    if (want && want === BACKW[c.d]) { c.v -= 420 * dt; if (c.v < 8) { c.v = 0; if (fits(want, c.x, c.y)) c.d = want; } }
    else { if (want && want !== c.d) { let ok = fits(want, c.x, c.y); if (!ok) for (const n of [4, -4, 8, -8]) { const [a, b] = DV[c.d]; if (fits(want, c.x + a * n, c.y + b * n)) { c.x += a * n; c.y += b * n; ok = true; break; } } if (ok) { c.d = want; if (c.v > 110) { c.v *= .78; puff(c.x, c.y + 8, 3, '#8a8494'); } } } if (want) c.v += (k.run ? 230 : 170) * dt; else c.v -= 150 * dt; }
    if (k.brake) c.v -= 420 * dt; c.v = clamp(c.v, 0, k.run ? 235 : 190);
    const [dx, dy] = DV[c.d], st = c.v * dt, nx = c.x + dx * st, ny = c.y + dy * st;
    const other = W.cars.find(o => { if (o === c) return false; const [a, b] = half(c.d), [e, f] = half(o.d); return Math.abs(o.x - nx) < a + e - 3 && Math.abs(o.y - ny) < b + f - 3 && (Math.abs(o.x - nx) < Math.abs(o.x - c.x) || Math.abs(o.y - ny) < Math.abs(o.y - c.y)); });
    if (other || !fits(c.d, nx, ny)) { if (c.v > 90) { W.shake = .25; W.hooks.sound && W.hooks.sound('crash'); puff(nx + dx * 20, ny + dy * 14, 6, '#ffd85a'); W.hooks.crash && W.hooks.crash(c, c.v); if (other && other.who !== 'none') crime(.5); } if (other) other.v *= .3; c.v = 0; } else { c.x = nx; c.y = ny; }
    if (c.v > 60) for (const o of W.peds) if (!o.down && hits(c, o.x, o.y - 2, 2)) { o.down = 4; o.x += dx * 14; o.y += dy * 10; W.hooks.sound && W.hooks.sound('hit'); scare(o.x, o.y, 160); crime(o.cop ? 2 : 1); W.hooks.hurt && W.hooks.hurt(8); }
    me.x = c.x; me.y = c.y + 4; me.d = c.d;
    const e = W.place.exits.find(e => c.x > e.x - 20 && c.x < e.x + e.w + 20 && c.y > e.y - 20 && c.y < e.y + e.h + 20 && c.d === e.d); if (e) { c.v = 0; W.hooks.leave && W.hooks.leave(e); }
  }
  W.hotCar = () => { const s = W.place.spots.find(s => s.k === 'chop'), c = W.hot, at = W.room ? me.back : me; return s && c && !c.own && W.cars.includes(c) && Math.hypot(c.x - s.x, c.y - s.y) < 230 && at ? c : null; };
  W.turnBack = () => { const c = me.car; if (!c) return; c.d = BACKW[c.d]; const [a, b] = DV[c.d], L = W.place.lanes[c.d], now = a ? c.y : c.x, l = L.reduce((p, q) => Math.abs(q - now) < Math.abs(p - now) ? q : p); if (a) c.y = l; else c.x = l; c.x += a * 40; c.y += b * 40; };
  W.nearCar = () => { let best = null, bd = 44; if (W.room || me.car) return null; for (const c of W.cars) { const d = Math.hypot((c.x - me.x) * (half(c.d)[0] > 15 ? .7 : 1), c.y - me.y + 4); if (d < bd && c.v < 60) { bd = d; best = c; } } return best; };
  W.useCar = () => {
    if (me.car) { const c = me.car, tries = c.d === 'left' || c.d === 'right' ? [[0, 18], [0, -12], [30, 0], [-30, 0]] : [[-20, 0], [20, 0], [0, 28], [0, -24]]; for (const [x, y] of tries) if (free(c.x + x, c.y + y, 9, 6)) { me.x = c.x + x; me.y = c.y + y; me.car = null; c.v = 0; c.who = 'none'; me.d = y > 0 ? 'down' : 'up'; W.hooks.sound && W.hooks.sound('door'); return true; } return false; }
    const c = W.nearCar(); if (!c) return false; if (c.own && W.hooks.start && !W.hooks.start(c)) return true; const stolen = c.who === 'ai' || c.who === 'cop'; if (stolen) { const o = spawnPed(true); if (o) { o.x = c.x; o.y = c.y + (half(c.d)[1]) + 6; o.say = 'My car!'; o.sayT = 2; o.scare = 5; } crime(c.who === 'cop' ? 2 : 1); W.hooks.hurt && W.hooks.hurt(3); }
    c.who = 'me'; me.car = c; if (!c.own) W.hot = c; me.path = null; W.hooks.sound && W.hooks.sound('door'); return true;
  };
  W.punch = () => {
    if (me.car || W.room || me.swing > 0) return; me.swing = .28; W.hooks.sound && W.hooks.sound('swing'); const [dx, dy] = DV[me.d], x = me.x + dx * 13, y = me.y + dy * 11;
    if (W.goons) for (const o of W.goons.list) if (Math.hypot(o.x - x, o.y - y) < 18) { W.hooks.jumped && W.hooks.jumped(); return; }
    for (const o of W.peds) if (!o.down && Math.hypot(o.x - x, o.y - y) < 14) { o.down = 5; W.hooks.sound && W.hooks.sound('hit'); W.shake = .12; puff(o.x, o.y - 14, 5, '#fff2b0'); scare(o.x, o.y, 150); if (o.cop) { W.hooks.caught && W.hooks.caught(); return; } crime(1); W.hooks.hurt && W.hooks.hurt(4); return; }
  };

  /* ---------- the police on the street ---------- */
  let copT = 0, flowT = 0;
  function police(dt) {
    if (W.stars <= 0) { for (const o of W.peds) if (o.cop && !inView(o.x, o.y)) o.gone = 1; for (const c of W.cars) if (c.who === 'cop' && !W.stars && !inView(c.x, c.y, 60)) c.gone = 1; return; }
    const foot = W.peds.filter(o => o.cop), cars = W.cars.filter(c => c.who === 'cop'); W.seen += dt;
    if ((copT -= dt) <= 0) { copT = 3.2; const n = Math.ceil(W.stars); if (foot.length < n) spawnPed(false, true); if (cars.length < Math.min(3, n)) spawnCar(false, true); }
    for (const c of cars) { const d = Math.hypot(c.x - me.x, c.y - me.y); if (d < 230) W.seen = 0; if (d < 95 && !me.car && !c.out) { c.out = 1; c.v = 0; c.top = 0; for (const s of [-1, 1]) { const o = spawnPed(true, true) || spawnPed(false, true); if (o) { o.x = c.x + (half(c.d)[0] > 15 ? s * 10 : s * 20); o.y = c.y + (half(c.d)[0] > 15 ? 16 : 0); } } } }
    for (const o of foot) {
      if (o.down > 0) { o.down -= dt; continue; } const d = Math.hypot(o.x - me.x, o.y - me.y); if (d < 190) W.seen = 0;
      if (W.flow && !W.room) follow(o, W.flow, 84 + W.stars * 4, dt, me.x, me.y); if (d < (me.car ? 26 : 13) && !W.room && (!me.car || me.car.v < 30)) { W.hooks.caught && W.hooks.caught(); return; }
    }
    if (W.seen > 6) { W.stars = Math.max(0, W.stars - dt * .5); if (W.stars < .05) { W.stars = 0; W.hooks.lost && W.hooks.lost(); } }
  }
  /** The two you bring walk in your steps */
  const trail = []; function pals() {
    const l = trail[trail.length - 1], d = l ? Math.hypot(l[0] - me.x, l[1] - me.y) : 99; if (d > 40) { trail.length = 0; trail.push([me.x, me.y, me.d]); } else if (d > 2) { trail.push([me.x, me.y, me.d]); if (trail.length > 40) trail.shift(); }
    (W.pals || []).forEach((o, i) => { const q = trail[Math.max(0, trail.length - 1 - 9 * (i + 1))]; o.go = o.x !== undefined && Math.hypot(q[0] - o.x, q[1] - o.y) > .5; if (o.go) o.f += .22; o.x = q[0]; o.y = q[1]; o.d = q[2]; o.off = trail.length < 9 * (i + 1) + 1; });
  }
  /** Goons come looking: a moment to look around, then they walk straight at you until you lose them. */
  function hunt(h, dt) {
    if ((h.wait -= dt) > 0) return; if (h.list.length < h.looks.length && (h.next = (h.next || 0) - dt) <= 0) { h.next = .5; const o = spawnPed(false); if (o) { W.peds.splice(W.peds.indexOf(o), 1); if (flow(me.x, me.y)[tile(o.x, o.y)] >= 0 && Math.hypot(o.x - me.x, o.y - me.y) < 700) { h.list.push({ x: o.x, y: o.y, d: 'down', f: 0, goon: 1, a: P.walker(h.looks[h.list.length]) }); if (h.list.length === 1) W.hooks.hunted && W.hooks.hunted(); } } }
    h.left -= dt; if (h.left < 0) { W.goons = null; W.hooks.gaveUp && W.hooks.gaveUp(); return; }
    for (const o of h.list) { if (W.flow) follow(o, W.flow, 97, dt, me.x, me.y); if (Math.hypot(o.x - me.x, o.y - me.y) < (me.car ? 24 : 14) && (!me.car || me.car.v < 30)) { W.hooks.jumped && W.hooks.jumped(); return; } }
  }
  /** The dealer walks over. */
  W.call = who => { if (W.stars > 0 || W.room || W.comer) return false; const o = spawnPed(false); if (!o) return false; W.peds.splice(W.peds.indexOf(o), 1); const F = flow(me.x, me.y); if (F[tile(o.x, o.y)] < 0) return false; W.comer = { x: o.x, y: o.y, d: 'down', f: 0, a: P.walker(P.DEALERS[W.place.at]), here: false, left: 60 }; return true; };

  /* ---------- small things that make it alive ---------- */
  function puff(x, y, n, c) { for (let i = 0; i < n; i++) W.fx.push({ x, y, vx: (R() - .5) * 50, vy: -R() * 40, t: .5 + R() * .3, c, s: 1 + (R() * 2 | 0) }); }
  W.coins = (n = 12) => { for (let i = 0; i < n; i++) W.fx.push({ x: me.x + (R() - .5) * 10, y: me.y - 26, vx: (R() - .5) * 90, vy: -60 - R() * 70, g: 260, t: .8 + R() * .3, c: R() < .5 ? '#ffd85a' : '#fff2b0', s: 2, coin: 1 }); };

  /* ---------- one step of time ---------- */
  W.step = (dt, k) => {
    W.t += dt; if (!W.ready) return; const p = W.place; me.swing = Math.max(0, me.swing - dt); W.shake = Math.max(0, W.shake - dt);
    if (!W.frozen) {
      if (W.hour < (W.late || 26)) W.hour += dt / 7;
      if (me.car) drive(me.car, dt, k);
      else {
        let mx = k.x, my = k.y; if (mx || my) me.path = null;
        else if (me.path && me.path.length) { const [x, y] = me.path[0], dx = x - me.x, dy = y - me.y, l = Math.hypot(dx, dy); if (l < 4) { me.path.shift(); if (!me.path.length) { me.path = null; me.then && me.then(); me.then = null; } } else { mx = dx / l; my = dy / l; } me.stuck = (me.stuck || 0) + dt; if (me.stuck > .7) { if (Math.hypot(me.x - me.lx, me.y - me.ly) < 6) { const [x, y] = me.path ? me.path[0] : [0, 0], end = me.path && me.path[me.path.length - 1]; me.tries = (me.tries || 0) + 1; if (me.path && !W.room && me.tries < 5) { if (Math.hypot(x - me.x, y - me.y) < 28 && walkable(x, y)) { me.x = x; me.y = y; } else me.path = route(end[0], end[1]); } else { me.path = null; me.then && me.then(); me.then = null; } } me.stuck = 0; me.lx = me.x; me.ly = me.y; } }
        const l = Math.hypot(mx, my); if (l > .1) {
          const sp = (k.run ? 168 : 116) * (1 + (W.agi || 0) * .015) * Math.min(1, l), vx = mx / l * sp * dt, vy = my / l * sp * dt, w = W.room ? (x, y) => free(x, y, 9, 6) : walkable, ox = me.x, oy = me.y; if (!w(me.x, me.y)) { me.x += vx; me.y += vy; } else { if (w(me.x + vx, me.y)) me.x += vx; else if (!vy) for (const s of [-1, 1]) if (w(me.x + vx, me.y + s * 5)) { me.y += s * sp * dt * .6; break; } if (w(me.x, me.y + vy)) me.y += vy; else if (!vx) for (const s of [-1, 1]) if (w(me.x + s * 5, me.y + vy)) { me.x += s * sp * dt * .6; break; } }
          me.d = Math.abs(mx) > Math.abs(my) * 1.01 ? mx < 0 ? 'left' : 'right' : my < 0 ? 'up' : 'down'; me.moving = Math.hypot(me.x - ox, me.y - oy) > .1; const was = me.f | 0; if (me.moving) me.f += sp * dt / 13; if ((me.f | 0) !== was && (me.f | 0) % 2) { W.hooks.sound && W.hooks.sound('step'); if (k.run) puff(me.x, me.y, 1, '#d8ccb8'); }
          if (W.room) { if (me.y > W.room.H - 5 && my > 0) W.hooks.exit && W.hooks.exit(); }
          else if (my < -.3) { const s = p.spots.find(s => s.door && Math.abs(s.x - me.x) < 9 && me.y < s.y + 4 && me.y > s.y - 6); if (s) W.hooks.door && W.hooks.door(s); }
        } else { me.moving = false; me.f = 0; }
      }
      // life on the street goes on while you are inside, but nothing out there can touch you
      if (!W.room) {
        for (const o of W.peds) { if (!o.cop) pedStep(o, dt); else if (W.stars <= 0) pedStep(o, dt); if (o.sayT > 0 && (o.sayT -= dt) <= 0) o.say = null; if (Math.hypot(o.x - me.x, o.y - me.y) > 900) o.gone = 1; } W.peds = W.peds.filter(o => !o.gone);
        if (W.peds.length < (W.night > .5 ? 14 : 22) && R() < dt * 2) spawnPed(false);
        for (const c of W.cars) { if (c.who === 'ai' || c.who === 'cop') carStep(c, dt); if (c.x < -60 || c.y < -60 || c.x > p.W + 60 || c.y > p.H + 60 || (c.wait > 14 && !inView(c.x, c.y, 50))) c.gone = 1; } W.cars = W.cars.filter(c => !c.gone || c === me.car);
        if (W.cars.filter(c => c.who === 'ai').length < (W.night > .5 ? 7 : 10) && R() < dt * 1.5) spawnCar(false);
        if ((flowT -= dt) <= 0 && (W.stars > 0 || W.comer || W.goons)) { flowT = .35; W.flow = flow(me.x, me.y); }
        police(dt); if (W.stars > 0 && W.comer) W.comer = null;
        if (!me.car) pals(); if (W.goons && !W.stars) hunt(W.goons, dt);
        if (W.comer) { const c = W.comer; c.left -= dt; if (!c.here && W.flow) { follow(c, W.flow, 100, dt, me.x, me.y); if (Math.hypot(c.x - me.x, c.y - me.y) < 22) { c.here = true; c.f = 0; c.d = c.x < me.x ? 'right' : 'left'; W.hooks.came && W.hooks.came(); } } if (c.left < 0) W.comer = null; }
        for (const b of W.birds) { b.t += dt; if (b.s) { b.z += 42 * dt; b.x += (b.f ? -1 : 1) * 70 * dt; b.y -= 12 * dt; if (b.z > 200) { b.s = 0; b.z = 0; b.x = 430 + R() * 620; b.y = 510 + R() * 180; if (inView(b.x, b.y) || !free(b.x, b.y, 6, 4)) b.s = 1, b.z = 150; } } else if (Math.hypot(b.x - me.x, b.y - me.y) < 34 || (me.car && Math.hypot(b.x - me.x, b.y - me.y) < 60)) { b.s = 1; b.f = b.x < me.x; if (R() < .4) W.hooks.sound && W.hooks.sound('wings'); } else if (R() < dt * .5) { b.x += R() < .5 ? -2 : 2; b.f = !b.f; } }
      }
    }
    for (const f of W.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.g || 60) * dt; } W.fx = W.fx.filter(f => f.t > 0);
    if (p.at === 0 || p.at === 1 || p.at === 6) if (R() < dt * 1.2) W.fx.push({ x: W.cam.x + R() * W.vw, y: W.cam.y + R() * W.vh * .7, vx: 10 + R() * 8, vy: 10, g: 2, t: 3, c: '#b590e0', s: 1 + (R() * 2 | 0) });
    const [ax, ay] = aim(), z = Math.min(1, dt * (W.room ? 14 : 9)); W.cam.x += (ax - W.cam.x) * z; W.cam.y += (ay - W.cam.y) * z;
  };
  W.go = (x, y, then) => { me.path = route(x, y); me.then = then || null; me.stuck = me.tries = 0; me.lx = me.x; me.ly = me.y; };
  W.inside = room => { me.back = { x: me.x, y: me.y }; W.room = room; me.x = room.start.x; me.y = room.start.y; me.d = 'up'; me.path = null; snap(); };
  W.outside = () => { W.room = null; me.x = me.back.x; me.y = me.back.y + 6; me.d = 'down'; me.path = null; snap(); };

  /* ---------- light ---------- */
  const SKY = [[5, '#8a7ab8'], [6.500, '#ffc8a8'], [8, '#fff0dc'], [10, '#ffffff'], [16, '#fffaf0'], [17.500, '#ffdca8'], [18.700, '#f8a890'], [19.700, '#a884b8'], [21, '#6466a8'], [26, '#565aa0'], [29, '#565aa0']];
  const ambient = h => { for (let i = 1; i < SKY.length; i++) if (h <= SKY[i][0]) { const [a, c] = SKY[i - 1], [b, d] = SKY[i]; return mix(c, d, clamp((h - a) / (b - a), 0, 1)); } return SKY[SKY.length - 1][1]; };
  const glows = new Map();
  function glow(r, c) { const k = r + c; if (!glows.has(k)) glows.set(k, mk(r * 2, r * 2, q => { const [a, b, d] = root.Paint.rgb(c); for (let i = 14; i > 0; i--) { q.fillStyle = `rgba(${a},${b},${d},${.022 + (14 - i) * .0085})`; const w = r * i / 14; for (let y = -w; y < w; y += 1) { const s = Math.sqrt(w * w - y * y) | 0; q.fillRect(r - s, (r + y) | 0, s * 2, 1); } } })); return glows.get(k); }
  const metroFrames = 0;

  /* ---------- drawing ---------- */
  W.resize = () => { const d = window.devicePixelRatio || 1, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); W.vw = Math.ceil(w / W.scale); W.vh = Math.ceil(h / W.scale); cv.width = dark.width = W.vw; cv.height = dark.height = W.vh; cv.style.width = W.vw * W.scale / d + 'px'; cv.style.height = W.vh * W.scale / d + 'px'; W.dpr = d; if (W.ready) snap(); };
  W.toWorld = (cx, cy) => [cx * W.dpr / W.scale + Math.round(W.cam.x), cy * W.dpr / W.scale + Math.round(W.cam.y)];
  W.toScreen = (x, y) => [(x - Math.round(W.cam.x)) * W.scale / W.dpr, (y - Math.round(W.cam.y)) * W.scale / W.dpr];
  const shadow = (x, y, w = 7) => { g.fillStyle = 'rgba(48,24,80,.28)'; g.fillRect(x - w + 1, y - 2, w * 2 - 2, 1); g.fillRect(x - w, y - 1, w * 2, 2); g.fillRect(x - w + 1, y + 1, w * 2 - 2, 1); };
  function person(o, cx, cy, frame) { const x = Math.round(o.x) - cx, y = Math.round(o.y) - cy; if (o.down > 0) { const s = o.flat || (o.flat = mk(32, 20, q => { q.translate(32, 0); q.rotate(Math.PI / 2); q.drawImage(o.a.down[0], 0, 0); })); g.drawImage(s, x - 16, y - 14); return; } shadow(x, y); g.drawImage(o.a[o.d][frame === undefined ? (o.wait > 0 ? 0 : (o.f | 0) % 4) : frame], x - 10, y - 30 - (o.hop ? Math.max(0, Math.sin(W.t * 5 + o.x) * 5 | 0) : 0)); }
  function drawCar(c, cx, cy, lit) { const x = Math.round(c.x) - cx, y = Math.round(c.y) - cy, side = c.d === 'left' || c.d === 'right', s = c.a[c.d]; g.fillStyle = 'rgba(48,24,80,.3)'; if (side) g.fillRect(x - 22, y + 4, 48, 7); else g.fillRect(x - 11, y + 12, 27, 9); const bob = c.v > 20 && (W.t * 12 | 0) % 2 ? 1 : 0; g.drawImage(s, x - (s.width >> 1), y + (side ? 11 : 21) - s.height - bob); if (c.who === 'cop' && W.stars > 0) { g.fillStyle = (W.t * 7 | 0) % 2 ? '#ff5a4a' : '#5a8aff'; const ty = side ? y - 18 : c.d === 'down' ? y - 9 : y - 5; g.fillRect(x - 5, ty - bob, 11, 3); } }
  function bubble(o, cx, cy) { W.bubbles.push(o); }

  W.draw = () => {
    if (!W.ready) return; const h = W.bright ? clamp(W.hour, 9, 16.5) : W.hour, amb = ambient(h < 5 ? h + 24 : h), n = W.night = clamp((h - 18) / 2.500, 0, 1) || clamp((6.500 - h) / 1.500, 0, 1), sx = W.shake > 0 ? Math.round((R() - .5) * 5) : 0, sy = W.shake > 0 ? Math.round((R() - .5) * 5) : 0, cx = Math.round(W.cam.x) + sx, cy = Math.round(W.cam.y) + sy; g.imageSmoothingEnabled = false; W.bubbles = [];
    if (W.room) return drawRoom(cx, cy);
    const p = W.place; g.fillStyle = '#2a2038'; g.fillRect(0, 0, W.vw, W.vh); g.drawImage(p.ground, -cx, -cy); if (p.sea) g.drawImage(p.sea[(W.t * 3 | 0) % 6], -cx, p.wy - cy);
    if (W.way) { const x = W.way.x - cx, y = W.way.y - cy, r = 9 + (W.t * 8 | 0) % 5; g.fillStyle = '#ffd85a'; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .5), 2, 1); } }
    const L = []; const X0 = cx - 10, X1 = cx + W.vw + 10, Y0 = cy - 10, Y1 = cy + W.vh + 10;
    for (const q of p.objs) { let o = q; if (q.sign || q.plus || q.guard || q.on || q.ban || q.tag || q.turf !== undefined) { const t = W.hooks.extra && W.hooks.extra(q); if (!t) continue; o = { t, x: q.x, y: q.y }; } const t = o.t, x = o.x - t.x, y = o.y - t.y; if (x > X1 || y > Y1 || x + t.c.width < X0 || y + t.c.height < Y0) continue; L.push([o.back ? -1 : o.y, 0, o, x - cx, y - cy]); }
    for (const o of W.stand) if (inView(o.x, o.y)) L.push([o.y, 1, o, 0]); for (const o of W.peds) if (inView(o.x, o.y)) L.push([o.y, 1, o]); if (W.goons) for (const o of W.goons.list) if (inView(o.x, o.y)) L.push([o.y, 1, o]); if (W.siege) for (const o of W.siege) L.push([o.y, 1, o, 0]); if (W.corner) for (const o of W.corner) L.push([o.y, 1, o, 0]); if (!me.car && !W.pan) for (const o of W.pals || []) if (o.x !== undefined && !o.off) L.push([o.y - .1, 1, o, o.go && me.moving ? undefined : 0]); if (W.comer) L.push([W.comer.y, 1, W.comer, W.comer.here ? 0 : undefined]);
    for (const c of W.cars) if (inView(c.x, c.y, 60)) L.push([c.y + (half(c.d)[0] > 15 ? 8 : 16), 2, c]); if (!me.car && !W.pan) L.push([me.y, 3, me]); for (const b of W.birds) if (inView(b.x, b.y, 220)) L.push([b.s ? 9999 : b.y, 4, b]);
    L.sort((a, b) => a[0] - b[0]);
    const mx = me.x, my = me.y;
    for (const [, k, o, a, b] of L) {
      if (k === 0) { const t = o.t, hide = !me.car && !o.back && my < o.y && my > o.y - t.c.height + 14 && Math.abs(mx - o.x) < t.c.width / 2 - 1 && t.c.height > 40; let pic = t.c, lit = t.lit; if (t.frames) { const i = (W.t * 5 | 0) % t.frames.length; pic = t.frames[i]; lit = t.lits[i]; } if (hide) g.globalAlpha = .45; g.drawImage(pic, a, b); if (lit && n > 0) { g.globalAlpha = hide ? n * .4 : n; g.drawImage(lit, a, b); } g.globalAlpha = 1; if (t.spray) { g.fillStyle = '#d8f4f8'; for (let i = 0; i < 14; i++) { const u = (W.t * 1.300 + i / 14) % 1, s = i % 2 ? 1 : -1; g.fillRect(a + 33 + Math.round(s * u * (12 + i)), b + 4 + Math.round(-14 * u * (1 - u) * 3 + u * 26), 1, 2); } } }
      else if (k === 1) { person(o, cx, cy, a); if (o.say) bubble(o); }
      else if (k === 2) drawCar(o, cx, cy);
      else if (k === 3) { const x = Math.round(mx) - cx, y = Math.round(my) - cy; shadow(x, y); const [dx, dy] = DV[me.d], s = me.swing > .12 ? 3 : 0; g.drawImage(me.look[me.d][me.moving ? (me.f | 0) % 4 : 0], x - 10 + dx * s, y - 30 + dy * s); if (me.swing > .1) { g.fillStyle = '#fff2b0'; for (let i = -3; i < 4; i++) g.fillRect(x + dx * 13 + (dy ? i * 2 : -Math.abs(i)), y - 11 + dy * 10 + (dx ? i * 2 : -Math.abs(i) * dy), 2, 2); } }
      else { const x = Math.round(o.x) - cx, y = Math.round(o.y - o.z) - cy, s = o.f ? -1 : 1, up = (W.t * 12 + o.x | 0) % 2; if (!o.s) { g.fillStyle = 'rgba(48,24,80,.25)'; g.fillRect(x - 3, y, 7, 1); } const c = p.coast ? '#f4f0ec' : '#7a7a94'; g.fillStyle = c; g.fillRect(x - 3, y - 4, 6, 3); g.fillRect(x + s * 3 - 1, y - 6, 3, 3); g.fillStyle = p.coast ? '#a8a8b8' : '#5a5a74'; if (o.s) g.fillRect(x - 2, y - (up ? 8 : 2), 4, up ? 4 : 3); else g.fillRect(x - 2, y - 4, 4, 1); g.fillStyle = '#e8a03c'; g.fillRect(x + s * 5 - (s < 0 ? 0 : 1), y - 5, 1, 1); }
    }
    for (const f of W.fx) { g.fillStyle = f.c; g.globalAlpha = Math.min(1, f.t * 3); g.fillRect(Math.round(f.x) - cx, Math.round(f.y) - cy, f.s, f.s); } g.globalAlpha = 1;
    if (amb !== '#ffffff') {
      dg.globalCompositeOperation = 'source-over'; dg.globalAlpha = 1; dg.fillStyle = amb; dg.fillRect(0, 0, W.vw, W.vh);
      if (n > 0) {
        dg.globalCompositeOperation = 'lighter'; dg.globalAlpha = n; const put = (x, y, r, c) => { if (x > X0 - r && x < X1 + r && y > Y0 - r && y < Y1 + r) dg.drawImage(glow(Math.round(r), c), Math.round(x - r) - cx, Math.round(y - r) - cy); };
        for (const [x, y, r, c] of p.lights) { put(x, y + 26, r, sh(c, -1)); } for (const [, k, o, a, b] of L) if (k === 0 && o.t.lit) dg.drawImage(o.t.lits ? o.t.lits[(W.t * 5 | 0) % 6] : o.t.lit, a, b);
        for (const c of W.cars) if (c.who !== 'none') { const [dx, dy] = DV[c.d]; put(c.x + dx * 46, c.y + dy * 46, 30, '#c8b070'); put(c.x + dx * 26, c.y + dy * 26, 14, '#ffe9a8'); if (c.who === 'cop' && W.stars) put(c.x, c.y, 60, (W.t * 7 | 0) % 2 ? '#c03030' : '#3050c0'); } put(mx, my - 12, 34, '#5a5060');
      }
      dg.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.drawImage(dark, 0, 0); g.globalCompositeOperation = 'source-over';
    }
    if (W.way) { const dx = W.way.x - mx, dy = W.way.y - my, l = Math.hypot(dx, dy); if (l < 26) W.way = null; else if (l > 60) { const a = Math.atan2(dy, dx), x = mx - cx + Math.cos(a) * 26, y = my - 14 - cy + Math.sin(a) * 26; g.fillStyle = '#33213a'; g.fillRect(Math.round(x) - 3, Math.round(y) - 3, 7, 7); g.fillStyle = '#ffd85a'; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5); g.fillRect(Math.round(x + Math.cos(a) * 5) - 1, Math.round(y + Math.sin(a) * 5) - 1, 3, 3); } }
  };
  function drawRoom(cx, cy) {
    const r = W.room; g.fillStyle = '#1a1224'; g.fillRect(0, 0, W.vw, W.vh); const e = '#33213a'; g.fillStyle = e; g.fillRect(-cx - 5, -cy - 5, r.W + 10, r.H + 10); g.fillStyle = '#7a5236'; g.fillRect(-cx - 4, -cy - 4, r.W + 8, r.H + 8); g.fillStyle = e; g.fillRect(-cx - 1, -cy - 1, r.W + 2, r.H + 2); g.drawImage(r.bg, -cx, -cy);
    const L = r.objs.map(o => [o.y, 0, o]); if (r.keeper) L.push([r.ky, 1]); L.push([me.y, 2]); L.sort((a, b) => a[0] - b[0]);
    for (const [, k, o] of L) { if (k === 0) g.drawImage(o.t.c, Math.round(o.x - o.t.x) - cx, o.y - o.t.y - cy); else if (k === 1) { const a = P.walker(r.keeper), b = (W.t * 1.500 | 0) % 2; g.drawImage(a.down[0], r.kx - 10 - cx, r.ky - 30 - cy + (b ? 0 : 0)); } else { const x = Math.round(me.x) - cx, y = Math.round(me.y) - cy; shadow(x, y); g.drawImage(me.look[me.d][me.moving ? (me.f | 0) % 4 : 0], x - 10, y - 30); } }
    for (const f of W.fx) { g.fillStyle = f.c; g.fillRect(Math.round(f.x) - cx, Math.round(f.y) - cy, f.s, f.s); }
    dg.globalCompositeOperation = 'source-over'; dg.globalAlpha = 1; dg.fillStyle = W.night > .3 ? '#c8a8a8' : '#fff4e4'; dg.fillRect(0, 0, W.vw, W.vh); dg.globalCompositeOperation = 'lighter'; dg.globalAlpha = .6; for (const [x, y, q, c] of [[88, 60, 90, '#ffd090'], ...r.lights]) dg.drawImage(glow(Math.round(q), c), Math.round(x - q) - cx, Math.round(y - q) - cy); dg.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.drawImage(dark, 0, 0); g.globalCompositeOperation = 'source-over';
  }
  W.free = free; W.flowTo = flow; W.art = art;
  root.World = W;
})(window);
