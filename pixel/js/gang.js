/* Your own gang: who is in it, what they carry, who guards which hideout, the hospital, and rivals who want their place back.
   The turns of a fight are in war.js, which asks here about anybody who is not you. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', G = root.Game || require('../../street/engine.js'), WR = root.War || require('./war.js'), EXT = G.EXT;
  const NAMES = ['Rosa', 'Tico', 'Manny', 'Junebug', 'Dez', 'Marisol', 'Big Al', 'Cricket', 'Nacho', 'Vee', 'Otis', 'Paloma', 'Smokes', 'Lefty', 'Ines', 'Duke', 'Kiki', 'Ramon', 'Birdie', 'Chuy', 'Flaco', 'Lupe', 'Moose', 'Pepper'];
  const TRAITS = {
    lucky: { name: 'Lucky', text: 'Sometimes dodges a hit.' }, heavy: { name: 'Heavy hands', text: 'Hits 15% harder.' }, thick: { name: 'Thick skin', text: '25% more health.' }, sharp: { name: 'Sharp eye', text: 'Almost never misses.' },
    quick: { name: 'Quick learner', text: 'Levels up faster.' }, loyal: { name: 'Loyal', text: 'Works for half the pay.' }, medic: { name: 'Medic', text: 'Patches everyone up after a won fight.' }, watch: { name: 'Watchdog', text: 'Much better at guarding.' }
  };
  const ST = ['tough', 'shooter', 'sneaky'], KIND = { tough: 'hands', shooter: 'guns', sneaky: 'tricks' }, BASE = { tough: 'punch', shooter: 'pistol', sneaky: 'sand' }, COLORS = ['#c8453c', '#e8a03c', '#4f9a46', '#7a4ab0', '#e0609a', '#2a2636'], MARKS = 6, TOP = 10, ROOM = [3, 3, 5, 8];
  const SPOTS = { pub: 1, gym: 5, street: -1 }, usd = n => '$' + Math.round(n).toLocaleString('en-US'), rnd = (...a) => G.hash(...a) / 4294967296, has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const gang = s => s.gang || null, all = s => s.gang ? s.gang.m : [], get = (s, id) => all(s).find(m => m.id === id) || null, held = s => [0, 1, 2].filter(c => WR.mine(s, c)), up = (s, c, k) => { const h = (WR.war(s).hold || [])[c]; return h && h.up && h.up[k] || 0; }, room = s => (s.king && s.king.on ? 2 : 0) + ROOM[held(s).length] + held(s).reduce((a, c) => a + up(s, c, 'bed'), 0);
  const roll = s => { const g = s.gang; g.r = (g.r + 1) % 1e6; return rnd(s.seed, s.day, g.r, 9191); }, pay = (s, n) => { if (s.cash + s.bank < n) return false; const c = Math.min(s.cash, n); s.cash -= c; s.bank -= n - c; return true; };

  /* ---------- one member ---------- */
  const max = m => Math.round((80 + 14 * m.lv) * (m.st === 'tough' ? 1.15 : 1) * (m.tr === 'thick' ? 1.25 : 1)), need = m => 3 + m.lv * 3, wage = m => Math.round((100 + 150 * m.lv) * (m.tr === 'loyal' ? .5 : 1)), out = (s, m) => Math.max(0, m.out - s.day), fit = (s, m) => !out(s, m) && !m.job && m.hp > 0;
  const moves = m => [...new Set([m.w, BASE[m.st], 'punch'].filter(Boolean))], move = id => id === 'pistol' ? { ...WR.MOVES.pistol, pow: 22 } : WR.MOVES[id];
  const power = (m, id) => { const q = move(id); return Math.round(q.pow * (1 + .06 * (m.lv - 1)) * (q.k === KIND[m.st] ? 1.1 : 1) * (m.tr === 'heavy' ? 1.15 : 1)); };
  const mood = m => m.joy > 74 ? 'Happy' : m.joy > 44 ? 'Fine' : m.joy > 19 ? 'Grumpy' : 'About to leave';
  function xp(s, m, n) { if (m.lv >= TOP) return 0; m.xp += n * (m.tr === 'quick' ? 1.6 : 1); let up = 0; while (m.lv < TOP && m.xp >= need(m)) { m.xp -= need(m); m.lv++; up++; m.hp = Math.min(max(m), m.hp + 10); } return up; }
  const make = (s, seed, o) => { const r = k => rnd(seed, k), used = new Set(all(s).map(m => m.n)), T = Object.keys(TRAITS); let i = r(1) * NAMES.length | 0; while (used.has(NAMES[i]) && used.size < NAMES.length) i = (i + 1) % NAMES.length; return { f: seed, n: NAMES[i], st: ST[r(2) * 3 | 0], tr: T[r(3) * T.length | 0], lv: 1, ...o }; };

  /* ---------- people who want in ---------- */
  /** Three to pick your first member from */
  const starters = s => { const L = []; for (const [i, st] of ST.entries()) { let k = 0, c; do c = make(s, G.hash(s.seed, i, k++, 6001), { st }); while (L.some(x => x.n === c.n || x.tr === c.tr)); L.push(c); } return L; };
  /** Who is looking for work at the pub, the gym or on this street. from: 'pub' | 'gym' | 'street' */
  function offer(s, from) {
    if (!s.gang || !has(SPOTS, from)) return null; const at = SPOTS[from]; if (at >= 0 && at !== s.at) return null; const w = from === 'street' ? s.day : Math.floor(s.day / 3), k = `${from}${w}.${s.at}`; if (s.gang.took.includes(k)) return null;
    const seed = G.hash(s.seed, w, from.length * 100 + s.at, 7007); if (from === 'street' && rnd(seed, 9) > .3) return null; const lv = Math.min(7, 1 + (rnd(seed, 4) * (1 + WR.beaten(s)) | 0) + (WR.mine(s, 1) ? 1 : 0)), c = make(s, seed, { lv }); if (from === 'gym' && rnd(seed, 5) < .5) c.st = 'tough';
    return { ...c, k, cost: Math.round(2000 * Math.pow(lv, 1.4) / 100) * 100 };
  }
  function join(s, c) { const g = s.gang; if (!g || g.m.length >= room(s)) return null; const m = { id: 'm' + ++g.seq, f: c.f, n: c.n, st: c.st, tr: c.tr, lv: c.lv, xp: 0, hp: 1, w: '', arm: 0, joy: 70, out: 0, go: 0, post: -1 }; m.hp = max(m); if (g.m.filter(x => x.go).length < 2) m.go = 1; g.m.push(m); return m; }

  /* ---------- in a fight ---------- */
  /** Who is there with you: the two you bring, and the guards when it is your own hideout */
  const squad = (s, b) => all(s).filter(m => fit(s, m) && (m.go || b.type === 'siege' && m.post === b.c)).sort((x, y) => y.go - x.go || y.lv - x.lv).slice(0, 5).map(m => m.id);
  /** They go down: a few days in the hospital. bad: the fight was lost as well */
  function hurt(s, m, bad) { m.hp = 0; m.out = s.day + 2 + (roll(s) < .5 ? 1 : 0) + (bad ? 1 : 0); m.joy = Math.max(1, m.joy - 8); return out(s, m); }
  function share(s, b, n) { const L = []; for (const id of b.squad || []) { const m = get(s, id); if (!m || !fit(s, m)) continue; if (xp(s, m, id === b.who ? n : n / 2)) L.push(`${m.n} is now level ${m.lv}!`); } return L; }
  function after(s, b) { const L = (b.squad || []).map(id => get(s, id)).filter(m => m && fit(s, m)); for (const m of L) m.joy = Math.min(100, m.joy + 3); if (L.some(m => m.tr === 'medic')) { s.hp = Math.min(G.maxHp(s), s.hp + 15); for (const m of L) m.hp = Math.min(max(m), m.hp + 15); return true; } return false; }
  /** Sometimes somebody you beat would rather work for you */
  function turncoat(s, b, f) { if (!s.gang || f.boss || all(s).length >= room(s) || roll(s) > .16) return; b.turn = make(s, G.hash(s.seed, s.day, s.gang.r, 8118), { st: f.st, lv: Math.min(5, 1 + b.c + (roll(s) * 2 | 0)) }); }

  /* ---------- hideouts and the people who want them back ---------- */
  const next = s => s.day + (s.king && s.king.on ? 6 : 8) + (rnd(s.seed, s.day, 3303) * 3 | 0), hold = (s, c) => (WR.war(s).hold || [])[c] || null, guards = (s, c) => all(s).filter(m => m.post === c && fit(s, m)), warn = s => WR.mine(s, 0) ? 2 : 1;
  const strong = m => (.55 * max(m) / 95 + .55 * Math.max(...moves(m).map(id => power(m, id))) / 26) * (1 + .12 * m.arm) * (m.tr === 'watch' ? 1.5 : 1);
  /** How likely the guards are to hold it without you */
  const odds = (s, c, L = guards(s, c)) => { if (!L.length) return 0; const a = L.reduce((n, m) => n + strong(m), 0), b = 1.7 * WR.size(s, c) * (1 - .13 * up(s, c, 'door')); return Math.max(.05, Math.min(.95, 1 / (1 + Math.pow(b / a, 1.7)))); };
  /** The gang that comes today, if you hold something they want */
  const siege = (s, c) => { const h = hold(s, c); return !!h && h.next === s.day; }, soon = (s, c) => { const h = hold(s, c); return h && h.next >= s.day && h.next - s.day <= warn(s) ? h.next - s.day : -1; };
  function lose(s, c) { WR.war(s).hold[c] = null; WR.war(s).due[c] = 0; for (const m of all(s)) if (m.post === c) m.post = -1; if (c === 2 && s.gang) { for (const g in s.gang.box) { const n = s.gang.box[g]; s.stash[g] = (s.stash[g] || 0) + n; } s.gang.box = {}; } }
  function kept(s, c) { WR.war(s).hold[c].next = next(s); }
  const boxed = s => Object.values(s.gang ? s.gang.box : {}).reduce((a, n) => a + n, 0), BOX = 5000;

  /* ---------- upgrades: gone if you lose the place ---------- */
  const UP = { door: { name: 'Stronger doors', cost: [15000, 35000, 80000], text: 'Attackers get weaker, and guards hold out better.' }, bed: { name: 'More beds', cost: [20000, 50000], text: 'Room for one more member.' }, gym: { name: 'Training corner', cost: [18000, 45000], text: 'Whoever guards here levels up faster.' } };
  const upCost = (s, c, k) => { const n = UP[k].cost[up(s, c, k)]; return n ? Math.round(n * [1, 1.5, 2.2][c]) : 0; };

  /* ---------- corners: one in every neighborhood without a stronghold ---------- */
  const CORNERS = { 2: { x: 1, pay: 900 }, 6: { x: 1.1, pay: 1100 }, 5: { x: 1.5, pay: 1700 }, 4: { x: 1.7, pay: 2200 }, 3: { x: 2.2, pay: 3500 } }, POST = 10; // a post of 10 or more is a corner
  const corner = (s, at) => s.gang && s.gang.turf && s.gang.turf[at] || null, corners = s => Object.keys(CORNERS).map(Number).filter(at => corner(s, at)), worker = (s, at) => all(s).find(m => m.post === POST + at && fit(s, m)) || null;
  const earn = (s, at) => { const m = worker(s, at); return Math.round(CORNERS[at].pay * (m ? 1.5 + .1 * m.lv : 1) / 10) * 10; }, income = s => corners(s).reduce((a, at) => a + earn(s, at), 0), cornerOdds = (s, at, m = worker(s, at)) => m ? Math.max(.05, Math.min(.95, 1 / (1 + Math.pow(.6 * CORNERS[at].x / strong(m), 1.7)))) : 0;
  const again = (s, at) => s.day + (s.king && s.king.on ? 7 : 10) + (rnd(s.seed, s.day, at, 3404) * 5 | 0);
  function took(s, at) { const g = s.gang; g.turf = g.turf || {}; g.turf[at] = { d: s.day, next: again(s, at) }; }
  const free_ = (s, at) => { delete s.gang.turf[at]; for (const m of all(s)) if (m.post === POST + at) m.post = -1; };

  /* ---------- jobs: one member on each at a time ---------- */
  const JOBS = {
    collect: { name: 'Collect debts', st: 'tough', days: 1, base: .6, text: 'Knock on doors until somebody pays.' }, ship: { name: 'Guard a shipment', st: 'shooter', days: 2, base: .52, text: 'A truck, a long road and no questions.' },
    lift: { name: 'Empty a warehouse', st: 'sneaky', days: 2, base: .48, text: 'Brings goods to your storage in Boyle Heights.' }, calm: { name: 'Smooth things over', st: '', days: 1, base: .75, text: 'Coffee with the right people. Your heat drops by 25.' }
  };
  const jobOdds = (m, k) => { const J = JOBS[k]; return Math.max(.1, Math.min(.95, J.base + .04 * m.lv + (J.st ? J.st === m.st ? .15 : -.12 : 0) + (m.tr === 'lucky' ? .06 : 0))); }, jobPay = (m, k) => k === 'collect' ? 1000 + 600 * m.lv : k === 'ship' ? 3000 + 1500 * m.lv : k === 'lift' ? 3500 + 1900 * m.lv : 0, busy = (s, k) => all(s).find(m => m.job && m.job.k === k) || null;
  /** How the job went. Returns the line for the news */
  function finish(s, m) {
    const k = m.job.k, J = JOBS[k], n = jobPay(m, k), ok = roll(s) < jobOdds(m, k); delete m.job;
    if (!ok) { xp(s, m, 1); s.heat = Math.min(100, s.heat + 4); const bad = k !== 'calm' && roll(s) < .5; if (bad) return [`${J.name}: it went wrong. ${m.n} is in the hospital for ${hurt(s, m)} days.`, 'dn']; return [`${J.name}: ${m.n} came back with nothing.`, 'dn']; }
    const lv = xp(s, m, 3 * J.days) ? ` ${m.n} is now level ${m.lv}!` : ''; m.joy = Math.min(100, m.joy + 3);
    if (k === 'calm') { s.heat = Math.max(0, s.heat - 25); return [`${m.n} smoothed things over. Your heat is down.${lv}`, 'up']; }
    if (k === 'lift') { const L = G.goods(s), keys = Object.keys(L).filter(g => !L[g].mix), g = keys[roll(s) * keys.length | 0], q = Math.max(1, Math.min(80, Math.round(n / ((L[g].lo + L[g].hi) / 2)))), had = s.stash[g] || 0; s.stashCost[g] = (s.stashCost[g] || 0) * had / (had + q); s.stash[g] = had + q; return [`${m.n} emptied a warehouse: ${q} ${L[g].name} are in your storage in Boyle Heights.${lv}`, 'up']; }
    s.bank += n; return [`${m.n} ${k === 'ship' ? 'brought the shipment home' : 'collected the debts'}: ${usd(n)}.${lv}`, 'up'];
  }

  /* ---------- weapons: yours, which you can lend out, and their own. rack: their own ones nobody uses now ---------- */
  const holder = (s, id) => all(s).find(m => m.w === id && !m.own) || null, best_ = m => Math.max(...moves(m).map(id => power(m, id)));
  function drop(s, m) { if (m.w && m.own) { const r = s.gang.rack = s.gang.rack || {}; r[m.w] = (r[m.w] || 0) + 1; } m.w = ''; delete m.own; }
  /** Can they get this one for free right now? */
  const spare = (s, id) => !!(s.gang && s.gang.rack && s.gang.rack[id]) || !!WR.war(s).gear[id] && !WR.wearing(s).includes(id) && !holder(s, id);
  /** The next thing that lies around and would make somebody stronger */
  function better(s) {
    const old = WR.war(s).old || [];
    for (const m of [...all(s)].sort((x, y) => y.go - x.go || y.lv - x.lv)) { const L = Object.keys(WR.MOVES).filter(id => WR.MOVES[id].k === KIND[m.st] && m.w !== id && spare(s, id)).sort((x, y) => power(m, y) - power(m, x)); if (L[0] && power(m, L[0]) > best_(m)) return { id: m.id, g: L[0] }; const i = Math.max(0, ...old.filter(n => n <= WR.war(s).arm)); if (i > m.arm) return { id: m.id, i }; }
    return null;
  }

  const whole = n => Number.isInteger(n) && n > 0, clean = t => typeof t === 'string' ? t.replace(/[^\p{L}\p{N} '.!-]/gu, '').replace(/'/g, '’').replace(/\s+/g, ' ').trim().slice(0, 18) : '';
  const DO = {
    gnew(s, a) { const n = clean(a.name), L = starters(s); if (s.gang || !WR.beaten(s) || !n || !COLORS[a.color] || !(a.mark >= 0 && a.mark < MARKS) || !L[a.first]) return false; s.gang = { name: n, color: a.color, mark: a.mark, m: [], seq: 0, r: 0, took: [], box: {} }; join(s, { ...L[a.first], lv: 2 }); return true; },
    gedit(s, a) { const n = clean(a.name); if (!s.gang || !n || !COLORS[a.color] || !(a.mark >= 0 && a.mark < MARKS)) return false; Object.assign(s.gang, { name: n, color: a.color, mark: a.mark }); return true; },
    gjoin(s, a) { const c = offer(s, a.from); if (!c || all(s).length >= room(s) || !pay(s, c.cost)) return false; join(s, c); s.gang.took = [...s.gang.took, c.k].slice(-30); return true; },
    gup(s, a) { const c = a.i; if (!s.gang || ![0, 1, 2].includes(c) || !hold(s, c) || !has(UP, a.k)) return false; const n = upCost(s, c, a.k); if (!n || !pay(s, n)) return false; const h = hold(s, c); h.up = h.up || {}; h.up[a.k] = (h.up[a.k] || 0) + 1; return true; },
    gjob(s, a) { const m = get(s, a.id); if (!m || !has(JOBS, a.k) || !fit(s, m) || busy(s, a.k)) return false; m.go = 0; m.post = -1; m.job = { k: a.k, end: s.day + JOBS[a.k].days }; return true; },
    gcorner(s, a) { const at = a.i; if (!s.gang || !has(CORNERS, String(at)) || at !== s.at || corner(s, at) || s.hp < 1) return false; WR.clash(s, G.crewAt(at), at, CORNERS[at].x * 1.35); return true; },
    gwith(s, a) { const m = get(s, a.id); if (!m || m.job) return false; if (m.go) { m.go = 0; return true; } if (all(s).filter(x => x.go).length > 1) return false; m.go = 1; m.post = -1; return true; },
    gpost(s, a) { const m = get(s, a.id), at = a.i - POST; if (!m || m.job || !(a.i === -1 || Number.isInteger(a.i) && a.i >= 0 && (a.i < 3 ? WR.mine(s, a.i) : at >= 0 && !!corner(s, at)))) return false; if (a.i >= POST) for (const x of all(s)) if (x.post === a.i) x.post = -1; m.post = a.i; if (a.i >= 0) m.go = 0; return true; },
    /** Give somebody a weapon you have. yours: also when you carry it yourself */
    ggear(s, a) {
      const m = get(s, a.id); if (!m) return false; if (!a.g) { drop(s, m); return true; } if (!has(WR.MOVES, a.g) || WR.MOVES[a.g].k !== KIND[m.st] || m.w === a.g) return false; const g = s.gang, w = WR.war(s);
      if (g.rack && g.rack[a.g]) { if (!--g.rack[a.g]) delete g.rack[a.g]; drop(s, m); m.w = a.g; m.own = 1; return true; } if (!w.gear[a.g]) return false;
      if (WR.wearing(s).includes(a.g)) { if (!a.yours || WR.wearing(s).length < 2) return false; w.wear = w.wear.filter(x => x !== a.g); }
      const x = holder(s, a.g); if (x) x.w = ''; drop(s, m); m.w = a.g; return true;
    },
    /** One bought for them alone, at the gun shop */
    gbuy(s, a) { const m = get(s, a.id), q = has(WR.MOVES, a.g) && WR.MOVES[a.g]; if (!m || !q || !q.price || q.k !== KIND[m.st] || m.w === a.g || WR.locked(s, q.t) || !pay(s, q.price)) return false; drop(s, m); m.w = a.g; m.own = 1; m.joy = Math.min(100, m.joy + 5); return true; },
    /** Hand out the best of what lies around */
    gall(s) { if (!s.gang) return false; let n = 0, b; while (n < 60 && (b = better(s))) { if (!(b.g ? DO.ggear(s, b) : DO.garm(s, b))) break; n++; } return n > 0; },
    garm(s, a) { const m = get(s, a.id), w = WR.war(s); if (!m || !Number.isInteger(a.i) || a.i <= m.arm || a.i > w.arm) return false; w.old = w.old || []; const k = w.old.indexOf(a.i); if (k >= 0) w.old.splice(k, 1); else if (!pay(s, fitting(a.i))) return false; if (m.arm) w.old.push(m.arm); m.arm = a.i; m.joy = Math.min(100, m.joy + 8); return true; },
    gheal(s, a) { const m = get(s, a.id), w = WR.war(s); if (!m || out(s, m) || !w.kits || m.hp >= max(m)) return false; w.kits--; m.hp = Math.min(max(m), m.hp + WR.KIT.heal); return true; },
    gfire(s, a) { const m = get(s, a.id), w = WR.war(s); if (!m) return false; if (m.arm) (w.old = w.old || []).push(m.arm); drop(s, m); s.gang.m = all(s).filter(x => x !== m); return true; },
    gdoc(s, a) { const m = get(s, a.id); if (!m || !out(s, m) || ![3, 6].includes(s.at) || m.doc === s.day || !pay(s, bill(m))) return false; m.doc = s.day; m.out--; m.joy = Math.min(100, m.joy + 10); if (!out(s, m)) m.hp = max(m); return true; },
    gsiege(s, a) { const c = a.i; if (![0, 1, 2].includes(c) || !siege(s, c) || WR.FORTS[c].at !== s.at || s.hp < 1) return false; WR.siege(s, c); return true; },
    gturn(s) { const b = s.brawl; if (!b || !b.done || !b.turn || !join(s, b.turn)) return false; b.turn = null; b.turned = 1; return true; },
    gbox(s, a) {
      if (!s.gang || s.at !== 7 || !WR.mine(s, 2) || !whole(a.n) || typeof a.g !== 'string') return false; const B = s.gang.box, n = a.n; if (a.side === 'in') { if (n > (has(s.inv, a.g) ? s.inv[a.g] : 0) || n > BOX - boxed(s)) return false; B[a.g] = (B[a.g] || 0) + n; if (!(s.inv[a.g] -= n)) { delete s.inv[a.g]; delete s.cost[a.g]; } return true; }
      if (n > (has(B, a.g) ? B[a.g] : 0) || n > G.free(s)) return false; const had = s.inv[a.g] || 0; s.cost[a.g] = (s.cost[a.g] || 0) * had / (had + n); s.inv[a.g] = had + n; if (!(B[a.g] -= n)) delete B[a.g]; return true;
    }
  };
  const fitting = i => Math.round(WR.ARMOR[i].price * .4), bill = m => 1000 * m.lv;

  const act0 = EXT.act, night0 = EXT.night;
  EXT.act = (s, a) => { const f = has(DO, a.t) && DO[a.t]; if (f) return !!s.roam && !!s.rep && (!s.brawl || a.t === 'gturn') && f(s, a); return act0(s, a); };
  EXT.night = s => {
    night0(s); s.calls = []; const w = WR.war(s), tell = (t, c) => s.wars.push([t, c]), big = (title, text, tone) => s.q.push({ k: 'msg', title, text, tone, art: 'crew' });
    if (s.war) { w.hold = w.hold || [null, null, null]; for (let c = 0; c < 3; c++) if (!w.hold[c] && w.due[c] > s.day) w.hold[c] = { d: s.day, next: next(s) + 2 }; }
    if (s.gang) {
      const inc = income(s); s.bank += inc; s.pays = (s.pays || 0) + inc; for (const m of all(s)) if (m.job && m.job.end <= s.day) tell(...finish(s, m));
      const g = s.gang, bill_ = g.m.reduce((a, m) => a + wage(m), 0), paid = pay(s, bill_); s.wages = paid ? bill_ : 0; if (!paid) tell(`You could not pay your gang. They wanted ${usd(bill_)}.`, 'dn');
      for (const m of g.m) {
        m.joy = Math.max(0, Math.min(100, m.joy + (paid ? 4 : -28))); if (m.out && m.out <= s.day) { m.out = 0; m.hp = max(m); tell(`${m.n} is out of the hospital.`, 'up'); } else if (!m.out) m.hp = Math.min(max(m), Math.max(1, m.hp) + Math.round(max(m) * .6)); if (!m.out && !m.job && m.post >= 0 && xp(s, m, m.post < 3 ? [1, 2.5, 4][up(s, m.post, 'gym')] : 1)) tell(`${m.n} is now level ${m.lv}.`, 'up');
      }
      for (const m of g.m.filter(m => m.joy < 1)) { DO.gfire(s, { id: m.id }); tell(`${m.n} has had enough and left the gang.`, 'dn'); }
    }
    for (const at of corners(s)) {
      const t = corner(s, at), C = G.CREWS[G.crewAt(at)].name, P = G.PLACES[at].name, m = worker(s, at); if (t.next === s.day + 1) { tell(`The ${C} want their corner in ${P} back tomorrow. ${m ? `${m.n} is there.` : 'Nobody of yours is there.'}`, 'dn'); continue; } if (t.next >= s.day) continue;
      if (m && rnd(s.seed, s.day, at, 4505) < cornerOdds(s, at, m)) { t.next = again(s, at); const lv = xp(s, m, 3); tell(`${m.n} kept your corner in ${P}.${lv ? ` ${m.n} is now level ${m.lv}!` : ''}`, 'up'); }
      else { free_(s, at); tell(`The ${C} took their corner in ${P} back.${m && roll(s) < .5 ? ` ${m.n} is in the hospital for ${hurt(s, m)} days.` : ''}`, 'dn'); }
    }
    for (let c = 0; c < 3; c++) {
      const h = hold(s, c), F = WR.FORTS[c], C = G.CREWS[c]; if (!h) continue;
      if (h.next < s.day) { // nobody was there with them
        const L = guards(s, c), names = L.map(m => m.n), win = L.length && rnd(s.seed, s.day, c, 4404) < odds(s, c, L);
        if (win) { const H = L.filter(() => roll(s) < .25); for (const m of L) xp(s, m, 4); for (const m of H) hurt(s, m); kept(s, c); const t = `The ${C.name} came for ${F.name}, and ${names.join(' and ')} sent them home.${H.length ? ` ${H.map(m => m.n).join(' and ')} ended up in the hospital.` : ''}`; tell(t, 'up'); big(`${F.name} holds!`, t, 'good'); }
        else { for (const m of L) hurt(s, m, 1); lose(s, c); const t = `The ${C.name} took ${F.name} back. ${L.length ? `${names.join(' and ')} fought, and ended up in the hospital.` : 'Nobody was there to stop them.'}`; tell(t, 'dn'); big(`You lost ${F.name}`, t + ' You can raid it again.', 'bad'); }
      } else { const d = h.next - s.day; if (d === warn(s) || d === 1 && !h.told) { h.told = h.next; const t = `The ${C.name} are coming for ${F.name} ${d > 1 ? 'in two days' : 'tomorrow'}. Be in ${G.PLACES[F.at].name}, or leave guards.`; s.calls.push(t); tell(t, 'dn'); } else if (!d) { h.told = 0; const t = `The ${C.name} are at the door of ${F.name}! Get to ${G.PLACES[F.at].name} before the day is over${guards(s, c).length ? ', or your guards fight alone' : ''}.`; s.calls.push(t); tell(t, 'dn'); } }
    }
  };
  root.Gang = { holder, spare, better, up, UP, upCost, CORNERS, POST, corner, corners, worker, earn, income, cornerOdds, took, JOBS, jobOdds, jobPay, busy, NAMES, TRAITS, KIND, BASE, COLORS, MARKS, TOP, BOX, gang, all, get, held, room, max, need, wage, out, fit, moves, move, power, mood, starters, offer, squad, hurt, share, after, turncoat, next, hold, guards, warn, odds, siege, soon, lose, kept, boxed, clean, fitting, bill };
  if (node) module.exports = root.Gang;
})(typeof window !== 'undefined' ? window : globalThis);
