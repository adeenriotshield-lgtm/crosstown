/* Cars of your own: buying, stealing for keeps, the garage, the trunk, paint, dents and the police pound. A better car only means a bigger trunk.
   The trunk counts as pockets while the car is where you are, so everything else in the game keeps working the same. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined', G = root.Game || require('../../street/engine.js'), ES = root.Estate || require('./property.js'), EXT = G.EXT;
  const TYPES = [
    { name: 'Old beater', kind: '', price: 8000, trunk: 20, text: 'It starts on most days.' }, { name: 'Hatchback', kind: 'hatch', price: 30000, trunk: 40, text: 'The back seats fold down.' }, { name: 'Pickup', kind: 'pick', price: 90000, trunk: 70, text: 'Throw it in the back.' },
    { name: 'Van', kind: 'van', price: 220000, trunk: 110, text: 'No windows, no questions.' }, { name: 'Box truck', kind: 'truck', price: 500000, trunk: 160, text: 'Moves a whole warehouse.' }
  ];
  const COLORS = ['#e04a3c', '#3f7fb0', '#f0b040', '#e8e0d4', '#4f9a6a', '#7a5bb0', '#4a4a5c', '#d9668a'], AT = { garage: 0, carlot: 3, chop: 7 }, MOST = 6, FEE = { bring: 300, paint: 500 }, POUND = 3;
  const usd = n => '$' + Math.round(n).toLocaleString('en-US'), cars = s => s.cars || [], get = (s, id) => cars(s).find(c => c.id === id) || null, ride = s => get(s, s.ride), here = s => { const c = ride(s); return c && !c.imp && c.at === s.at ? c : null; };
  const spots = s => Math.min(MOST, 1 + ES.owned(s).filter(id => ES.BY[id].k === 'home').length), size = c => c ? TYPES[c.t].trunk : 0, base = s => G.capacity(s) - (s.trunk || 0), fits = (s, c) => G.used(s) <= base(s) + size(c);
  const worth = c => Math.round(TYPES[c.t].price * .6 * (1 - .4 * c.dmg / 100) / 100) * 100, fix = c => c.dmg ? Math.max(200, Math.round(TYPES[c.t].price * .15 * c.dmg / 100 / 50) * 50) : 0, bail = c => Math.max(1500, Math.round(TYPES[c.t].price * .2 / 100) * 100), plates = t => TYPES[t].price / 2;
  const pay = (s, n) => { if (s.cash + s.bank < n) return false; const c = Math.min(s.cash, n); s.cash -= c; s.bank -= n - c; return true; }, heat = (s, n) => { s.heat = Math.max(0, Math.min(100, (s.heat || 0) + n)); };
  /** What a delivery pays: the longer you are in the game, the better the packages */
  const fare = s => 1500 + Math.min(120, s.day) * 50;
  /** The trunk is part of what you can carry only while the car is here */
  function sync(s) { const n = size(here(s)), d = n - (s.trunk || 0); if (d) { s.coat += d; s.trunk = n; } }
  /** Can you leave without the car, or with this one? */
  const canGo = (s, id) => !s.cars || !here(s) || id === s.ride || fits(s, null);
  function add(s, t, c) { s.cars = cars(s); const o = { id: 'c' + (s.carN = (s.carN || 0) + 1), t, c, mark: 0, dmg: 0, at: s.at, imp: 0 }; s.cars.push(o); if (!here(s) || fits(s, o) && size(o) > size(here(s))) s.ride = o.id; return o; }
  /** The police take it, and what was in the trunk with it */
  function seize(s, c) { c.imp = s.day + POUND; sync(s); let over = G.used(s) - G.capacity(s), lost = 0; for (const g of Object.keys(s.inv)) { const n = Math.min(over, s.inv[g]); if (n <= 0) continue; over -= n; lost += n; if (!(s.inv[g] -= n)) { delete s.inv[g]; delete s.cost[g]; } } s.towed = { name: TYPES[c.t].name, lost }; }

  const DO = {
    cbuy(s, a) { const T = TYPES[a.i]; if (!Number.isInteger(a.i) || !T || s.at !== AT.carlot || cars(s).length >= spots(s) || !COLORS.includes(a.c) || !pay(s, T.price)) return false; add(s, a.i, a.c); return true; },
    /** A car that is not yours, at the chop shop: money for it, or new plates */
    cchop(s, a) { const van = a.kind === 'van'; if (s.at !== AT.chop || !['', 'van', 'taxi'].includes(a.kind) || s.chop === s.day) return false; if (a.keep) { const t = van ? 3 : 1; if (cars(s).length >= spots(s) || !/^#[0-9a-f]{6}$/i.test(a.c) || !pay(s, plates(t))) return false; add(s, t, a.c); } else s.cash += van ? 3500 : 1500; s.chop = s.day; heat(s, 8); return true; },
    cride(s, a) { const c = get(s, a.id); if (!c || c.imp || c.id === s.ride && c.at === s.at || !fits(s, c)) return false; if (c.id === s.ride && !pay(s, FEE.bring)) return false; s.ride = c.id; c.at = s.at; return true; },
    csell(s, a) { const c = get(s, a.id); if (!c || c.imp || c === here(s) && !fits(s, null)) return false; s.cash += worth(c); s.cars = cars(s).filter(x => x !== c); if (s.ride === c.id) s.ride = null; return true; },
    cfix(s, a) { const c = get(s, a.id); if (!c || c.imp || !c.dmg || !pay(s, fix(c))) return false; c.dmg = 0; return true; },
    cpaint(s, a) { const c = get(s, a.id); if (!c || c.imp || !(COLORS.includes(a.c) && a.c !== c.c || a.mark !== undefined && !!s.gang && !!a.mark !== !!c.mark) || !pay(s, FEE.paint)) return false; if (a.c) c.c = a.c; if (a.mark !== undefined) c.mark = a.mark ? 1 : 0; return true; },
    cbail(s, a) { const c = get(s, a.id); if (!c || !c.imp || !pay(s, bail(c))) return false; c.imp = 0; c.at = -1; return true; },
    cdent(s, a) { const c = here(s); if (!c || c.dmg >= 100 || !(a.n > 0)) return false; c.dmg = Math.min(100, c.dmg + Math.min(15, Math.round(a.n))); return true; },
    cjob(s) { if (!here(s) || s.cjob === s.day) return false; s.cjob = s.day; s.cjobOn = 1; return true; },
    cdone(s) { if (!s.cjobOn || s.cjob !== s.day || !here(s)) return false; s.cjobOn = 0; s.cash += fare(s); s.stats.runs = (s.stats.runs || 0) + 1; return true; },
    clate(s) { if (!s.cjobOn) return false; s.cjobOn = 0; return true; }
  };
  const act0 = EXT.act, night0 = EXT.night, net0 = EXT.net, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  EXT.act = (s, a) => has(DO, a.t) ? !!s.roam && !!s.sk && !s.brawl && DO[a.t](s, a) : act0(s, a);
  EXT.net = s => net0(s) + cars(s).reduce((n, c) => n + (c.imp ? 0 : worth(c)), 0);
  EXT.night = s => {
    if (s.trunk) { s.coat -= s.trunk; s.trunk = 0; } night0(s); s.cjobOn = 0; if (!s.cars) return; // the coat is a coat again while the day is made; the trunk comes back after
    for (const c of cars(s).filter(c => c.imp)) if (s.day > c.imp) { s.cars = s.cars.filter(x => x !== c); if (s.ride === c.id) s.ride = null; (s.wars = s.wars || []).push([`Nobody picked up your ${TYPES[c.t].name.toLowerCase()}. The police sold it.`, 'dn']); } else if (s.day === c.imp) (s.wars = s.wars || []).push([`Last day to get your ${TYPES[c.t].name.toLowerCase()} back from the police.`, 'dn']);
  };
  /* Travelling and police fights are the engine's own, so they are watched from outside. a.car: the car you drive there; a.night: it only got late */
  const act1 = G.act;
  G.act = (s, a) => {
    if (!s.roam || !a) return act1(s, a); const c = here(s), away = a.t === 'travel' && !a.night && a.to !== s.at, F = s.fight, was = F && F.car; if (away && !canGo(s, a.car)) return false; const by = away && c && a.car === c.id && c.dmg < 100 ? c : null; if (away && a.car && !by) return false;
    const r = act1(s, a); if (!r) return r; if (by) { by.at = a.to; if (s.fight && !s.fight.done) s.fight.car = by.id; }
    if (was && a.t === 'fight' && (!s.fight || s.fight.done === 'dropped')) { const x = get(s, was); if (x && !x.imp) seize(s, x); } if (s.cars) sync(s); return r;
  };
  root.Cars = { TYPES, COLORS, AT, MOST, FEE, POUND, cars, get, ride, here, spots, size, base, fits, worth, fix, bail, plates, fare, canGo, sync, usd };
  if (node) module.exports = root.Cars;
})(typeof window !== 'undefined' ? window : globalThis);
