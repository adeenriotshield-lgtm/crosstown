/* Trouble with the gangs: goons who come looking for you, and strongholds you can raid, one fight at a time, up to the boss.
   Fights are turn based. Rules only, no drawing here. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', G = node ? require('../../street/engine.js') : root.Game, EXT = G.EXT; if (node) require('./business.js');
  const STYLE = { tough: { name: 'Tough', weak: 'guns', strong: 'hands' }, shooter: { name: 'Shooter', weak: 'tricks', strong: 'guns' }, sneaky: { name: 'Sneaky', weak: 'hands', strong: 'tricks' } };
  const KIND = { hands: { name: 'Hands', sk: 'str' }, guns: { name: 'Guns', sk: 'agi' }, tricks: { name: 'Tricks', sk: 'smarts' } };
  /* t: tier, pow: strength, acc: chance to hit, uses: per fight (0: as often as you like), price or boss: how you get it */
  const MOVES = {
    punch: { name: 'Punch', k: 'hands', t: 1, pow: 16, acc: .95, uses: 0, text: 'Always with you.' },
    bat: { name: 'Baseball bat', k: 'hands', t: 2, pow: 24, acc: .9, uses: 10, price: 4000, text: 'A classic.' },
    sledge: { name: 'Sledgehammer', k: 'hands', t: 3, pow: 37, acc: .8, uses: 7, price: 28000, text: 'Slow, but it ends arguments.' },
    midnight: { name: 'Midnight combo', k: 'hands', t: 4, pow: 45, acc: .95, uses: 6, boss: 0, text: 'Five hits before they see one.' },
    katana: { name: 'Katana', k: 'hands', t: 5, pow: 58, acc: .93, uses: 7, price: 260000, text: 'Older than the city. Sharper too.' },
    pistol: { name: 'Pistol', k: 'guns', t: 1, pow: 0, acc: .88, uses: 8, text: 'Your best gun does the talking.' },
    sawed: { name: 'Sawed-off', k: 'guns', t: 2, pow: 29, acc: .84, uses: 7, price: 11000, text: 'Short barrel, short talk.' },
    shotgun: { name: 'Shotgun', k: 'guns', t: 3, pow: 40, acc: .78, uses: 6, price: 35000, text: 'Loud. Very loud.' },
    flare: { name: 'Flare cannon', k: 'guns', t: 4, pow: 46, acc: .88, uses: 5, burn: 1, boss: 2, text: 'Off a ship. Sets them on fire.' },
    mini: { name: 'Minigun', k: 'guns', t: 5, pow: 62, acc: .86, uses: 6, price: 320000, text: 'Somebody left it at the port.' },
    sand: { name: 'Pocket sand', k: 'tricks', t: 1, pow: 11, acc: .95, uses: 0, blind: 1, text: 'They miss more for two turns.' },
    taser: { name: 'Taser', k: 'tricks', t: 2, pow: 20, acc: .9, uses: 6, stun: .5, price: 9000, text: 'Half the time they lose a turn.' },
    fire: { name: 'Fire bottle', k: 'tricks', t: 3, pow: 29, acc: .85, uses: 5, burn: 1, price: 30000, text: 'Burns for three turns.' },
    smoke: { name: 'Velvet smoke', k: 'tricks', t: 4, pow: 36, acc: .95, uses: 5, blind: 1, stun: .4, boss: 1, text: 'They lose sight of you, and sometimes a turn.' },
    thunder: { name: 'Thunder box', k: 'tricks', t: 5, pow: 50, acc: .95, uses: 6, blind: 1, stun: .5, price: 290000, text: 'A flash, a bang, and a very quiet room.' }
  };
  const FOE = {
    tough: [{ name: 'Headbutt', x: 1, acc: .9 }, { name: 'Body slam', x: 1.5, acc: .65 }], shooter: [{ name: 'Cheap shot', x: 1, acc: .85, gun: 1 }, { name: 'Wild shots', x: 1.4, acc: .65, gun: 1 }],
    sneaky: [{ name: 'Knife trick', x: .95, acc: .95 }, { name: 'Dust in the eyes', x: .6, acc: .9, blind: 1 }]
  };
  /* one for each gang: where it stands, who waits inside (style, health, strength), what the boss carries and says */
  const FORTS = [
    { at: 0, name: 'The Roost', x: 1394, y: 690, x1: 1.15, cash: 60000, pay: 2000, boss: 'Big Midnight', drop: 'midnight', special: { name: 'Lights out', x: 1.8, acc: .75 }, hi: 'You climbed all the way up here to fall?', bye: 'The Roost is yours. For now.', team: [['Lookout', 'shooter', 45, 8], ['Doorman', 'tough', 62, 9], ['Pickpocket', 'sneaky', 55, 11], ['Right hand', 'tough', 85, 12], ['Big Midnight', 'shooter', 125, 14, 'sneaky']] },
    { at: 1, name: 'The Den', x: 61, y: 336, x1: 1.95, cash: 180000, pay: 6000, boss: 'Madame Velour', drop: 'smoke', special: { name: 'Velvet hammer', x: 1.7, acc: .8 }, hi: 'Darling. You should have sent flowers.', bye: 'Beaten in my own club. How chic.', team: [['Bouncer', 'tough', 55, 9], ['Card sharp', 'sneaky', 55, 10], ['Stunt driver', 'shooter', 60, 11], ['The Twins', 'sneaky', 90, 12], ['Madame Velour', 'sneaky', 125, 14, 'tough']] },
    { at: 7, name: 'The Dry Dock', x: 1399, y: 700, x1: 3, cash: 450000, pay: 15000, boss: 'The Harbormaster', drop: 'flare', special: { name: 'Anchor drop', x: 1.9, acc: .7 }, hi: 'Nothing leaves this port without my stamp.', bye: 'Then the port is yours. Mind the tide.', team: [['Deckhand', 'sneaky', 55, 9], ['Dock boss', 'tough', 65, 10], ['Harpooner', 'shooter', 65, 11], ['First mate', 'tough', 90, 13], ['The Harbormaster', 'tough', 135, 14, 'shooter']] }
  ];
  const KIT = { price: 2500, heal: 60, most: 5 }, ARMOR = [null, { name: 'Leather jacket', price: 4000, cut: .1, text: 'Looks good, helps a bit.' }, { name: 'Padded vest', price: 16000, cut: .18, text: 'Hot in summer. Worth it.' }, { name: 'Kevlar vest', price: 55000, cut: .27, text: 'Made for this.' }, { name: 'Riot armor', price: 160000, cut: .36, text: 'Fell off a police truck.' }, { name: 'Golden plate', price: 480000, cut: .45, text: 'Bulletproof, and everybody knows who you are.' }], NEED = [0, 0, 0, 1, 2, 3], GOONS = ['Goon', 'Enforcer', 'Bruiser', 'Shadow', 'Hired gun'];
  const EMPTY = { gear: {}, kits: 0, arm: 0, wear: ['punch', 'pistol', 'sand'], won: [0, 0, 0], due: [0, 0, 0], hold: [null, null, null], old: [], run: [null, null, null], n: 0, last: 0, calm: 0 };
  const war = s => s.war || EMPTY, make = s => s.war || (s.war = JSON.parse(JSON.stringify(EMPTY))), lv = (s, k) => s.sk ? s.sk[k].lv : 0, usd = n => '$' + Math.round(n).toLocaleString('en-US');
  const roll = s => { const w = make(s); w.n = (w.n + 1) % 1e6; return G.hash(s.seed, s.day, w.n, 4242) / 4294967296; };
  const respect = (s, c, n) => { s.rep[c] = Math.max(-100, Math.min(100, s.rep[c] + n)); }, heat = (s, n) => { s.heat = Math.max(0, Math.min(100, s.heat + n)); };
  const bestGun = s => Object.keys(s.guns).filter(i => s.guns[i] > 0).reduce((a, i) => Math.max(a, G.GUNS[i].dmg), 0);
  const have = (s, id) => !!MOVES[id] && (id === 'punch' || id === 'sand' || id === 'pistol' ? id !== 'pistol' || bestGun(s) > 0 : !!war(s).gear[id]);
  const move = (s, id) => id === 'pistol' ? { ...MOVES.pistol, pow: 15 + bestGun(s) * 1.7, t: bestGun(s) > 6 ? 2 : 1 } : MOVES[id];
  /** The attacks you bring, four at most */
  const wearing = s => { const L = war(s).wear.filter(id => have(s, id)); return L.length ? L : ['punch']; };
  const power = (s, id) => { const m = move(s, id); return Math.round(m.pow * (1 + .06 * lv(s, KIND[m.k].sk) + .02 * (s.crew || 0))); };
  const effect = (k, style) => STYLE[style].weak === k ? 1.6 : STYLE[style].strong === k ? .6 : 1;
  const mine = (s, c) => !!(war(s).hold || [])[c] || war(s).due[c] > s.day, run = (s, c) => { const r = war(s).run[c]; return r && s.day - r.day <= 2 ? r.i : 0; };
  const size = (s, c) => FORTS[c].x1 * (1 + .15 * Math.min(4, war(s).won[c])), prize = (s, c) => Math.round(FORTS[c].cash * (1 + .5 * Math.min(8, war(s).won[c])));
  const foe = (n, x, more) => ({ n: n[0], st: n[1], st0: n[1], hp: Math.round(n[2] * x * 1.45), max: Math.round(n[2] * x * 1.45), pow: n[3] * (.55 + .45 * x) * 1.45, ...(n[4] ? { then: n[4] } : {}), ...more });
  const team = (s, c) => FORTS[c].team.map((n, i) => foe(n, size(s, c), { boss: i === 4 ? 1 : 0 }));
  const tribute = s => !s.war ? 0 : FORTS.reduce((a, f, c) => a + (mine(s, c) ? Math.round(f.pay * (1 + .25 * Math.min(8, war(s).won[c] - 1))) : 0), 0);
  /** How likely goons are to come tomorrow */
  const goonOdds = (s, c) => !s.rep || mine(s, c) ? 0 : s.rep[c] <= -60 ? .4 : s.rep[c] <= -25 ? .2 : 0;
  /** Better gear is only sold to people with a name: how many different bosses you have to beat first */
  const beaten = s => war(s).won.filter(n => n > 0).length, locked = (s, t) => Math.max(0, NEED[t] - beaten(s));
  function wear(s, id) { // a new attack takes the place of a weaker one of its kind
    const w = make(s); if (w.wear.includes(id)) return; const same = w.wear.filter(x => MOVES[x].k === MOVES[id].k).sort((a, b) => MOVES[a].t - MOVES[b].t)[0];
    if (w.wear.length < 4) w.wear.push(id); else if (same && MOVES[same].t < MOVES[id].t) w.wear[w.wear.indexOf(same)] = id;
  }
  const pay = (s, n) => { if (s.cash + s.bank < n) return false; const c = Math.min(s.cash, n); s.cash -= c; s.bank -= n - c; return true; };
  // your own people: only there when gang.js is loaded and you have a gang
  const GG = s => s.gang && root.Gang || null;
  const start = (s, b) => { s.brawl = { i: 0, uses: {}, me: {}, foe: {}, log: [], done: '', who: 0, squad: [], more: [], ...b }; const g = GG(s); if (g) { s.brawl.squad = g.squad(s, s.brawl); if (s.brawl.squad.includes(s.gang.lead)) s.brawl.who = s.gang.lead; } };
  /** They want their place back: three of them, one tougher than the rest */
  const siege = (s, c) => { const x = size(s, c) * .8 * (1 - .07 * (((war(s).hold[c] || {}).up || {}).door || 0)), T = FORTS[c].team; start(s, { type: 'siege', c, foes: [T[0], T[2], T[3]].map((n, i) => foe([i > 1 ? 'Captain' : n[0], n[1], n[2] * (i > 1 ? 1.1 : .85), n[3]], x)) }); };
  /** Two of them on a street corner */
  const clash = (s, c, at, x) => { const T = [['Corner kid', 'sneaky'], ['Local tough', 'tough'], ['Quick hand', 'shooter']], i = (at + war(s).n) % 3; start(s, { type: 'corner', c, at, foes: [foe([...T[i], 48, 8], x), foe(['Corner boss', T[(i + 1) % 3][1], 72, 10], x)] }); };

  const DO = {
    wgear(s, a) { const m = Object.prototype.hasOwnProperty.call(MOVES, a.g) && MOVES[a.g]; if (!m || !m.price || have(s, a.g) || locked(s, m.t) || !pay(s, m.price)) return false; make(s).gear[a.g] = 1; wear(s, a.g); return true; },
    wkit(s) { if (war(s).kits >= KIT.most || !pay(s, KIT.price)) return false; make(s).kits++; return true; },
    warmor(s, a) { const r = Number.isInteger(a.i) && a.i > war(s).arm && ARMOR[a.i]; if (!r || locked(s, a.i) || !pay(s, r.price)) return false; const w = make(s); if (w.arm) (w.old = w.old || []).push(w.arm); w.arm = a.i; return true; },
    wheal(s) { if (!war(s).kits || s.hp >= G.maxHp(s)) return false; make(s).kits--; s.hp = Math.min(G.maxHp(s), s.hp + KIT.heal); return true; },
    wwear(s, a) { if (typeof a.g !== 'string' || !have(s, a.g)) return false; const w = make(s), i = w.wear.indexOf(a.g); if (i >= 0) { if (wearing(s).length < 2) return false; w.wear.splice(i, 1); } else { w.wear = w.wear.filter(x => have(s, x)); if (w.wear.length > 3) return false; w.wear.push(a.g); if (s.gang) for (const m of s.gang.m) if (m.w === a.g && !m.own) m.w = ''; } return true; },
    wraid(s, a) { // the next one inside
      const c = a.i, f = FORTS[c]; if (!f || f.at !== s.at || mine(s, c) || s.hp < 1) return false; const w = make(s), i = run(s, c); w.run[c] = { i, day: s.day }; if (s.rep[c] > -30) s.rep[c] = -30; // they take it personally
      start(s, { type: 'fort', c, foes: [team(s, c)[i]], step: i }); return true;
    },
    wgoons(s) { const g = s.goons; if (!g || s.hp < 1) return false; delete s.goons; make(s).last = s.day; const x = .75 + .22 * war(s).won.reduce((a, b) => a + Math.min(b, 4), 0) + Math.min(s.day, 90) / 200 + (g.n - 1) * .12, st = ['tough', 'shooter', 'sneaky'];
      start(s, { type: 'goons', c: g.c, foes: Array.from({ length: g.n }, () => { const k = st[roll(s) * 3 | 0]; return foe([k === 'tough' ? GOONS[1 + (roll(s) * 2 | 0)] : k === 'shooter' ? 'Hired gun' : 'Shadow', k, 48, 9], x); }) }); return true; },
    wmove(s, a) { return turn(s, a.m); },
    wend(s) { if (!s.brawl || !s.brawl.done) return false; delete s.brawl; return true; }
  };

  function turn(s, id) {
    const b = s.brawl; if (!b || b.done || typeof id !== 'string') return false; const w = make(s), steps = [], C = G.CREWS[b.c], Q = GG(s); let f = b.foes[b.i], m = null; b.squad = b.squad || []; b.more = b.more || [];
    // whoever stands in front: you, or somebody of yours
    const cur = () => b.who && Q ? Q.get(s, b.who) : null, hp = () => { const q = cur(); return q ? q.hp : s.hp; }, cap = () => { const q = cur(); return q ? Q.max(q) : G.maxHp(s); }, set = n => { const q = cur(); if (q) q.hp = n; else s.hp = n; };
    const step = (o, text) => { const x = { me: hp(), w: b.who || 0, mx: cap(), foe: Math.max(0, f.hp), i: b.i, st: f.st, ...o, text }; steps.push(x); b.log.push(text); b.log = b.log.slice(-4); }, end = r => { b.done = r; s.last = { steps }; return true; };
    if (id === 'kit') { if (!w.kits || hp() >= cap()) return false; w.kits--; set(Math.min(cap(), hp() + KIT.heal)); step({ who: 'me', kind: 'heal' }, `${cur() ? `You patch ${cur().n} up` : 'You patch yourself up'}. ${w.kits} ${w.kits === 1 ? 'medkit' : 'medkits'} left.`); }
    else if (id === 'run') { if (b.type === 'king') { root.King && root.King.king(s).step && (s.king.step = 0); step({ who: 'me', kind: 'run' }, 'You take the elevator down. It plays a sad little song.'); return end('ran'); } if (b.type === 'fort') { step({ who: 'me', kind: 'run' }, 'You back out the way you came. They hold the door for you, laughing.'); return end('ran'); } if (roll(s) < .5 + .04 * lv(s, 'agi')) { step({ who: 'me', kind: 'run' }, 'You lose them in the alleys.'); return end('ran'); } step({ who: 'me', kind: 'miss' }, 'They cut you off.'); }
    else if (id.startsWith('swap:')) { const to = id.slice(5) === '0' ? 0 : id.slice(5), q = to && Q && b.squad.includes(to) ? Q.get(s, to) : null; if (to === (b.who || 0) || to && !(q && Q.fit(s, q))) return false; b.who = to; if (Q) s.gang.lead = to; b.me = {}; step({ who: 'me', kind: 'swap' }, to ? `${q.n} steps in front!` : 'You take over.'); if (!b.turns) { s.last = { steps }; return true; } } // before the first blow it is free
    else { const q = cur(); if (!(q ? Q.moves(q) : wearing(s)).includes(id)) return false; m = q ? Q.move(id) : move(s, id); const k = (b.who || '') + id; if (m.uses && (b.uses[k] || 0) >= m.uses) return false; if (m.uses) b.uses[k] = (b.uses[k] || 0) + 1; }
    const hit = () => {
      const q = cur(); if (b.me.stun) { b.me.stun = 0; return step({ who: 'me', kind: 'miss' }, 'You are still seeing stars.'); }
      if (roll(s) > (m.acc + (q && q.tr === 'sharp' ? .15 : 0)) * (b.me.blind ? .75 : 1)) return step({ who: 'me', kind: 'miss', move: id }, `${m.name} misses.`);
      const e = effect(m.k, f.st), crit = roll(s) < .06 + .01 * (q ? q.lv : lv(s, 'agi')), n = Math.max(1, Math.round((q ? Q.power(q, id) : power(s, id)) * e * (crit ? 1.5 : 1) * (.88 + roll(s) * .24))); f.hp -= n; if (m.k === 'guns') b.loud = 1;
      let more = e > 1 ? ' It works great!' : e < 1 ? ' They barely feel it.' : ''; if (crit) more += ' Right on the button!'; if (f.hp > 0) { if (m.blind) { b.foe.blind = 3; more += " They can't see."; } if (m.burn) { b.foe.burn = 3; more += ' They are on fire.'; } if (m.stun && roll(s) < m.stun * (f.boss ? .6 : 1)) { b.foe.stun = 1; more += ' They are dazed.'; } }
      step({ who: 'me', kind: 'hit', move: id, n, e, crit }, `${m.name} hits for ${n}.${more}`);
    };
    const back = () => {
      if (b.foe.stun) { b.foe.stun = 0; return step({ who: 'foe', kind: 'miss' }, `${f.n} is dazed and loses a turn.`); }
      const L = f.boss ? [...FOE[f.st], f.sp || FORTS[b.c].special] : FOE[f.st], q = L[roll(s) * L.length | 0]; if (roll(s) > q.acc * (b.foe.blind ? .65 : 1)) return step({ who: 'foe', kind: 'miss', gun: q.gun, name: q.name }, `${f.n} tries ${q.name.toLowerCase()} and misses.`);
      const z = cur(), arm = z ? z.arm : w.arm; if (z && z.tr === 'lucky' && roll(s) < .18) return step({ who: 'foe', kind: 'miss', gun: q.gun, name: q.name }, `${f.n} tries ${q.name.toLowerCase()}. ${z.n} ducks just in time!`);
      const n = Math.max(1, Math.round(f.pow * q.x * (.85 + roll(s) * .3) * (arm ? 1 - ARMOR[arm].cut : 1))); set(Math.max(0, hp() - n)); if (q.blind) b.me.blind = 3; step({ who: 'foe', kind: 'hit', gun: q.gun, n, name: q.name }, `${f.n}: ${q.name.toLowerCase()}. ${z ? z.n + ' loses' : 'You lose'} ${n}.${q.blind ? ` ${z ? 'Their' : 'Your'} eyes sting.` : ''}`);
    };
    const down = () => {
      if (f.then && f.hp > 0 && f.hp <= f.max / (f.third ? 4 : 2)) { f.st = f.then; delete f.then; if (f.then2) { f.then = f.then2; f.third = 1; delete f.then2; } step({ who: 'foe', kind: 'turn' }, `${f.n} changes tactics. ${STYLE[f.st].name} now!`); }
      if (f.hp > 0) return false; f.hp = 0; step({ who: 'foe', kind: 'down' }, `${f.n} is down!`); b.foe = {}; if (Q) { for (const t of Q.share(s, b, f.boss ? 6 : 2)) { b.more.push([t, 'up']); step({ who: 'me', kind: 'up' }, t); } }
      if (b.i < b.foes.length - 1) { b.i++; f = b.foes[b.i]; step({ who: 'foe', kind: 'next' }, `${f.n} steps up.`); b.fresh = 1; return true; } return won(), true;
    };
    const won = () => {
      heat(s, b.loud ? 5 : 2); s.stats.brawls = (s.stats.brawls || 0) + 1; if (Q) { if (Q.after(s, b)) b.more.push(['Your medic patched everyone up.', 'up']); Q.turncoat(s, b, f); }
      if (b.type === 'king') return root.King.won(s, b, step, end);
      if (b.type === 'siege') { const n = Math.round(prize(s, b.c) * .12 / 100) * 100; s.cash += n; b.cash = n; Q0.kept(s, b.c); respect(s, b.c, 5); step({ who: 'me', kind: 'win' }, `They run. ${FORTS[b.c].name} is still yours, and they dropped ${usd(n)}.`); return end('won'); }
      if (b.type === 'corner') { const n = Math.round(b.foes[1].max * 25 / 100) * 100; s.cash += n; b.cash = n; Q0.took(s, b.at); respect(s, b.c, -12); step({ who: 'me', kind: 'win' }, `They run. The corner in ${G.PLACES[b.at].name} is yours, and so is their ${usd(n)}.`); return end('won'); }
      if (b.type === 'goons') { const n = Math.round((400 + s.day * 25) * b.foes.length / 10) * 10; s.cash += n; b.cash = n; respect(s, b.c, 5); w.calm = s.day + 2; step({ who: 'me', kind: 'win' }, `You take ${usd(n)} off them. The ${C.name} respect that. A little.`); return end('won'); }
      const F = FORTS[b.c]; if (b.step < 4) { w.run[b.c] = { i: b.step + 1, day: s.day }; step({ who: 'me', kind: 'win' }, b.step === 3 ? `Only ${F.boss} is left.` : `${4 - b.step} more to go.`); return end('won'); }
      const n = prize(s, b.c); s.cash += n; b.cash = n; b.boss = 1; w.run[b.c] = null; w.won[b.c]++; w.hold = w.hold || [null, null, null]; w.hold[b.c] = { d: s.day, next: s.day + 9 + (roll(s) * 3 | 0) }; s.rep[b.c] = Math.max(15, s.rep[b.c]); heat(s, 10); if (s.goons && s.goons.c === b.c) delete s.goons; if (!w.gear[F.drop]) { w.gear[F.drop] = 1; b.drop = F.drop; wear(s, F.drop); }
      step({ who: 'me', kind: 'win' }, `${F.boss}: "${F.bye}"`); end('won');
    };
    const lost = () => { const n = Math.min(100000, Math.floor(s.cash * (b.type === 'fort' || b.type === 'king' ? .1 : .15))); s.cash -= n; b.cash = -n; s.hp = 20; const kg = b.type === 'king' ? root.King.lost(s, b) : ''; if (kg || b.type === 'king') { /* the tower */ } else if (b.type === 'fort') w.run[b.c] = null; else if (b.type === 'siege') Q0.lose(s, b.c); else { w.calm = s.day + 3; respect(s, b.c, 3); } step({ who: 'me', kind: 'lost', me: 0 }, `${b.type === 'siege' ? `They take ${FORTS[b.c].name} back. ` : kg}You wake up in the gutter${n ? `, ${usd(n)} lighter` : ''}.`); end('lost'); };
    // somebody behind you jumps in
    const help = () => { if (!m || !Q || f.hp < 1) return false; const L = b.squad.filter(x => x !== b.who).map(x => Q.get(s, x)).filter(q => q && Q.fit(s, q)); for (const q of L) if (roll(s) < .3) { const id = Q.moves(q)[0], g = Q.move(id), n = Math.max(1, Math.round(Q.power(q, id) * effect(g.k, f.st) * .6 * (.88 + roll(s) * .24))); f.hp -= n; step({ who: 'me', kind: 'hit', move: id, n, e: 1, as: q.id }, `${q.n} jumps in and hits for ${n}!`); if (down()) return true; } return false; };
    // down to nothing: one of yours goes to the hospital and you step in, but without you it is over
    const Q0 = root.Gang, dead = () => { if (hp() > 0) return false; const q = cur(); if (!q) { lost(); return true; } const n = Q.hurt(s, q); b.more.push([`${q.n} is in the hospital for ${n} days.`, 'dn']); step({ who: 'me', kind: 'fell' }, `${q.n} is down!`); b.who = 0; s.gang.lead = 0; b.me = {}; step({ who: 'me', kind: 'swap' }, 'You step in.'); s.last = { steps }; return true; };
    // sneaky ones are quick: they go first unless you are quicker
    const quick = f.st === 'sneaky' && roll(s) < .5 - .05 * lv(s, 'agi'); if (m && quick) { back(); if (dead()) return true; }
    b.turns = (b.turns || 0) + 1; if (m) { hit(); if (down() || help()) { if (!b.done) { b.fresh = 0; s.last = { steps }; } return true; } }
    if (!(m && quick)) { back(); if (dead()) return true; }
    if (b.foe.burn) { b.foe.burn--; const n = Math.max(3, Math.round(f.max * .07)); f.hp -= n; step({ who: 'foe', kind: 'burn', n }, `The fire takes ${n} from ${f.n}.`); if (down()) { s.last = { steps }; return true; } }
    if (b.foe.blind) b.foe.blind--; if (b.me.blind) b.me.blind--; s.last = { steps }; return true;
  }

  const act0 = EXT.act, night0 = EXT.night;
  EXT.act = (s, a) => { const f = Object.prototype.hasOwnProperty.call(DO, a.t) && DO[a.t]; if (f) return !!s.roam && !!s.rep && (!s.brawl || ['wmove', 'wend'].includes(a.t)) && f(s, a); return s.brawl ? false : act0(s, a); };
  EXT.night = s => {
    night0(s); delete s.brawl; delete s.goons; s.pays = tribute(s); s.bank += s.pays; if (s.pays) s.stats.tribute = (s.stats.tribute || 0) + s.pays; s.wars = [];
    const w = war(s);
    if (s.day <= w.calm) return; const L = [0, 1, 2].filter(c => goonOdds(s, c) > 0).sort((a, b) => s.rep[a] - s.rep[b]); for (const c of L) if (G.hash(s.seed, s.day, c, 5151) / 4294967296 < goonOdds(s, c)) { s.goons = { c, n: s.rep[c] <= -85 ? 3 : s.rep[c] <= -60 ? 2 : 1 }; break; }
  };
  root.War = { MOVES, KIND, STYLE, FORTS, KIT, ARMOR, size, foe, start, siege, clash, beaten, locked, war, have, move, wearing, power, effect, mine, run, prize, team, tribute, goonOdds };
  if (node) module.exports = root.War;
})(typeof window !== 'undefined' ? window : globalThis);
