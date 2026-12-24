// node tests/engine.test.js : rule checks, a random-play fuzz, and balance numbers from a simple bot.
const G = require('../web/engine.js'), assert = require('assert');
const KIND = { beggar: 1, wallet: 1, kid: 1, rent: 1 };
const T = require('../web/stories.js').STORIES;
// lean 1 picks the first open choice, -1 the last, otherwise the middle
const pickOne = s => { const e = s.q[0], c = G.node(e).c; if (!c) return 0; const o = c.map((x, i) => i).filter(i => G.canChoose(s, c[i], e.n)); return s.lean > 0 ? o[0] : s.lean < 0 ? o[o.length - 1] : o[o.length >> 1]; };
const clear = s => { let n = 0; while (!s.over && (s.q.length || s.fight)) { if (++n > 500) throw Error('stuck'); if (s.fight) G.act(s, { t: 'fight', how: s.fight.done ? 'leave' : 'run' }); else if (s.q[0].k === 'story') assert(G.act(s, { t: 'answer', i: pickOne(s) })); else G.act(s, { t: 'answer', yes: s.q[0].id === 'coat' || (KIND[s.q[0].id] && s.lean > 0) }); } };
const check = s => {
  for (const k of ['cash', 'bank', 'debt']) assert(Number.isSafeInteger(s[k]) && s[k] >= 0, k + ' ' + s[k]);
  assert(G.used(s) <= G.capacity(s), 'over capacity');
  for (const o of [s.inv, s.stash, s.guns, s.port || {}]) for (const g in o) assert(Number.isInteger(o[g]) && o[g] > 0, g);
  assert(s.hp >= 0 && s.hp <= G.maxHp(s) && s.day <= s.days);
  if (s.sk) { assert(s.energy >= 0 && s.energy <= G.maxEnergy(s)); for (const k in s.sk) assert(s.sk[k].lv <= 10); assert(Number.isInteger(s.karma) && Math.abs(s.karma) <= 100); }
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
  const old = G.create({ seed: 5 }); delete old.sk; delete old.home; delete old.energy; G.upgrade(old); assert.equal(old.energy, 3); assert.equal(old.karma, 0);
  const mid = G.create({ seed: 5 }); delete mid.karma; G.upgrade(mid); assert.equal(mid.karma, 0); // saved after skills, before karma
}
{ // karma: deeds, limits, and the one rescue
  const s = G.create({ seed: 8 }); s.at = 2; s.cash = 5000;
  assert(G.act(s, { t: 'donate' }) && !G.act(s, { t: 'donate' })); assert.equal(s.karma, 10); assert.equal(s.cash, 4500);
  assert(G.act(s, { t: 'volunteer' })); assert.equal(s.karma, 16); assert(!G.act(s, { t: 'rob' }));
  s.at = 7; s.karma = -95; assert(G.act(s, { t: 'rob' })); assert.equal(s.karma, -100); assert.equal(G.gunPrice(s, 0), 2030);
  let saved = 0, died = 0;
  for (let i = 0; i < 300; i++) for (const k of [100, 0]) { const x = G.create({ seed: i }); x.karma = k; x.hp = 1; x.fight = { lvl: 0, deputies: 7, start: 7, hp: 100, log: [], done: false, hurt: 0 }; for (let j = 0; j < 40 && x.fight && !x.fight.done; j++) G.act(x, { t: 'fight', how: 'run' }); if (k && !x.over && !x.fight) { saved++; assert.equal(x.karma, 40); } if (k) assert(!x.over); else if (x.over) died++; }
  assert(saved > 20 && died > 20);
}
{ // every conversation: all links lead somewhere, nobody can get stuck, and every branch runs cleanly
  let ends = 0;
  for (const id in T) {
    const st = T[id], walk = (n, depth) => {
      assert(depth < 6, id + ' too deep'); const d = st.nodes[n]; assert(d, id + ' missing ' + n); if (!d.c) { ends++; return; }
      assert(d.c.some(c => !c.pay && !c.need), id + ' can trap a broke player');
      d.c.forEach((c, i) => {
        for (const go of c.roll ? [c.roll.ok, c.roll.no] : [c.go]) {
          let hit = false;
          for (let seed = 0; seed < 80 && !hit; seed++) {
            const s = G.create({ seed }); s.cash = 1e6; s.karma = 0; s.inv = { weed: 20 }; s.cost = { weed: 1 }; for (const k in s.sk) s.sk[k].lv = 5;
            s.q = [{ k: 'story', id, node: n, n: 500, said: '', sum: [] }]; assert(G.act(s, { t: 'answer', i })); check(s); hit = s.q[0].node === go;
            assert(!/undefined|NaN/.test(JSON.stringify(s.q[0])));
          }
          assert(hit, `${id}:${n} never reaches ${go}`); walk(go, depth + 1);
        }
      });
    }; walk('start', 0);
    if (st.after) assert(Object.values(T).some(o => Object.values(o.nodes).some(n => n.flag === st.after[0])), id + ' has no lead-in');
  }
  const s = G.create({ seed: 1 }); s.flags = { dolores: 1 }; s.day = 5; G.act(s, { t: 'talk' }); assert.equal(s.q[0].id, 'dolores2'); // friends come back
  console.log(Object.keys(T).length, 'conversations,', ends, 'ways to end one');
}
{ // stocks: integers, fixed by the seed, counted in net worth, tradeable, absent from classic
  const s = G.create({ seed: 4 }), p = G.stockPrice(s, 2), n0 = G.net(s);
  assert(G.act(s, { t: 'sbuy', i: 2, n: 5 })); assert.equal(s.cash, 2000 - 5 * p); assert.equal(G.net(s), n0); assert(!G.act(s, { t: 'ssell', i: 2, n: 6 })); assert(!G.act(s, { t: 'sbuy', i: 99, n: 1 })); assert(!G.act(s, { t: 'sbuy', i: 2, n: 1e9 }));
  assert(G.act(s, { t: 'ssell', i: 2, n: 5 })); assert.equal(s.cash, 2000); assert.deepEqual(s.port, {});
  assert(!G.act(G.create({ mode: 'classic', seed: 4 }), { t: 'sbuy', i: 2, n: 1 }));
  const old = G.create({ seed: 4 }); delete old.port; delete old.portCost; delete old.told; delete old.flags; G.upgrade(old); assert.deepEqual(old.port, {});
  const grow = G.STOCKS.map(() => []); let right = 0, all = 0;
  for (let seed = 0; seed < 1500; seed++) G.STOCKS.forEach((k, i) => { const w = G.walk(seed * 77, i); assert(w.length === 71 && w.every(d => Number.isSafeInteger(d.p) && d.p >= 5)); grow[i].push(w[39].p / w[10].p); const x = G.create({ seed: seed * 77 }); if (seed < 300) { x.sk.smarts.lv = 10; all++; if (G.read(x, i) === (G.quote(x, i, 2).p >= G.stockPrice(x, i) ? 1 : -1)) right++; } });
  console.log('30-day stock growth, p10/median/p90:', G.STOCKS.map((k, i) => { const g = grow[i].sort((a, b) => a - b); return `${k.id} ${[150, 750, 1350].map(j => g[j].toFixed(1)).join('/')}`; }).join('  ')); assert(right / all > 0.75 && right / all < 0.85);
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
    const a = [{ t: 'buy', g, n: G.maxBuy(s, g) }, { t: 'sell', g, n }, { t: 'travel', to: rnd(8) }, { t: 'finish' }, { t: 'deposit', n: n * 50 }, { t: 'withdraw', n: n * 50 }, { t: 'borrow', n: 5000 }, { t: 'repay', n: n * 100 }, { t: 'stash', g, n }, { t: 'unstash', g, n }, { t: 'gun', i: rnd(4) }, { t: 'sellgun', i: rnd(4) }, { t: 'hire' }, { t: 'tip' }, { t: 'doctor' }, { t: 'dump', g, n }, { t: 'train', at: ['gym', 'courts', 'track', 'college', 'pub'][rnd(5)], k: ['str', 'tough', 'agi', 'smarts', 'charm'][rnd(5)] }, { t: 'work', at: rnd(2) ? 'office' : 'burgers' }, { t: 'wrestle' }, { t: 'rob' }, { t: 'volunteer' }, { t: 'donate' }, { t: 'bet', on: ['red', 'black', 'green'][rnd(3)], n: n * 100 }, { t: 'home', i: rnd(5) },
      { t: 'answer', yes: rnd(2) > 0, i: rnd(4) }, { t: 'answer', i: 0 }, { t: 'talk' }, { t: 'sbuy', i: rnd(9), n }, { t: 'ssell', i: rnd(9), n }, { t: 'fight', how: ['run', 'shoot', 'drop', 'leave'][rnd(4)] }][rnd(30)];
    if (G.act(s, a)) k++; check(s);
  }
}
console.log('rules ok,', k, 'random moves checked');
// balance: a sensible player who remembers normal ranges, runs from cops, pays the shark early
for (const [mode, train, lean, invest] of [['classic'], ['modern'], ['modern', false, 0, true], ['modern', true], ['modern', true, 1], ['modern', true, -1]]) {
  const nets = []; let dead = 0, fights = 0;
  for (let i = 0; i < 2000; i++) {
    const s = G.create({ mode, seed: 9000 + i }); s.lean = lean; const D = G.goods(s), mid = g => (D[g].lo + D[g].hi) / 2;
    while (!s.over) {
      clear(s); if (s.over) break;
      const last = s.day === s.days;
      for (const g of Object.keys(s.inv)) if (s.prices[g] && (last || s.prices[g] > Math.max(s.cost[g] * 1.05, mid(g)))) G.act(s, { t: 'sell', g, n: s.inv[g] });
      if (s.at === 0 && s.debt && s.cash > s.debt * 1.3) G.act(s, { t: 'repay', n: s.debt });
      if (last) { G.act(s, { t: 'finish' }); break; }
      if (invest) for (const i in s.port) G.act(s, { t: 'ssell', i: +i, n: s.port[i] });
      const best = Object.keys(s.prices).filter(g => s.prices[g] < mid(g) * 0.9 && G.maxBuy(s, g)).sort((a, b) => (mid(b) - s.prices[b]) * G.maxBuy(s, b) - (mid(a) - s.prices[a]) * G.maxBuy(s, a))[0];
      if (best) G.act(s, { t: 'buy', g: best, n: G.maxBuy(s, best) });
      if (invest && !(s.debt && s.cash > s.debt)) { const i = s.day % 8, n = Math.floor(s.cash * 0.8 / G.stockPrice(s, i)); if (n) G.act(s, { t: 'sbuy', i, n }); }
      let to; if (s.debt && s.cash > s.debt * 1.5 && s.at) to = 0; else do to = rnd(mode === 'classic' ? 6 : 8); while (to === s.at);
      for (const at of G.services(s)) for (const k in G.TRAIN[at] || {}) while (train && s.cash > 5 * G.trainPrice(s, at, k) && G.act(s, { t: 'train', at, k }));
      if (lean > 0) { G.act(s, { t: 'donate' }); while (G.act(s, { t: 'volunteer' })); }
      if (lean < 0) while (s.hp > 40 && G.act(s, { t: 'rob' }));
      G.act(s, { t: 'travel', to }); if (s.fight) fights++;
    }
    nets.push(s.over.net); if (s.over.dead) dead++;
  }
  nets.sort((a, b) => a - b);
  console.log(mode, train ? 'trained' : '', invest ? 'invests' : '', lean ? (lean > 0 ? 'kind' : 'cruel') : '', 'median', nets[1000], 'p10', nets[200], 'p90', nets[1800], 'died', (dead / 20).toFixed(1) + '%', 'fights/game', (fights / 2000).toFixed(2));
}
