// node tests/engine.test.js : rule checks, a random-play fuzz, and balance numbers from a simple bot.
const G = require('../web/engine.js'), assert = require('assert');
const clear = s => { let n = 0; while (!s.over && (s.q.length || s.fight)) { if (++n > 500) throw Error('stuck'); if (s.fight) G.act(s, { t: 'fight', how: s.fight.done ? 'leave' : 'run' }); else G.act(s, { t: 'answer', yes: s.q[0].id === 'coat' }); } };
const check = s => {
  for (const k of ['cash', 'bank', 'debt']) assert(Number.isSafeInteger(s[k]) && s[k] >= 0, k + ' ' + s[k]);
  assert(G.used(s) <= G.capacity(s), 'over capacity');
  for (const o of [s.inv, s.stash, s.guns]) for (const g in o) assert(Number.isInteger(o[g]) && o[g] > 0, g);
  assert(s.hp >= 0 && s.hp <= G.maxHp(s) && s.day <= s.days);
  if (s.sk) { assert(s.energy >= 0 && s.energy <= G.maxEnergy(s)); for (const k in s.sk) assert(s.sk[k].lv <= 10); }
  for (const g in s.inv) assert(s.cost[g] >= 0);
};
{ // money and interest
  const s = G.create({ mode: 'classic', seed: 1 });
  assert.equal(s.debt, 5000); assert.equal(Object.keys(s.prices).length, 6);
  assert(!G.act(s, { t: 'deposit', n: 2001 })); assert(!G.act(s, { t: 'deposit', n: -5 })); assert(!G.act(s, { t: 'buy', g: 'ludes', n: 1.5 }));
  assert(!G.act(s, { t: 'travel', to: 0 })); assert(!G.act(s, { t: 'travel', to: 6 }));
  assert(G.act(s, { t: 'deposit', n: 1000 })); assert(G.act(s, { t: 'travel', to: 1 }));
  assert.equal(s.bank, 1060); assert.equal(s.debt, 5500); assert(s.q.length || s.fight || !G.act(s, { t: 'repay', n: 1 }));
}
{ // the stash remembers what you paid
  const s = G.create({ seed: 3 }), g = 'ludes'; s.prices = { ludes: 20 }; assert(G.act(s, { t: 'buy', g, n: 10 })); assert(G.act(s, { t: 'stash', g, n: 10 }));
  assert.equal(G.used(s), 0); assert(G.act(s, { t: 'unstash', g, n: 10 })); assert.equal(s.cost.ludes, 20); assert.deepEqual(s.stash, {});
}
{ // skills: starts, training, energy, effects; classic has none; old saves gain a character
  const s = G.create({ seed: 5, pick: true }); assert(!G.act(s, { t: 'travel', to: 1 })); assert(G.act(s, { t: 'answer', i: 3 })); assert.equal(s.sk.charm.lv, 3);
  for (let i = 0; i < 3; i++) assert(G.act(s, { t: 'train', at: 'courts', k: 'agi' }));
  assert.equal(s.sk.agi.lv, 2); assert.equal(s.energy, 0); assert(!G.act(s, { t: 'train', at: 'courts', k: 'agi' })); assert(!G.act(s, { t: 'train', at: 'gym', k: 'str' }));
  s.prices = { ludes: 100 }; s.inv = { ludes: 10 }; s.cost = { ludes: 0 }; const c = s.cash; G.act(s, { t: 'sell', g: 'ludes', n: 10 }); assert.equal(s.cash - c, 1050); // 104.5 rounds to 105
  const k = G.create({ mode: 'classic', seed: 5, pick: true }); assert(!k.sk && !k.q.length && !G.act(k, { t: 'train', at: 'courts', k: 'agi' }) && !G.services(k).includes('courts'));
  const old = G.create({ seed: 5 }); delete old.sk; delete old.home; delete old.energy; G.upgrade(old); assert.equal(old.energy, 3);
}
{ // tips are true
  let n = 0;
  for (let i = 0; i < 300; i++) { const s = G.create({ seed: i }); s.at = 1; if (G.act(s, { t: 'tip' })) { n++; const t = s.tips[0]; assert(G.market(s, t.day, t.at).news.some(x => x.g === t.g && x.dir === t.dir)); } }
  assert(n > 250);
}
{ // same seed, same game; JSON round trip mid-game
  const run = brk => { let s = G.create({ seed: 42 }); for (let i = 0; i < 29 && !s.over; i++) { G.act(s, { t: 'travel', to: (i * 3 + 1) % 8 }); clear(s); if (brk) s = JSON.parse(JSON.stringify(s)); } return JSON.stringify(s); };
  assert.equal(run(false), run(true));
}
// fuzz
let k = 0; const rnd = n => Math.floor(Math.random() * n);
for (let i = 0; i < 4000; i++) {
  const s = G.create({ mode: i % 2 ? 'classic' : 'modern', days: 30, seed: i }), ids = Object.keys(G.goods(s));
  if (i % 3 === 0) s.cash = 5e6;
  for (let j = 0; j < 600 && !s.over; j++) {
    const g = ids[rnd(ids.length)], n = rnd(40) + 1;
    const a = [{ t: 'buy', g, n: G.maxBuy(s, g) }, { t: 'sell', g, n }, { t: 'travel', to: rnd(8) }, { t: 'finish' }, { t: 'deposit', n: n * 50 }, { t: 'withdraw', n: n * 50 }, { t: 'borrow', n: 5000 }, { t: 'repay', n: n * 100 }, { t: 'stash', g, n }, { t: 'unstash', g, n }, { t: 'gun', i: rnd(4) }, { t: 'sellgun', i: rnd(4) }, { t: 'hire' }, { t: 'tip' }, { t: 'doctor' }, { t: 'dump', g, n }, { t: 'train', at: ['gym', 'courts', 'track', 'college', 'pub'][rnd(5)], k: ['str', 'tough', 'agi', 'smarts', 'charm'][rnd(5)] }, { t: 'work', at: rnd(2) ? 'office' : 'burgers' }, { t: 'wrestle' }, { t: 'bet', on: ['red', 'black', 'green'][rnd(3)], n: n * 100 }, { t: 'home', i: rnd(5) },
      { t: 'answer', yes: rnd(2) > 0 }, { t: 'fight', how: ['run', 'shoot', 'drop', 'leave'][rnd(4)] }][rnd(23)];
    if (G.act(s, a)) k++; check(s);
  }
}
console.log('rules ok,', k, 'random moves checked');
// balance: a sensible player who remembers normal ranges, runs from cops, pays the shark early
for (const [mode, train] of [['classic'], ['modern'], ['modern', true]]) {
  const nets = []; let dead = 0, fights = 0;
  for (let i = 0; i < 2000; i++) {
    const s = G.create({ mode, seed: 9000 + i }), D = G.goods(s), mid = g => (D[g].lo + D[g].hi) / 2;
    while (!s.over) {
      clear(s); if (s.over) break;
      const last = s.day === s.days;
      for (const g of Object.keys(s.inv)) if (s.prices[g] && (last || s.prices[g] > Math.max(s.cost[g] * 1.05, mid(g)))) G.act(s, { t: 'sell', g, n: s.inv[g] });
      if (s.at === 0 && s.debt && s.cash > s.debt * 1.3) G.act(s, { t: 'repay', n: s.debt });
      if (last) { G.act(s, { t: 'finish' }); break; }
      const best = Object.keys(s.prices).filter(g => s.prices[g] < mid(g) * 0.9 && G.maxBuy(s, g)).sort((a, b) => (mid(b) - s.prices[b]) * G.maxBuy(s, b) - (mid(a) - s.prices[a]) * G.maxBuy(s, a))[0];
      if (best) G.act(s, { t: 'buy', g: best, n: G.maxBuy(s, best) });
      let to; if (s.debt && s.cash > s.debt * 1.5 && s.at) to = 0; else do to = rnd(mode === 'classic' ? 6 : 8); while (to === s.at);
      for (const at of G.services(s)) for (const k in G.TRAIN[at] || {}) while (train && s.cash > 5 * G.trainPrice(s, at, k) && G.act(s, { t: 'train', at, k }));
      G.act(s, { t: 'travel', to }); if (s.fight) fights++;
    }
    nets.push(s.over.net); if (s.over.dead) dead++;
  }
  nets.sort((a, b) => a - b);
  console.log(mode, train ? 'trained' : '', 'median', nets[1000], 'p10', nets[200], 'p90', nets[1800], 'died', (dead / 20).toFixed(1) + '%', 'fights/game', (fights / 2000).toFixed(2));
}
