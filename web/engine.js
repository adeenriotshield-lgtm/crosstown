/* Crosstown rules engine. No DOM. State is plain JSON; Game.act(state, action) mutates it.
   Classic numbers follow the TI-82/83 port of the 1984 game; Modern numbers follow dopewars. */
(function (root) {
  'use strict';
  const { STORIES } = typeof module !== 'undefined' ? require('./stories.js') : root.Stories;

  const PLACES = [
    { id: 'boyle', name: 'Boyle Heights', b: 'B', color: '#d62828', cops: 10, min: 7, max: 12, sv: ['shark', 'bank', 'stash', 'courts'] },
    { id: 'hollywood', name: 'Hollywood', b: 'H', color: '#a8327e', cops: 5, min: 8, max: 12, sv: ['pub'] },
    { id: 'griffith', name: 'Griffith Park', b: 'G', color: '#2f8f4e', cops: 15, min: 6, max: 12, sv: ['track', 'kitchen'] },
    { id: 'downtown', name: 'Downtown', b: 'D', color: '#1f5fbf', cops: 90, min: 4, max: 10, sv: ['office', 'doctor'] },
    { id: 'monica', name: 'Santa Monica', b: 'S', color: '#e8590c', cops: 20, min: 6, max: 12, sv: ['casino', 'burgers'] },
    { id: 'venice', name: 'Venice', b: 'V', color: '#8a3ab9', cops: 70, min: 4, max: 11, sv: ['gym', 'guns'] },
    { id: 'westwood', name: 'Westwood', b: 'W', color: '#0f8b8d', cops: 50, min: 6, max: 12, sv: ['college', 'doctor'] },
    { id: 'longbeach', name: 'Long Beach', b: 'L', color: '#5c677d', cops: 20, min: 6, max: 12, sv: ['homes', 'alley'] }
  ];

  // lo/hi: normal price range. up/down: which special markets the good can have.
  const MODERN = {
    coke: { name: 'Cocaine', lo: 15000, hi: 29000, up: 1 },
    heroin: { name: 'Heroin', lo: 5500, hi: 13000, up: 1 },
    mda: { name: 'MDA', lo: 1500, hi: 4400 },
    acid: { name: 'Acid', lo: 1000, hi: 4400, down: 'A basement lab flooded the block with cheap acid.' },
    pcp: { name: 'PCP', lo: 1000, hi: 2500 },
    shrooms: { name: 'Shrooms', lo: 630, hi: 1300 },
    opium: { name: 'Opium', lo: 540, hi: 1250, up: 1 },
    hash: { name: 'Hashish', lo: 480, hi: 1280, down: 'A freighter from Tangier just unloaded. Hashish is going for nothing.' },
    weed: { name: 'Weed', lo: 315, hi: 890, down: 'A boat slipped past the Coast Guard. Weed has bottomed out.' },
    peyote: { name: 'Peyote', lo: 220, hi: 700 },
    speed: { name: 'Speed', lo: 90, hi: 250, up: 1 },
    ludes: { name: 'Ludes', lo: 11, hi: 60, down: 'Somebody cleaned out a pharmacy. Ludes are dirt cheap.' }
  };
  const CLASSIC = {
    coke: { name: 'Cocaine', lo: 16000, hi: 28000 },
    heroin: { name: 'Heroin', lo: 5000, hi: 12000 },
    acid: { name: 'Acid', lo: 1000, hi: 4400 },
    weed: { name: 'Weed', lo: 330, hi: 750 },
    speed: { name: 'Speed', lo: 70, hi: 220 },
    ludes: { name: 'Ludes', lo: 10, hi: 50 }
  };
  const GUNS = [
    { name: 'Ruger', price: 2900, dmg: 4 },
    { name: 'Beretta', price: 3000, dmg: 5 },
    { name: 'Saturday Night Special', price: 3100, dmg: 7 },
    { name: '.38 Special', price: 3500, dmg: 9 }
  ];
  const GUN_SPACE = 4;

  /* ---------- character (Modern and Long haul only) ---------- */
  const SKILLS = {
    str: { name: 'Strength', does: l => `${l * 3} more pockets, harder punches${l ? `, ${l * 8}% chance to beat a mugger` : ''}` },
    tough: { name: 'Toughness', does: l => `${100 + l * 10} full health` },
    agi: { name: 'Agility', does: l => `${60 + l * 3}% chance to outrun police, harder to hit` },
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
  const BET = 50000;
  const lv = (s, k) => s.sk ? s.sk[k].lv : 0;
  const need = l => Math.floor(l / 2) + 1; // sessions to reach the next level
  const maxHp = s => 100 + lv(s, 'tough') * 10;
  const maxEnergy = s => HOMES[s.home || 0].energy;
  const debtRate = s => 0.1 - lv(s, 'smarts') * 0.004;
  const sellPrice = (s, g) => Math.round((s.prices[g] || 0) * (1 + lv(s, 'charm') * 0.015));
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
    [10000000, 'King of Los Angeles'], [3000000, 'Kingpin'], [1000000, 'Millionaire'], [400000, 'Heavy hitter'],
    [100000, 'Connected'], [25000, 'Hustler'], [1, 'Small time'], [-Infinity, 'Broke']
  ];

  /* ---------- stocks (Modern and Long haul). One price a day, the same all over the city ---------- */
  const STOCKS = [
    { id: 'WATR', name: 'Mulholland Water', p: 120, drift: 0.054, vol: 0.03, risk: 'Steady', up: 'wins the reservoir contract', down: 'has a pipe burst under a freeway' },
    { id: 'PALM', name: 'Palmview Realty', p: 240, drift: 0.058, vol: 0.05, risk: 'Steady', up: 'sells a whole hillside', down: 'finds out the hillside moves' },
    { id: 'TACO', name: 'Taco Meridian', p: 85, drift: 0.065, vol: 0.08, risk: 'Medium', up: 'opens its two hundredth truck', down: 'recalls the green sauce' },
    { id: 'MEDS', name: 'Cedar Labs', p: 160, drift: 0.072, vol: 0.1, risk: 'Medium', up: 'gets its pill approved', down: 'learns what the pill does' },
    { id: 'SURF', name: 'Swellco Surf', p: 70, drift: 0.075, vol: 0.12, risk: 'Medium', up: 'signs the world champion', down: 'loses a warehouse to the tide' },
    { id: 'STAR', name: 'Starlot Pictures', p: 95, drift: 0.083, vol: 0.15, risk: 'Risky', up: 'has the number one movie', down: 'releases the sequel' },
    { id: 'VOLT', name: 'Voltera Motors', p: 210, drift: 0.095, vol: 0.18, risk: 'Risky', up: 'shows a car that parks itself', down: 'cannot find a car that parked itself' },
    { id: 'HYPE', name: 'Hypehouse Media', p: 60, drift: 0.11, vol: 0.24, risk: 'Wild', up: 'goes viral on purpose', down: 'goes viral by accident' }
  ];
  const walks = new Map();
  // The whole price history from the seed alone: index 0 is ten days before the game starts.
  function walk(seed, i) {
    const key = seed + ':' + i; if (walks.has(key)) return walks.get(key);
    if (walks.size > 400) walks.clear();
    const K = STOCKS[i], f = stream(hash(seed, i, 901)), out = [];
    let p = K.p * Math.pow(1 + K.drift, -11);
    for (let day = -9; day <= 61; day++) {
      const g = (f() + f() + f() - 1.5) * 2, e = f(), size = f(), city = stream(hash(seed, day, 902)), c = city(), cs = city();
      let r = K.drift + K.vol * g, news = 0;
      if (day > 1 && e < 0.07) { news = e < 0.035 ? 1 : -1; r = news * (0.12 + K.vol * (1 + 1.5 * size)); }
      if (day > 1 && c < 0.04) { const d = c < 0.02 ? 1 : -1; r = d * (0.08 + 0.14 * cs) * (0.6 + 3 * K.vol); news = d * 2; }
      p = Math.max(5, p * (1 + Math.max(-0.6, r)));
      out.push({ p: Math.round(p), news });
    }
    walks.set(key, out); return out;
  }
  const quote = (s, i, day = s.day) => walk(s.seed, i)[day + 9];
  const stockPrice = (s, i) => quote(s, i).p;
  const stockMove = (s, i) => stockPrice(s, i) / quote(s, i, s.day - 1).p - 1;
  const stockValue = s => Object.keys(s.port || {}).reduce((a, i) => a + s.port[i] * stockPrice(s, i), 0);
  const stockNews = s => {
    const city = quote(s, 0).news;
    if (Math.abs(city) === 2) return [{ dir: Math.sign(city), text: city > 0 ? 'The whole market is rallying. Nobody is sure why, and nobody is asking.' : 'The whole market is falling. Everybody says they saw it coming.' }];
    return STOCKS.map((k, i) => ({ i, dir: quote(s, i).news, text: `${k.name} ${quote(s, i).news > 0 ? k.up : k.down}.` })).filter(n => n.dir);
  };
  // Smarts gives you an opinion about tomorrow that is right more often than not
  const readOdds = s => 0.5 + lv(s, 'smarts') * 0.03;
  function read(s, i) {
    if (!lv(s, 'smarts') || s.day >= s.days) return 0;
    const real = quote(s, i, s.day + 1).p >= stockPrice(s, i) ? 1 : -1;
    return stream(hash(s.seed, s.day, i, 903))() < readOdds(s) ? real : -real;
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
  const goods = s => s.mode === 'classic' ? CLASSIC : MODERN;
  const placeIds = s => s.mode === 'classic' ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6, 7];
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const carried = s => sum(s.inv);
  const gunCount = s => sum(s.guns);
  const capacity = s => s.coat + s.crew * 10 + lv(s, 'str') * 3;
  const used = s => carried(s) + (s.mode === 'classic' ? 0 : gunCount(s) * GUN_SPACE); // classic guns shrink the coat itself
  const free = s => Math.max(0, capacity(s) - used(s));
  const net = s => s.cash + s.bank - s.debt + stockValue(s);
  const atCost = (o, c) => Object.keys(o).reduce((a, g) => a + o[g] * (c[g] || 0), 0);
  const worth = s => Math.round(net(s) + atCost(s.inv, s.cost) + atCost(s.stash, s.stashCost)); // goods valued at what they cost
  const rank = n => RANKS.find(r => n >= r[0])[1];
  const score = n => n <= 0 ? 0 : Math.min(100, Math.round(Math.sqrt(n / 31.5)));
  function services(s) {
    const sv = PLACES[s.at].sv;
    return s.mode === 'classic' ? sv.filter(x => x === 'shark' || x === 'bank' || x === 'stash') : [...sv, 'talk'];
  }

  /* A market is a pure function of seed, day and place, so a tip about tomorrow is really true. */
  function market(s, day, at) {
    const f = stream(hash(s.seed, day, at, 77)), G = goods(s), p = {}, news = [];
    if (s.mode === 'classic') {
      for (const g in G) {
        const step = G[g].hi > 4000 ? (g === 'acid' ? 100 : 1) : 10;
        p[g] = Math.round((G[g].lo + f() * (G[g].hi - G[g].lo)) / step) * step;
      }
      const d = day === 1 ? 0 : Math.round(f() * 20);
      const say = (g, dir, text) => news.push({ g, dir, text });
      if (d === 1) { p.ludes = 20; say('ludes', -1, 'Rival dealers are dumping cheap ludes.'); }
      if (d === 2) { p.weed = 122; say('weed', -1, 'Weed prices have bottomed out.'); }
      if (d === 3) { p.heroin = int(f, 850, 1999); say('heroin', -1, 'Pushers are selling heroin cheap.'); }
      if (d === 4 || d === 5) { p.heroin = int(f, 18000, 42999); say('heroin', 1, 'Addicts are paying anything for heroin.'); }
      if (d === 6 || d === 7) { p.coke = int(f, 80000, 139999); say('coke', 1, 'Cops made a big coke bust. Prices are outrageous.'); }
      if (d === 17) { p.acid = int(f, 250, 799); say('acid', -1, 'The market is flooded with homemade acid.'); }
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
        news.push({ g, dir: 1, text: f() < 0.5 ? `Big ${G[g].name.toLowerCase()} bust. Buyers are paying four times the usual.` : `The block is dry. ${G[g].name} is going for ridiculous money.` });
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
    return { p, news, d: 0 };
  }

  /* ---------- setup ---------- */
  function create({ mode = 'modern', days = 30, seed = (Math.random() * 4294967296) >>> 0, daily = null, pick = false } = {}) {
    const s = {
      v: 1, mode, days, seed, daily, r: hash(seed, 5), day: 1, at: 0,
      cash: 2000, bank: 0, debt: mode === 'classic' ? 5000 : 5500,
      coat: 100, crew: 0, hp: 100, heat: 0, inv: {}, cost: {}, guns: {}, stash: {}, stashCost: {},
      prices: {}, news: [], seen: {}, log: [], hist: [], tips: [], q: [], fight: null,
      cop: 0, warned: false, borrowed: false, over: null,
      stats: { profit: 0, best: 0, bestText: '', trades: 0, wins: 0 }
    };
    upgrade(s);
    if (pick && s.sk) s.q.push({ k: 'pick', title: 'Who were you before this?' });
    arrive(s);
    s.hist.push(worth(s));
    return s;
  }
  function arrive(s) {
    const m = market(s, s.day, s.at);
    s.prices = m.p; s.news = m.news; s.borrowed = false;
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
    s.hp = Math.max(0, s.hp); s.over = { how, dead: true, net: net(s) }; s.fight = null; s.q = []; s.hist.push(net(s)); }

  /* ---------- travelling ---------- */
  function travel(s, to) {
    s.day++;
    s.debt = Math.floor(s.debt * (1 + debtRate(s)) + 1e-6);
    s.bank = Math.floor(s.bank * (s.mode === 'classic' ? 1.06 : 1.05));
    const laylow = to === s.at;
    s.at = to;
    if (s.mode === 'modern') {
      heat(s, laylow ? -35 : -6);
      s.hp = Math.min(maxHp(s), s.hp + (laylow ? 15 : 0) + HOMES[s.home].heal);
      s.energy = maxEnergy(s);
    }
    const m = arrive(s);
    s.hist.push(worth(s));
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
    if (d === 14) smoke(s);
    if (d === 15 && s.cash >= 300) ask(s, 'coat', 'Bigger trench coat?', 'Ten more pockets for $200.', 'Buy it', 'Pass', { price: 200, n: 10 }, 'coat');
    if (d === 16 && free(s) >= 8) {
      const g = ['ludes', 'speed', 'weed', 'acid', 'heroin'][int(f, 0, 4)], n = int(f, 1, 7);
      add(s, g, n, 0);
      say(s, 'Found on the train', `A dead dude on the last car was holding ${n} ${CLASSIC[g].name.toLowerCase()}. Now you are.`, 'good', 'find');
    }
  }
  function smoke(s) {
    ask(s, 'smoke', 'Smells like good stuff', 'Somebody left weed on the seat. It smells a little like weedkiller. Smoke it?', 'Smoke it', 'Leave it', {}, 'smoke');
  }

  function modernEvent(s, laylow) {
    const f = R(s), P = PLACES[s.at], G = MODERN;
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
    // Police: weight rises with heat and local police presence, and needs something to find
    const load = carried(s);
    let cops = 0.02 + s.heat * 0.005 * (0.5 + P.cops / 100);
    if (load < 10) cops *= 0.25;
    if (laylow) cops *= 0.3;
    cops *= 1 - kar(s) * 0.004; // 40% fewer at the top, 40% more at the bottom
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
      if (kar(s) <= -20) say(s, 'Wrong passenger', 'A mugger picks you, sees who you are, and gets off at the next stop. It is not a station.', 'good', 'mug');
      else if (f() < lv(s, 'str') * 0.08 + Math.max(0, kar(s)) * 0.005) say(s, 'Wrong passenger', 'A mugger picks you, takes a better look, and apologizes.', 'good', 'mug');
      else if (lost > 0) { s.cash -= lost; say(s, 'Mugged on the Metro', `They got $${lost.toLocaleString('en-US')} before the doors closed.`, 'bad', 'mug'); }
    } else if (r < 26) {
      const n = int(f, 3, 7), g = randomHeld(s, f, n);
      if (g && f() < 0.5 - kar(s) * 0.005) { take(s, g, n); say(s, 'You run into a friend', `They are having a rough week. You hand over ${n} ${G[g].name.toLowerCase()}.`, 'plain', 'friend'); }
      else if (free(s) >= n) { const h = Object.keys(G)[int(f, 0, 11)]; add(s, h, n, 0); say(s, 'You run into a friend', `They owed you one. You get ${n} ${G[h].name.toLowerCase()}.`, 'good', 'friend'); }
    } else if (r < 36) {
      const n = int(f, 3, 7), g = randomHeld(s, f, n);
      if (g && f() < lv(s, 'agi') * 0.08) say(s, 'Police dogs', 'They chase you. You are faster than the dogs. The dogs seem hurt by it.', 'good', 'dog');
      else if (g) { take(s, g, n); say(s, 'Police dogs', `They chase you ${int(f, 3, 7)} blocks. You drop ${n} ${G[g].name.toLowerCase()} on the way.`, 'bad', 'dog'); }
    } else if (r < 46) {
      const n = int(f, 3, 7);
      if (free(s) >= n) { const h = Object.keys(G)[int(f, 0, 11)]; add(s, h, n, 0); say(s, 'Found on the train', `A dead dude on the last car was holding ${n} ${G[h].name.toLowerCase()}. Now you are.`, 'good', 'find'); }
    } else if (r < 52) {
      const g = (s.inv.weed || 0) > (s.inv.hash || 0) ? 'weed' : 'hash';
      if (s.inv[g]) { const n = Math.min(s.inv[g], int(f, 2, 6)); take(s, g, n); say(s, 'Mom made brownies', `She found ${n} ${G[g].name.toLowerCase()} in your coat and thought it was oregano. The brownies were great.`, 'plain', 'find'); }
    } else if (r < 56) smoke(s);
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
      if (v) { add(s, g, v, 0); e.sum.push(`Got ${v} ${MODERN[g].name.toLowerCase()}`); } else e.sum.push('No pockets free to take it');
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
      if (f() < (s.mode === 'classic' ? 0.5 : 0.6 + lv(s, 'agi') * 0.03)) { F.done = 'ran'; F.log.push('You lost them in an alley.'); heat(s, 5); }
      else { F.log.push('You can\'t shake them.'); copsFire(s); }
      return;
    }
    if (what === 'drop') { // modern: ditch the goods and walk
      s.inv = {}; s.cost = {}; F.done = 'dropped'; F.log.push('You empty the coat into a storm drain. They lose interest.'); heat(s, -20);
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
        if (e.id === 'smoke') die(s, 'It was weedkiller. You saw some wonderful things, briefly.', true);
      }
      return true;
    }
    const G = goods(s), n = a.n, sv = services(s);
    switch (a.t) {
      case 'buy': {
        const p = s.prices[a.g];
        if (!p || !whole(n) || n > maxBuy(s, a.g)) return false;
        s.cash -= p * n; add(s, a.g, n, p); s.stats.trades++; return true;
      }
      case 'sell': {
        const p = sellPrice(s, a.g), have = s.inv[a.g] || 0;
        if (!p || !whole(n) || n > have) return false;
        const gain = Math.round((p - s.cost[a.g]) * n);
        s.cash += p * n; s.stats.profit += gain; s.stats.trades++;
        if (gain > s.stats.best) { s.stats.best = gain; s.stats.bestText = `${n} ${G[a.g].name.toLowerCase()} in ${PLACES[s.at].name}, day ${s.day}`; }
        heat(s, Math.min(18, 2 + Math.log10(1 + p * n / 1000) * 5));
        take(s, a.g, n); return true;
      }
      case 'dump': if (!whole(n) || n > (s.inv[a.g] || 0)) return false; take(s, a.g, n); return true;
      case 'travel':
        if (s.day >= s.days || !placeIds(s).includes(a.to)) return false;
        if (a.to === s.at && s.mode === 'classic') return false;
        travel(s, a.to); return true;
      case 'finish':
        if (s.day < s.days) return false;
        s.over = { how: 'Time is up.', dead: false, net: net(s) }; s.hist.push(net(s)); return true;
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
      default: return s.sk ? daily(s, a, sv) : false;
    }
    return false;
  }
  /* Things that spend the day's energy. s.last tells the screen how it went. */
  function daily(s, a, sv) {
    if (a.t === 'sbuy' || a.t === 'ssell') {
      const i = a.i, n = a.n; if (!STOCKS[i] || !whole(n)) return false;
      const p = stockPrice(s, i), have = s.port[i] || 0;
      if (a.t === 'sbuy') {
        if (n > Math.floor(s.cash / p)) return false;
        s.cash -= n * p; s.portCost[i] = ((s.portCost[i] || 0) * have + n * p) / (have + n); s.port[i] = have + n; return true;
      }
      if (n > have) return false;
      s.stats.stocks = (s.stats.stocks || 0) + Math.round((p - s.portCost[i]) * n); s.cash += n * p; s.port[i] -= n;
      if (!s.port[i]) { delete s.port[i]; delete s.portCost[i]; } return true;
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
  const maxBuy = (s, g) => s.prices[g] ? Math.min(free(s), Math.floor(s.cash / s.prices[g])) : 0;
  const maxBorrow = s => s.borrowed ? 0 : s.mode === 'classic' ? 5000 : Math.max(0, Math.min(5000, 25000 - s.debt));

  root.Game = { PLACES, GUNS, COPS, GUN_SPACE, create, act, market, goods, placeIds, services, capacity, carried, used, free, gunCount, net, rank, score, maxBuy, maxBorrow, tipText, tipPrice, crewPrice, doctorPrice, hash, SKILLS, MAX_SKILL, TRAIN, START, JOBS, HOMES, BET, need, maxHp, maxEnergy, debtRate, sellPrice, trainPrice, job, wrestleStake, wrestleOdds, upgrade, karmaName, node, odds, canChoose, STOCKS, walk, quote, stockPrice, stockMove, stockValue, stockNews, readOdds, read, donation, robOdds, gunPrice };
  if (typeof module !== 'undefined') module.exports = root.Game;
})(typeof window !== 'undefined' ? window : globalThis);
