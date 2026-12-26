/* Crosstown rules engine. No DOM. State is plain JSON; Game.act(state, action) mutates it.
   Classic numbers follow the TI-82/83 port of the 1984 game; Modern numbers and its sources are listed in the README. */
(function (root) {
  'use strict';
  const node_ = typeof module !== 'undefined', { STORIES } = node_ ? require('./stories.js') : root.Stories;
  const Pack = node_ ? require('./goods.js') : root.Pack;

  const PLACES = [
    { id: 'boyle', name: 'Boyle Heights', b: 'B', color: '#d62828', cops: 10, min: 7, max: 12, sv: ['shark', 'bank', 'stash', 'courts'] },
    { id: 'hollywood', name: 'Hollywood', b: 'H', color: '#a8327e', cops: 5, min: 8, max: 12, sv: ['pub', 'bags'] },
    { id: 'griffith', name: 'Griffith Park', b: 'G', color: '#2f8f4e', cops: 15, min: 6, max: 12, sv: ['track', 'kitchen', 'shop'] },
    { id: 'downtown', name: 'Downtown', b: 'D', color: '#1f5fbf', cops: 90, min: 4, max: 10, sv: ['office', 'doctor', 'shop'] },
    { id: 'monica', name: 'Santa Monica', b: 'S', color: '#e8590c', cops: 20, min: 6, max: 12, sv: ['casino', 'burgers'] },
    { id: 'venice', name: 'Venice', b: 'V', color: '#8a3ab9', cops: 70, min: 4, max: 11, sv: ['gym', 'guns'] },
    { id: 'westwood', name: 'Westwood', b: 'W', color: '#0f8b8d', cops: 50, min: 6, max: 12, sv: ['college', 'doctor', 'shop'] },
    { id: 'longbeach', name: 'Long Beach', b: 'L', color: '#5c677d', cops: 20, min: 6, max: 12, sv: ['homes', 'alley', 'lab'] }
  ];

  const MODERN = Pack.modern, CLASSIC = Pack.classic;
  const low = n => n === n.toUpperCase() ? n : n.toLowerCase();
  const GUNS = [
    { name: 'Ruger', price: 2900, dmg: 4 },
    { name: 'Beretta', price: 3000, dmg: 5 },
    { name: 'Saturday Night Special', price: 3100, dmg: 7 },
    { name: '.38 Special', price: 3500, dmg: 9 }
  ];
  const GUN_SPACE = 4;
  /* Free roam (s.roam) has no last day: dying costs you a hospital bill, the bank pays less, and the shark stops counting.
     EXT lets another file add rules to it without the timed games noticing: home(s), net(s), night(s) and act(s, a). */
  const EXT = {}, FOREVER = 1e9, ROAM = { rate: 0.01, most: 10000, debt: 250000, bill: 0.25, billMost: 250000, hist: 90 };

  /* ---------- character (Modern and Long haul only) ---------- */
  const SKILLS = {
    str: { name: 'Strength', does: l => `${l * 3} more pockets, harder punches${l ? `, ${l * 8}% chance to beat a mugger` : ''}` },
    tough: { name: 'Toughness', does: l => `${100 + l * 10} full health` },
    agi: { name: 'Agility', does: l => `${60 + l * 3}% chance to outrun police with no bags, harder to hit` },
    smarts: { name: 'Smarts', does: l => `Debt grows ${(10 - l * 0.4).toFixed(1).replace('.0', '')}% a day, better office jobs` },
    charm: { name: 'Charm', does: l => `Sell for ${(l * 1.5).toFixed(1).replace('.0', '')}% more, runners cost ${l * 4}% less` }
  };
  const MAX_SKILL = 10;
  // where each skill is trained, and the price per session at level 0
  const TRAIN = { gym: { str: 150, tough: 150 }, courts: { agi: 0 }, track: { tough: 0 }, college: { smarts: 300 }, pub: { charm: 200 } };
  const START = [
    { name: 'Boxer', text: 'Strength 2, Toughness 1', sk: { str: 2, tough: 1 } },
    { name: 'Bike courier', text: 'Agility 3', sk: { agi: 3 } },
    { name: 'College dropout', text: 'Smarts 3', sk: { smarts: 3 } },
    { name: 'Smooth talker', text: 'Charm 3', sk: { charm: 3 } }
  ];
  const JOBS = [
    { name: 'Mailroom', need: 0, pay: 400 }, { name: 'Clerk', need: 2, pay: 1200 }, { name: 'Analyst', need: 4, pay: 4000 },
    { name: 'Broker', need: 6, pay: 12000 }, { name: 'Partner', need: 9, pay: 40000 }
  ];
  const HOMES = [
    { name: 'Rented room', price: 0, energy: 3, heal: 0 }, { name: 'Studio', price: 25000, energy: 4, heal: 5 },
    { name: 'Loft', price: 150000, energy: 5, heal: 10 }, { name: 'Penthouse', price: 1000000, energy: 6, heal: 20 }
  ];
  // More pockets. Each can be bought once; the big ones slow you down when the police give chase.
  const BAGS = [
    { name: 'Hidden lining', n: 10, price: 2000, slow: 0, text: 'Sewn in by a man who asks nothing.' },
    { name: 'Cargo pants', n: 15, price: 9000, slow: 0, text: 'Eleven pockets. You will lose your keys.' },
    { name: 'Backpack', n: 25, price: 35000, slow: 0.03, text: 'You look like a student. Sort of.' },
    { name: 'Rolling suitcase', n: 40, price: 140000, slow: 0.07, text: 'One wheel squeaks. It is always that wheel.' },
    { name: 'Cargo bike', n: 60, price: 450000, slow: 0.05, text: 'It fits on the Metro. People have opinions.' }
  ];
  const bagRoom = s => (s.bags || []).reduce((a, i) => a + BAGS[i].n, 0);
  const slowed = s => (s.bags || []).reduce((a, i) => a + BAGS[i].slow, 0);
  const runOdds = s => s.mode === 'classic' ? 0.5 : 0.6 + lv(s, 'agi') * 0.03 - slowed(s);
  const BET = 50000;
  const lv = (s, k) => s.sk ? s.sk[k].lv : 0;
  const need = l => Math.floor(l / 2) + 1; // sessions to reach the next level
  const maxHp = s => 100 + lv(s, 'tough') * 10;
  const homeOf = s => { const h = HOMES[s.home || 0], x = EXT.home && EXT.home(s); return x ? { energy: Math.max(h.energy, x.energy), heal: Math.max(h.heal, x.heal) } : h; };
  const maxEnergy = s => homeOf(s).energy;
  const debtRate = s => 0.1 - lv(s, 'smarts') * 0.004;
  const sellPrice = (s, g) => Math.round((s.prices[g] || 0) * (1 + (s.fresh && s.fresh[g] ? 0 : lv(s, 'charm') * 0.015)));
  const trainPrice = (s, at, k) => TRAIN[at][k] * (lv(s, k) + 1);
  const job = s => JOBS.filter(j => lv(s, 'smarts') >= j.need).pop();
  const wrestleStake = s => Math.max(200, Math.min(BET, Math.round(Math.max(0, net(s)) * 0.02 / 100) * 100));
  const wrestleOdds = s => 0.3 + lv(s, 'str') * 0.06;
  /* Karma runs from -100 to 100. Kindness brings luck and quiet police; cruelty brings fear, bigger scores and more police. */
  const KARMA = [[60, 'Saint'], [20, 'Good egg'], [-19, 'Neutral'], [-59, 'Shady'], [-100, 'Menace']];
  const kar = s => s.karma || 0;
  const karmaName = s => KARMA.find(k => kar(s) >= k[0])[1];
  const karma = (s, n) => { if (s.sk) s.karma = Math.max(-100, Math.min(100, kar(s) + n)); };
  const scaled = (s, pct, min) => Math.max(min, Math.min(BET, Math.round(Math.max(0, net(s)) * pct / 100) * 100));
  const donation = s => scaled(s, 0.02, 500);
  const robOdds = s => 0.4 + lv(s, 'str') * 0.05;
  const gunPrice = (s, i) => Math.round(GUNS[i].price * (kar(s) <= -20 ? 0.7 : 1));
  // Gives a character to new Modern games and to ones saved before skills existed.
  function upgrade(s) {
    if (s.mode === 'modern' && !s.sk) {
      s.sk = {}; for (const k in SKILLS) s.sk[k] = { lv: 0, xp: 0 };
      s.home = 0; s.energy = maxEnergy(s);
    }
    if (s.sk && s.karma === undefined) s.karma = 0;
    if (s.sk && !s.port) { s.port = {}; s.portCost = {}; }
    if (s.sk && !s.bags) s.bags = [];
    if (s.sk && !s.rep) {
      Object.assign(s, { rep: [0, 0, 0], raids: [], dealt: {}, parts: {}, mixes: {}, known: [], sales: {}, fresh: {}, lab: { lv: 0, batch: null } });
      const back = Math.round(Object.keys(s.port).reduce((a, i) => a + s.port[i] * s.portCost[i], 0));
      if (back) { s.cash += back; s.port = {}; s.portCost = {}; s.q.push({ k: 'msg', title: 'The exchange reopened', text: `Every company was relisted. Your old shares were bought back for the $${back.toLocaleString('en-US')} you paid.`, tone: 'good', art: 'wallet' }); }
    }
    if (s.sk && !s.told) { s.told = []; s.flags = {}; }
    return s;
  }
  const COPS = [
    { name: 'Officer Hardass', dep: 'deputy', deps: 'deputies', armor: 4, darmor: 3, atk: 30, def: 30, min: 2, max: 7, dmg: 5 },
    { name: 'Officer Bob', dep: 'deputy', deps: 'deputies', armor: 15, darmor: 4, atk: 30, def: 20, min: 4, max: 9, dmg: 5 },
    { name: 'Agent Smith', dep: 'agent', deps: 'agents', armor: 50, darmor: 6, atk: 20, def: 20, min: 6, max: 12, dmg: 9 }
  ];
  const CHATTER = [
    'The lady next to you says, "Nobody takes the Metro. That is why I like it."',
    'Somebody is playing "Take Five" on a bucket. He is on six.',
    'The lady next to you says, "You look like my nephew. He is also no good."',
    'A seagull rides two stops and gets off like it had a meeting.',
    'A man hands you his screenplay. It is about a man handing out his screenplay.',
    'Everybody on the train is looking at the traffic below, and smiling.',
    'The lady next to you says, "Nice coat. Roomy."',
    'The announcement says something. Nobody will ever know what.',
    'A man sells you a battery. You did not need a battery.',
    'The lady next to you says, "I would never carry that much in one trip."'
  ];
  const RANKS = [
    [1e9, 'Owns the skyline'], [2.5e8, 'Legend'], [5e7, 'Mogul'], [10000000, 'King of Los Angeles'], [3000000, Pack.kingpin], [1000000, 'Millionaire'], [400000, 'Heavy hitter'],
    [100000, 'Connected'], [25000, 'Hustler'], [1, 'Small time'], [-Infinity, 'Broke']
  ];

  /* ---------- stocks (Modern and Long haul). One price a day, the same all over the city ----------
     Each company runs through hidden good, bad and flat spells of 3 to 8 days. Only the index leans upward. */
  const STOCKS = [
    { id: 'LA50', name: 'City Index', p: 200, drift: 0.012, trend: 0.006, vol: 0.012, risk: 'Steady' },
    { id: 'PALM', name: 'Palmview Realty', p: 240, vol: 0.035, risk: 'Calm', up: 'sells a whole hillside', down: 'finds out the hillside moves' },
    { id: 'TACO', name: 'Taco Meridian', p: 120, vol: 0.05, risk: 'Medium', up: 'opens its two hundredth truck', down: 'recalls the green sauce' },
    { id: 'MEDS', name: 'Cedar Labs', p: 160, vol: 0.065, risk: 'Medium', up: 'gets its pill approved', down: 'learns what the pill does' },
    { id: 'SURF', name: 'Swellco Surf', p: 110, vol: 0.075, risk: 'Medium', up: 'signs the world champion', down: 'loses a warehouse to the tide' },
    { id: 'STAR', name: 'Starlot Pictures', p: 150, vol: 0.095, risk: 'Risky', up: 'has the number one movie', down: 'releases the sequel' },
    { id: 'VOLT', name: 'Voltera Motors', p: 210, vol: 0.115, risk: 'Risky', up: 'shows a car that parks itself', down: 'cannot find a car that parked itself' },
    { id: 'HYPE', name: 'Hypehouse Media', p: 180, vol: 0.15, risk: 'Wild', up: 'goes viral on purpose', down: 'goes viral by accident' }
  ];
  const walks = new Map();
  // The whole price history from the seed alone: index 0 is ten days before the game starts.
  function walk(seed, i) {
    const key = seed + ':' + i; if (walks.has(key)) return walks.get(key);
    if (walks.size > 400) walks.clear();
    const K = STOCKS[i], f = stream(hash(seed, i, 911)), out = [];
    let p = K.p, dir = 0, left = 0;
    for (let day = -9; day <= 61; day++) {
      const turn = f(), len = f(), g = (f() + f() + f() - 1.5) * 2, e = f(), size = f(), city = stream(hash(seed, day, 902)), c = city(), cs = city();
      if (left-- <= 0) { dir = turn < 0.4 ? 1 : turn < 0.8 ? -1 : 0; left = 2 + Math.floor(len * 6); }
      let r = (K.drift || 0) + dir * (K.trend || K.vol * 0.35) + K.vol * g, news = 0;
      if (i && day > 1 && e < 0.07) { news = e < 0.035 ? 1 : -1; r = news * (0.08 + K.vol * (1 + size)); }
      if (day > 1 && c < 0.04) { const d = c < 0.02 ? 1 : -1; r = d * (0.04 + 0.08 * cs) * (0.5 + 8 * K.vol); news = d * 2; }
      p *= Math.exp(r); out.push({ p: Math.max(2, Math.round(p)), news });
    }
    walks.set(key, out); return out;
  }
  const fee = v => Math.ceil(v * 0.01); // the broker takes 1% each way
  function maxShares(s, i) { const p = stockPrice(s, i); let n = Math.floor(s.cash / (p * 1.01)); while (n > 0 && n * p + fee(n * p) > s.cash) n--; return n; }
  // Free roam goes on past those 71 days. From there prices wander round a slowly rising middle, so nothing runs off to infinity.
  const longer = new Map();
  function later(seed, i, day) {
    const key = seed + ':' + i, K = STOCKS[i]; let o = longer.get(key);
    if (!o) { if (longer.size > 40) longer.clear(); o = { f: stream(hash(seed, i, 913)), p: walk(seed, i)[70].p, dir: 0, left: 0, out: [] }; longer.set(key, o); }
    while (o.out.length < day - 61) {
      const d = 62 + o.out.length, f = o.f, turn = f(), len = f(), g = (f() + f() + f() - 1.5) * 2, e = f(), size = f(), city = stream(hash(seed, d, 902)), c = city(), cs = city();
      if (o.left-- <= 0) { o.dir = turn < 0.4 ? 1 : turn < 0.8 ? -1 : 0; o.left = 2 + Math.floor(len * 6); }
      let r = o.dir * (K.trend || K.vol * 0.35) + K.vol * g, news = 0;
      if (i && e < 0.07) { news = e < 0.035 ? 1 : -1; r = news * (0.08 + K.vol * (1 + size)); }
      if (c < 0.04) { const w = c < 0.02 ? 1 : -1; r = w * (0.04 + 0.08 * cs) * (0.5 + 8 * K.vol); news = w * 2; }
      r -= 0.02 * Math.log(o.p / (K.p * 1.8 * (1 + 0.002 * (d - 61))));
      o.p = Math.max(2, o.p * Math.exp(r)); o.out.push({ p: Math.round(o.p), news });
    }
    return o.out[day - 62];
  }
  const quote = (s, i, day = s.day) => day > 61 ? later(s.seed, i, day) : walk(s.seed, i)[day + 9];
  const stockPrice = (s, i) => quote(s, i).p;
  const stockMove = (s, i) => stockPrice(s, i) / quote(s, i, s.day - 1).p - 1;
  const stockValue = s => Object.keys(s.port || {}).reduce((a, i) => a + s.port[i] * stockPrice(s, i), 0);
  const stockNews = s => {
    const city = quote(s, 0).news;
    if (Math.abs(city) === 2) return [{ dir: Math.sign(city), text: city > 0 ? 'The whole market is rallying. Nobody is sure why, and nobody is asking.' : 'The whole market is falling. Everybody says they saw it coming.' }];
    return STOCKS.map((k, i) => ({ i, dir: quote(s, i).news, text: `${k.name} ${quote(s, i).news > 0 ? k.up : k.down}.` })).filter(n => n.dir);
  };
  // Smarts gives you an opinion about tomorrow that is right more often than not
  const readOdds = s => 0.5 + lv(s, 'smarts') * 0.015;
  function read(s, i) {
    if (!lv(s, 'smarts') || s.day >= s.days) return 0;
    const real = quote(s, i, s.day + 1).p >= stockPrice(s, i) ? 1 : -1;
    return stream(hash(s.seed, s.day, i, 903))() < readOdds(s) ? real : -real;
  }

  /* ---------- crews. Good i belongs to crew i % 3; every stop is somebody's turf ---------- */
  const CREWS = [
    { name: 'Night Herons', color: '#1f5fbf', turf: [0, 3] },
    { name: 'Velvet Coyotes', color: '#a8327e', turf: [1, 2, 6] },
    { name: 'Saltwater Union', color: '#0f8b8d', turf: [4, 5, 7] }
  ];
  const crewAt = at => CREWS.findIndex(c => c.turf.includes(at));
  const crewGoods = i => Object.keys(MODERN).filter((g, k) => k % 3 === i);
  const rep = (s, i) => s.rep ? s.rep[i] : 0;
  const repName = r => r >= 60 ? 'Family' : r >= 25 ? 'Friend' : r > -25 ? 'Stranger' : r > -60 ? 'Unwelcome' : 'Marked';
  const respect = (s, i, n) => { s.rep[i] = Math.max(-100, Math.min(100, s.rep[i] + n)); };
  // Days left of a police raid on a crew, 0 if none. Some raids happen by themselves, some because you made a call.
  function raided(s, i, day = s.day) {
    let left = 0;
    for (let d = Math.max(4, day - 2); d <= day; d++) if (stream(hash(s.seed, d, i, 811))() < 0.035) left = d + 3 - day;
    for (const r of s.raids || []) if (r.i === i && day >= r.day && day < r.day + 4) left = Math.max(left, r.day + 4 - day);
    return left;
  }
  const ERRANDS = [{ k: 'agi', name: 'Carry a package' }, { k: 'str', name: 'Collect a debt' }, { k: 'smarts', name: 'Keep the books' }];
  const errandOdds = (s, i) => 0.5 + 0.045 * lv(s, ERRANDS[i].k);
  const tribute = s => scaled(s, 0.03, 500);
  const snitchOdds = s => 0.55 + 0.03 * lv(s, 'smarts');
  const traceOdds = s => 0.35 - 0.02 * lv(s, 'agi');
  const SNITCH_WAIT = 5, DEAL_WAIT = 3;
  // A friend's price: a small bundle of the crew's own goods, never more than about a sixth of what you are worth
  function deal(s) {
    const c = crewAt(s.at), r = rep(s, c); if (r < 25 || raided(s, c)) return null;
    const cut = r >= 60 ? 0.55 : 0.65, room = Math.max(1000, net(s) * 0.15);
    const ids = crewGoods(c).filter(g => (MODERN[g].lo + MODERN[g].hi) / 2 * cut <= room); if (!ids.length) return null;
    const g = ids[int(stream(hash(s.seed, s.day, s.at, 821)), 0, ids.length - 1)], price = Math.round((MODERN[g].lo + MODERN[g].hi) / 2 * cut);
    return { g, price, n: Math.min(20, Math.max(1, Math.floor(room / price))) };
  }

  /* ---------- making your own product. Parts 0-2 are bases, 3-10 are mixers, and mixer m leaves trait m - 3.
     Mixers go in one at a time. A mixer can change a trait that is already there, so order matters. ---------- */
  const PARTS = [300, 1800, 7000, 60, 80, 90, 140, 70, 220, 90, 110];
  const SHOP = { 2: [0, 1, 2], 3: [4, 6, 7, 9], 6: [3, 5, 8, 10] };
  const BASES = [{ unit: 150, trait: 0 }, { unit: 1100, trait: 3 }, { unit: 4200, trait: 7 }];
  const VALUE = [0.1, 0.05, 0.14, 0.18, 0.1, 0.22, 0.08, 0.15, 0.4, 0.38, 0.45, 0.32, 0.55, -0.35];
  const REACT = [{ 1: 9, 10: 2 }, { 4: 8, 9: 13 }, { 5: 10, 7: 13 }, { 9: 12, 6: 8 }, { 2: 10, 0: 13 }, { 13: 12, 1: 5 }, { 0: 13, 3: 8 }, { 3: 11, 8: 11 }];
  const LABS = [{ price: 3000, packs: 2, slots: 2 }, { price: 15000, packs: 3, slots: 3 }, { price: 75000, packs: 4, slots: 4 }];
  const METHODS = [{ name: 'Rush', days: 1, fail: 0.3, care: 0 }, { name: 'Normal', days: 2, fail: 0.16, care: 0.4 }, { name: 'Careful', days: 3, fail: 0.08, care: 0.8 }];
  const PACK = 10, PICKY = [1, 3, 6];
  const partName = i => i < 3 ? Pack.bases[i] : Pack.mixers[i - 3];
  const partPrice = (s, i) => Math.round(PARTS[i] * (0.75 + 0.6 * stream(hash(s.seed, s.day, i, 831))()));
  function mixing(b, mix, known) { // the traits you end up with, and any reactions met on the way
    let t = [BASES[b].trait]; const met = []; let unsure = false;
    for (const m of mix) {
      for (const x of t) if (REACT[m][x] !== undefined) { const id = m + ':' + x; if (!met.includes(id)) met.push(id); if (known && !known.includes(id)) unsure = true; }
      t = [...new Set(t.map(x => REACT[m][x] === undefined || (known && !known.includes(m + ':' + x)) ? x : REACT[m][x]))];
      if (!t.includes(m)) t.push(m);
    }
    return { t, met, unsure, x: 1 + t.reduce((a, k) => a + VALUE[k], 0) };
  }
  const lovedAt = (s, at) => int(stream(hash(s.seed, at, 841)), 0, 12); // the trait this neighborhood wants, all game long
  const failOdds = (s, how) => Math.max(0.02, METHODS[how].fail - 0.01 * lv(s, 'smarts'));
  const grade = q => q < 1.5 ? 'Rough' : q < 2.5 ? 'Solid' : 'Premium';
  const packsFor = (s, b, mix) => { const need = {}; for (const i of [b, ...mix.map(m => m + 3)]) need[i] = (need[i] || 0) + 1; return { need, packs: s.lab.lv ? Math.min(LABS[s.lab.lv - 1].packs, ...Object.keys(need).map(i => Math.floor((s.parts[i] || 0) / need[i]))) : 0 }; };
  // Each neighborhood wants a limited amount of homemade product, and wants more every fourth day
  const saleKey = s => s.at + '.' + Math.floor((s.day - 1) / 4);
  const demand = s => Math.max(0, 10 + int(stream(hash(s.seed, s.at, Math.floor((s.day - 1) / 4), 851)), 0, 10) + (rep(s, crewAt(s.at)) >= 25 ? 5 : 0) - (s.sales[saleKey(s)] || 0));
  function refusal(s, g) { return rep(s, crewAt(s.at)) <= -25 ? 'crew' : PICKY.includes(s.at) && s.mixes[g].q < 1.75 ? 'quality' : ''; }
  function priceMixes(s) {
    for (const g in s.mixes) {
      const m = s.mixes[g]; delete s.prices[g]; if (refusal(s, g)) continue;
      s.prices[g] = Math.round((m.lo + m.hi) / 2 * (0.6 + 0.2 * m.q) * (m.t.includes(lovedAt(s, s.at)) ? 1.3 : 1) * (0.85 + 0.3 * stream(hash(s.seed, s.day, s.at, m.b, 861))()));
    }
  }
  const maxSell = (s, g) => s.mixes && s.mixes[g] && s.prices[g] ? Math.min(s.inv[g] || 0, demand(s)) : s.inv[g] || 0;

  function crewsAndLab(s, a, sv) {
    const f = R(s), c = crewAt(s.at), C = CREWS[c], m = n => '$' + n.toLocaleString('en-US'), done = note => { s.last = { note }; return true; };
    if (a.t === 'tribute') {
      const n = tribute(s); if (s.cash < n || s.gifted === s.day) return false;
      s.cash -= n; s.gifted = s.day; respect(s, c, 8); return done(`${m(n)} well spent. Respect up 8.`);
    }
    if (a.t === 'errand') {
      const j = ERRANDS[a.i]; if (!j || s.energy < 1 || s.errand === s.day || rep(s, c) <= -60) return false;
      s.energy--; s.errand = s.day;
      if (f() < errandOdds(s, a.i)) {
        const n = scaled(s, 0.015, 250); s.cash += n; respect(s, c, 12); for (let i = 0; i < 3; i++) if (i !== c) respect(s, i, -3); if (a.i === 1) karma(s, -4);
        return done(`Clean work. They pay you ${m(n)}. Respect up 12.`);
      }
      respect(s, c, -4);
      if (a.i === 0) { heat(s, 5); return done('A patrol car follows you and you have to ditch it. Heat up, respect down 4.'); }
      if (a.i === 1) { s.hp = Math.max(1, s.hp - 12); return done('He did not feel like paying. You lose 12 health and 4 respect.'); }
      return done('You carried a one. There was no one. Respect down 4.');
    }
    if (a.t === 'deal') {
      const d = deal(s), n = a.n; if (!d || s.day < (s.dealt[c] || -9) + DEAL_WAIT || !whole(n) || n > Math.min(d.n, free(s), Math.floor(s.cash / d.price))) return false;
      s.cash -= d.price * n; add(s, d.g, n, d.price); s.fresh[d.g] = 1; s.dealt[c] = s.day; return done(`${n} ${low(MODERN[d.g].name)}, no questions.`);
    }
    if (a.t === 'snitch') {
      const i = a.i; if (!CREWS[i] || s.energy < 1 || s.day >= s.days || s.day < (s.snitched || -9) + SNITCH_WAIT || raided(s, i, s.day + 1)) return false;
      s.energy--; s.snitched = s.day; heat(s, -8);
      const hit = f() < snitchOdds(s), seen = f() < traceOdds(s);
      if (hit) s.raids.push({ i, day: s.day + 1 });
      respect(s, i, seen ? -45 : 0); for (let k = 0; k < 3; k++) if (hit && k !== i) respect(s, k, 4);
      return done((hit ? `The raid on the ${CREWS[i].name} is tomorrow. Their goods will be scarce for four days.` : 'The desk sergeant puts you on hold until you give up.') + (seen ? ' Somebody recognized your voice. Respect down 45.' : ' Nobody knows it was you.'));
    }
    if (a.t === 'part') {
      const p = partPrice(s, a.i); if (!sv.includes('shop') || !SHOP[s.at].includes(a.i) || !whole(a.n) || a.n > Math.min(free(s), Math.floor(s.cash / p))) return false;
      s.cash -= p * a.n; s.parts[a.i] = (s.parts[a.i] || 0) + a.n; return done(`Bought ${a.n} ${partName(a.i).toLowerCase()}.`);
    }
    if (a.t === 'toss') { if (!s.parts[a.i]) return false; delete s.parts[a.i]; return true; }
    if (!sv.includes('lab')) return false;
    if (a.t === 'lab') { const L = LABS[s.lab.lv]; if (!L || s.cash < L.price) return false; s.cash -= L.price; s.lab.lv++; return done('It smells of fresh paint. It is yours.'); }
    if (a.t === 'cook') {
      const L = LABS[s.lab.lv - 1], b = a.b, mix = a.mix, how = METHODS[a.how];
      if (!L || s.lab.batch || s.energy < 1 || !how || !Number.isInteger(b) || b < 0 || b >= s.lab.lv || !Array.isArray(mix) || !mix.length || mix.length > L.slots || mix.some(x => !REACT[x])) return false;
      const { need, packs } = packsFor(s, b, mix); if (packs < 1) return false;
      let paid = 0; for (const i in need) { const n = need[i] * packs; paid += n * PARTS[i]; s.parts[i] -= n; if (!s.parts[i]) delete s.parts[i]; }
      const x = mixing(b, mix), score = how.care + lv(s, 'smarts') * 0.1 + f(), n = packs * PACK;
      s.lab.batch = { b, mix: mix.slice(), n, q: score < 0.7 ? 1 : score < 1.5 ? 2 : 3, cost: Math.round(paid / n), ready: s.day + how.days, bad: f() < failOdds(s, a.how) };
      s.energy--; heat(s, 4); s.last = { note: `${packs * PACK} on the way. Come back on day ${s.day + how.days}.`, met: x.met }; return true;
    }
    if (a.t === 'collect') {
      const B = s.lab.batch; if (!B || s.day < B.ready) return false;
      if (B.bad) { s.lab.batch = null; heat(s, 8); return done(Pack.lab.fail); }
      const n = Math.min(B.n, free(s)); if (!n) return false;
      const x = mixing(B.b, B.mix), key = B.b + ':' + x.t.slice().sort((p, q) => p - q).join();
      const news = x.met.filter(k => !s.known.includes(k)); s.known.push(...news);
      let id = Object.keys(s.mixes).find(k => s.mixes[k].key === key);
      if (!id) {
        const top = x.t.slice().sort((p, q) => VALUE[q] - VALUE[p])[0], base = `${Pack.traits[top]} ${Pack.bases[B.b].replace(/^Blank /, '')}`, same = Object.values(s.mixes).filter(k => k.name.startsWith(base)).length, mid = BASES[B.b].unit * x.x;
        id = 'mix' + Object.keys(s.mixes).length; s.mixes[id] = { name: base + (same ? ` ${same + 1}` : ''), key, b: B.b, mix: B.mix, t: x.t, q: B.q, lo: Math.round(mid * 0.7), hi: Math.round(mid * 1.3) };
      }
      const M = s.mixes[id], had = (s.inv[id] || 0) + (s.stash[id] || 0); M.q = (M.q * had + B.q * n) / (had + n);
      add(s, id, n, B.cost); B.n -= n; if (!B.n) s.lab.batch = null; priceMixes(s);
      return done(`${n} ${grade(B.q).toLowerCase()} ${M.name}.${news.length ? ' You discovered ' + news.map(k => { const [y, z] = k.split(':'); return `${Pack.mixers[y].toLowerCase()} turns ${Pack.traits[z]} into ${Pack.traits[REACT[y][z]]}`; }).join(', and ') + '.' : ''}`);
    }
    return false;
  }

  /* ---------- random numbers ---------- */
  function hash(...n) {
    let h = 2166136261;
    for (const x of n) { h ^= x | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; }
    return h >>> 0;
  }
  function stream(seed) {
    const o = { r: seed >>> 0 };
    return () => roll(o);
  }
  function roll(o) { // mulberry32, state kept in o.r
    o.r = (o.r + 0x6D2B79F5) >>> 0;
    let t = o.r;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const int = (f, a, b) => a + Math.floor(f() * (b - a + 1)); // inclusive

  /* ---------- lookups ---------- */
  // homemade mixes sit beside the ordinary goods
  const goods = s => s.mode === 'classic' ? CLASSIC : s.mixes && Object.keys(s.mixes).length ? { ...MODERN, ...s.mixes } : MODERN;
  const placeIds = s => s.mode === 'classic' ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6, 7];
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const carried = s => sum(s.inv);
  const gunCount = s => sum(s.guns);
  const capacity = s => s.coat + s.crew * 10 + lv(s, 'str') * 3 + bagRoom(s);
  const used = s => carried(s) + (s.mode === 'classic' ? 0 : gunCount(s) * GUN_SPACE) + sum(s.parts || {}); // classic guns shrink the coat itself
  const free = s => Math.max(0, capacity(s) - used(s));
  const net = s => s.cash + s.bank - s.debt + stockValue(s) + (EXT.net ? EXT.net(s) : 0);
  const atCost = (o, c) => Object.keys(o).reduce((a, g) => a + o[g] * (c[g] || 0), 0);
  const worth = s => Math.round(net(s) + atCost(s.inv, s.cost) + atCost(s.stash, s.stashCost) + (s.lab && s.lab.batch ? s.lab.batch.n * s.lab.batch.cost : 0) + Object.keys(s.parts || {}).reduce((a, i) => a + s.parts[i] * PARTS[i], 0)); // goods valued at what they cost
  const rank = n => RANKS.find(r => n >= r[0])[1];
  const score = n => n <= 0 ? 0 : Math.min(100, Math.round(Math.sqrt(n / 31.5)));
  function services(s) {
    const sv = PLACES[s.at].sv;
    return s.mode === 'classic' ? sv.filter(x => x === 'shark' || x === 'bank' || x === 'stash') : [...sv, 'crew', 'talk'];
  }

  /* A market is a pure function of seed, day and place, so a tip about tomorrow is really true. */
  function market(s, day, at) {
    const f = stream(hash(s.seed, day, at, 77)), G = s.mode === 'classic' ? CLASSIC : MODERN, p = {}, news = [];
    if (s.mode === 'classic') {
      for (const g in G) {
        const step = G[g].step;
        p[g] = Math.round((G[g].lo + f() * (G[g].hi - G[g].lo)) / step) * step;
      }
      const d = day === 1 ? 0 : Math.round(f() * 20);
      const E = Pack.classicEvents[d];
      if (E) { p[E[0]] = E[2] === E[3] ? E[2] : int(f, E[2], E[3]); news.push({ g: E[0], dir: E[1], text: E[4] }); }
      return { p, news, d };
    }
    const ids = Object.keys(G), P = PLACES[at];
    let n = f() < 0.7 ? 1 : 0;
    if (n && f() < 0.4) n = 2;
    if (n === 2 && f() < 0.05) n = 3;
    if (day === 1) n = 0;
    const base = g => int(f, G[g].lo, G[g].hi);
    while (n > 0) {
      const g = ids[int(f, 0, ids.length - 1)];
      if (p[g]) continue;
      if (G[g].up) {
        p[g] = base(g) * 4;
        news.push({ g, dir: 1, text: Pack.up[f() < 0.5 ? 0 : 1](G[g].name) });
        n--;
      } else if (G[g].down) {
        p[g] = Math.max(1, Math.round(base(g) / 4));
        news.push({ g, dir: -1, text: G[g].down });
        n--;
      }
    }
    let left = int(f, P.min, P.max) - Object.keys(p).length;
    while (left > 0) {
      const g = ids[int(f, 0, ids.length - 1)];
      if (!p[g]) { p[g] = base(g); left--; }
    }
    // A raided crew cannot supply its goods. Goods with their own news keep their price, so tips stay true.
    ids.forEach((g, i) => { if (p[g] && raided(s, i % 3, day) && !news.some(n => n.g === g)) p[g] = Math.round(p[g] * 1.6); });
    return { p, news, d: 0 };
  }

  /* ---------- setup ---------- */
  function create({ mode = 'modern', days = 30, seed = (Math.random() * 4294967296) >>> 0, daily = null, pick = false, known = [], roam = false } = {}) {
    const s = {
      v: 1, mode, days, seed, daily, r: hash(seed, 5), day: 1, at: 0,
      cash: 2000, bank: 0, debt: mode === 'classic' ? 5000 : 5500,
      coat: 100, crew: 0, hp: 100, heat: 0, inv: {}, cost: {}, guns: {}, stash: {}, stashCost: {},
      prices: {}, news: [], seen: {}, log: [], hist: [], tips: [], q: [], fight: null,
      cop: 0, warned: false, borrowed: false, over: null,
      stats: { profit: 0, best: 0, bestText: '', trades: 0, wins: 0 }
    };
    if (roam) endless(s);
    upgrade(s); if (s.sk) s.known = known.slice();
    if (pick && s.sk) s.q.push({ k: 'pick', title: 'Who were you before this?' });
    arrive(s);
    s.hist.push(worth(s));
    return s;
  }
  /** Turns a Modern game into one without a last day. */
  function endless(s) { if (s.mode !== 'modern' || s.daily) return s; s.roam = true; s.days = FOREVER; return s; }
  function arrive(s) {
    const m = market(s, s.day, s.at);
    s.prices = { ...m.p }; s.news = m.news; s.borrowed = false; if (s.sk) { s.fresh = {}; priceMixes(s); }
    s.seen[s.at] = { day: s.day, p: m.p };
    s.tips = s.tips.filter(t => t.day >= s.day);
    return m;
  }

  /* ---------- helpers that change state ---------- */
  const R = s => () => roll(s);
  const say = (s, title, text, tone = 'plain', art = '') => s.q.push({ k: 'msg', title, text, tone, art });
  const ask = (s, id, title, text, yes, no, data = {}, art = '') => s.q.push({ k: 'ask', id, title, text, yes, no, data, art });
  function add(s, g, n, price) {
    const have = s.inv[g] || 0;
    s.cost[g] = ((s.cost[g] || 0) * have + price * n) / (have + n);
    s.inv[g] = have + n;
  }
  function take(s, g, n) {
    s.inv[g] -= n;
    if (s.inv[g] <= 0) { delete s.inv[g]; delete s.cost[g]; }
  }
  function heat(s, n) { if (s.mode === 'modern') s.heat = Math.max(0, Math.min(100, s.heat + n)); }
  function randomHeld(s, f, min = 1) {
    const h = Object.keys(s.inv).filter(g => s.inv[g] >= min);
    return h.length ? h[int(f, 0, h.length - 1)] : null;
  }
  function die(s, how, final) {
    if (!final && kar(s) >= 60) { // a saint gets one more chance, and it costs the halo
      karma(s, -60); s.hp = Math.ceil(maxHp(s) / 2); s.fight = null; s.q = [];
      say(s, 'Somebody pulls you out', 'You wake up on a kitchen table in a stranger\'s apartment. "You helped my brother once," she says. You lose 60 karma, but you are alive.', 'good', 'halo');
      return;
    }
    if (s.roam) { // nobody stays dead in free roam, but it is not cheap
      const bill = Math.min(ROAM.billMost, Math.floor(s.cash * ROAM.bill)), had = used(s) > 0;
      s.cash -= bill; s.inv = {}; s.cost = {}; s.parts = {}; s.guns = {}; s.hp = maxHp(s); s.fight = null; s.q = []; heat(s, -50);
      if (s.at !== 3) { s.at = 3; arrive(s); }
      return say(s, 'You wake up in the hospital', `${how} A doctor Downtown put you back together${bill ? ` for $${bill.toLocaleString('en-US')}` : ''}.${had ? ' Everything in your pockets is gone.' : ''}`, 'bad', 'doctor');
    }
    s.hp = Math.max(0, s.hp); s.over = { how, dead: true, net: net(s) }; s.fight = null; s.q = []; s.hist.push(net(s)); }

  /* ---------- travelling ---------- */
  function travel(s, to) {
    s.day++;
    const owe = Math.floor(s.debt * (1 + debtRate(s)) + 1e-6); s.debt = s.roam ? Math.max(s.debt, Math.min(ROAM.debt, owe)) : owe;
    s.bank = s.roam ? s.bank + Math.min(ROAM.most, Math.floor(s.bank * ROAM.rate)) : Math.floor(s.bank * (s.mode === 'classic' ? 1.06 : 1.05));
    if (s.roam) { s.raids = s.raids.filter(r => r.day > s.day - 9); for (const k in s.sales) if (+k.split('.')[1] < Math.floor((s.day - 1) / 4)) delete s.sales[k]; if (EXT.night) EXT.night(s); }
    const laylow = to === s.at;
    s.at = to;
    if (s.mode === 'modern') {
      heat(s, laylow ? -35 : -6);
      s.hp = Math.min(maxHp(s), s.hp + (laylow ? 15 : 0) + homeOf(s).heal);
      s.energy = maxEnergy(s);
    }
    const m = arrive(s);
    s.hist.push(worth(s)); if (s.roam) s.hist = s.hist.slice(-ROAM.hist);
    if (s.mode === 'classic') classicEvent(s, m.d); else modernEvent(s, laylow);
  }

  function classicEvent(s, d) {
    const f = R(s);
    if (d === 8) { const lost = s.cash - 2 * Math.floor(s.cash / 3); s.cash -= lost; say(s, 'Mugged on the Metro', `They got $${lost.toLocaleString('en-US')} before the doors closed.`, 'bad', 'mug'); }
    if (d >= 9 && d <= 11 && carried(s) >= 50) startFight(s, 0, [1, 3, 4][int(f, 0, 2)]);
    if ((d === 12 || d === 13) && s.cash >= 500 && free(s) >= 5) {
      const n = ['Beretta', 'Saturday Night Special', '.44 Magnum'][int(f, 0, 2)];
      ask(s, 'cgun', 'Want to buy a gun?', `A guy has a ${n} for $400. It takes 5 pockets.`, 'Buy it', 'Pass', { n }, 'gun');
    }
    if (d === 14) risk(s);
    if (d === 15 && s.cash >= 300) ask(s, 'coat', 'Bigger trench coat?', 'Ten more pockets for $200.', 'Buy it', 'Pass', { price: 200, n: 10 }, 'coat');
    if (d === 16 && free(s) >= 8) {
      const g = Pack.classicFinds[int(f, 0, 4)], n = int(f, 1, 7);
      add(s, g, n, 0);
      say(s, 'Found on the train', Pack.found(n, low(CLASSIC[g].name)), 'good', 'find');
    }
  }
  function risk(s) {
    const k = Pack.risk; ask(s, 'risk', k.title, k.text, k.yes, k.no, {}, 'risk');
  }

  function modernEvent(s, laylow) {
    const f = R(s), P = PLACES[s.at], G = goods(s), ids = Object.keys(MODERN);
    // The loan shark's patience
    if (s.debt > 0 && s.day >= 12) {
      if (!s.warned) { s.warned = true; say(s, 'A message from the shark', 'He would like his money. After today he sends people instead of messages.', 'bad', 'shark'); return; }
      if (f() < (kar(s) <= -20 ? 0.1 : 0.2)) { // even collectors are careful around a menace
        const grab = Math.min(Math.floor(s.cash * 0.25), s.debt);
        s.cash -= grab; s.debt -= grab; s.hp -= 15;
        if (s.hp <= 0) return die(s, 'The loan shark collected.');
        say(s, 'Collectors', `They took $${grab.toLocaleString('en-US')} toward your debt and 15 health for the trouble.`, 'bad', 'shark');
        return;
      }
    }
    // Whose street is this?
    const crew = crewAt(s.at), r0 = rep(s, crew);
    if (s.lab.batch && s.heat > 60 && rep(s, 2) < 25 && f() < 0.1) { s.lab.batch = null; return say(s, `Police found your ${Pack.lab.name.toLowerCase()}`, 'They took the whole batch. They left the equipment, and a card.', 'bad', 'stash'); }
    if (r0 <= -25 && s.cash >= 200 && f() < (r0 <= -60 ? 0.4 : 0.22)) {
      const n = Math.min(s.cash, scaled(s, 0.05, 300));
      return ask(s, 'toll', `The ${CREWS[crew].name} are waiting`, `"You have some nerve coming here." There is a toll for people they do not like: $${n.toLocaleString('en-US')}.`, 'Pay the toll', 'Push through', { n, crew }, 'mug');
    }
    // Police: weight rises with heat and local police presence, and needs something to find
    const load = carried(s);
    let cops = 0.02 + s.heat * 0.005 * (0.5 + P.cops / 100);
    if (load < 10) cops *= 0.25;
    if (laylow) cops *= 0.3;
    cops *= 1 - kar(s) * 0.004; // 40% fewer at the top, 40% more at the bottom
    if (r0 >= 60) cops *= 0.6; // family keeps a lookout
    if (f() < cops) {
      const lvl = Math.min(2, s.cop), c = COPS[lvl];
      return startFight(s, lvl, int(f, c.min, c.max));
    }
    if (sum(s.stash) > 0 && f() < 0.02) {
      for (const g in s.stash) { s.stash[g] = Math.floor(s.stash[g] / 2); if (!s.stash[g]) { delete s.stash[g]; delete s.stashCost[g]; } }
      return say(s, 'Stash raided', 'Somebody found your spot in Boyle Heights. Half of everything there is gone.', 'bad', 'stash');
    }
    if (Math.abs(kar(s)) >= 40 && f() < 0.12) {
      const n = scaled(s, 0.03, 500), $n = '$' + n.toLocaleString('en-US');
      if (kar(s) < 0) { s.cash += n; return say(s, 'They pay without being asked', `A shop owner sees you coming and hands over ${$n}. He does not look you in the eye.`, 'good', 'horns'); }
      if (f() < 0.5 && s.coat < 200) { s.coat += 10; return say(s, 'A gift from the tailor', 'You fed his kids once. He sews ten more pockets into your coat and won\'t take a cent.', 'good', 'coat'); }
      s.cash += n; return say(s, 'What goes around', `An envelope under your door: ${$n}, and a note that says "thank you".`, 'good', 'halo');
    }
    if (f() < 0.09) return moral(s, f);
    if (f() < 0.2) return story(s, f);
    if (f() > 0.5) { if (f() < 0.25) say(s, 'On the train', CHATTER[int(f, 0, CHATTER.length - 1)], 'plain', 'train'); return; }

    const r = f() * 100;
    if (r < 12) {
      const lost = Math.floor(s.cash * int(f, 5, 20) / 100);
      if (r0 >= 25) say(s, 'Wrong passenger', `A mugger picks you. A man with a ${CREWS[crew].name} pin shakes his head once, and that is that.`, 'good', 'mug');
      else if (kar(s) <= -20) say(s, 'Wrong passenger', 'A mugger picks you, sees who you are, and gets off at the next stop. It is not a station.', 'good', 'mug');
      else if (f() < lv(s, 'str') * 0.08 + Math.max(0, kar(s)) * 0.005) say(s, 'Wrong passenger', 'A mugger picks you, takes a better look, and apologizes.', 'good', 'mug');
      else if (lost > 0) { s.cash -= lost; say(s, 'Mugged on the Metro', `They got $${lost.toLocaleString('en-US')} before the doors closed.`, 'bad', 'mug'); }
    } else if (r < 26) {
      const n = int(f, 3, 7), g = randomHeld(s, f, n);
      if (g && f() < 0.5 - kar(s) * 0.005) { take(s, g, n); say(s, 'You run into a friend', `They are having a rough week. You hand over ${n} ${low(G[g].name)}.`, 'plain', 'friend'); }
      else if (free(s) >= n) { const h = ids[int(f, 0, 11)]; add(s, h, n, 0); say(s, 'You run into a friend', `They owed you one. You get ${n} ${low(G[h].name)}.`, 'good', 'friend'); }
    } else if (r < 36) {
      const n = int(f, 3, 7), g = randomHeld(s, f, n);
      if (g && f() < lv(s, 'agi') * 0.08) say(s, 'Police dogs', 'They chase you. You are faster than the dogs. The dogs seem hurt by it.', 'good', 'dog');
      else if (g) { take(s, g, n); say(s, 'Police dogs', `They chase you ${int(f, 3, 7)} blocks. You drop ${n} ${low(G[g].name)} on the way.`, 'bad', 'dog'); }
    } else if (r < 46) {
      const n = int(f, 3, 7);
      if (free(s) >= n) { const h = ids[int(f, 0, 11)]; add(s, h, n, 0); say(s, 'Found on the train', Pack.found(n, low(G[h].name)), 'good', 'find'); }
    } else if (r < 52) {
      const [x, y] = Pack.mom.ids, g = (s.inv[x] || 0) > (s.inv[y] || 0) ? x : y;
      if (s.inv[g]) { const n = Math.min(s.inv[g], int(f, 2, 6)); take(s, g, n); say(s, Pack.mom.title, Pack.mom.text(n, low(G[g].name)), 'plain', 'find'); }
    } else if (r < 56) risk(s);
    else if (r < 74) {
      const price = Math.max(200, Math.round(Math.max(0, net(s)) * 0.02 / 100) * 100);
      if (s.cash >= price && s.coat < 200) ask(s, 'coat', 'Bigger trench coat?', `Ten more pockets for $${price.toLocaleString('en-US')}.`, 'Buy it', 'Pass', { price, n: 10 }, 'coat');
    } else if (r < 84) {
      const g = GUNS[int(f, 0, 3)], price = Math.round(g.price * 0.8);
      if (s.cash >= price && free(s) >= GUN_SPACE && gunCount(s) < s.crew + 2)
        ask(s, 'gun', 'Want to buy a gun?', `A guy has a ${g.name} for $${price.toLocaleString('en-US')}, under shop price. It takes ${GUN_SPACE} pockets.`, 'Buy it', 'Pass', { i: GUNS.indexOf(g), price }, 'gun');
    } else {
      const t = findTip(s, f);
      if (t) { s.tips.push(t); say(s, 'Overheard on the train', tipText(s, t), 'good', 'train'); }
    }
  }

  /* ---------- choices that move karma ---------- */
  function moral(s, f) {
    const m = n => '$' + n.toLocaleString('en-US'), k = int(f, 0, 3), n = scaled(s, 0.005, 20);
    if (k === 0 && s.cash >= n) return ask(s, 'beggar', 'Spare anything?', `A man on the platform with a cardboard sign and a very old dog. ${m(n)} would sort them out for a while.`, `Give ${m(n)}`, 'Walk past', { n }, 'dog');
    if (k === 1) { const w = scaled(s, 0.03, 300); return ask(s, 'wallet', 'A lost wallet', `Fat, brown, on the seat beside you. ${m(w)} inside, and an address.`, 'Return it', `Keep the ${m(w)}`, { n: w }, 'wallet'); }
    if (k === 2) return ask(s, 'kid', 'Someone is being followed', 'Two men are trailing a kid through the car. Nobody else looks up.', 'Step in', 'Look away', {}, 'mug');
    return ask(s, 'rent', 'Wrong envelope', 'A courier hands you $400 in cash and hurries off. It is somebody\'s rent. It is not yours.', 'Run after him', 'Take the $400', {}, 'wallet');
  }
  function choose(s, e, yes) {
    const f = R(s), n = e.data.n, up = (k, t, x) => { karma(s, k); say(s, t, `${x} Karma ${k > 0 ? 'up' : 'down'} ${Math.abs(k)}.`, k > 0 ? 'good' : 'bad', k > 0 ? 'halo' : 'horns'); };
    if (e.id === 'beggar') { if (yes) { s.cash -= n; up(8, 'You gave', 'The dog wags. It seems to take real effort.'); } else up(-2, 'You walked past', 'The dog watches you all the way to the stairs.'); }
    if (e.id === 'wallet') { if (yes) up(12, 'You returned it', 'A grandmother opens the door and will not let you leave without soup.'); else { s.cash += n; up(-12, 'You kept it', 'There was a photo in there too. You try not to think about it.'); } }
    if (e.id === 'kid') {
      if (!yes) up(-6, 'You looked away', 'The kid gets off at the next stop. So do they.');
      else if (f() < 0.5 + lv(s, 'str') * 0.05) up(12, 'You stepped in', 'They look at you, look at each other, and remember they are late for something.');
      else { s.hp = Math.max(1, s.hp - 12); up(15, 'You stepped in', 'You take a few punches, but the kid gets away. Health down.'); }
    }
    if (e.id === 'toll') {
      if (yes) { s.cash -= n; respect(s, e.data.crew, 4); say(s, 'You paid', 'They count it in front of you, slowly. Then they step aside.', 'plain', 'mug'); }
      else if (f() < 0.3 + lv(s, 'str') * 0.06) { respect(s, e.data.crew, 10); say(s, 'You walked through them', 'Nobody expected that, including you. Respect up 10.', 'good', 'mug'); }
      else { s.hp = Math.max(1, s.hp - 20); let v = 0; for (const g of Object.keys(s.inv)) { const w = Math.ceil(s.inv[g] * 0.25); v += w; take(s, g, w); } say(s, 'That went badly', `You lose 20 health${v ? ` and ${v} goods` : ''}.`, 'bad', 'mug'); }
    }
    if (e.id === 'rent') { if (yes) up(8, 'You caught up with him', 'Three blocks and a flight of stairs. He nearly cries.'); else { s.cash += 400; up(-8, 'You took the money', 'Somewhere across town, a landlord is knocking on a door.'); } }
  }

  /* ---------- conversations (written in stories.js) ---------- */
  function story(s, f) {
    const open = () => Object.keys(STORIES).filter(id => {
      const t = STORIES[id];
      return !s.told.includes(id) && (!t.at || t.at.includes(s.at)) && (!t.debt || s.debt > 0) && (!t.after || (s.flags[t.after[0]] && s.day >= s.flags[t.after[0]] + t.after[1]));
    });
    let ids = open();
    if (!ids.length) { s.told = s.told.filter(id => STORIES[id].after); ids = open(); } // heard them all: strangers start over
    const back = ids.filter(id => STORIES[id].after); // people you already know come first
    if (back.length) ids = back;
    const id = ids[int(f, 0, ids.length - 1)], t = STORIES[id];
    s.told.push(id);
    s.q.push({ k: 'story', id, node: 'start', n: scaled(s, t.pct || 0.03, t.min || 300), said: '', sum: [] });
  }
  const node = e => STORIES[e.id].nodes[e.node];
  const odds = (s, r) => Math.min(0.95, r.base + (r.k ? r.per * lv(s, r.k) : 0));
  function canChoose(s, c, n) {
    if (c.pay && s.cash < Math.round(c.pay * n)) return false;
    for (const k in c.need || {}) if (k === 'karma' ? kar(s) < c.need[k] : lv(s, k) < c.need[k]) return false;
    return true;
  }
  function gain(s, k) { // one training session's worth
    const x = s.sk[k]; if (x.lv >= MAX_SKILL) return false;
    if (++x.xp < need(x.lv)) return false;
    x.xp = 0; x.lv++; if (k === 'tough') s.hp += 10; return true;
  }
  function talk(s, e, i) {
    const d = node(e);
    if (!d.c) { s.q.shift(); return true; }
    const c = d.c[i]; if (!c || !canChoose(s, c, e.n)) return false;
    const f = R(s), m = n => '$' + Math.abs(n).toLocaleString('en-US'), pm = n => (n > 0 ? 'up ' : 'down ') + Math.abs(n);
    e.sum = []; e.said = c.t;
    if (c.pay) { const p = Math.round(c.pay * e.n); s.cash -= p; e.sum.push(`Paid ${m(p)}`); }
    e.node = c.roll ? (f() < odds(s, c.roll) ? c.roll.ok : c.roll.no) : c.go;
    const x = node(e);
    if (x.cash) { const v = x.cash > 0 ? Math.round(x.cash * e.n) : -Math.min(s.cash, Math.round(-x.cash * e.n)); s.cash += v; if (v) e.sum.push(`${v > 0 ? 'Gained' : 'Lost'} ${m(v)}`); }
    if (x.karma) { karma(s, x.karma); e.sum.push(`Karma ${pm(x.karma)}`); }
    if (x.xp) { const k = SKILLS[x.xp].name; e.sum.push(gain(s, x.xp) ? `${k} is now ${lv(s, x.xp)}` : `${k} practice`); }
    if (x.hp) { const was = s.hp; s.hp = Math.max(1, Math.min(maxHp(s), s.hp + x.hp)); if (s.hp !== was) e.sum.push(`Health ${pm(s.hp - was)}`); }
    if (x.heat) { const was = s.heat; heat(s, x.heat); const v = Math.round(s.heat - was); if (v) e.sum.push(`Heat ${pm(v)}`); }
    if (x.debt && s.debt) { const v = Math.round(s.debt * x.debt); s.debt += v; e.sum.push(`Debt ${v > 0 ? 'up' : 'down'} ${m(v)}`); }
    if (x.coat) { s.coat += x.coat; e.sum.push(`${x.coat} more pockets`); }
    if (x.crew) { const v = Math.min(x.crew, 10 - s.crew); s.crew += v; if (v) e.sum.push(`${v} ${v > 1 ? 'runners join' : 'runner joins'} you`); }
    if (x.goods) {
      const v = Math.min(x.goods, free(s)), ids = Object.keys(MODERN).filter(g => MODERN[g].hi < 4500), g = ids[int(f, 0, ids.length - 1)];
      if (v) { add(s, g, v, 0); e.sum.push(`Got ${v} ${low(MODERN[g].name)}`); } else e.sum.push('No pockets free to take it');
    }
    if (x.lose) { let v = 0; for (const g of Object.keys(s.inv)) { const w = Math.ceil(s.inv[g] * x.lose); v += w; take(s, g, w); } e.sum.push(v ? `Lost ${v} goods` : 'Your pockets were empty anyway'); }
    for (let k = 0; k < (x.tip || 0); k++) { const t = findTip(s, f); if (t) { s.tips.push(t); e.sum.push('Tip: ' + tipText(s, t)); } }
    if (x.flag) s.flags[x.flag] = s.day;
    return true;
  }

  /* ---------- tips ---------- */
  function findTip(s, f) {
    const all = [];
    for (let d = s.day + 1; d <= Math.min(s.days, s.day + 3); d++)
      for (const at of placeIds(s)) for (const n of market(s, d, at).news)
        if (!s.tips.some(t => t.day === d && t.at === at && t.g === n.g)) all.push({ day: d, at, g: n.g, dir: n.dir });
    return all.length ? all[int(f, 0, all.length - 1)] : null;
  }
  const tipText = (s, t) => `${goods(s)[t.g].name} will be ${t.dir > 0 ? 'sky-high' : 'dirt cheap'} in ${PLACES[t.at].name} on day ${t.day}.`;
  const tipPrice = s => Math.max(500, Math.round(Math.max(0, net(s)) * 0.01 / 100) * 100);
  const crewPrice = s => Math.round(int(stream(hash(s.seed, s.day, s.at, 9)), 50, 150) * 1000 * (1 - lv(s, 'charm') * 0.04));
  const doctorPrice = s => s.mode === 'classic' ? 1000 : Math.round((maxHp(s) - s.hp) * Math.max(50, Math.max(0, net(s)) * 0.0004));

  /* ---------- police ---------- */
  function startFight(s, lvl, deputies) {
    s.fight = { lvl, deputies, start: deputies, hp: 100, log: [`${COPS[lvl].name} and ${deputies} ${deputies === 1 ? COPS[lvl].dep : COPS[lvl].deps} are chasing you.`], done: false, hurt: 0 };
  }
  function copsFire(s) {
    const f = R(s), F = s.fight, c = COPS[F.lvl];
    if (s.mode === 'classic') {
      if (f() < 0.5) { s.hp -= 6; F.hurt++; F.log.push('They fire. You are hit.'); } else F.log.push('They fire and miss.');
    } else {
      const guns = 1 + F.deputies;
      const atk = Math.max(10, 80 + guns * c.dmg - c.atk), def = Math.max(10, 100 - 5 * s.crew) + 8 * lv(s, 'agi');
      if (f() * atk > f() * def) {
        let d = 0; for (let i = 0; i < guns; i++) d += int(f, 0, c.dmg - 1);
        d = Math.max(1, Math.round(d * 1.8));
        if (s.crew > 0 && d >= s.hp) {
          s.crew--; s.hp = maxHp(s); F.log.push('They fire. One of your runners goes down.');
          let over = used(s) - capacity(s);
          while (over > 0 && carried(s) > 0) { const g = randomHeld(s, f), n = Math.min(over, s.inv[g]); take(s, g, n); over -= n; F.dropped = true; }
          for (const i of Object.keys(s.parts)) while (over > 0 && s.parts[i]) { over--; if (!--s.parts[i]) delete s.parts[i]; }
        } else { s.hp -= d; F.log.push(`They fire. You lose ${d} health.`); }
        F.hurt++;
      } else F.log.push('They fire and miss.');
    }
    if (s.hp <= 0) { s.hp = 0; die(s, `${c.name} got you.`); }
  }
  function fight(s, what) {
    const f = R(s), F = s.fight, c = COPS[F.lvl];
    F.log = [];
    if (what === 'run') {
      if (f() < runOdds(s)) { F.done = 'ran'; F.log.push('You lost them in an alley.'); heat(s, 5); }
      else { F.log.push('You can\'t shake them.'); copsFire(s); }
      return;
    }
    if (what === 'drop') { // modern: ditch the goods and walk
      s.inv = {}; s.cost = {}; s.parts = {}; F.done = 'dropped'; F.log.push('You empty the coat into a storm drain. They lose interest.'); heat(s, -20);
      return;
    }
    let hit, kill = true;
    if (s.mode === 'classic') hit = f() < 0.5;
    else {
      let bonus = lv(s, 'str') * 2, d = int(f, 0, 1 + lv(s, 'str')); // fists
      for (const i in s.guns) for (let j = 0; j < s.guns[i]; j++) { bonus += GUNS[i].dmg; d += int(f, 0, GUNS[i].dmg - 1); }
      hit = f() * (80 + bonus) > f() * Math.max(10, 100 - c.def - 5 * F.deputies);
      if (hit) {
        F.hp -= Math.max(1, d * 100 / (F.deputies ? c.darmor : c.armor));
        kill = F.hp <= 0; if (kill) F.hp = 100;
      }
    }
    if (hit && kill) {
      if (F.deputies > 0) { F.deputies--; karma(s, -3); F.log.push(`You hit one. ${F.deputies ? F.deputies + ' ' + (F.deputies === 1 ? c.dep : c.deps) + ' left.' : 'Just ' + c.name + ' now.'}`); }
      else {
        const loot = s.mode === 'classic' ? int(f, 750, 1999) : int(f, 750, 1999) * (F.lvl + 1) * 4;
        karma(s, -10); s.cash += loot; s.stats.wins++; s.cop++; F.done = 'won'; heat(s, 25);
        F.log.push(`${c.name} is down. You find $${loot.toLocaleString('en-US')} on the body.`);
        return;
      }
    } else F.log.push(hit ? 'You hit one, but they are still standing.' : gunCount(s) ? 'You fire and miss.' : 'You swing and miss.');
    copsFire(s);
  }

  /* ---------- the one entry point ---------- */
  const whole = n => Number.isSafeInteger(n) && n > 0;
  function act(s, a) {
    if (s.over) return false;
    if (s.fight) {
      if (a.t !== 'fight') return false;
      if (s.fight.done) {
        if (a.how !== 'leave') return false;
        const won = s.fight.done === 'won'; s.fight = null;
        if (won && s.hp < maxHp(s) && s.cash >= doctorPrice(s) && doctorPrice(s) > 0)
          ask(s, 'doctor', 'A doctor who asks no questions', `Patched up to full health for $${doctorPrice(s).toLocaleString('en-US')}.`, 'Pay', 'Walk it off', {}, 'doctor');
        return true;
      }
      if (a.how === 'shoot' && !gunCount(s) && s.mode === 'classic') return false;
      if (a.how === 'drop' && (s.mode === 'classic' || !carried(s))) return false;
      if (!['run', 'shoot', 'drop'].includes(a.how)) return false;
      fight(s, a.how); return true;
    }
    if (s.q.length) {
      const e = s.q[0];
      if (a.t !== 'answer') return false;
      if (e.k === 'story') return talk(s, e, a.i);
      s.q.shift();
      if (e.k === 'pick') {
        const c = START[a.i] || START[0];
        for (const k in c.sk) s.sk[k].lv = c.sk[k];
        s.who = c.name; s.hp = maxHp(s); return true;
      }
      if (e.k === 'ask') choose(s, e, !!a.yes);
      if (e.k === 'ask' && a.yes) {
        const d = e.data;
        if (e.id === 'coat') { s.cash -= d.price; s.coat += d.n; }
        if (e.id === 'cgun') { s.cash -= 400; s.coat -= 5; s.guns[0] = (s.guns[0] || 0) + 1; }
        if (e.id === 'gun') { s.cash -= d.price; s.guns[d.i] = (s.guns[d.i] || 0) + 1; }
        if (e.id === 'doctor') { s.cash -= doctorPrice(s); s.hp = maxHp(s); }
        if (e.id === 'risk') die(s, Pack.risk.end, true);
      }
      return true;
    }
    const G = goods(s), n = a.n, sv = services(s);
    switch (a.t) {
      case 'buy': {
        const p = s.prices[a.g];
        if (!p || !whole(n) || n > maxBuy(s, a.g)) return false;
        s.cash -= p * n; add(s, a.g, n, p); s.stats.trades++; if (s.fresh) s.fresh[a.g] = 1; return true;
      }
      case 'sell': {
        const p = sellPrice(s, a.g);
        if (!p || !whole(n) || n > maxSell(s, a.g)) return false;
        if (s.sk) {
          const c = crewAt(s.at); if (s.mixes[a.g]) s.sales[saleKey(s)] = (s.sales[saleKey(s)] || 0) + n;
          else if (rep(s, c) < 25 && s.undercut !== s.day && crewGoods(c).includes(a.g)) { s.undercut = s.day; respect(s, c, -2); }
        }
        const gain = Math.round((p - s.cost[a.g]) * n);
        s.cash += p * n; s.stats.profit += gain; s.stats.trades++;
        if (gain > s.stats.best) { s.stats.best = gain; s.stats.bestText = `${n} ${low(G[a.g].name)} in ${PLACES[s.at].name}, day ${s.day}`; }
        heat(s, Math.min(18, 2 + Math.log10(1 + p * n / 1000) * 5));
        take(s, a.g, n); return true;
      }
      case 'dump': if (!whole(n) || n > (s.inv[a.g] || 0)) return false; take(s, a.g, n); return true;
      case 'travel':
        if (s.day >= s.days || !placeIds(s).includes(a.to)) return false;
        if (a.to === s.at && s.mode === 'classic') return false;
        travel(s, a.to); return true;
      case 'finish':
        if (s.day < s.days && !s.roam) return false;
        s.over = { how: s.roam ? 'You retired.' : 'Time is up.', dead: false, net: net(s) }; s.hist.push(net(s)); return true;
      case 'deposit': if (!sv.includes('bank') || !whole(n) || n > s.cash) return false; s.cash -= n; s.bank += n; return true;
      case 'withdraw': if (!sv.includes('bank') || !whole(n) || n > s.bank) return false; s.bank -= n; s.cash += n; return true;
      case 'repay': if (!sv.includes('shark') || !whole(n) || n > Math.min(s.cash, s.debt)) return false; s.cash -= n; s.debt -= n; if (!s.debt) s.warned = false; return true;
      case 'borrow': if (!sv.includes('shark') || !whole(n) || n > maxBorrow(s)) return false; s.cash += n; s.debt += n; s.borrowed = true; return true;
      case 'stash': if (!sv.includes('stash') || !whole(n) || n > (s.inv[a.g] || 0)) return false; {
        const old = s.stash[a.g] || 0;
        s.stashCost[a.g] = ((s.stashCost[a.g] || 0) * old + s.cost[a.g] * n) / (old + n);
        s.stash[a.g] = old + n; take(s, a.g, n); return true;
      }
      case 'unstash':
        if (!sv.includes('stash') || !whole(n) || n > Math.min(s.stash[a.g] || 0, free(s))) return false;
        add(s, a.g, n, s.stashCost[a.g] || 0); s.stash[a.g] -= n; if (!s.stash[a.g]) { delete s.stash[a.g]; delete s.stashCost[a.g]; } return true;
      case 'gun': {
        const g = GUNS[a.i];
        if (!sv.includes('guns') || !g || s.cash < gunPrice(s, a.i) || free(s) < GUN_SPACE || gunCount(s) >= s.crew + 2) return false;
        s.cash -= gunPrice(s, a.i); s.guns[a.i] = (s.guns[a.i] || 0) + 1; return true;
      }
      case 'sellgun': if (!sv.includes('guns') || !s.guns[a.i]) return false; s.cash += Math.floor(gunPrice(s, a.i) / 2); if (!--s.guns[a.i]) delete s.guns[a.i]; return true;
      case 'hire': { const p = crewPrice(s); if (!sv.includes('pub') || s.cash < p || s.crew >= 10) return false; s.cash -= p; s.crew++; return true; }
      case 'tip': {
        const p = tipPrice(s); if (!sv.includes('pub') || s.cash < p) return false;
        const t = findTip(s, R(s)); if (!t) return false;
        s.cash -= p; s.tips.push(t); say(s, 'The bartender leans in', tipText(s, t), 'good', 'train'); return true;
      }
      case 'doctor': { const p = doctorPrice(s); if (!sv.includes('doctor') || s.hp >= maxHp(s) || s.cash < p) return false; s.cash -= p; s.hp = maxHp(s); return true; }
      default: return s.sk ? !!(EXT.act && EXT.act(s, a)) || daily(s, a, sv) : false;
    }
    return false;
  }
  /* Things that spend the day's energy. s.last tells the screen how it went. */
  function daily(s, a, sv) {
    if (a.t === 'sbuy' || a.t === 'ssell') {
      const i = a.i, n = a.n; if (!STOCKS[i] || !whole(n)) return false;
      const p = stockPrice(s, i), have = s.port[i] || 0;
      if (a.t === 'sbuy') {
        if (n > maxShares(s, i)) return false;
        const pay = n * p + fee(n * p);
        s.cash -= pay; s.portCost[i] = ((s.portCost[i] || 0) * have + pay) / (have + n); s.port[i] = have + n; return true;
      }
      if (n > have) return false;
      s.stats.stocks = (s.stats.stocks || 0) + Math.round((p - s.portCost[i]) * n) - fee(n * p); s.cash += n * p - fee(n * p); s.port[i] -= n;
      if (!s.port[i]) { delete s.port[i]; delete s.portCost[i]; } return true;
    }
    if (['tribute', 'errand', 'deal', 'snitch', 'part', 'toss', 'lab', 'cook', 'collect'].includes(a.t)) return crewsAndLab(s, a, sv);
    if (a.t === 'bag') {
      const b = BAGS[a.i]; if (!sv.includes('bags') || !b || s.bags.includes(a.i) || s.cash < b.price) return false;
      s.cash -= b.price; s.bags.push(a.i); return true;
    }
    if (a.t === 'home') {
      const h = HOMES[a.i];
      if (!sv.includes('homes') || !h || a.i <= s.home || s.cash < h.price) return false;
      s.energy += h.energy - maxEnergy(s); s.cash -= h.price; s.home = a.i; return true;
    }
    if (a.t === 'donate') {
      const n = donation(s); if (!sv.includes('kitchen') || s.cash < n || s.gave === s.day) return false;
      s.cash -= n; s.gave = s.day; karma(s, 10); s.last = { n }; return true;
    }
    if (s.energy < 1) return false;
    const f = R(s);
    if (a.t === 'train') {
      const T = TRAIN[a.at], k = a.k;
      if (!T || !sv.includes(a.at) || !(k in T) || lv(s, k) >= MAX_SKILL || s.cash < trainPrice(s, a.at, k)) return false;
      s.cash -= trainPrice(s, a.at, k); s.energy--;
      s.last = { up: gain(s, k) };
      return true;
    }
    if (a.t === 'talk') { if (s.talked === s.day) return false; s.talked = s.day; s.energy--; story(s, f); return true; }
    if (a.t === 'work') {
      if (!['office', 'burgers'].includes(a.at) || !sv.includes(a.at)) return false;
      const pay = a.at === 'office' ? job(s).pay : 150 + 50 * lv(s, 'charm');
      s.energy--; s.cash += pay; heat(s, -4); karma(s, 1); s.last = { pay }; return true;
    }
    if (a.t === 'volunteer') {
      if (!sv.includes('kitchen')) return false;
      s.energy--; karma(s, 6); heat(s, -3); s.last = {}; return true;
    }
    if (a.t === 'rob') {
      if (!sv.includes('alley') || s.hp <= 15) return false;
      s.energy--; karma(s, -12); heat(s, 5);
      const win = f() < robOdds(s), n = win ? Math.round(scaled(s, 0.03, 300) * (0.5 + f()) * (1 + Math.max(0, -kar(s)) / 100)) : 0;
      if (win) s.cash += n; else s.hp -= 15;
      s.last = { win, n }; return true;
    }
    if (a.t === 'wrestle') {
      const n = wrestleStake(s); if (!sv.includes('pub') || s.cash < n) return false;
      const win = f() < wrestleOdds(s); s.energy--; s.cash += win ? n : -n; s.last = { win, n }; return true;
    }
    if (a.t === 'bet') {
      if (!sv.includes('casino') || !whole(a.n) || a.n > Math.min(s.cash, BET) || !['red', 'black', 'green'].includes(a.on)) return false;
      const z = int(f, 0, 37), hit = z < 18 ? 'red' : z < 36 ? 'black' : 'green', win = hit === a.on;
      s.energy--; s.cash += win ? a.n * (hit === 'green' ? 17 : 1) : -a.n; s.last = { hit, win, n: win ? a.n * (hit === 'green' ? 17 : 1) : a.n }; return true;
    }
    return false;
  }
  const maxBuy = (s, g) => s.prices[g] && !(s.mixes && s.mixes[g]) ? Math.min(free(s), Math.floor(s.cash / s.prices[g])) : 0;
  const maxBorrow = s => s.borrowed ? 0 : s.mode === 'classic' ? 5000 : Math.max(0, Math.min(5000, 25000 - s.debt));

  root.Game = { EXT, ROAM, endless, low, PLACES, GUNS, COPS, GUN_SPACE, create, act, market, goods, placeIds, services, capacity, carried, used, free, gunCount, net, rank, score, maxBuy, maxBorrow, tipText, tipPrice, crewPrice, doctorPrice, hash, SKILLS, MAX_SKILL, TRAIN, START, JOBS, HOMES, BET, need, maxHp, maxEnergy, debtRate, sellPrice, trainPrice, job, wrestleStake, wrestleOdds, upgrade, karmaName, node, odds, canChoose, BAGS, bagRoom, runOdds, STOCKS, walk, quote, stockPrice, stockMove, stockValue, stockNews, readOdds, read, fee, maxShares, CREWS, crewAt, crewGoods, rep, repName, raided, ERRANDS, errandOdds, tribute, snitchOdds, traceOdds, SNITCH_WAIT, DEAL_WAIT, deal, SHOP, BASES, VALUE, REACT, LABS, METHODS, PICKY, PACK, partName, partPrice, mixing, lovedAt, failOdds, grade, packsFor, demand, refusal, maxSell, donation, robOdds, gunPrice };
  if (typeof module !== 'undefined') module.exports = root.Game;
})(typeof window !== 'undefined' ? window : globalThis);
