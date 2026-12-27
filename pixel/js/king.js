/* The top of the city: how much of LA your gang runs, what that is worth, the Old Man in his tower, the crown, and whoever wants it next.
   The turns of a fight are in war.js, which asks here what happens after a won or lost one. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', G = root.Game || require('../../street/engine.js'), WR = root.War || require('./war.js'), GA = root.Gang || require('./gang.js'), EXT = G.EXT; if (node) require('./cars.js');
  const AT = 3, NAME = 'The Summit', ALL = [0, 1, 2, 3, 4, 5, 6, 7], PERK = [[2, 'Shops there give you 10% back'], [4, 'Heat rises much slower on your streets'], [6, 'Smaller gangs pay you every day'], [8, 'The way to the Old Man is open']], PAY = 25000, SMALL = 1500, BEDS = 2, STAY = 2;
  const OLD = { n: 'The Old Man', hi: 'I built this city, kid. You only moved in.', bye: 'Well. The chair was getting uncomfortable anyway.' };
  // who comes for the crown, again and again and stronger every time. who: how they look
  const RIVALS = [
    { n: 'Kid Neon', st: 'shooter', then: 'sneaky', sp: 'Light show', hi: 'My followers voted. You are out.' }, { n: 'The Duchess', st: 'sneaky', then: 'shooter', sp: 'Silver fan', hi: 'You are sitting in my chair, sweetheart.' }, { n: 'Concrete Carl', st: 'tough', then: 'tough', sp: 'Foundation', hi: 'I pour roads. You are in the way of one.' },
    { n: 'Mirage', st: 'sneaky', then: 'tough', sp: 'Not really there', hi: 'Look behind you. No, the other behind.' }, { n: 'Sister Static', st: 'shooter', then: 'tough', sp: 'Full volume', hi: 'I can hear your heart from here.' }, { n: 'Baron Blue', st: 'tough', then: 'shooter', sp: 'Blue note', hi: 'One last song, and it is about you.' }
  ];
  const EMPTY = { on: 0, won: 0, since: 0, sum: 0, best: 0, beat: 0, seq: 0, step: 0, next: 0, come: 0, ch: null, by: -1, top: 0 }, king = s => s.king || EMPTY, make = s => s.king || (s.king = { ...EMPTY }), rnd = (...a) => G.hash(...a) / 4294967296, usd = n => '$' + Math.round(n).toLocaleString('en-US');
  const runs = (s, at) => { if (!s.roam) return false; const c = WR.FORTS.findIndex(f => f.at === at); return c < 0 ? !!GA.corner(s, at) : !!s.gang && WR.mine(s, c); }, turf = s => ALL.filter(at => runs(s, at)), count = s => turf(s).length;
  const on = s => !!king(s).on, streak = s => on(s) ? s.day - king(s).since : 0, kept = s => king(s).sum + streak(s), best = s => Math.max(king(s).best, streak(s));
  /** What is going on in the tower. '' : nothing, old: the Old Man, ch: somebody wants your crown, back: somebody has it */
  const mode = s => { const k = king(s); return k.on ? k.ch ? 'ch' : '' : k.won ? 'back' : count(s) === 8 ? 'old' : ''; }, wait = s => Math.max(0, king(s).next - s.day), rival = s => { const k = king(s), i = k.on ? k.ch ? k.ch.i : -1 : k.by; return i < 0 ? null : { ...RIVALS[i % RIVALS.length], who: 4 + i % RIVALS.length, i }; };
  const again = r => r.i >= RIVALS.length ? `${r.n}, back for more` : r.n;
  /** Everybody you have to get past, one fight each, with no doctor in between */
  function team(s, m = mode(s)) {
    if (m === 'old') return [...WR.FORTS.map((f, c) => ({ c, f: WR.foe([f.boss, f.team[4][1], 105, 12, f.team[4][4]], 3.8 + c * .4, { boss: 1, who: c }) })), { c: 0, f: WR.foe([OLD.n, 'shooter', 175, 14, 'sneaky'], 5.7, { boss: 1, who: 3, then2: 'tough', sp: { name: 'The gold cane', x: 1.8, acc: .75 } }) }];
    const r = rival(s); if (!r) return []; const x = 4.5 + Math.min(20, r.i) * .2, c = r.i % 3; return [{ c, f: WR.foe(['Right hand', ['tough', 'shooter', 'sneaky'][(r.i + 1) % 3], 95, 11], x * .85) }, { c, f: WR.foe([r.n, r.st, 160, 13, r.then], x, { boss: 1, who: r.who, sp: { name: r.sp, x: 1.8, acc: .75 } }) }];
  }
  const cash = s => mode(s) === 'old' ? 2000000 : 250000 + 40000 * Math.min(20, (rival(s) || { i: 0 }).i), small = s => count(s) >= 6 ? count(s) * SMALL : 0, daily = s => small(s) + (on(s) ? PAY : 0);
  function lose(s) { const k = make(s); k.sum = kept(s); k.best = best(s); k.on = 0; k.by = k.ch ? k.ch.i : 0; k.ch = null; k.next = s.day + 2; k.step = 0; }
  const comes = s => s.day + 12 + (rnd(s.seed, s.day, 6606) * 5 | 0);

  /** After a won fight in the tower */
  function won(s, b, step, end) {
    const k = make(s), L = team(s), last = b.step >= L.length - 1; if (!last) { k.step = b.step + 1; step({ who: 'me', kind: 'win' }, L.length - k.step === 1 ? `Only ${L[k.step].f.n} is left.` : `${L.length - k.step} more to go.`); return end('won'); }
    const m = b.mode, n = cash(s), r = rival(s); s.cash += n; b.cash = n; b.crown = m; k.step = 0;
    if (m === 'ch') { k.beat++; k.ch = null; k.come = comes(s); } else { if (m === 'old') k.won = s.day; else k.beat++; k.on = 1; k.since = s.day; k.by = -1; k.come = comes(s); }
    step({ who: 'me', kind: 'win' }, m === 'old' ? `${OLD.n}: "${OLD.bye}"` : `${r.n} takes the stairs. All forty floors of them.`); end('won');
  }
  function lost(s, b) { const k = make(s); k.step = 0; if (b.mode === 'ch') { lose(s); return `${b.foes[0].n === 'Right hand' ? 'They take' : b.foes[0].n + ' takes'} your crown. `; } k.next = s.day + 3; return ''; }

  const DO = {
    kfight(s) { const m = mode(s); if (!m || s.at !== AT || s.hp < 1 || !s.gang || wait(s) && m !== 'ch') return false; const L = team(s), i = Math.min(king(s).step, L.length - 1); WR.start(s, { type: 'king', mode: m, c: L[i].c, foes: [L[i].f], step: i, of: L.length }); return true; },
    kleave(s) { if (!s.king || !s.king.step) return false; s.king.step = 0; return true; }
  };
  const act0 = EXT.act, night0 = EXT.night, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  EXT.act = (s, a) => has(DO, a.t) ? !!s.roam && !!s.rep && !s.brawl && DO[a.t](s, a) : act0(s, a);
  EXT.night = s => {
    night0(s); const n = daily(s); if (n) { s.bank += n; s.pays = (s.pays || 0) + n; } if (!s.king) return; const k = s.king, big = (title, text, tone) => s.q.push({ k: 'msg', title, text, tone, art: 'crown' }), tell = (t, c) => (s.wars = s.wars || []).push([t, c]); k.step = 0;
    if (!k.on) return;
    if (k.ch && s.day > k.ch.end) { const r = rival(s); lose(s); const t = `Nobody stopped ${r.n}, so ${NAME} and the crown are theirs now. Go Downtown and take them back.`; tell(t, 'dn'); big('You lost the crown', t, 'bad'); }
    else if (k.ch) tell(`${rival(s).n} is waiting at ${NAME}. ${s.day === k.ch.end ? 'Today is your last chance to stop them.' : 'Tomorrow is the last day to stop them.'}`, 'dn');
    else if (s.day >= k.come) { k.ch = { i: k.seq++, end: s.day + STAY }; const r = rival(s), t = `${again(r)} wants your crown, and waits at ${NAME} Downtown. Get there within ${STAY + 1} days, or it is theirs.`; tell(t, 'dn'); (s.calls = s.calls || []).push(t); big('Somebody wants your crown', t, 'bad'); }
  };
  /* Shops and police are the engine's own, so what your streets do for you is added from outside */
  const SHOP = ['gun', 'doctor', 'hire', 'bag', 'part', 'wgear', 'wkit', 'warmor', 'cbuy', 'gdoc', 'gbuy'], act1 = G.act;
  G.act = (s, a) => {
    if (!s.roam || !a) return act1(s, a); const n = count(s), own = n > 1 && runs(s, s.at), at = s.at, had = s.cash + s.bank, hot = s.heat, r = act1(s, a); if (!r) return r; delete s.back;
    if (own && at === s.at) { if (SHOP.includes(a.t) && s.cash + s.bank < had) { s.back = Math.round((had - s.cash - s.bank) * .1); s.cash += s.back; } if (n > 3 && s.heat > hot) s.heat = hot + (s.heat - hot) * .5; }
    if (!s.brawl && !s.fight && !s.over) { const m = count(s), was = king(s).top; if (m > was) { make(s).top = m; const p = PERK.filter(q => q[0] > was && q[0] <= m).pop(); if (p) s.q.push({ k: 'msg', title: m === 8 ? 'A letter from the Old Man' : `${m} of 8 neighborhoods are yours`, text: m === 8 ? `"All eight. Nobody did that since me. I am at ${NAME}, Downtown, on the top floor, and three old friends of yours are here too. Come up. Bring your best."` : `${p[1]}. The City app on your phone shows what is still missing.`, tone: 'good', art: 'crown' }); } }
    return r;
  };
  root.King = { AT, NAME, PERK, PAY, SMALL, BEDS, STAY, OLD, RIVALS, king, runs, turf, count, on, kept, best, streak, mode, wait, rival, again, team, cash, small, daily, won, lost };
  if (node) module.exports = root.King;
})(typeof window !== 'undefined' ? window : globalThis);
