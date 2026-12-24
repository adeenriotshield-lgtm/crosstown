// node tests/engine.test.js : rule checks, a random-play fuzz, and balance numbers from a simple bot.
const ED = process.argv[2] === 'store' ? '../store/' : '../street/', PK = require(ED + 'goods.js'), G = require(ED + 'engine.js'), assert = require('assert');
const LOW = Object.keys(PK.modern).pop(); // the cheapest good, whichever edition this is
const KIND = { beggar: 1, wallet: 1, kid: 1, rent: 1 };
const T = require(ED + 'stories.js').STORIES;
// lean 1 picks the first open choice, -1 the last, otherwise the middle
const pickOne = s => { const e = s.q[0], c = G.node(e).c; if (!c) return 0; const o = c.map((x, i) => i).filter(i => G.canChoose(s, c[i], e.n)); return s.lean > 0 ? o[0] : s.lean < 0 ? o[o.length - 1] : o[o.length >> 1]; };
const clear = s => { let n = 0; while (!s.over && (s.q.length || s.fight)) { if (++n > 500) throw Error('stuck'); if (s.fight) G.act(s, { t: 'fight', how: s.fight.done ? 'leave' : 'run' }); else if (s.q[0].k === 'story') assert(G.act(s, { t: 'answer', i: pickOne(s) })); else G.act(s, { t: 'answer', yes: s.q[0].id === 'coat' || (KIND[s.q[0].id] && s.lean > 0) }); } };
const check = s => {
  for (const k of ['cash', 'bank', 'debt']) assert(Number.isSafeInteger(s[k]) && s[k] >= 0, k + ' ' + s[k]);
  assert(G.used(s) <= G.capacity(s), 'over capacity');
  for (const o of [s.inv, s.stash, s.guns, s.port || {}, s.parts || {}]) for (const g in o) assert(Number.isInteger(o[g]) && o[g] > 0, g);
  assert(s.hp >= 0 && s.hp <= G.maxHp(s) && s.day <= s.days);
  if (s.sk) { assert(s.energy >= 0 && s.energy <= G.maxEnergy(s)); for (const k in s.sk) assert(s.sk[k].lv <= 10); assert(Number.isInteger(s.karma) && Math.abs(s.karma) <= 100); assert(s.rep.every(r => Number.isInteger(r) && Math.abs(r) <= 100) && s.lab.lv <= 3); }
  for (const g in s.inv) assert(s.cost[g] >= 0);
};
{ // money and interest
  const s = G.create({ mode: 'classic', seed: 1 });
  assert.equal(s.debt, 5000); assert.equal(Object.keys(s.prices).length, 6);
  assert(!G.act(s, { t: 'deposit', n: 2001 })); assert(!G.act(s, { t: 'deposit', n: -5 })); assert(!G.act(s, { t: 'buy', g: LOW, n: 1.5 }));
  assert(!G.act(s, { t: 'travel', to: 0 })); assert(!G.act(s, { t: 'travel', to: 6 }));
  assert(G.act(s, { t: 'deposit', n: 1000 })); assert(G.act(s, { t: 'travel', to: 1 }));
  assert.equal(s.bank, 1060); assert.equal(s.debt, 5500); assert(s.q.length || s.fight || !G.act(s, { t: 'repay', n: 1 }));
}
{ // the stash remembers what you paid
  const s = G.create({ seed: 3 }), g = LOW; s.prices = { [LOW]: 20 }; assert(G.act(s, { t: 'buy', g, n: 10 })); assert(G.act(s, { t: 'stash', g, n: 10 }));
  assert.equal(G.used(s), 0); assert(G.act(s, { t: 'unstash', g, n: 10 })); assert.equal(s.cost[LOW], 20); assert.deepEqual(s.stash, {});
}
{ // skills: starts, training, energy, effects; classic has none; old saves gain a character
  const s = G.create({ seed: 5, pick: true }); assert(!G.act(s, { t: 'travel', to: 1 })); assert(G.act(s, { t: 'answer', i: 3 })); assert.equal(s.sk.charm.lv, 3);
  for (let i = 0; i < 3; i++) assert(G.act(s, { t: 'train', at: 'courts', k: 'agi' }));
  assert.equal(s.sk.agi.lv, 2); assert.equal(s.energy, 0); assert(!G.act(s, { t: 'train', at: 'courts', k: 'agi' })); assert(!G.act(s, { t: 'train', at: 'gym', k: 'str' }));
  s.prices = { [LOW]: 100 }; s.inv = { [LOW]: 10 }; s.cost = { [LOW]: 0 }; const c = s.cash; G.act(s, { t: 'sell', g: LOW, n: 10 }); assert.equal(s.cash - c, 1050); // 104.5 rounds to 105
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
            const s = G.create({ seed }); s.cash = 1e6; s.karma = 0; s.inv = { [LOW]: 20 }; s.cost = { [LOW]: 1 }; for (const k in s.sk) s.sk[k].lv = 5;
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
  assert(G.act(s, { t: 'sbuy', i: 2, n: 5 })); assert.equal(s.cash, 2000 - 5 * p - G.fee(5 * p)); assert.equal(G.net(s), n0 - G.fee(5 * p)); assert(!G.act(s, { t: 'ssell', i: 2, n: 6 })); assert(!G.act(s, { t: 'sbuy', i: 99, n: 1 })); assert(!G.act(s, { t: 'sbuy', i: 2, n: 1e9 }));
  assert(G.act(s, { t: 'ssell', i: 2, n: 5 })); assert.equal(s.cash, 2000 - 2 * G.fee(5 * p)); assert.deepEqual(s.port, {});
  assert(!G.act(G.create({ mode: 'classic', seed: 4 }), { t: 'sbuy', i: 2, n: 1 }));
  const old = G.create({ seed: 4 }); delete old.port; delete old.portCost; delete old.told; delete old.flags; G.upgrade(old); assert.deepEqual(old.port, {});
  const grow = G.STOCKS.map(() => []); let right = 0, all = 0;
  for (let seed = 0; seed < 1500; seed++) G.STOCKS.forEach((k, i) => { const w = G.walk(seed * 77, i); assert(w.length === 71 && w.every(d => Number.isSafeInteger(d.p) && d.p >= 2)); grow[i].push(w[39].p / w[10].p); const x = G.create({ seed: seed * 77 }); if (seed < 300) { x.sk.smarts.lv = 10; all++; if (G.read(x, i) === (G.quote(x, i, 2).p >= G.stockPrice(x, i) ? 1 : -1)) right++; } });
  console.log('30-day stock growth, p10/median/p90:', G.STOCKS.map((k, i) => { const g = grow[i].sort((a, b) => a - b); return `${k.id} ${[150, 750, 1350].map(j => g[j].toFixed(1)).join('/')}`; }).join('  '));
  grow.forEach((g, i) => { const lost = g.filter(x => x < 1).length / g.length; assert(i ? lost > 0.4 && lost < 0.6 : lost < 0.05, G.STOCKS[i].id + ' ends lower ' + lost); }); assert(right / all > 0.6 && right / all < 0.7);
}
{ // buying and selling on the spot never makes money, however charming you are
  const s = G.create({ seed: 1 }); s.sk.charm.lv = 10; s.cash = 1e5; const g = Object.keys(s.prices)[0];
  for (let i = 0; i < 5; i++) { G.act(s, { t: 'buy', g, n: G.maxBuy(s, g) }); G.act(s, { t: 'sell', g, n: s.inv[g] }); } assert.equal(s.cash, 1e5);
}
{ // bags: once each, more room, slower legs, and none in classic
  const s = G.create({ seed: 2 }); assert(!G.act(s, { t: 'bag', i: 0 })); s.at = 1; s.cash = 1e6; for (let i = 0; i < 5; i++) assert(G.act(s, { t: 'bag', i }) && !G.act(s, { t: 'bag', i })); assert(!G.act(s, { t: 'bag', i: 5 })); assert.equal(G.capacity(s), 250); assert(Math.abs(G.runOdds(s) - 0.45) < 1e-9); check(s);
  const c = G.create({ mode: 'classic', seed: 2 }); c.at = 1; c.cash = 1e6; assert(!G.act(c, { t: 'bag', i: 0 })); assert.equal(G.runOdds(c), 0.5); const old = G.create({ seed: 2 }); delete old.bags; assert.deepEqual(G.upgrade(old).bags, []);
}
{ // crews: respect, one job and one gift a day, raids that really move prices, and tolls
  const s = G.create({ seed: 6 }); s.cash = 1e5; assert(G.act(s, { t: 'tribute' }) && !G.act(s, { t: 'tribute' })); assert.equal(s.rep[0], 8); assert(!G.deal(s));
  assert(G.act(s, { t: 'errand', i: 0 }) && !G.act(s, { t: 'errand', i: 0 })); s.rep[0] = 30; const d = G.deal(s); assert(d); assert(!G.act(s, { t: 'deal', n: d.n + 1 })); assert(G.act(s, { t: 'deal', n: 1 }) && !G.act(s, { t: 'deal', n: 1 }));
  let worked = 0, seen = 0, up = 0, same = 0;
  for (let i = 0; i < 600; i++) { const x = G.create({ seed: i }); x.day = 6; const before = [0, 1, 2].map(k => G.raided(x, k, 7)); if (before[1]) continue; assert(G.act(x, { t: 'snitch', i: 1 }) && !G.act(x, { t: 'snitch', i: 2 })); if (x.rep[1] < 0) seen++; if (!x.raids.length) continue; worked++; assert(G.raided(x, 1, 7) === 4 && G.raided(x, 1, 10) >= 1);
    const a = G.market({ ...x, raids: [] }, 7, 2), b = G.market(x, 7, 2); for (const g in b.p) if (G.crewGoods(1).includes(g) && !b.news.some(n => n.g === g)) { up++; assert.equal(b.p[g], Math.round(a.p[g] * 1.6)); } else { same++; assert.equal(a.p[g], b.p[g]); } }
  assert(worked > 200 && seen > 100 && up && same); assert(!G.act(G.create({ mode: 'classic', seed: 1 }), { t: 'tribute' }));
}
{ // making things: order matters, discoveries stick, supplies are used up, demand runs out
  assert.notDeepEqual(G.mixing(0, [1, 4]).t.slice().sort(), G.mixing(0, [4, 1]).t.slice().sort()); assert(G.mixing(0, [4, 1], []).unsure && !G.mixing(0, [4, 1], G.mixing(0, [4, 1]).met).unsure);
  let ok = 0, bad = 0;
  for (let i = 0; i < 200; i++) {
    const s = G.create({ seed: i }); s.cash = 1e5; s.at = 7; assert(!G.act(s, { t: 'cook', b: 0, mix: [5], how: 1 })); assert(G.act(s, { t: 'lab' })); s.parts = { 0: 1, 8: 1, 4: 3 };
    assert(!G.act(s, { t: 'cook', b: 1, mix: [5], how: 1 }) && !G.act(s, { t: 'cook', b: 0, mix: [5, 1, 1], how: 1 }) && !G.act(s, { t: 'cook', b: 0, mix: [9], how: 1 })); assert(G.act(s, { t: 'cook', b: 0, mix: [1, 5], how: 1 })); assert.deepEqual(s.parts, { 4: 2 });
    assert(!G.act(s, { t: 'collect' })); s.day += 2; assert(G.act(s, { t: 'collect' })); check(s); if (!Object.keys(s.mixes).length) { bad++; continue; } ok++;
    assert.equal(s.inv.mix0, 10); assert(s.known.includes('5:1')); assert(!G.maxBuy(s, 'mix0')); s.rep[2] = 0; const n = G.maxSell(s, 'mix0'), D = G.demand(s); if (n) { assert(G.act(s, { t: 'sell', g: 'mix0', n })); assert.equal(G.demand(s), D - n); } s.rep[2] = -30; s.at = 5; assert.equal(G.refusal(s, 'mix0'), 'crew');
  }
  assert(ok > 140 && bad > 10);
  const old = G.create({ seed: 4 }); for (const k of ['rep', 'raids', 'mixes', 'parts', 'lab', 'known', 'sales', 'fresh', 'dealt']) delete old[k]; old.port = { 2: 10 }; old.portCost = { 2: 50 }; G.upgrade(old); assert.equal(old.cash, 2500); assert.deepEqual(old.port, {}); assert.equal(old.q.length, 1); check(old);
}
{ // the App Store edition is built from this code, and nothing in it mentions what the street edition sells
  const fs = require('fs'), at = f => fs.readFileSync(require('path').join(__dirname, '..', f), 'utf8');
  for (const f of ['stories.js', 'engine.js', 'art.js', 'app.js', 'style.css']) for (const e of ['store', 'street']) { assert.equal(at(`${e}/${f}`), at('src/' + f), 'run node tools/build.js'); assert.equal(at(e + '/goods.js'), at(`editions/${e}.js`), 'run node tools/build.js'); }
  const words = /\b(drugs?|dopewars|dope|cocaine|coke|heroin|mda|acid|pcp|shrooms|opium|hash(ish)?|weed(killer)?|peyote|speed|ludes|narcotics?|addicts?|pushers?|dealers?|smok(e|ed|ing)|brownies)\b/i;
  for (const f of ['stories.js', 'engine.js', 'art.js', 'app.js', 'goods.js', 'index.html']) at('store/' + f).split('\n').forEach((l, i) => { const m = l.replace(/function hash\(|\bhash\(|, hash,/g, '').match(words); assert(!m, `store/${f}:${i + 1} says "${m && m[0]}"`); });
  const a = require('../street/goods.js'), b = require('../editions/store.js'); assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort()); assert.deepEqual(Object.values(a.modern).map(g => [g.lo, g.hi, !!g.up, !!g.down]), Object.values(b.modern).map(g => [g.lo, g.hi, !!g.up, !!g.down])); for (const k of ['mixers', 'traits', 'bases']) assert.equal(a[k].length, b[k].length);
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
      { t: 'answer', yes: rnd(2) > 0, i: rnd(4) }, { t: 'answer', i: 0 }, { t: 'talk' }, { t: 'sbuy', i: rnd(9), n }, { t: 'ssell', i: rnd(9), n }, { t: 'bag', i: rnd(6) }, { t: 'tribute' }, { t: 'errand', i: rnd(3) }, { t: 'deal', n: rnd(20) + 1 }, { t: 'snitch', i: rnd(3) }, { t: 'part', i: rnd(11), n: rnd(4) + 1 }, { t: 'part', i: rnd(11), n: 4 }, { t: 'toss', i: rnd(11) }, { t: 'lab' }, { t: 'cook', b: rnd(3), mix: [rnd(8), rnd(8)].slice(rnd(2)), how: rnd(3) }, { t: 'collect' }, { t: 'sell', g: 'mix0', n: rnd(10) + 1 }, { t: 'stash', g: 'mix0', n: rnd(5) + 1 }, { t: 'fight', how: ['run', 'shoot', 'drop', 'leave'][rnd(4)] }][rnd(43)];
    if (G.act(s, a)) k++; check(s);
  }
}
console.log('rules ok,', k, 'random moves checked');
// balance: a sensible player who remembers normal ranges, runs from cops, pays the shark early.
// style: invest follows whichever stock is climbing, crew earns respect and calls in raids, make runs a lab as hard as it can
const best = [0, 1, 2].map(b => { let top = [0]; const go = m => { if (m.length) { const x = G.mixing(b, m).x; if (x > top[0] && [3, 6].some(at => m.every(k => G.SHOP[at].includes(k + 3)))) top = [x, m]; } // mixers from one shop, to save a day
    if (m.length < G.LABS[b].slots) for (let i = 0; i < 8; i++) if (!m.includes(i)) go([...m, i]); }; go([]); return top[1]; });
