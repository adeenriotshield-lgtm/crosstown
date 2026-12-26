// node tests/property.test.js : free roam and real estate rules, with a long random game.
const G = require('../street/engine.js'), E = require('../pixel/js/property.js'), assert = require('assert'), new_ = seed => { const s = G.create({ seed, roam: true }); s.q = []; return s; };
const clear = s => { for (let i = 0; i < 500 && (s.q.length || s.fight); i++) if (s.fight) G.act(s, { t: 'fight', how: s.fight.done ? 'leave' : 'run' }); else { const e = s.q[0], n = e.k === 'story' && G.node(e); G.act(s, { t: 'answer', i: n && n.c ? n.c.findIndex(c => G.canChoose(s, c, e.n)) : 0, yes: i % 2 > 0 }); } assert(!s.q.length && !s.fight, 'stuck'); };
{ // buying, moving in, rent, storage, fixing up, selling
  const s = new_(3); s.cash = 40000; s.bank = 30000; const c = E.value(s, 'boyle1'), n = G.net(s); assert.equal(c, 45000);
  assert(!G.act(s, { t: 'pbuy', id: 'holly1' }) && !G.act(s, { t: 'pbuy', id: 'nope' }) && !G.act(s, { t: 'psell', id: 'boyle1' }));
  assert(G.act(s, { t: 'pbuy', id: 'boyle1' }) && !G.act(s, { t: 'pbuy', id: 'boyle1' })); assert.equal(s.cash, 0); assert.equal(s.bank, 25000); assert.equal(G.net(s), n); assert.equal(s.res, 'boyle1'); assert.equal(G.maxEnergy(s), 4); assert.equal(s.energy, 4); assert.equal(E.income(s), 0);
  s.inv = { weed: 70 }; s.cost = { weed: 10 }; assert(!G.act(s, { t: 'pput', id: 'boyle1', g: 'weed', n: 61 })); assert(G.act(s, { t: 'pput', id: 'boyle1', g: 'weed', n: 60 })); assert.equal(s.inv.weed, 10); assert(!G.act(s, { t: 'psell', id: 'boyle1' }) && !G.act(s, { t: 'plet', id: 'boyle1' })); assert(G.act(s, { t: 'ptake', id: 'boyle1', g: 'weed', n: 60 })); assert.deepEqual([s.inv.weed, s.cost.weed, E.full(s, 'boyle1')], [70, 10, 0]);
  assert(G.act(s, { t: 'plet', id: 'boyle1' })); assert.equal(s.res, null); assert.equal(s.energy, 3); const r = E.rent(s, 'boyle1'); assert(r > 300 && E.income(s) === r); s.bank = 0; s.debt = 0; s.inv = {}; s.cost = {}; G.act(s, { t: 'travel', to: 0 }); assert.equal(s.bank, r); clear(s);
  s.at = 0; s.cash = 1e6; for (let i = 0; i < 3; i++) assert(G.act(s, { t: 'pfix', id: 'boyle1' })); assert(!G.act(s, { t: 'pfix', id: 'boyle1' })); assert(E.rent(s, 'boyle1') > r * 1.9); assert(G.act(s, { t: 'psell', id: 'boyle1' })); assert.deepEqual(s.own, {}); assert(s.cash < 1e6 + 45000);
  assert(!G.act(G.create({ seed: 3 }), { t: 'pbuy', id: 'boyle1' })); // timed games have no real estate
}
{ // buying, fixing and selling on the spot always loses a little
  for (const p of E.LIST) { const s = new_(9); s.at = p.at; s.cash = 1e8; for (let up = 0; up < 4; up++) { const x = JSON.parse(JSON.stringify(s)); assert(G.act(x, { t: 'pbuy', id: p.id })); for (let i = 0; i < up; i++) assert(G.act(x, { t: 'pfix', id: p.id })); assert(G.act(x, { t: 'psell', id: p.id })); assert(x.cash < 1e8, p.id + up); } }
}
{ // nobody dies for good, the bank and the shark have limits, and retiring ends it
  const s = new_(5); s.cash = 1000; s.inv = { weed: 5 }; s.cost = { weed: 1 }; s.hp = 1; s.fight = { lvl: 2, deputies: 9, start: 9, hp: 100, log: [], done: false, hurt: 0 }; for (let i = 0; i < 200 && s.fight && !s.q.length; i++) { if (s.fight.done) s.fight.done = false; s.hp = 1; G.act(s, { t: 'fight', how: 'run' }); } assert(!s.over && s.at === 3 && s.cash === 750 && !s.inv.weed && /hospital/.test(s.q[0].title)); clear(s);
  s.bank = 1e8; s.debt = 249000; s.day = 40; G.act(s, { t: 'travel', to: 1 }); assert(s.bank === 1e8 + 10000 && s.debt <= 250000 && !s.over); clear(s); assert(G.act(s, { t: 'finish' })); assert(s.over && !s.over.dead);
}
{ // a game saved with a last day carries on without one
  const s = G.create({ seed: 8 }); s.day = 30; G.endless(s); assert(G.act(s, { t: 'travel', to: 1 })); assert.equal(s.day, 31); assert(!G.endless(G.create({ seed: 8, daily: 1 })).roam && !G.endless(G.create({ mode: 'classic' })).roam);
}
{ // stock prices stay sane for years, and house prices wander but do not run away
  const all = G.STOCKS.map(() => []); for (let seed = 0; seed < 40; seed++) { const s = new_(seed); for (let d = 55; d < 1500; d += 1) G.STOCKS.forEach((k, i) => { const p = G.quote(s, i, d).p; assert(Number.isSafeInteger(p) && p >= 2); if (d === 1499) all[i].push(p); }); assert.equal(G.quote({ seed }, 3, 700).p, G.quote({ seed }, 3, 700).p); for (let at = 0; at < 8; at++) for (let d = 1; d < 2000; d += 9) { const l = E.level(s, at, d); assert(l > .7 && l < 3.2); } }
  console.log('stock prices after 1,500 days, low/middle/high:', all.map((a, i) => { a.sort((x, y) => x - y); assert(a[39] < 1e5); return `${G.STOCKS[i].id} ${a[2]}/${a[20]}/${a[37]}`; }).join('  '));
}
let k = 0; const rnd = n => Math.floor(Math.random() * n); // random play for 400 days
for (let i = 0; i < 60; i++) {
  let s = new_(i); if (i % 2) s.cash = 2e7; for (let d = 0; d < 400; d++) {
    clear(s); for (let j = 0; j < 12; j++) { const id = E.LIST[rnd(E.LIST.length)].id, here = E.LIST.filter(p => p.at === s.at), q = rnd(3) ? here[rnd(here.length)].id : id, gs = Object.keys(s.prices), g = gs[rnd(gs.length)], n = rnd(30) + 1; if (G.act(s, [{ t: 'pbuy', id: q }, { t: 'psell', id: q }, { t: 'pfix', id: q }, { t: 'plive', id: q }, { t: 'plet', id: q }, { t: 'pput', id: q, g, n }, { t: 'ptake', id: q, g, n }, { t: 'buy', g, n: G.maxBuy(s, g) }, { t: 'sell', g, n: G.maxSell(s, g) }, { t: 'home', i: rnd(4) }, { t: 'work', at: 'office' }, { t: 'sbuy', i: rnd(8), n }][rnd(12)])) k++;
      for (const v of [s.cash, s.bank, s.debt, G.net(s)]) assert(Number.isSafeInteger(v)); assert(s.cash >= 0 && s.bank >= 0 && s.energy >= 0 && s.energy <= G.maxEnergy(s) && G.used(s) <= G.capacity(s) && !s.over); assert(!s.res || (s.own[s.res] && !s.own[s.res].let)); for (const h of E.owned(s)) { assert(E.room(s, h) >= 0); if (s.own[h].let) assert.equal(E.full(s, h), 0); } }
    clear(s); assert(G.act(s, { t: 'travel', to: rnd(8) })); if (d % 90 === 0) s = JSON.parse(JSON.stringify(s)); }
  assert(s.hist.length <= 90 && JSON.stringify(s).length < 40000, 'the save keeps growing'); }
console.log('property ok,', k, 'random moves');
