/* Businesses you run in your own shops, and fronts: a gang washes its money through one, you keep a cut, the police get curious. No drawing here. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', G = node ? require('../../street/engine.js') : root.Game, E = node ? require('./property.js') : root.Estate, EXT = G.EXT;
  /* t: sizes of shop it fits, take: how well it sells, wash: how much dirty money it can explain */
  const KINDS = {
    laundry: { name: 'Laundromat', low: 'laundromat', t: [1], take: .9, wash: 1.5, c: '#3f7fb0', who: 'the attendant', need: 'soap and quarters', text: 'Quiet and steady. Nobody counts quarters, so it hides a lot of money.' },
    tacos: { name: 'Tacos', low: 'taco shop', t: [1, 2], take: 1.15, wash: .8, c: '#e8783c', who: 'your cook', need: 'food', text: 'Always busy. Good honest money.' },
    records: { name: 'Records', low: 'record shop', t: [1, 2], take: 1.05, wash: 1, c: '#7a5bb0', who: 'the clerk', need: 'records', text: 'Collectors pay silly prices. A bit of everything.' },
    carwash: { name: 'Car wash', low: 'car wash', t: [2], take: .95, wash: 1.6, c: '#3fa3a0', who: 'your washer', need: 'soap and wax', text: 'All cash, no receipts. A classic for a reason.' },
    arcade: { name: 'Arcade', low: 'arcade', t: [1, 2], take: 1.1, wash: 1.1, c: '#d9468a', who: 'the attendant', need: 'prizes', text: 'Coins all day long.' },
    club: { name: 'Nightclub', low: 'nightclub', t: [2, 3], take: 1.3, wash: 1.2, c: '#8a3ac8', who: 'your bartender', need: 'drinks', text: 'Earns the most, and the police already watch the door.', hot: 1 },
    hotel: { name: 'Hotel', low: 'hotel', t: [3], take: 1.1, wash: 1.7, c: '#c8a03c', who: 'the desk clerk', need: 'linen and breakfast', text: 'Rooms full of guests who may or may not exist.' },
    studio: { name: 'Studio', low: 'movie studio', t: [3], take: 1.25, wash: 1.4, c: '#c8453c', who: 'your director', need: 'film and catering', text: 'Nobody knows what a movie really costs.' }
  };
  const SALES = 2.6, COST = .6, WAGE = .15, SETUP = .22, MOST = 5; // against the rent of the place; supplies last five days
  const LEVELS = [null, { name: 'Careful', wash: 1, sus: 1, fine: 3 }, { name: 'Steady', wash: 2.5, sus: 5, fine: 10 }, { name: 'Greedy', wash: 5, sus: 12, fine: 24 }];
  const biz = (s, id) => { const o = E.mine(s, id); return o && o.biz || null; }, all = s => E.owned(s).filter(id => s.own[id].biz), ten = n => Math.round(n / 10) * 10;
  const fits = id => E.BY[id].k === 'shop' ? Object.keys(KINDS).filter(k => KINDS[k].t.includes(E.BY[id].t)) : [];
  const setup = (s, id) => ten(E.BY[id].price * SETUP), rent = E.rent;
  const crew = id => G.crewAt(E.BY[id].at), share = r => r >= 60 ? .3 : r >= 25 ? .25 : .2;
  const sales = (s, id, k = biz(s, id).k) => ten(rent(s, id) * SALES * KINDS[k].take), supply = (s, id, k = biz(s, id).k) => ten(rent(s, id) * COST * KINDS[k].take);
  /** What a normal day leaves you, before any dirty money */
  const profit = (s, id, k, boss) => { const b = biz(s, id), q = k || b.k; return sales(s, id, q) - supply(s, id, q) - ((b ? b.boss : boss) ? ten(sales(s, id, q) * WAGE) : 0); };
  const bag = (s, id, lv = biz(s, id).lv) => ten(sales(s, id) * KINDS[biz(s, id).k].wash * LEVELS[lv].wash), cut = (s, id, lv) => ten(bag(s, id, lv) * share(G.rep(s, crew(id))));
  const open = (s, id) => { const b = biz(s, id); return !!b && !b.shut && (b.boss || b.stock > 0); };
  const daily = s => E.income(s) + all(s).reduce((a, id) => a + (open(s, id) ? profit(s, id) + (biz(s, id).front ? cut(s, id) : 0) : 0), 0);
  const smarts = s => s.sk ? s.sk.smarts.lv : 0, skimOdds = s => .25 - .015 * smarts(s);
  const raidOdds = (s, id) => { const b = biz(s, id); return !b.front || b.sus <= 30 ? 0 : Math.min(.5, (b.sus - 30) / 300 * (G.raided(s, crew(id)) ? 2 : 1)); };
  const dice = (s, id, n) => G.hash(s.seed, s.day, E.LIST.indexOf(E.BY[id]) + 1, n) / 4294967296;
  const respect = (s, c, n) => { s.rep[c] = Math.max(-100, Math.min(100, s.rep[c] + n)); }, heat = (s, n) => { s.heat = Math.max(0, Math.min(100, s.heat + n)); };
  const pay = (s, n) => { const c = Math.min(s.cash, n), d = Math.min(s.bank, n - c); s.cash -= c; s.bank -= d; }, usd = n => '$' + Math.round(n).toLocaleString('en-US');

  const DO = {
    bopen(s, a, o, p) { const c = setup(s, p.id); if (o.biz || p.at !== s.at || !fits(p.id).includes(a.k) || E.funds(s) < c) return false; pay(s, c); o.let = false; o.biz = { k: a.k, stock: 2, boss: false, front: false, lv: 0, sus: 0, shut: 0, last: 0, cut: 0, bag: 0, day: s.day, cost: c, washed: 0, skim: 0 }; return true; },
    bclose(s, a, o) { if (!o.biz) return false; if (o.biz.front) DO.bquit(s, a, o, E.BY[a.id]); s.cash += Math.floor(o.biz.cost / 2); delete o.biz; return true; },
    bstock(s, a, o, p) { const b = o.biz, n = b && Math.min(MOST - b.stock, Math.floor(E.funds(s) / supply(s, p.id))); if (!b || p.at !== s.at || n < 1) return false; pay(s, n * supply(s, p.id)); b.stock += n; return true; },
    bboss(s, a, o) { if (!o.biz) return false; o.biz.boss = !o.biz.boss; return true; },
    bfront(s, a, o, p) { const b = o.biz, c = crew(p.id); if (!b || b.front || !s.rep || G.rep(s, c) <= -25) return false; b.front = true; b.lv = 1; respect(s, c, 5); return true; },
    blevel(s, a, o) { const b = o.biz; if (!b || !b.front || !LEVELS[a.i] || b.lv === a.i) return false; b.lv = a.i; return true; },
    bquit(s, a, o, p) { const b = o.biz; if (!b || !b.front) return false; b.front = false; b.lv = 0; b.bag = b.cut = 0; respect(s, crew(p.id), -12); return true; },
    bskim(s, a, o, p) { // once a day, from the last bag that came through
      const b = o.biz; if (!b || !b.front || !b.bag || b.skim === s.day) return false; const n = ten(b.bag * .3), c = crew(p.id); b.skim = s.day;
      if (dice(s, p.id, 77) < skimOdds(s)) { respect(s, c, -25); s.last = { win: false, n }; if (G.rep(s, c) <= -25) { b.front = false; b.lv = 0; b.bag = b.cut = 0; s.last.off = true; } } else { s.cash += n; s.last = { win: true, n }; } return true;
    }
  };
  const act0 = EXT.act, night0 = EXT.night;
  EXT.act = (s, a) => {
    const f = Object.prototype.hasOwnProperty.call(DO, a.t) && DO[a.t], o = s.roam && E.BY[a.id] ? E.mine(s, a.id) : null; if (f) return !!o && f(s, a, o, E.BY[a.id]);
    if (o && o.biz && a.t === 'plet') return false; if (o && o.biz && a.t === 'psell') { if (E.full(s, a.id)) return false; DO.bclose(s, a, o); } return act0(s, a);
  };
  EXT.night = s => {
    night0(s); let made = 0, calm = 0; s.shops = [];
    for (const id of all(s)) {
      const b = biz(s, id), K = KINDS[b.k], c = crew(id), C = G.CREWS[c], p = E.BY[id], tell = (t, tone) => s.shops.push([t, tone]); b.last = b.cut = b.bag = 0;
      if (b.shut) { b.shut--; b.sus = Math.max(0, b.sus - 10); if (!b.shut) tell(`Your ${K.low} in ${G.PLACES[p.at].name} is open again.`, 'up'); continue; }
      if (!b.front && G.rep(s, c) <= -25 && dice(s, id, 3) < .08) { const n = rent(s, id) * 2; pay(s, n); b.shut = 2; s.q.push({ k: 'msg', title: 'Smashed windows', text: `The ${C.name} left a message at your ${K.low} in ${G.PLACES[p.at].name}: bricks. Repairs cost ${usd(n)} and it stays closed for 2 days.`, tone: 'bad', art: 'mug' }); continue; }
      if (b.front && G.rep(s, c) <= -25) { b.front = false; b.lv = 0; tell(`The ${C.name} pulled their money out of your ${K.low}.`, 'dn'); }
      if (!b.boss && !b.stock) { b.sus = Math.max(0, b.sus - 8); tell(`Your ${K.low} in ${G.PLACES[p.at].name} ran out of ${K.need}.`, 'dn'); continue; }
      const day = .75 + dice(s, id, 1) * .5, sold = ten(sales(s, id) * day); // the supplies were paid for already, unless a manager buys them
      b.last = sold - (b.boss ? supply(s, id) + ten(sold * WAGE) : 0); if (!b.boss && !--b.stock) tell(`Your ${K.low} in ${G.PLACES[p.at].name} has no ${K.need} left for today.`, 'dn');
      if (!b.front) { b.sus = Math.max(0, b.sus - 8); if (!K.hot) calm++; }
      else {
        const L = LEVELS[b.lv]; b.bag = bag(s, id); b.cut = cut(s, id); b.washed += b.bag; b.sus = b.lv === 1 && b.sus > 20 ? Math.max(20, b.sus - 6) : Math.min(100, b.sus + Math.max(1, Math.round((L.sus + (K.hot ? 1 : 0) + (s.heat > 60 ? 2 : 0)) * (1 - .04 * smarts(s)) * (G.raided(s, c) ? 2 : 1))));
        if (b.lv > 1 || s.day % 2) respect(s, c, b.lv > 2 ? 2 : 1);
        if (dice(s, id, 2) < raidOdds(s, id)) {
          const n = rent(s, id) * L.fine; pay(s, n); b.last = b.cut = b.bag = 0; b.shut = 3; b.stock = 0; b.sus = 15; heat(s, 20); respect(s, c, -5);
          s.q.push({ k: 'msg', title: 'Police raid', text: `The police went through the books at your ${K.low} in ${G.PLACES[p.at].name} and did not like the arithmetic. The fine is ${usd(n)}, they took your supplies, and it stays closed for 3 days. Your heat goes up.`, tone: 'bad', art: 'raid' }); continue;
        }
        if (b.sus > 60) tell(`Police are asking about your ${K.low} in ${G.PLACES[p.at].name}. Slow down the gang's money.`, 'dn');
      }
      made += b.last + b.cut;
    }
    if (calm) heat(s, -Math.min(6, calm * 2)); // a real job on paper
    s.bank += made; s.made = made; if (made) s.stats.biz = (s.stats.biz || 0) + made;
  };
  root.Biz = { KINDS, LEVELS, MOST, biz, all, fits, setup, crew, share, sales, supply, profit, bag, cut, open, daily, skimOdds, raidOdds };
  if (node) module.exports = root.Biz;
})(typeof window !== 'undefined' ? window : globalThis);