const RUNS = [['classic', ''], ['modern', ''], ['modern', 'invest'], ['modern', 'crew'], ['modern', 'make'], ['modern', 'bags'], ['modern', 'train'], ['modern', 'train kind'], ['modern', 'train cruel'], ['modern', 'train invest crew make bags']], mids = {};
for (const [mode, style] of RUNS) {
  const N = 1000, nets = [], is = k => style.includes(k), train = is('train'), lean = is('kind') ? 1 : is('cruel') ? -1 : 0; let dead = 0, fights = 0, made = 0;
  for (let i = 0; i < N; i++) {
    const s = G.create({ mode, seed: 9000 + i }); s.lean = lean; const D = G.goods(s), mid = g => (D[g].lo + D[g].hi) / 2;
    while (!s.over) {
      clear(s); if (s.over) break;
      const last = s.day === s.days, lab = is('make') && s.lab, sv = G.services(s);
      if (lab && s.lab.batch && s.day >= s.lab.batch.ready) { G.act(s, { t: 'collect' }); }
      for (const g of Object.keys(s.inv)) if (s.prices[g] && (!D[g] || last || s.prices[g] > Math.max(s.cost[g] * 1.05, mid(g)))) { const n = G.maxSell(s, g); if (n && G.act(s, { t: 'sell', g, n }) && !D[g]) made += n; }
      if (s.at === 0 && s.debt && s.cash > s.debt * 1.3) G.act(s, { t: 'repay', n: s.debt });
      if (last) { for (const i in s.port) G.act(s, { t: 'ssell', i: +i, n: s.port[i] }); G.act(s, { t: 'finish' }); break; }
      if (is('invest')) for (const i in s.port) G.act(s, { t: 'ssell', i: +i, n: s.port[i] });
      if (is('crew')) { G.act(s, { t: 'errand', i: 0 }); if (s.cash > 20 * G.tribute(s)) G.act(s, { t: 'tribute' }); const d = G.deal(s); if (d) G.act(s, { t: 'deal', n: Math.min(d.n, G.free(s), Math.floor(s.cash / d.price)) }); const held = [0, 1, 2].sort((a, b) => G.crewGoods(b).reduce((x, g) => x + (s.inv[g] || 0) * mid(g), 0) - G.crewGoods(a).reduce((x, g) => x + (s.inv[g] || 0) * mid(g), 0))[0]; G.act(s, { t: 'snitch', i: held }); }
      let go = null;
      if (is('bags')) { for (let i = 0; i < 5; i++) if (s.cash > G.BAGS[i].price * 4) G.act(s, { t: 'bag', i }); if (s.at !== 1 && s.day < 25 && G.BAGS.some((b, i) => !s.bags.includes(i) && s.cash > b.price * 4)) go = 1; }
      if (lab) {
        if (sv.includes('lab') && !s.lab.batch) { const L = G.LABS[s.lab.lv]; if (L && s.cash > L.price * 5 && s.days - s.day > 9) G.act(s, { t: 'lab' }); }
        if (s.lab.lv) {
          const b = s.lab.lv - 1, late = s.days - s.day < 5, packs = G.LABS[b].packs, need = [b, ...best[b].map(m => m + 3)];
          if (sv.includes('shop') && !late) for (const i of need) if (G.SHOP[s.at].includes(i)) { const n = packs * (s.days - s.day > 12 ? 2 : 1) - (s.parts[i] || 0); for (const g of Object.keys(s.inv)) if (n > 0 && G.free(s) < n && s.prices[g]) G.act(s, { t: 'sell', g, n: Math.min(G.maxSell(s, g), n) }); G.act(s, { t: 'part', i, n: Math.min(n, G.free(s), Math.floor(s.cash / G.partPrice(s, i))) }); }
          for (const i in s.parts) if (!need.includes(+i)) G.act(s, { t: 'toss', i });
          if (sv.includes('lab') && !s.lab.batch) { if (!s.energy) s.energy = 0; G.act(s, { t: 'cook', b, mix: best[b], how: 1 }); }
          const missing = need.filter(i => (s.parts[i] || 0) < 1);
          if (s.lab.batch) { if (s.day + 1 >= s.lab.batch.ready) go = 7; } else if (late) go = null; else if (!missing.length) go = 7; else go = [2, 3, 6].find(at => at !== s.at && missing.some(i => G.SHOP[at].includes(i))) ?? null;
        } else if (s.cash > 12000 && s.day < 18) go = 7;
      }
      const bestBuy = Object.keys(s.prices).filter(g => D[g] && s.prices[g] < mid(g) * 0.9 && G.maxBuy(s, g)).sort((a, b) => (mid(b) - s.prices[b]) * G.maxBuy(s, b) - (mid(a) - s.prices[a]) * G.maxBuy(s, a))[0];
      const room = lab && s.lab.lv && !s.lab.batch && s.days - s.day > 5 ? Math.max(0, G.LABS[s.lab.lv - 1].packs * (best[s.lab.lv - 1].length + 1) - Object.values(s.parts).reduce((a, b) => a + b, 0)) : 0; if (room < 0) throw Error('room'); if (bestBuy) { const n = Math.min(G.maxBuy(s, bestBuy), Math.max(0, G.free(s) - room)); if (n) G.act(s, { t: 'buy', g: bestBuy, n }); }
      if (is('invest') && !(s.debt && s.cash > s.debt)) { const g = i => G.stockPrice(s, i) / G.quote(s, i, s.day - 3).p, i = [1, 2, 3, 4, 5, 6, 7].sort((a, b) => g(b) - g(a))[0], n = Math.floor(G.maxShares(s, i) * 0.8); if (n) G.act(s, { t: 'sbuy', i, n }); }
      let to; if (s.debt && s.cash > s.debt * 1.5 && s.at) to = 0; else if (go !== null && go !== s.at) to = go; else do to = rnd(mode === 'classic' ? 6 : 8); while (to === s.at);
      for (const at of sv) for (const k in G.TRAIN[at] || {}) while (train && s.cash > 5 * G.trainPrice(s, at, k) && G.act(s, { t: 'train', at, k }));
      if (lean > 0) { G.act(s, { t: 'donate' }); while (G.act(s, { t: 'volunteer' })); }
      if (lean < 0) while (s.hp > 40 && G.act(s, { t: 'rob' }));
      G.act(s, { t: 'travel', to }); if (s.fight) fights++;
    }
    check(s); nets.push(s.over.net); if (s.over.dead) dead++;
  }
  nets.sort((a, b) => a - b); mids[style || mode] = nets[N / 2];
  console.log(mode, (style || 'trades only').padEnd(24), 'median', nets[N / 2], 'p10', nets[N / 10], 'p90', nets[N * 0.9], 'died', (dead / N * 100).toFixed(1) + '%', 'fights/game', (fights / N).toFixed(2), is('make') ? 'homemade sold/game ' + (made / N).toFixed(0) : '');
}
for (const k of ['invest', 'crew', 'make', 'bags']) assert(mids[k] < mids.modern * 1.6, k + ' is too strong');
assert(mids.make > mids.modern * 0.85, 'making is a trap');
