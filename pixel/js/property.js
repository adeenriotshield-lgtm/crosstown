/* Real estate: every home and shop you can buy, what it is worth, and what it earns. No drawing here. Free roam only. */
(function (root) {
  'use strict';
  const G = typeof module !== 'undefined' ? require('../../street/engine.js') : root.Game;

  // What each size of home gives you when you live there, and how much it can hold
  const HOME = [null, { name: 'Bungalow', energy: 4, heal: 6, box: 60, rent: .014 }, { name: 'Family house', energy: 5, heal: 12, box: 150, rent: .013 }, { name: 'Villa', energy: 6, heal: 20, box: 400, rent: .012 }, { name: 'Mansion', energy: 8, heal: 35, box: 1000, rent: .01 }];
  const SHOP = [null, { name: 'Storefront', box: 120, rent: .018 }, { name: 'Corner building', box: 350, rent: .017 }, { name: 'Commercial block', box: 1200, rent: .016 }];
  /* at: neighborhood, k: home or shop, t: size, x and y: where it stands (shut: it takes over an empty shop on the main street instead) */
  const LIST = [
    { id: 'boyle1', at: 0, k: 'home', t: 1, name: '12 Soto Street', price: 45000, x: 58, y: 690 },
    { id: 'boyle2', at: 0, k: 'home', t: 1, name: '18 Soto Street', price: 62000, x: 184, y: 690 },
    { id: 'boyle3', at: 0, k: 'home', t: 2, name: 'Mariachi Corner', price: 210000, x: 1290, y: 690 },
    { id: 'boyle4', at: 0, k: 'shop', t: 1, name: 'First Street', price: 85000, x: 186, y: 336, c: '#c8583c' },
    { id: 'boyle5', at: 0, k: 'shop', t: 2, name: 'Old Brewery', price: 360000, x: 1370, y: 336, c: '#8a5c34' },
    { id: 'holly1', at: 1, k: 'home', t: 2, name: 'Vine Cottage', price: 420000, x: 70, y: 700 },
    { id: 'holly2', at: 1, k: 'home', t: 3, name: 'Starlet Villa', price: 1650000, x: 1344, y: 700, lot: 1 },
    { id: 'holly3', at: 1, k: 'shop', t: 1, name: 'Old record shop', price: 230000, shut: 'Records', c: '#3f3a58' },
    { id: 'holly4', at: 1, k: 'shop', t: 2, name: 'Sunset Corner', price: 880000, x: 168, y: 336, c: '#d9668a' },
    { id: 'griff1', at: 2, k: 'home', t: 1, name: "Ranger's Cabin", price: 95000, x: 120, y: 690, lot: 1 },
    { id: 'griff2', at: 2, k: 'home', t: 3, name: 'Canyon Villa', price: 1250000, x: 1344, y: 690, lot: 1 },
    { id: 'griff3', at: 2, k: 'shop', t: 1, name: 'Trail Cafe', price: 150000, x: 1300, y: 336, c: '#5a8a3e', lot: 1 },
    { id: 'down1', at: 3, k: 'home', t: 2, name: 'Spring Street Lofts', type: 'Loft', price: 680000, x: 120, y: 700, tall: 3 },
    { id: 'down2', at: 3, k: 'home', t: 4, name: 'Skyline Penthouse', type: 'Penthouse', price: 5200000, x: 1344, y: 700, tall: 4, lot: 1 },
    { id: 'down3', at: 3, k: 'shop', t: 2, name: 'Broadway Offices', price: 1200000, x: 120, y: 336, c: '#3f7fb0' },
    { id: 'down4', at: 3, k: 'shop', t: 3, name: 'Grand Tower', price: 9500000, x: 1344, y: 336, c: '#c8a03c', tall: 6, lot: 1 },
    { id: 'monica1', at: 4, k: 'home', t: 2, name: 'Ocean Avenue', price: 900000, x: 70, y: 700 },
    { id: 'monica2', at: 4, k: 'home', t: 3, name: 'Palisade Villa', price: 3200000, x: 120, y: 336, lot: 1 },
    { id: 'monica3', at: 4, k: 'home', t: 4, name: 'Bluff House', price: 8500000, x: 1344, y: 700, lot: 1 },
    { id: 'monica4', at: 4, k: 'shop', t: 1, name: 'Old surf shop', price: 320000, shut: 'Surf shop', c: '#3fa3a0' },
    { id: 'monica5', at: 4, k: 'shop', t: 1, name: 'Old ice cream parlor', price: 290000, shut: 'Ice cream', c: '#e88ab0' },
    { id: 'venice1', at: 5, k: 'home', t: 1, name: 'Canal Bungalow', price: 155000, x: 58, y: 700 },
    { id: 'venice2', at: 5, k: 'home', t: 2, name: 'Rose Avenue', price: 540000, x: 186, y: 700 },
    { id: 'venice3', at: 5, k: 'home', t: 3, name: 'Boardwalk Villa', price: 1950000, x: 1344, y: 700, lot: 1 },
    { id: 'venice4', at: 5, k: 'shop', t: 1, name: 'Old skate shop', price: 250000, shut: 'Boards', c: '#7a5bb0' },
    { id: 'venice5', at: 5, k: 'shop', t: 2, name: 'Abbot Corner', price: 780000, x: 168, y: 336, c: '#3f9a6a' },
    { id: 'west1', at: 6, k: 'home', t: 1, name: 'Campus Bungalow', price: 135000, x: 58, y: 690 },
    { id: 'west2', at: 6, k: 'home', t: 2, name: 'Faculty House', price: 490000, x: 186, y: 690 },
    { id: 'west3', at: 6, k: 'home', t: 4, name: 'Holmby Mansion', price: 6800000, x: 1344, y: 690, lot: 1 },
    { id: 'west4', at: 6, k: 'shop', t: 1, name: 'Old book shop', price: 260000, shut: 'Books', c: '#8a5c34' },
    { id: 'west5', at: 6, k: 'shop', t: 2, name: 'Village Corner', price: 940000, x: 168, y: 336, c: '#c8583c' },
    { id: 'beach1', at: 7, k: 'home', t: 1, name: 'Harbor Cottage', price: 72000, x: 60, y: 700 },
    { id: 'beach2', at: 7, k: 'shop', t: 1, name: 'Old fish market', price: 110000, shut: 'Fish', c: '#3f7fb0' },
    { id: 'beach3', at: 7, k: 'shop', t: 3, name: 'Pier 9 Warehouse', type: 'Warehouse', price: 1500000, x: 1344, y: 336, c: '#e8a03c', lot: 1 }
  ];
  const BY = Object.fromEntries(LIST.map(p => [p.id, p])), FEE = .06, FIX = { most: 3, cost: .2, value: .2, rent: .35 };
  const kind = id => (BY[id].k === 'home' ? HOME : SHOP)[BY[id].t], typeName = id => BY[id].type || kind(id).name;
  const mine = (s, id) => s.own && s.own[id] || null, owned = s => Object.keys(s.own || {}).filter(id => BY[id]), sum = o => Object.values(o).reduce((a, b) => a + b, 0);

  /** How dear a neighborhood is today: a slow climb with long waves on it, different for each place and each game. 1 is where it started. */
  function level(s, at, day = s.day) { const h = G.hash(s.seed, at, 971), wave = x => .14 * Math.sin(x / (16 + h % 13) + (h >>> 8) % 628 / 100); return 1 + .0012 * Math.min(day - 1, 1500) + wave(day) - wave(1); }
  const round = n => n >= 1e6 ? Math.round(n / 5000) * 5000 : n >= 1e5 ? Math.round(n / 500) * 500 : Math.round(n / 100) * 100;
  const value = (s, id) => { const o = mine(s, id); return round(BY[id].price * level(s, BY[id].at) * (1 + FIX.value * (o ? o.up : 0))); };
  const rent = (s, id) => { const o = mine(s, id); return Math.round(BY[id].price * kind(id).rent * (1 + FIX.rent * (o ? o.up : 0)) / 10) * 10; };
  const income = s => owned(s).reduce((a, id) => a + (s.own[id].let ? rent(s, id) : 0), 0), worth = s => owned(s).reduce((a, id) => a + value(s, id), 0);
  const fixPrice = (s, id) => round(BY[id].price * level(s, BY[id].at) * FIX.cost), sellPrice = (s, id) => Math.floor(value(s, id) * (1 - FEE));
  const funds = s => s.cash + s.bank, room = (s, id) => kind(id).box - sum(mine(s, id).inv), full = (s, id) => sum(mine(s, id).inv);
  const pay = (s, n) => { const c = Math.min(s.cash, n); s.cash -= c; s.bank -= n - c; };
  const whole = n => Number.isSafeInteger(n) && n > 0;
  const home = s => { const id = s.res; if (!id || !mine(s, id)) return null; const k = kind(id); return { energy: k.energy, heal: k.heal + 5 * s.own[id].up }; };
  // Moving changes how much energy you have to spend today
  const move = (s, id) => { const was = G.maxEnergy(s); s.res = id; s.energy = Math.max(0, Math.min(G.maxEnergy(s), s.energy + G.maxEnergy(s) - was)); };

  function act(s, a) {
    const p = BY[a.id]; if (!s.roam || !p || (p.at !== s.at && ['pbuy', 'pput', 'ptake'].includes(a.t))) return false; // the rest can be done by phone
    const o = mine(s, p.id), n = a.n;
    if (a.t === 'pbuy') {
      const c = value(s, p.id); if (o || funds(s) < c) return false;
      pay(s, c); s.own = s.own || {}; s.own[p.id] = { up: 0, let: true, paid: c, day: s.day, inv: {}, cost: {} };
      if (p.k === 'home' && kind(p.id).energy > G.maxEnergy(s)) { s.own[p.id].let = false; move(s, p.id); } return true; // better than where you sleep now, so you move in
    }
    if (!o) return false;
    if (a.t === 'psell') { if (full(s, p.id)) return false; const c = sellPrice(s, p.id); if (s.res === p.id) move(s, null); delete s.own[p.id]; s.cash += c; s.stats.estate = (s.stats.estate || 0) + c - o.paid; return true; }
    if (a.t === 'pfix') { const c = fixPrice(s, p.id); if (o.up >= FIX.most || funds(s) < c) return false; pay(s, c); o.up++; o.paid += c; return true; }
    if (a.t === 'plive') { if (p.k !== 'home' || s.res === p.id) return false; const old = mine(s, s.res); if (old && !full(s, s.res)) old.let = true; o.let = false; move(s, p.id); return true; }
    if (a.t === 'plet') { if (o.let) { o.let = false; return true; } if (full(s, p.id)) return false; if (s.res === p.id) move(s, null); o.let = true; return true; }
    if (a.t === 'pput') { if (o.let || !whole(n) || n > Math.min(s.inv[a.g] || 0, room(s, p.id))) return false; const had = o.inv[a.g] || 0; o.cost[a.g] = ((o.cost[a.g] || 0) * had + s.cost[a.g] * n) / (had + n); o.inv[a.g] = had + n; if (!(s.inv[a.g] -= n)) { delete s.inv[a.g]; delete s.cost[a.g]; } return true; }
    if (a.t === 'ptake') { if (!whole(n) || n > Math.min(o.inv[a.g] || 0, G.free(s))) return false; const had = s.inv[a.g] || 0; s.cost[a.g] = ((s.cost[a.g] || 0) * had + o.cost[a.g] * n) / (had + n); s.inv[a.g] = had + n; if (!(o.inv[a.g] -= n)) { delete o.inv[a.g]; delete o.cost[a.g]; } return true; }
    return false;
  }
  function night(s) { s.rent = income(s); s.bank += s.rent; if (s.rent) s.stats.rent = (s.stats.rent || 0) + s.rent; }
  Object.assign(G.EXT, { act, night, net: s => s.own ? worth(s) : 0, home });
  root.Estate = { LIST, BY, HOME, SHOP, FEE, FIX, kind, typeName, mine, owned, level, value, rent, income, worth, fixPrice, sellPrice, funds, room, full };
  if (typeof module !== 'undefined') module.exports = root.Estate;
})(typeof window !== 'undefined' ? window : globalThis);
