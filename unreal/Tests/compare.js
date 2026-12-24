// The same markets and the same scripted run, from the original game.
const p = require('path').join(__dirname, '../../street'); globalThis.window = undefined;
const Pack = require(p + '/goods.js'), G = require(p + '/engine.js'), ids = Object.keys(Pack.modern);
for (const seed of [1, 11, 4000000000, 123456789]) for (let d = 1; d <= 30; d++) for (let a = 0; a < 8; a++) {
  const m = G.market({ mode: 'modern', seed, raids: [] , rep: [0, 0, 0] }, d, a); console.log([seed, d, a, ...ids.map(g => m.p[g] || 0)].join(' ') + m.news.map(n => ' | ' + n.text).join(''));
}
const s = G.create({ seed: 11 }); s.at = 3; s.prices = G.market(s, 1, 3).p; s.fresh = {};
for (;;) {
  for (const g of ids) if (s.inv[g] && s.prices[g]) G.act(s, { t: 'sell', g, n: s.inv[g] });
  let b = 9, best = null; for (const g of ids) if (G.maxBuy(s, g)) { const x = (s.prices[g] - Pack.modern[g].lo) / (Pack.modern[g].hi - Pack.modern[g].lo); if (x < b) { b = x; best = g; } }
  if (best) G.act(s, { t: 'buy', g: best, n: G.maxBuy(s, best) });
  console.log('run', s.day, s.at, s.cash, s.debt, G.used(s), s.heat.toFixed(6));
  if (s.day >= s.days) break;
  const q = JSON.parse(JSON.stringify(s)); const to = (s.at + 1 + s.day % 7) % 8; G.act(s, { t: 'travel', to });
  // random street events are not in the Unreal version yet, so undo what they did
  s.cash = q.cash; s.coat = q.coat; s.inv = q.inv; s.cost = q.cost; s.guns = q.guns; s.parts = q.parts; s.hp = 100; s.crew = 0; s.heat = Math.max(0, q.heat - 6); s.debt = Math.floor(q.debt * 1.1 + 1e-6); s.q = []; s.fight = null; s.over = null; s.prices = G.market(s, s.day, s.at).p;
}
