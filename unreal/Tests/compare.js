// Plays random games with the original JavaScript and writes every move and the whole state after it. rules_test.cpp replays the
// moves; run.sh compares. "node compare.js moves" prints only the moves.
const p = require('path').join(__dirname, '../../street'); globalThis.window = undefined;
const Pack = require(p + '/goods.js'), G = require(p + '/engine.js'), { STORIES } = require(p + '/stories.js');
const ids = Object.keys(Pack.modern), SK = Object.keys(G.SKILLS), gi = g => g.startsWith('mix') ? 12 + +g.slice(3) : ids.indexOf(g), gs = i => i < 12 ? ids[i] : 'mix' + (i - 12), SI = Object.keys(STORIES);
const out = [], moves = process.argv[2] === 'moves', say = t => { if (t[0] === '>' || !moves) out.push(t); };
const f6 = x => (x + 1e-7).toFixed(4).replace(/^-0\.0000$/, '0.0000'), kn = k => k.split(':').reduce((a, b) => +a * 100 + +b);
const pile = (o, c, k = gi) => Object.keys(o).map(g => k(g) + ':' + o[g] + (c ? '@' + f6(c[g] || 0) : '')).join(',');
function dump(s) {
  const e = s.q.map(e => e.k === 'story' ? ['talk', SI.indexOf(e.id), Object.keys(STORIES[e.id].nodes).indexOf(e.node), e.n, e.said, e.sum.join('/')] : [e.k, e.title, e.text || '', e.yes || '', e.no || '', e.tone || '', e.art || '']).map(x => x.join('|')).join(' ## ');
  const F = s.fight, L = s.last || {}, B = s.lab && s.lab.batch, st = [];
  st.push([s.day, s.at, s.cash, s.bank, s.debt, s.coat, s.crew, s.hp, f6(s.heat), s.r, s.cop, +s.warned, +s.borrowed].join(' '));
  st.push('inv ' + pile(s.inv, s.cost) + ' stash ' + pile(s.stash, s.stashCost) + ' guns ' + pile(s.guns, 0, Number) + ' price ' + Object.keys(s.prices).filter(g => s.prices[g]).map(g => [gi(g), s.prices[g]]).sort((a, b) => a[0] - b[0]).map(x => x.join(':')).join());
  st.push('q ' + e); st.push('news ' + s.news.map(n => gi(n.g) + ' ' + n.dir + ' ' + n.text).join('/') + ' tips ' + s.tips.map(t => G.tipText(s, t)).join('/'));
  if (F) st.push(['fight', F.lvl, F.deputies, F.start, f6(F.hp), F.log.join('/'), F.done || ''].join(' '));
  if (s.over) st.push(['over', s.over.how, +s.over.dead, s.over.net, G.rank(s.over.net), G.score(s.over.net)].join(' '));
  st.push(['worth', G.worth ? G.worth(s) : s.hist[s.hist.length - 1], G.net(s), G.capacity(s), G.used(s), s.stats.profit, s.stats.best, s.stats.bestText, s.stats.trades, s.stats.wins, s.stats.stocks || 0].join(' '));
  if (s.sk) {
    st.push(SK.map(k => s.sk[k].lv + '.' + s.sk[k].xp).join(' ') + [' ', s.home, s.energy, s.karma, s.bags.join('+'), s.rep.join('/'), s.known.map(kn).join('/'), s.told.map(t => SI.indexOf(t)).join('/')].join(' '));
    st.push('port ' + pile(s.port, s.portCost, Number) + ' parts ' + pile(s.parts, 0, Number) + ' lab ' + s.lab.lv + (B ? ' ' + [B.b, B.mix.join('+'), B.n, B.q, B.cost, B.ready, +B.bad].join(' ') : '') + ' mixes ' + Object.values(s.mixes).map(m => [m.name, m.key, m.t.join('+'), f6(m.q), m.lo, m.hi].join(' ')).join('/'));
    st.push('last ' + (L.note || ''));
    const d = G.deal(s); st.push('ask ' + [d ? gi(d.g) + ':' + d.price + ':' + d.n : '-', G.demand(s), G.lovedAt(s, s.at), [0, 1, 2].map(i => G.raided(s, i)).join(''), G.STOCKS.map((k, i) => G.stockPrice(s, i) + (G.read(s, i) > 0 ? '+' : G.read(s, i) < 0 ? '-' : '')).join(','), G.stockNews(s).map(n => n.text).join('/'), G.crewPrice(s), G.tipPrice(s), G.doctorPrice(s), G.tribute(s), f6(G.runOdds(s))].join(' '));
  }
  return st.join('\n');
}
let z = 77; const rnd = () => { z = (z * 1103515245 + 12345) & 0x7fffffff; return z / 0x80000000; }, pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
// a move is: name G I N yes at how B mix
function act(s, a) {
  say('> ' + [a.t, a.G || 0, a.I || 0, a.n || 0, +!!a.yes, a.at || '-', a.how || 0, a.b || 0, (a.mix || []).join('+') || '-'].join(' '));
  const j = { t: a.t, n: a.n, yes: a.yes, at: a.at, b: a.b, mix: a.mix }; if (['buy', 'sell', 'dump', 'stash', 'unstash'].includes(a.t)) j.g = gs(a.G || 0);
  j.i = a.I || 0; if (a.t === 'travel') j.to = j.i; if (a.t === 'train') j.k = SK[j.i]; if (a.t === 'bet') j.on = ['red', 'black', 'green'][j.i]; if (a.t === 'fight') j.how = ['run', 'shoot', 'drop', 'leave'][a.how || 0]; if (a.t === 'cook') j.how = a.how || 0;
  let ok = false; try { ok = G.act(s, j); } catch (e) { throw Error(JSON.stringify(j) + ' ' + e.stack); } say((ok ? 'yes' : 'no') + '\n' + dump(s)); return ok;
}
const seen = {};
for (let game = 0; game < 260; game++) {
  const classic = game % 5 === 4, days = game % 7 === 3 && !classic ? 60 : 30, seed = Math.floor(rnd() * 4294967296), s = G.create({ mode: classic ? 'classic' : 'modern', days, seed, pick: true, known: game % 3 ? ['1:0', '4:2'] : [] });
  if (game % 6 === 1) { s.cash = 400000; } if (game % 6 === 2 && s.sk) { s.karma = -70; s.rep = [-70, -30, 65]; } if (game % 6 === 5 && s.sk) { s.karma = 80; s.rep = [70, 30, -80]; s.cash = 60000; }
  if (game % 6 === 3 && s.sk) { s.lab.lv = 3; s.coat = 500; s.cash = 200000; for (let i = 0; i < 11; i++) s.parts[i] = 20; }
  say(`> new ${seed} ${+classic} ${days} ${game % 3 ? '100+402' : '-'} ${game % 6}`); say(dump(s));
  let calm = 0;
  for (let k = 0; k < 900 && !s.over; k++) {
    if (s.fight) { const how = s.fight.done ? 3 : pick([0, 0, 1, 1, 1, 2]); act(s, { t: 'fight', how }); continue; }
    if (s.q.length) { act(s, { t: 'answer', I: int(0, 3), yes: rnd() < .5 && s.q[0].id !== 'risk' || rnd() < .02 }); continue; }
    const sv = G.services(s), have = Object.keys(s.inv), r = rnd(); let a; calm++;
    if (calm > int(6, 18)) { calm = 0; a = s.day >= s.days ? { t: 'finish' } : { t: 'travel', I: rnd() < .12 ? s.at : s.lab && s.lab.lv && rnd() < .5 ? 7 : int(0, classic ? 5 : 7) }; }
    else if (r < .14 && have.length) { const g = pick(have), m = G.maxSell(s, g); a = { t: s.prices[g] ? 'sell' : pick(['dump', 'sell']), G: gi(g), n: rnd() < .7 ? m : int(0, m + 1) }; }
    else if (r < .34) { const g = pick(Object.keys(s.prices)), m = G.maxBuy(s, g); a = { t: 'buy', G: gi(g), n: rnd() < .4 ? m : int(0, Math.min(m + 1, 40)) }; }
    else {
      const o = ['deposit', 'withdraw', 'repay', 'borrow', 'stash', 'unstash', 'gun', 'sellgun', 'hire', 'tip', 'doctor', 'sbuy', 'sbuy', 'ssell', 'bag', 'home', 'donate', 'train', 'train', 'train', 'talk', 'talk', 'work', 'volunteer', 'rob', 'wrestle', 'bet', 'tribute', 'errand', 'deal', 'snitch', 'part', 'part', 'part', 'toss', 'lab', 'cook', 'cook', 'cook', 'collect', 'collect'];
      const t = game % 6 === 3 && !classic && s.at === 7 && rnd() < .3 ? pick(['cook', 'collect']) : pick(o); a = { t };
      if (t === 'deposit') a.n = int(0, s.cash); if (t === 'withdraw') a.n = int(0, s.bank + 1); if (t === 'repay') a.n = int(0, Math.min(s.cash, s.debt) + 1); if (t === 'borrow') a.n = int(0, 5001);
      if (t === 'stash') { if (!have.length) continue; const g = pick(have); a.G = gi(g); a.n = int(0, s.inv[g] + 1); } if (t === 'unstash') { const h = Object.keys(s.stash); if (!h.length) continue; const g = pick(h); a.G = gi(g); a.n = int(0, s.stash[g] + 1); }
      if (t === 'gun' || t === 'sellgun') a.I = int(0, 3); if (t === 'sbuy' && s.sk) { a.I = int(0, 7); a.n = int(0, Math.min(200, G.maxShares(s, a.I) + 1)); } if (t === 'ssell' && s.sk) { const h = Object.keys(s.port); if (!h.length) continue; a.I = +pick(h); a.n = int(0, s.port[a.I] + 1); }
      if (t === 'bag') a.I = int(0, 4); if (t === 'home') a.I = int(0, 3); if (t === 'train') { const w = sv.filter(x => G.TRAIN[x]); if (!w.length) continue; a.at = pick(w); a.I = int(0, 4); } if (t === 'work') a.at = pick(['office', 'burgers']);
      if (t === 'bet') { a.I = int(0, 2); a.n = int(0, Math.min(s.cash, 60000)); } if (t === 'errand' || t === 'snitch') a.I = int(0, 2); if (t === 'deal') a.n = int(0, 20);
      if (t === 'part') { a.I = pick(G.SHOP[s.at] || [0]); a.n = int(1, 5); } if (t === 'toss') { if (rnd() < .9) continue; a.I = int(0, 10); }
      if (t === 'cook') { a.b = int(0, Math.max(0, s.lab ? s.lab.lv - 1 : 0)); const h = Object.keys(s.parts || {}).filter(x => x > 2); a.mix = Array.from({ length: int(1, 4) }, () => h.length ? +pick(h) - 3 : int(0, 7)); a.how = int(0, 2); }
    }
    if (act(s, a)) seen[a.t] = (seen[a.t] || 0) + 1;
  }
}
if (process.argv[2] === 'seen') console.log(seen); else process.stdout.write(out.join('\n') + '\n');
