/* The game itself: the run, the menus on screen, the money display, keys, mouse and touch, saving. */
(function (root) {
  'use strict';
  const G = root.Game, W = root.World, A = root.Sound, Pg = root.Pages, ES = root.Estate, BZ = root.Biz, X = Pg.X, Pe = root.People, R = root.Rooms, Th = root.Things, { pic, P } = root.Skin, { mk, box, oval, line, label, sh, mix } = root.Paint, { usd, short } = Pg;
  const $ = (q, e = document) => e.querySelector(q), KEY = 'crosstown.pixel.v1', now = () => performance.now(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), me = W.me;
  const localDay = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const ui = $('#ui'), hudEl = $('#hud'), pops = $('#pops'), news = $('#news');

  /* ---------- saving ---------- */
  const blank = { game: null, hour: 9, scores: [], known: [], texts: [], textRun: 0, textDay: 0, mode: 'modern', slot: '', other: null, tut: 0, run: {}, set: { fx: .8, music: .5, shake: true, hints: true, night: true, zoom: 0 } };
  let D; try { D = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage blocked */ } D = Object.assign({}, blank, D && typeof D === 'object' ? D : {}); D.set = Object.assign({}, blank.set, D.set); X.D = D;
  // two games are kept apart, so a timed run never wipes your city: 'roam' and 'timed'. D holds the one being played, D.other the other.
  const LIVE = ['game', 'hour', 'run', 'texts', 'textRun', 'textDay'], old = g => g && g.v === 1 ? G.upgrade(g) : null;
  if (!D.slot) { const g = old(D.game); if (g && g.mode === 'modern' && !g.daily) G.endless(g); D.slot = g && !g.roam ? 'timed' : 'roam'; } // a game from before free roam carries on in it
  const peek = X.peek = slot => { const g = D.slot === slot ? D.game : D.other && D.other.game; return g && g.v === 1 && !g.over ? g : null; };
  function load(slot) { if (D.slot !== slot) { const now = {}, next = D.other || {}; for (const k of LIVE) { now[k] = D[k]; D[k] = next[k] !== undefined ? next[k] : JSON.parse(JSON.stringify(blank[k])); } D.other = now; D.slot = slot; } S = X.S = old(D.game); }
  let S = old(D.game), V = null, mode = 'title', busy = false, spotAt = null, road = false, late = null; X.S = S;
  function save() { D.game = S && !S.over ? S : null; if (S && S.known) D.known = [...new Set([...D.known, ...S.known])]; if (mode === 'play') D.hour = W.hour; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* storage blocked */ } }
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); A.hush(document.hidden); });

  /* ---------- playing by the rules in engine.js ---------- */
  function act(a, snd) { const e = S.energy; if (!G.act(S, a)) return false; if (S.energy < e) W.hour = Math.min(W.late || 26, W.hour + 1.5); if (S.over) finish(); else if (snd) A.play(snd); if (S.sk) W.agi = S.sk.agi.lv; rankUp(); save(); hud(); return true; }
  const worth = X.worth = () => { const c = (o, p) => Object.keys(o).reduce((a, g) => a + o[g] * (p[g] || 0), 0); return Math.round(G.net(S) + c(S.inv, S.cost) + c(S.stash, S.stashCost) + ES.owned(S).reduce((a, id) => a + c(S.own[id].inv, S.own[id].cost), 0) + (S.sk ? (S.lab.batch ? S.lab.batch.n * S.lab.batch.cost : 0) + Object.keys(S.parts).reduce((a, i) => a + S.parts[i] * G.partPrice(S, i), 0) : 0)); };
  const modeName = X.modeName = x => x.roam ? 'Free roam' : x.daily ? 'Daily' : x.mode === 'classic' ? "Classic '84" : x.days > 30 ? 'Long haul' : 'Modern', best = () => D.scores.find(x => modeName(x) === modeName(S));
  const RANK = [1, 25000, 100000, 400000, 1e6, 3e6, 1e7, 5e7, 2.5e8, 1e9];
  function rankUp() { const n = G.net(S), r = D.run; if (r.top === undefined) r.top = n; if (n > r.top) { if (n > 0 && G.rank(n) !== G.rank(r.top)) { pop(G.rank(n), 'big'); A.play('rank'); W.coins(30); } r.top = n; } }
  function finish() {
    const n = S.over.net, old = best(); late = { old: old ? old.n : null }; D.scores.push({ n, roam: S.roam ? 1 : 0, mode: S.mode, days: S.days, day: S.day, dead: S.over.dead, daily: S.daily, at: localDay(), id: S.seed, h: S.hist.map(Math.round) }); D.scores.sort((a, b) => b.n - a.n); D.scores = D.scores.slice(0, 50);
    V = null; mode = 'end'; A.play(S.over.dead ? 'bad' : 'end'); A.music('night');
  }
  function start(kind) {
    const daily = kind === 'daily', o = { pick: true, known: D.known }; load(kind === 'roam' ? 'roam' : 'timed');
    S = X.S = G.create(daily ? { ...o, mode: 'modern', seed: G.hash(localDay(), 3), daily: localDay() } : { ...o, roam: kind === 'roam', mode: kind === 'classic' ? 'classic' : 'modern', days: kind === 'long' ? 60 : 30 });
    D.run = {}; D.hour = 9; D.tut = 0; news.innerHTML = ''; play(); A.play('ride');
  }
  function play() {
    mode = 'play'; V = null; W.pan = null; W.classic = S.mode === 'classic'; W.agi = S.sk ? S.sk.agi.lv : 0; W.late = D.set.night ? 26 : 16.5; W.hour = Math.min(W.late, D.hour || 9); me.look = Pe.walker(Pe.me(S.who)); rankUp(); W.enter(S.at); fit(); road = false;
    document.body.classList.add('on'); A.music(W.hour > 19 ? 'night' : 'day'); morning(); save(); render();
  }
  function title() { if (S && S.over) S = X.S = null; save(); mode = 'title'; load('roam'); W.room = null; V = null; document.body.classList.remove('on'); news.innerHTML = ''; W.classic = false; W.enter(3); W.pan = { x: 620, y: 470, t: 0 }; fit(); W.stars = 0; W.hour = 17.7; W.late = 17.7; W.frozen = false; A.music('day'); render(); }

  /* ---------- the phone ---------- */
  const text = (w, t, mine) => { D.texts.push({ w, t, day: S.day, me: mine ? 1 : 0, new: mine ? 0 : 1 }); D.texts = D.texts.slice(-160); };
  const unread = X.unread = w => D.texts.filter(t => t.new && (w === undefined || t.w === w)).length;
  function morning() { // who writes to you today
    if (D.textRun !== S.seed || S.day < D.textDay) { D.texts = []; D.textRun = S.seed; D.textDay = 0; } if (D.textDay >= S.day || S.over) return; D.textDay = S.day; const was = unread(), owe = usd(S.debt);
    if (!D.texts.some(t => t.w === S.at)) text(S.at, `Heard you are in ${G.PLACES[S.at].name}. I am the one to see here. Text me and I will come to you.`);
    for (const n of S.news) text(S.at, n.text + (n.dir > 0 ? ' If you are holding, sell today.' : ' Good day to stock up.'));
    if (S.debt > 0 && (S.day === 1 || S.day % 4 === 0)) text(100, S.day === 1 ? `${owe}. That is what you owe me, and it grows every day. Boyle Heights, when you have it.` : S.day > 12 && S.sk ? `${owe}. I am done waiting. My people are looking for you.` : `${owe} now. Tick tock.`);
    for (const t of S.tips) if (t.day === S.day && t.at !== S.at) text(103, 'Today: ' + G.tipText(S, t));
    if (S.sk) { G.CREWS.forEach((c, i) => { if (G.raided(S, i) && !G.raided(S, i, S.day - 1)) text(103, `${c.name} raided overnight. Their goods will cost more for a few days.`); }); if (G.deal(S) && G.rep(S, G.crewAt(S.at)) >= 25) text(101, 'Got something set aside for you. Come by.'); if (S.lab.batch && S.day === S.lab.batch.ready) text(102, 'Your batch is done. Pick it up in Long Beach.'); }
    if (S.day === S.days) text(103, 'Last day. Sell everything, pay what you owe, then cash out at the Metro.');
    if (unread() > was) setTimeout(() => A.play('phone'), 500); news.innerHTML = ''; if (S.roam && S.rent) { toast(`Rent came in: ${usd(S.rent)}. It is in the bank.`, 'up'); S.rent = 0; } if (S.roam) { if (S.made) toast(`Your ${BZ.all(S).length > 1 ? 'businesses' : 'business'} made ${usd(S.made)}. It is in the bank.`, 'up'); S.made = 0; for (const [t, c] of (S.shops || []).slice(0, 2)) toast(t, c); S.shops = []; } for (const [t, c] of Pg.newsLines()) toast(t, c); if (S.day === S.days) toast('Last day! Sell everything, then cash out at the Metro.', 'dn');
  }
  function quote(w) { const seen = S.seen[w]; if (!seen) return 'Come by and find out.'; const goods = G.goods(S), p = w === S.at ? S.prices : seen.p, L = Object.keys(p).filter(g => p[g] && !goods[g].mix).map(g => [g, (p[g] - goods[g].lo) / (goods[g].hi - goods[g].lo)]).sort((a, b) => a[1] - b[1]), f = g => `${goods[g].name} at ${usd(p[g])}`; return w === S.at ? `Cheap today: ${f(L[0][0])}${L[1] ? ` and ${f(L[1][0])}` : ''}. If you are selling, ${f(L[L.length - 1][0])} is the one.` : `On day ${seen.day} I had ${Pg.listOf(L.slice(0, 2).concat(L.slice(-1)).map(x => f(x[0])))}. It will be different by now.`; }

  /* ---------- little messages ---------- */
  function pop(t, c = '') { const d = document.createElement('div'); d.className = 'pop ' + c; d.textContent = t; pops.append(d); while (pops.children.length > 5) pops.firstChild.remove(); setTimeout(() => d.remove(), c === 'big' ? 2600 : 1700); }
  function toast(t, c = '') { const d = document.createElement('button'); d.className = 'toast ' + c; d.innerHTML = `${pic(P.news, 1)}<span>${t}</span>`; d.onclick = () => d.remove(); news.append(d); while (news.children.length > 4) news.firstChild.remove(); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, 9000 + news.children.length * 900); }

  /* ---------- buying and selling ---------- */
  function sell(g, n) {
    const d = Math.round((G.sellPrice(S, g) - (S.cost[g] || 0)) * n), old = S.stats.best; if (!act({ t: 'sell', g, n })) return false; const r = D.run; r.streak = d > 0 ? (r.streak || 0) + 1 : 0;
    A.play(d >= 0 ? 'sell' : 'bad', r.streak); pop(`${d < 0 ? '-' : '+'}${usd(Math.abs(d))}${r.streak > 1 ? `  ${r.streak} in a row` : ''}`, d < 0 ? 'lose' : 'win'); if (d > 0) W.coins(Math.min(40, 6 + r.streak * 3)); if (S.stats.best > old && old > 0 && d > 0) pop('Best sale yet', 'win'); return true;
  }
  const buy = (g, n) => act({ t: 'buy', g, n }, 'buy');

  /* ---------- opening places ---------- */
  const OPEN = { k: 1 };
  function open(k, more = {}) {
    const keep = V; V = X.V = Object.assign({ k, n: 0 }, more); if (k === 'shark') V.side = S.debt ? 'repay' : 'borrow'; if (k === 'bank') V.side = S.cash || !S.bank ? 'in' : 'out'; if (k === 'casino') V.side = V.side || 'red'; if (k === 'stash') V.side = Object.keys(S.inv).length ? 'in' : 'out'; if (k === 'box') Object.assign(V, { side: Object.keys(S.inv).length ? 'in' : 'out' }, more); if (k === 'lab') Object.assign(V, { b: Math.max(0, S.lab.lv - 1), mix: [], how: 1 }, more);
    if (k === 'metro' && V.to === undefined) V.to = null; if (['shark', 'deal'].includes(k)) V.n = V.side === 'borrow' ? 0 : Pg.limit(); if (k === 'market' && (D.tut === 1 || D.tut === 0)) D.tut = 2; if (!keep) A.play('open'); render(true);
  }
  function close() { if (busy) return; if (V && V.k === 'metro' && V.drive) W.turnBack(); V = X.V = null; A.play('close'); render(); }
  const DOORS = k => k !== 'metro' && (R.KEEPERS[k] || k === 'lab' || k === 'homes');
  const allowed = k => k === 'prop' ? !!S.roam : S.sk || ['metro', 'dealer', 'shark', 'bank', 'stash'].includes(k);
  function use(s) {
    if (busy || V) return; if (W.stars > 0 && s.k !== 'metro') return toast('Lose the police first.', 'dn'); if (W.stars > 0) return toast('Not with the police behind you.', 'dn');
    if (s.k === 'shut' || !allowed(s.k)) { A.play('no'); return toast(s.k === 'prop' ? 'Nobody answers.' : `${s.name} is closed.`); }
    if (s.k === 'prop') { const o = ES.mine(S, s.id), p = ES.BY[s.id]; if (!o || (o.let && p.k === 'home')) return open('estate', { id: s.id }); fade(() => { W.inside(R.build(p.k === 'home' ? 'pad' : 'unit', roomFor(p.id))); spotAt = s; fit(); A.inside(true); }); return A.play('door'); }
    if (s.door && DOORS(s.k)) { fade(() => { W.inside(R.build(s.k, { at: S.at, home: S.home, lab: S.lab && S.lab.lv })); spotAt = s; fit(); A.inside(true); }); A.play('bell'); setTimeout(() => { if (W.room && spotAt === s && !V && !S.q.length) menu(s.k); }, 520); return; }
    menu(s.k);
  }
  const roomFor = id => { const p = ES.BY[id], o = S.own[id], b = o.biz; return { t: p.t, up: o.up, let: o.let, id, at: S.at, seed: p.price / 100, biz: b && b.k, front: b && b.front ? G.CREWS[BZ.crew(id)].color : '' }; };
  const redo = id => { if (W.room && W.room.id === id && S.own[id]) { const back = me.back, x = me.x, y = me.y; W.room = R.build(W.room.kind, roomFor(id)); me.back = back; me.x = x; me.y = y; if (!W.free(x, y, 9, 6)) { me.x = W.room.start.x; me.y = W.room.start.y; } } };
  const menu = k => k === 'pad' || k === 'unit' ? open('estate', { id: W.room.id }) : open(k === 'dealer' ? 'market' : k);
  function leaveRoom() { if (busy || V) return; fade(() => { W.outside(); fit(); A.inside(false); spotAt = null; }); A.play('door'); }
  function fade(fn) { const f = $('#fade'); f.classList.add('on'); W.frozen = true; busy = true; setTimeout(() => { fn(); busy = false; f.classList.remove('on'); render(); }, 150); }
  function talkTo(o) {
    if (!S.sk || S.talked === S.day || !S.energy) { A.play('tap'); return W.say(o, S.sk && !S.energy && S.talked !== S.day ? 'You look tired. Get some rest.' : ['Nice day, huh?', 'Do I know you?', 'I take the Metro. Nobody else does.', 'Have you tried the tacos?', "Sorry, I'm late.", 'That coat has a lot of pockets.', 'My cousin is in a movie. You can see his elbow.', "It's not the heat, it's the helicopters."][Math.random() * 8 | 0]); }
    o.wait = 60; act({ t: 'talk' }, 'tap'); const e = S.q[0]; if (e && e.k === 'story') o.a = Pe.walker(root.Stories.WHO[root.Stories.STORIES[e.id].who]); o.after = 1; render(true); o.wait = 2;
  }

  /* ---------- getting around ---------- */
  function travel(to, drive) {
    if (busy) return; const from = S.at, car = drive && me.car, stay = to === from; V = X.V = null; busy = true; road = !!drive; W.stars = 0; A.play(stay ? 'good' : drive ? 'engine' : 'ride'); if (!act({ t: 'travel', to })) { busy = false; return render(); }
    ride.on = { t: now(), to, car, stay, len: matchMedia('(prefers-reduced-motion: reduce)').matches ? 350 : 1250 }; render(); if (S.over) mode = 'end';
    setTimeout(() => { W.hour = 9; W.enter(S.at, car ? { car } : stay && S.at === to && S.res && ES.BY[S.res].at === to ? { home: S.res } : null); fit(); }, 60);
    setTimeout(() => { ride.on = null; $('#ride').style.display = 'none'; busy = false; A.inside(false); A.music('day'); if (!S.over) { D.tut = D.tut === 3 || D.tut < 3 && S.day > 1 ? 4 : D.tut; morning(); banner(); if (S.q.length || S.fight) A.play(S.fight ? 'siren' : S.q[0].tone === 'bad' ? 'bad' : 'good'); } save(); render(true); }, ride.on.len);
  }
  function banner() { const b = $('#where'), p = G.PLACES[S.at]; b.innerHTML = `<i style="background:${p.color}">${p.b}</i><span>${p.name}<small>${Pg.dayName()}</small></span>`; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
  const ride = { on: null, c: $('#ride') };
  function drawRide() {
    const o = ride.on; if (!o) return; const c = ride.c, w = c.width = Math.ceil(innerWidth / Math.max(2, Math.round(innerWidth / 330))), h = c.height = Math.ceil(w * innerHeight / innerWidth), g = c.getContext('2d'), u = clamp((now() - o.t) / o.len, 0, 1), x = u * 460; c.style.display = 'block';
    const sky = o.stay ? ['#2a2450', '#3a3268', '#54468a', '#7a5a9a'] : ['#5a4a90', '#a8609a', '#f08a7a', '#ffc888', '#ffe4a8'], gy = Math.round(h * .72); sky.forEach((k, i) => box(g, 0, Math.round(gy * i / sky.length), w, Math.ceil(gy / sky.length) + 1, k));
    if (o.stay) { for (let i = 0; i < 40; i++) box(g, root.Paint.h2(i, 1, 1) * w, root.Paint.h2(i, 2, 1) * gy * .8, 1, 1, '#fff'); oval(g, w * (.15 + u * .7), h * .5 - Math.sin(u * 3.14) * h * .32, 14, 14, u > .6 ? '#ffd85a' : '#f4ecd0'); } else oval(g, w * .7, gy - 26, 20, 20, '#fff0b8');
    for (const [k, col, sp, hh] of [[1, '#7a4a88', .15, 70], [2, '#54336e', .35, 46]]) for (let i = -1; i < w / 22 + 14; i++) { const X0 = Math.round(i * 22 - x * sp % 22), id = i + Math.floor(x * sp / 22), b = 14 + root.Paint.h2(id, k, 6) * hh; box(g, X0, gy - b, 20, b, col); for (let y = 4; y < b - 4; y += 6) for (let q = 3; q < 16; q += 5) if (root.Paint.h2(id * 31 + q, y, k) > .6) box(g, X0 + q, gy - b + y, 2, 3, '#ffe08a'); }
    if (o.stay) box(g, 0, gy, w, h, '#3a2a58');
    else if (o.car) { box(g, 0, gy, w, h, '#5b5470'); box(g, 0, gy, w, 3, '#8a7ea0'); for (let i = -1; i < w / 40 + 1; i++) box(g, i * 40 - x * 2 % 40, gy + 26, 20, 2, '#ffd85a'); const s = o.car.a.right; g.drawImage(s, Math.round(w * .28 + u * w * .2), gy + 24 - s.height - (Math.sin(now() / 40) > 0 ? 1 : 0)); for (let i = -1; i < 4; i++) g.drawImage(Th.palm(i + 9 & 3).c, i * 130 - x * 2.6 % 130, gy + 44 - 90); }
    else {
      box(g, 0, gy + 8, w, h, '#4a3868'); for (let i = -1; i < w / 34 + 2; i++) { const q = Math.round(i * 34 - x % 34), id = i + Math.floor(x / 34), b = 16 + root.Paint.h2(id, 7, 6) * 26; box(g, q, h - b, 31, b, '#36284e'); for (let y = 5; y < b - 3; y += 7) for (let e = 4; e < 27; e += 7) if (root.Paint.h2(id * 17 + e, y, 7) > .5) box(g, q + e, h - b + y, 3, 4, '#ffd07a'); } box(g, 0, gy, w, 5, '#8a7ea0'); box(g, 0, gy + 5, w, 4, '#5a4a72'); for (let i = -1; i < w / 70 + 1; i++) { const q = Math.round(i * 70 - x * 1.4 % 70); box(g, q, gy + 9, 12, h, '#6a5a84'); box(g, q + 9, gy + 9, 3, h, '#4a3c64'); }
      const col = G.PLACES[o.to].color, tx = Math.round(-150 + u * (w + 190)); for (let k = 0; k < 3; k++) { const q = tx - k * 88, y = gy - 34; box(g, q, y, 86, 32, '#33213a'); box(g, q + 1, y + 1, 84, 30, '#e4e8ec'); box(g, q + 1, y + 1, 84, 3, '#fff'); box(g, q + 1, y + 20, 84, 4, col); box(g, q + 1, y + 26, 84, 5, '#a8b0bc'); for (const d of [6, 24, 44, 62]) { box(g, q + d, y + 6, 14, 11, '#33213a'); box(g, q + d + 1, y + 7, 12, 9, '#ffe9a8'); if (root.Paint.h2(d, k, 4) > .35) { oval(g, q + d + 6, y + 11, 2, 2, Pe.SKIN[(d + k) % 7]); box(g, q + d + 3, y + 13, 7, 3, Pe.TOPS[(d + k) % Pe.TOPS.length]); } } for (const d of [10, 66]) oval(g, q + d + 4, y + 32, 3, 2, '#33213a'); }
    }
    const name = (o.stay ? 'Lying low' : G.PLACES[o.to].name), ww = root.Paint.wide(name) * 2 + 24, sx = Math.round(w / 2 - ww / 2), sy = Math.round(h * .16); box(g, sx, sy, ww, 24, '#33213a'); box(g, sx + 1, sy + 1, ww - 2, 22, o.stay ? '#5a4a90' : '#2f7a56'); box(g, sx + 2, sy + 2, ww - 4, 1, '#fff'); box(g, sx + 2, sy + 21, ww - 4, 1, '#fff'); label(g, name, w / 2, sy + 7, '#fff', 2); label(g, `DAY ${S.day}`, w / 2, sy + 30, '#fff', 1);
  }

  /* ---------- a fight with the police ---------- */
  let shot = 0;
  function drawFight() {
    const c = $('#fight'), F = S && S.fight; if (!c || !F) return; const g = c.getContext('2d'), w = c.width, h = c.height, t = now(), C = G.COPS[F.lvl], fire = t - shot < 260;
    if (!drawFight.bg) drawFight.bg = mk(w, h, q => { box(q, 0, 0, w, 60, '#3a2c5a'); for (let i = 0; i < 9; i++) { const b = 20 + root.Paint.h2(i, 1, 9) * 34; box(q, i * 34, 62 - b, 32, b, i % 2 ? '#5a4478' : '#4c3a6a'); for (let y = 5; y < b - 4; y += 8) for (let x = 4; x < 28; x += 8) box(q, i * 34 + x, 62 - b + y, 4, 5, root.Paint.h2(i * 9 + x, y, 2) > .6 ? '#ffe08a' : '#3a2c5a'); } box(q, 0, 62, w, 14, '#a89ab4'); box(q, 0, 62, w, 1, '#c8bcd0'); box(q, 0, 76, w, 2, '#6a5a84'); box(q, 0, 78, w, 60, '#564d70'); for (let i = 0; i < w; i += 32) box(q, i, 104, 16, 2, '#f0c04c'); });
    g.drawImage(drawFight.bg, 0, 0); const b = (t / 220 | 0) % 2; box(g, 0, 0, w, 3, b ? '#e0404c' : '#4a7ae0'); g.globalAlpha = .12; box(g, 0, 0, w, h, b ? '#ff4040' : '#4060ff'); g.globalAlpha = 1;
    const car = W.art('#33446e', 'cop'); g.drawImage(car.left, w - 62, 60 - 6); g.drawImage(car.left, w - 116, 48); const run = F.done === 'ran', px = run ? 60 - Math.min(90, (t - shot) / 8) : 60;
    const hurt = fire && F.hurt !== drawFight.hurt; g.drawImage((run ? me.look.left : me.look.right)[run ? (t / 80 | 0) % 4 : 0], px - (hurt && b ? 2 : 0), 84); if (S.crew) for (let i = 0; i < Math.min(3, S.crew); i++) g.drawImage(Pe.walker(Pe.DEALERS[i]).right[0], 30 - i * 12, 78 + i * 8);
    const all = F.start + 1, look = Pe.walker(F.lvl === 2 ? { ...Pe.COP, top: '#2a2636', style: 'fedora', hat: '#2a2636', tie: '#d62828', badge: 0 } : Pe.COP), boss = Pe.walker({ ...(F.lvl === 2 ? { ...Pe.DEALERS[6], top: '#1c1626', style: 'fedora', hat: '#1c1626', shades: 1 } : { ...Pe.COP, skin: '#e8bd9b', hair: '#8d8480', chain: 1, hat: '#1f2f5a' }) });
    for (let i = 0; i < all; i++) { const isB = i === all - 1, down = isB ? F.done === 'won' : i >= F.deputies, x = 160 + (i % 6) * 21, y = 74 + (i / 6 | 0) * 16 + (i % 2) * 6; if (down) g.drawImage(Pe.flat ? mkFlat(isB ? boss : look) : look.left[0], x - 6, y + 16); else { g.drawImage((isB ? boss : look).left[0], x, y); if (fire && (i + (shot | 0)) % 3 === 0) { box(g, x - 7, y + 15, 5, 3, '#ffd85a'); box(g, x - 10, y + 16, 3, 1, '#fff'); } } }
    if (fire && drawFight.how === 'shoot') { box(g, px + 21, 99, 7, 3, '#ffd85a'); box(g, px + 28, 100, 5, 1, '#fff'); for (let i = 0; i < 6; i++) box(g, 100 + i * 14, 100, 6, 1, '#fff2b0'); }
    if (F.hp < 100 && !F.done) { box(g, w - 62, 8, 52, 6, '#33213a'); box(g, w - 61, 9, Math.round(50 * F.hp / 100), 4, '#e0404c'); }
  }
  const mkFlat = a => a.flat_ || (a.flat_ = mk(32, 20, q => { q.translate(32, 0); q.rotate(Math.PI / 2); q.drawImage(a.down[0], 0, 0); }));

  /* ---------- drawing the menus ---------- */
  const panel = (p, cls) => { const face = p.who || (V && R.KEEPERS[V.k] && !p.pic ? R.KEEPERS[V.k](S ? S.at : 0) : null), t = p.title || Pg.svName(V.k, S && S.at), side = p.phone ? (p.pic || '') : face ? pic(Pe.face(face), 3) + (face.n && face.n !== t ? `<b class="nm">${face.n}</b>` : '') : p.pic || ''; return `<div class="veil ${p.phone ? 'ph' : ''}"><section class="panel ${p.phone ? 'phone' : ''} ${p.wide ? 'wide' : ''} ${p.big ? 'bigp' : ''} ${cls || ''} ${side && !p.phone ? '' : 'solo'}" role="dialog" aria-modal="true" aria-label="${t}"><header>${p.back ? `<button class="bk" data-a="back" aria-label="Back">‹</button>` : ''}${p.phone && side ? side : ''}<h2>${t}</h2>${cls === 'lock' ? '' : '<button class="x" data-a="close" aria-label="Close">×</button>'}</header><div class="cols">${side && !p.phone ? `<aside>${side}</aside>` : ''}<div class="main">${p.say ? `<p class="say">${p.say}</p>` : ''}${p.body}</div></div>${p.foot ? `<footer>${p.foot}</footer>` : ''}</section></div>`; };
  function talkBox(e) { return `<div class="veil low"><section class="talk" role="dialog" aria-modal="true" aria-label="${e.title}"><div class="tx"><h2>${e.title}</h2>${e.said ? `<p class="said">You: ${e.said}</p>` : ''}<p class="line" id="type">${e.text}</p>${e.sum.length ? `<ul class="sum">${e.sum.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<div class="opts">${e.opts.map(o => `<button class="opt" data-a="ans" ${o.i !== undefined ? `data-i="${o.i}"` : `data-y="${o.y}"`} ${o.off ? 'disabled' : ''}><b>${o.t}</b>${o.sub ? `<small>${o.sub}</small>` : ''}</button>`).join('')}</div></div><aside>${e.face ? pic(e.face, 4) : `<span class="art">${pic(e.art, 5)}</span>`}</aside></section></div>`; }
  function fightBox() { const F = S.fight, c = G.COPS[F.lvl], armed = G.gunCount(S), B = Pg.btn; return `<div class="veil"><section class="panel wide solo lock" role="dialog" aria-modal="true" aria-label="${c.name}"><header><h2>${c.name}</h2></header><div class="cols"><div class="main"><canvas id="fight" width="300" height="130"></canvas><div class="log" aria-live="polite">${F.log.map(l => `<p>${l}</p>`).join('')}</div><div class="hpl">${pic(P.heart, 1.5)}${Pg.meter(S.hp / G.maxHp(S) * 100, '#e0404c')}<b>${S.hp}</b>${S.crew ? `<small>${S.crew} ${S.crew > 1 ? 'runners' : 'runner'} with you</small>` : ''}</div>${F.done ? B('Keep moving', 'fight', { h: 'leave' }, { c: 'go big' }) : `<div class="two">${B(`Run<small>${Math.round(G.runOdds(S) * 100)}% chance</small>`, 'fight', { h: 'run' }, { c: 'go' })}${B(armed ? 'Shoot' : S.sk ? 'Punch' : 'No gun', 'fight', { h: 'shoot' }, { c: 'red', off: !armed && !S.sk })}</div>${S.mode === 'modern' && G.carried(S) ? B('Dump everything and walk', 'fight', { h: 'drop' }) : ''}`}</div></div></section></div>`; }
  const MODES = X.MODES = [['modern', 'Modern', '30 days, 12 goods, 8 neighborhoods. Gangs, stocks, skills and a brand of your own.'], ['classic', "Classic '84", '30 days, 6 goods, 6 stops. The old rules and the old odds.'], ['long', 'Long haul', 'Modern rules over 60 days.']];
  function titleBox() { const b = D.scores[0], on = S && !S.over, B = Pg.btn; return `<div class="title"><h1 aria-label="Crosstown">${[...'Crosstown'].map((l, i) => `<span style="--i:${i}">${l}</span>`).join('')}</h1><p class="lede">$2,000, a loan shark, and a whole city to own.</p><section class="panel solo tl"><div class="cols"><div class="main">${on ? B(`Continue<small>Day ${S.day}, worth ${usd(G.net(S))}</small>`, 'resume', {}, { c: 'go big' }) : ''}${on ? B('New game', 'open', { k: 'fresh', from: 'title' }) : B('New game<small>No last day. Play as long as you like.</small>', 'new', {}, { c: 'go big' })}${B(`Timed runs<small>${peek('timed') ? `One in progress, day ${peek('timed').day}` : '30 or 60 days against the clock'}</small>`, 'open', { k: 'timed', from: 'title' })}<div class="three">${B('Scores', 'open', { k: 'scores', from: 'title' })}${B('How to', 'open', { k: 'how', from: 'title' })}${B('Settings', 'open', { k: 'settings', from: 'title' })}</div>${b ? `<p class="mid best">${pic(P.cup, 1)} Best run: ${usd(b.n)}</p>` : ''}</div></div></section></div>`; }
  function endBox() {
    const n = S.over.net, h = S.hist, hi = Math.max(...h, 1), lo = Math.min(...h, 0), x = i => Math.round(6 + i / Math.max(1, h.length - 1) * 348), y = v => Math.round(112 - (v - lo) / (hi - lo) * 104), mine = D.scores.filter(z => modeName(z) === modeName(S)), place = mine.findIndex(z => z.id === S.seed && z.n === n) + 1, k = Pg.kv, rec = late && (late.old === null || n > late.old);
    return `<div class="veil"><section class="panel solo wide lock" role="dialog" aria-label="The end"><header><h2>${S.over.dead ? 'The end' : S.roam ? 'Retired' : 'Cashed out'}</h2></header><div class="cols"><div class="main endp"><p class="mid">${S.over.how}${S.over.dead ? ` You made it to day ${S.day}.` : S.roam ? ` ${S.day} days in the city${ES.owned(S).length ? `, ${ES.owned(S).length} ${ES.owned(S).length > 1 ? 'properties' : 'property'} to your name` : ''}.` : ''}</p><h1>${G.rank(n)}</h1><p class="cash">${usd(n)}</p>${rec ? '<p class="mid rec">New best run!</p>' : late && late.old !== null ? `<p class="mid dim">${usd(late.old - n)} short of your best</p>` : ''}<svg class="chart" viewBox="0 0 360 120" role="img" aria-label="Net worth by day"><path d="M4 ${y(0)}H356" stroke="#5a7494" stroke-width="2" stroke-dasharray="4 6"/><path d="M${h.map((v, i) => i ? `H${x(i)}V${y(v)}` : `${x(i)} ${y(v)}`).join('')}" fill="none" stroke="#8ee07a" stroke-width="4"/></svg><div class="kvs">${k('Score, by the 1984 scale', `${G.score(n)} of 100`)}${place ? k('Your ranking for these rules', `${place} of ${mine.length}`) : ''}${k('Trades', S.stats.trades)}${S.stats.stocks ? k('Stock profit', usd(S.stats.stocks)) : ''}${S.stats.best ? k('Best sale', `${usd(S.stats.best)}<small>${S.stats.bestText}</small>`) : ''}${S.stats.wins ? k('Shootouts won', S.stats.wins) : ''}${S.sk ? k('Karma', `${G.karmaName(S)}, ${S.karma > 0 ? '+' : ''}${S.karma}`) : ''}</div>${Pg.btn('Play again', 'again', {}, { c: 'go big' })}<div class="two">${Pg.btn('Copy result', 'copy')}${Pg.btn('Title', 'title')}</div></div></div></section></div>`;
  }
  let shown = '', keys = false;
  const sig = b => b && b.dataset ? JSON.stringify(b.dataset) : '';
  function render(fresh) {
    const f = document.activeElement, was = ui.contains(f) ? f.id || sig(f) : '', main = $('.main', ui), y = main ? main.scrollTop : 0; let h = '', id = '';
    if (busy && ride.on) h = ''; else if (S && S.over && mode !== 'title') { h = endBox(); id = 'end'; }
    else if (mode === 'play' && S.fight) { h = fightBox(); id = 'fight'; }
    else if (mode === 'play' && S.q.length) { const e = Pg.event(S.q[0], road); id = 'q' + S.q.length + S.q[0].node + S.day; h = e.pick ? panel(e, 'lock') : talkBox(e); }
    else if (V) { X.V = V; const p = Pg.PAGES[V.k](); h = panel(p); id = V.k + (V.w || '') + (V.i || '') + (V.g || ''); if (p.end) id += D.texts.length; }
    else if (mode === 'title') { h = titleBox(); id = 'title'; }
    ui.innerHTML = h; const same = id === shown; shown = id; W.frozen = !!h && mode !== 'title' || busy; document.body.classList.toggle('menu', !!h); hud();
    if (h) {
      const m = $('.main', ui); if (m) m.scrollTop = same && !fresh ? y : id.startsWith('chat') ? 1e6 : 0; if (!same) { const s = $('section', ui); if (s) s.classList.add('in'); if ($('#type') && !fresh) type(); if ($('#type') && fresh) type(); }
      const all = focusable(), back = was && all.find(b => (b.id || sig(b)) === was), first = back || all.find(b => b.matches('.go, .good .gr, .opt, .row')) || all[0]; if (first && (keys || back) && document.activeElement !== first) first.focus({ preventScroll: !!same }); if (V && V.k === 'casino') spin();
    }
  }
  function type() { const e = $('#type'); if (!e) return; const t = e.textContent; let i = 0; e.style.minHeight = e.offsetHeight + 'px'; e.textContent = ''; const f = () => { if (!e.isConnected || e.dataset.all) { e.textContent = t; return; } i += 2; e.textContent = t.slice(0, i); if (i % 6 === 0) A.play('move'); if (i < t.length) setTimeout(f, 18); }; f(); }
  const focusable = () => [...ui.querySelectorAll('button:not(:disabled), input:not(:disabled)')].filter(b => !b.matches('.x, .bk') && b.offsetParent);
  let wheelT = 0, wheelTo = .4; function spin() { const c = $('#wheel'); if (!c) return; Pg.wheel(c, wheelTo, V.hit && now() - wheelT > 1300); }
  function drawWheel() { const c = $('#wheel'); if (!c || !wheelT) return; const u = (now() - wheelT) / 1300; if (u < 1) Pg.wheel(c, wheelTo - (1 - (1 - (1 - u) ** 3)) * 25); else { wheelT = 0; Pg.wheel(c, wheelTo, true); if (V && V.pending) { V.note = V.pending; V.pending = ''; A.play(S.last.win ? 'good' : 'bad'); if (S.last.win) W.coins(20); render(); } } }

  /* ---------- the money and the clock ---------- */
  function hudBuild() {
    hudEl.innerHTML = `<div id="tl"><div class="rank"><b id="h-rank"></b><i class="mt"><i id="h-bar"></i></i><small id="h-next"></small></div><small id="h-race"></small><div id="h-stars"></div><div id="tut"></div></div>
      <div id="tr"><div class="clock"><div class="day"><b id="h-day"></b><span id="h-time"></span></div><div class="dial"><canvas id="h-sun" width="40" height="22"></canvas></div></div><div class="gold"><span>$</span><span id="h-cash"></span></div><div class="owe"><span>${pic(P.bank, 1)}<b id="h-bank"></b></span><span id="h-debt">${pic(P.debt, 1)}<b></b></span></div></div>
      <div id="bl"><button class="hb" data-a="phone" aria-label="Phone">${pic(P.phone, 2)}<em id="h-new"></em><kbd>T</kbd></button><button class="hb" data-a="citymap" aria-label="Map">${pic(P.map, 2)}<kbd>M</kbd></button><button class="hb" data-a="pause" aria-label="Pause">${pic(P.pause, 2)}<kbd>Esc</kbd></button></div>
      <div id="bar"></div><div id="br"><div class="vb" title="Heat" id="v-heat"><i></i>${pic(P.heat, 1)}</div><div class="vb" title="Energy" id="v-en"><i></i>${pic(P.energy, 1)}</div><div class="vb" title="Health" id="v-hp"><i></i>${pic(P.heart, 1)}</div></div>
      <div id="touch"><button id="t-car">${pic(P.car, 2)}</button><button id="t-hit">${pic(P.fist, 2)}</button><button id="t-use">${pic(P.talk, 2)}</button></div>`;
  }
  const put = (q, v) => { const e = $(q); if (e && e.textContent !== String(v)) e.textContent = v; };
  let cashShown = 0, barSig = '';
  function hud() {
    hudEl.style.display = mode === 'play' && S && !ride.on ? '' : 'none'; if (mode !== 'play' || !S) return; const n = G.net(S), next = RANK.find(r => n < r), lo = RANK[RANK.indexOf(next) - 1] || Math.min(0, -S.debt); put('#h-rank', G.rank(n)); $('#h-bar').style.width = (next ? clamp((n - lo) / (next - lo), 0.02, 1) * 100 : 100) + '%'; put('#h-next', next ? `${short(next - n)} to ${G.rank(next)}` : 'Top of the city');
    const b = best(), r = $('#h-race'); if (b && b.h && !S.roam && S.day > 1 && b.h[S.day - 1] !== undefined) { const d = worth() - b.h[S.day - 1]; r.textContent = `${d >= 0 ? '▲' : '▼'} ${short(Math.abs(d))} ${d >= 0 ? 'ahead of' : 'behind'} your best run`; r.className = d >= 0 ? 'up' : 'dn'; } else r.textContent = '';
    put('#h-day', Pg.dayName()); put('#h-bank', short(S.bank)); put('#h-debt b', short(S.debt)); $('#h-debt').classList.toggle('off', !S.debt); const u = unread(); put('#h-new', u || ''); $('#h-new').style.display = u ? '' : 'none';
    const vb = (q, x) => { $(q + '>i').style.height = clamp(x, 0, 1) * 100 + '%'; }; vb('#v-hp', S.hp / G.maxHp(S)); $('#v-hp').title = `Health ${S.hp} of ${G.maxHp(S)}`; for (const q of ['#v-heat', '#v-en']) $(q).style.display = S.sk ? '' : 'none'; if (S.sk) { vb('#v-heat', S.heat / 100); vb('#v-en', S.energy / G.maxEnergy(S)); $('#v-heat').title = `Heat ${Math.round(S.heat)} of 100. Big sales draw police.`; $('#v-en').title = `Energy ${S.energy} of ${G.maxEnergy(S)}`; $('#v-heat').classList.toggle('hot', S.heat > 60); }
    const goods = G.goods(S), ids = Object.keys(S.inv), sg = JSON.stringify([S.inv, S.day, S.at, G.capacity(S), G.used(S), S.sk && S.sk.charm.lv]); if (sg !== barSig) { barSig = sg; const cells = Math.max(6, Math.min(10, ids.length)); $('#bar').innerHTML = Array.from({ length: cells }, (_, i) => { const g = ids[i]; if (!g) return '<span class="slot"></span>'; const p = S.prices[g] ? G.sellPrice(S, g) : 0, d = p ? Math.round((p - S.cost[g]) * S.inv[g]) : 0; return `<button class="slot" data-a="held" data-g="${g}" aria-label="${goods[g].name}">${Pg.goodPic(g, 2)}<b>${S.inv[g]}</b>${p ? `<i class="${d > 0 ? 'g' : d < 0 ? 'r' : ''}"></i>` : ''}<span class="tip">${goods[g].name}<small>${p ? `Sells for ${usd(p)} here, ${d >= 0 ? 'up' : 'down'} ${short(Math.abs(d))}` : 'No buyers here today'}<br>Paid ${usd(S.cost[g])} each</small></span></button>`; }).join('') + `<span class="pk">${pic(P.pocket, 1)}${G.used(S)}/${G.capacity(S)}</span>`; }
    tut();
  }
  const TUT = [['Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>, or click where you want to go.', 'Drag anywhere to walk, or tap where you want to go.'], ['Walk up to the dealer by the Metro and press <kbd>E</kbd>.', 'Walk up to the dealer by the Metro and tap.'], ['Buy something cheap. A dot on the left means a low price.'], ['Now walk to the Metro and ride somewhere else. A ride takes a day.'], ['Sell what costs more here than you paid. Then buy something new.'], ['That is the whole trick. Pay the shark in Boyle Heights before the debt grows, and look at your phone for the rest.']];
  let tutShown = '', tut5 = 0;
  function tut() {
    const e = $('#tut'); if (!D.set.hints || D.tut > 5 || D.done) { if (tutShown) { e.innerHTML = tutShown = ''; W.way = W.way && W.way.tut ? null : W.way; } return; }
    if (D.tut === 2 && G.carried(S)) D.tut = 3; if (D.tut === 4 && S.stats.profit > 0) { D.tut = 5; tut5 = now(); } if (D.tut === 5 && tut5 && now() - tut5 > 14000) { D.tut = 6; D.done = 1; return tut(); }
    const k = D.tut === 1 ? 'dealer' : D.tut === 3 ? 'metro' : null, s = k && !W.room && W.place && W.place.spots.find(s => s.k === k && !(k === 'dealer' && s.door)); if (s) W.way = { x: s.x, y: s.y + 6, tut: 1 }; else if (W.way && W.way.tut) W.way = null;
    const t = TUT[D.tut], h = t[touch && t[1] ? 1 : 0]; if (h !== tutShown) { tutShown = h; e.innerHTML = `<div class="hint">${pic(P.help, 1)}<span>${h}</span><button data-a="hush" aria-label="No more hints">×</button></div>`; }
  }
  function clock() {
    const m = Math.floor(W.hour * 6) * 10, h = Math.floor(m / 60) % 24, q = `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; put('#h-time', q);
    const c = $('#h-sun'); if (c && c.dataset.t !== q) { c.dataset.t = q; const g = c.getContext('2d'), u = clamp((W.hour - 6) / 20, 0, 1), day = W.hour < 19; box(g, 0, 0, 40, 22, day ? W.hour > 17 ? '#f0a07a' : '#8ad0e4' : '#3a3468'); if (!day) for (const [x, y] of [[5, 4], [14, 9], [24, 3], [33, 8], [20, 14]]) box(g, x, y, 1, 1, '#fff'); oval(g, 4 + u * 32, 18 - Math.sin(u * 3.14) * 13, 4, 4, day ? '#ffd85a' : '#f8ecc0'); box(g, 0, 18, 40, 4, day ? '#7ab85a' : '#4a5a78'); }
    const st = $('#h-stars'), n = Math.ceil(W.stars), t = n ? n + (W.seen > 1.5 ? 'x' : '') : ''; if (st.dataset.n !== t) { st.dataset.n = t; st.innerHTML = n ? Array.from({ length: 5 }, (_, i) => pic(i < n ? P.star : P.starOff, 1.5)).join('') + `<small>${W.seen > 1.5 ? 'Stay out of sight' : 'Police! Run'}</small>` : ''; st.className = W.seen > 1.5 ? 'fading' : ''; }
  }

  /* ---------- what is in reach ---------- */
  let near = null;
  function reach() {
    if (mode !== 'play' || V || busy || S.q.length || S.fight || S.over) return null; if (W.room) return { x: W.room.kx, y: W.room.keeper ? W.room.ky - 30 : 40, t: W.room.keeper && W.room.keeper.n ? `Talk to ${W.room.keeper.n}` : W.room.kind === 'pad' ? 'Your place' : W.room.kind === 'unit' ? 'Your shop' : 'Open', go: () => menu(W.room.kind), k: 'E' };
    if (me.car) return { x: me.x, y: me.y - 34, t: me.car.v < 25 ? 'Get out' : '', go: () => W.useCar(), k: 'F', f: 1 }; const c = W.comer; if (c && c.here && Math.hypot(c.x - me.x, c.y - me.y) < 34) return { x: c.x, y: c.y - 34, t: `Trade with ${Pe.DEALERS[S.at].n}`, go: () => menu('dealer'), k: 'E' };
    let b = null, bd = 1; for (const s of W.place.spots) { const dx = Math.abs(s.x - me.x), dy = me.y - s.y, d = s.door || s.k === 'metro' || s.k === 'shut' ? dx < 15 && dy > -10 && dy < 24 ? .5 + dx / 60 : 9 : Math.hypot(dx, dy) / 30; if (d < bd) { bd = d; b = s; } }
    if (b && (b.k !== 'crew' || S.sk)) { const T_ = { metro: S.day === S.days ? 'Cash out' : 'Take the Metro', dealer: b.door ? 'Go in' : `Trade with ${Pe.DEALERS[S.at].n}`, crew: `Talk to the ${G.CREWS[G.crewAt(S.at)].name}`, courts: 'Play handball', track: 'Run the hill', alley: 'Look around', burgers: 'Ask about work', shut: 'Closed', prop: b.id && S.roam ? !ES.mine(S, b.id) ? `For sale, ${usd(ES.value(S, b.id))}` : S.res === b.id ? 'Go home' : S.own[b.id].let ? ES.BY[b.id].k === 'home' ? 'Rented out' : 'Visit your tenant' : S.own[b.id].biz ? `Your ${BZ.KINDS[S.own[b.id].biz.k].low}` : 'Go in' : '' }; if (!(b.k === 'shut' || !allowed(b.k))) return { x: b.x, y: b.y - (b.door ? 46 : 40), t: T_[b.k] || 'Go in', go: () => use(b), k: 'E' }; if (b.door || b.k === 'shut') return { x: b.x, y: b.y - 46, t: 'Closed', go: () => use(b), k: '' }; }
    let p = null, pd = 20; for (const o of W.peds) { const d = Math.hypot(o.x - me.x, o.y - me.y); if (d < pd && !o.cop && !o.down && !(o.scare > 0)) { pd = d; p = o; } } const car = W.nearCar();
    if (p && !(car && pd > 14)) return { x: p.x, y: p.y - 36, t: 'Talk', go: () => talkTo(p), k: 'E' }; if (car) return { x: car.x, y: car.y - 28, t: car.who === 'none' ? 'Get in' : 'Take this car', go: () => W.useCar(), k: 'F', f: 1 }; return null;
  }
  const bub = []; function labels() {
    const p = $('#prompt'); near = reach(); if (near && near.t) { const [x, y] = W.toScreen(near.x, near.y); p.style.display = ''; p.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; const h = (near.k && !touch ? `<kbd>${near.k}</kbd>` : '') + near.t; if (p.dataset.h !== h) { p.dataset.h = h; p.innerHTML = h; } } else p.style.display = 'none';
    const L = mode === 'play' && !V && !busy && !W.room ? W.bubbles || [] : []; while (bub.length < L.length && bub.length < 6) { const d = document.createElement('div'); d.className = 'bub'; $('#labels').append(d); bub.push(d); } bub.forEach((d, i) => { const o = L[i]; if (!o) { d.style.display = 'none'; return; } const [x, y] = W.toScreen(o.x, o.y - 36); d.style.display = ''; d.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; if (d.textContent !== o.say) d.textContent = o.say; });
    const car = $('#t-car'); if (car) { car.classList.toggle('dim_', !(me.car || W.nearCar())); $('#t-use').classList.toggle('dim_', !(near && !near.f)); }
  }
  const doUse = () => { if (near && near.go) near.go(); }, doCar = () => { if (mode === 'play' && !V && !busy && !W.room) { if (W.useCar()) W.shake = 0; } };

  /* ---------- what the world tells us ---------- */
  // the signs in front of properties: what they say depends on whose they are
  const signs = {}, signOf = (t, c) => signs[t] || (signs[t] = Th.board(t, c)); let plant_, lamp_; const guards = {}, guard = c => guards[c] || (guards[c] = R.guard(G.CREWS[c].color));
  Object.assign(W.hooks, {
    extra: q => { if (mode !== 'play' || !S || !S.roam) return null; const o = ES.mine(S, q.sign || q.plus || q.guard); if (q.guard) return o && o.biz && o.biz.front && !o.biz.shut ? guard(BZ.crew(q.guard)) : null; if (q.plus) return !o || o.up < q.n ? null : q.lamp ? lamp_ || (lamp_ = Th.lantern()) : plant_ || (plant_ = Th.planter(3)); return !o ? signOf('For sale', '#c8453c') : S.res === q.sign ? signOf('Home', '#2f7a50') : o.let ? signOf('Rented', '#3f6fb0') : o.biz ? o.biz.shut ? signOf('Closed', '#6a6470') : signOf(BZ.KINDS[o.biz.k].name, BZ.KINDS[o.biz.k].c) : signOf('Yours', '#2f7a50'); },
    sound: k => { if (mode === 'play') A.play(k); }, door: s => { if (!busy && !V) use(s); }, exit: leaveRoom, came: () => { A.play('good'); toast(`${Pe.DEALERS[S.at].n} is here.`); }, lost: () => { toast('You lost the police.', 'up'); A.music(W.hour > 19 ? 'night' : 'day'); },
    leave: () => { if (S.day >= S.days) { W.turnBack(); return toast('It is the last day. Cash out at the Metro.', 'dn'); } if (W.stars > 0) { W.stars = 0; toast('You left the police behind.', 'up'); } open('metro', { drive: true, to: null }); },
    crime: n => { S.heat = clamp(S.heat + n * 4, 0, 100); A.music('chase'); hud(); }, hurt: n => { if (S.sk) S.karma = clamp(S.karma - n, -100, 100); },
    caught: () => { if (busy || S.fight || S.q.length || V) return; if (me.car) W.useCar(); const lvl = Math.min(2, S.cop), c = G.COPS[lvl], n = clamp(Math.ceil(W.stars) + (Math.random() * 2 | 0), 1, 5); S.fight = { lvl, deputies: n, start: n, hp: 100, log: [`${c.name} and ${n} ${n > 1 ? c.deps : c.dep} have you cornered.`], done: false, hurt: 0 }; W.stars = 0; W.peds = W.peds.filter(o => !o.cop); A.play('siren'); save(); render(true); }
  });

  /* ---------- what every button does ---------- */
  function setN(n, from) {
    V.n = clamp(Math.floor(n) || 0, 0, Pg.limit()); const a = $('#amount'), r = $('#slide'), c = $('#confirm'), h = $('#hint'); if (a && !(from === a && a.value === '') && String(V.n) !== a.value) a.value = V.n; if (r && from !== r) r.value = V.n; if (c) { c.textContent = Pg.confirmText(); c.disabled = !V.n; } if (h) h.textContent = Pg.hint();
  }
  const ON = {
    close, phone() { open('phone'); }, citymap() { open('map'); }, pause() { open('pause'); }, open(d) { open(d.k, { from: d.from || undefined, ...(d.id ? { id: d.id } : {}) }); },
    back() { const p = Pg.PAGES[V.k](), b = p.back; if (b === 'turn') return close(); if (b === 'title') { V = X.V = null; A.play('close'); return render(); } V = Object.assign({ k: b, n: 0, id: V.id, from: V.k === 'sellit' || V.k === 'shutdown' ? V.from : undefined }); X.V = V; A.play('close'); render(true); },
    trade(d) { const far = !S.prices[d.g] && !S.inv[d.g]; open('trade', { g: d.g, side: S.inv[d.g] ? 'sell' : 'buy', far }); V.n = Pg.limit(); render(); }, held(d) { if (busy || V) return; const c = W.comer && W.comer.here || near && /Trade/.test(near.t) || W.room && W.room.kind === 'dealer'; if (c) { open('market'); ON.trade(d); } else { A.play('no'); toast('Find a dealer to sell this. Text one from your phone and they come to you.'); } },
    quick(d) { const n = d.w === 'sell' ? G.maxSell(S, d.g) : G.maxBuy(S, d.g); if (d.w === 'sell' ? sell(d.g, n) : buy(d.g, n)) render(); }, sellall() { const w = Pg.winners(); w.forEach((g, i) => setTimeout(() => { if (S && !S.over) { sell(g, G.maxSell(S, g)); if (i === w.length - 1) render(); } }, i * 130)); },
    side(d) { const bet = V.n; V.side = d.s; V.n = V.k === 'casino' ? bet : 0; if (!['bank', 'casino'].includes(V.k) && d.s !== 'sbuy' && d.s !== 'borrow') V.n = Pg.limit(); A.play('tap'); render(); }, pick(d) { V.g = d.g; V.n = Pg.limit(); A.play('tap'); render(); },
    step(d) { setN(V.n + (['bank', 'shark', 'casino'].includes(V.k) ? 100 : 1) * d.d); A.play('move'); }, part(d) { setN(Pg.limit() * d.f); A.play('tap'); },
    train(d) { if (act({ t: 'train', at: d.at, k: d.k }, 'hit')) { const x = S.sk[d.k]; V.note = S.last.up ? `${G.SKILLS[d.k].name} is now ${x.lv}!` : 'Good session. Getting there.'; if (S.last.up) { A.play('rank'); pop(`${G.SKILLS[d.k].name} ${x.lv}`, 'big'); } render(); } },
    work(d) { if (act({ t: 'work', at: d.at }, 'sell')) { V.note = `Shift done. ${usd(S.last.pay)} earned.`; W.coins(8); render(); } },
    crewdo(d) { const a = { t: d.t }; if (d.i !== undefined) a.i = +d.i; if (d.n) a.n = +d.n; if (act(a, { part: 'buy', tribute: 'good', lab: 'good', collect: 'good' }[d.t] || 'tap')) { V.note = S.last.note; if (d.t === 'lab') V.b = S.lab.lv - 1; render(d.t !== 'part'); } }, toss(d) { if (act({ t: 'toss', i: +d.i }, 'tap')) render(); },
    labset(d) { V[d.f] = +d.i; V.note = ''; A.play('tap'); render(); }, labadd(d) { V.mix.push(+d.i); V.note = ''; A.play('coin'); render(); }, labundo() { V.mix.pop(); render(); }, cook() { if (act({ t: 'cook', b: V.b, mix: V.mix, how: V.how }, 'good')) { V.note = S.last.note; V.mix = []; render(true); } },
    estate(d) { open('estate', { id: d.id, from: d.from }); }, box(d) { open('box', { id: d.id }); }, sellit(d) { open('sellit', { id: d.id, from: V.from }); },
    prop(d) { // everything you can do with a property
      const id = d.id, p = ES.BY[id], o = ES.mine(S, id), was = o && ES.value(S, id), paid = o && o.paid, from = V.from; if (!act({ t: d.t, id }, { pbuy: 'sell', pfix: 'good', psell: 'sell' }[d.t] || 'tap')) return A.play('no');
      if (d.t === 'pbuy') { pop(p.k === 'home' ? 'New home!' : 'New building!', 'big'); A.play('rank'); W.coins(30); V.note = p.k === 'shop' ? `It is yours. A tenant pays ${usd(ES.rent(S, id))} every day.` : S.res === id ? `Welcome home. You now have ${G.maxEnergy(S)} energy a day.` : `It is yours. A tenant pays ${usd(ES.rent(S, id))} every day.`; }
      if (d.t === 'pfix') { pop(`Worth ${short(ES.value(S, id) - was)} more`, 'win'); V.note = o.biz ? 'It looks better already, and more customers come in.' : p.k === 'home' && !o.let ? 'It looks better already.' : `Rent is now ${usd(ES.rent(S, id))} a day.`; } if (d.t === 'plive') V.note = `You live here now, with ${G.maxEnergy(S)} energy a day.`; if (d.t === 'plet') V.note = o.let ? `A tenant moves in and pays ${usd(ES.rent(S, id))} a day.` : 'The tenant moves out.';
      if (d.t === 'psell') { const g = ES.sellPrice(S, id) && Math.floor(was * (1 - ES.FEE)) - paid; pop(`${g < 0 ? '-' : '+'}${usd(Math.abs(g))}`, g < 0 ? 'lose' : 'win'); W.coins(20); V = X.V = null; if (W.room) { W.outside(); fit(); A.inside(false); spotAt = null; } else if (from) return open('property'); }
      if (W.room && W.room.id === id && V) { if (p.k === 'home' && o && o.let) { W.outside(); fit(); A.inside(false); spotAt = null; } else redo(id); }
      render(true);
    }, bizdo(d) { // running a business and working with the gangs
      const id = d.id, o = ES.mine(S, id), b = o && o.biz, from = V.from, C = G.CREWS[BZ.crew(id)].name; if (!act({ t: d.t, id, k: d.k, i: +d.i }, { bopen: 'sell', bstock: 'buy', bfront: 'good' }[d.t] || 'tap')) return A.play('no');
      const n = o.biz, back = m => { V = X.V = { k: 'estate', n: 0, id, from }; V.note = m; };
      if (d.t === 'bopen') { back(`Doors are open. Keep it stocked${n.k === 'club' ? ', and keep the music loud' : ''}. The money goes to your bank every night.`); pop('Open for business!', 'big'); A.play('rank'); W.coins(30); }
      if (d.t === 'bclose') { back('The business is closed. The building is still yours.'); pop(`+${usd(Math.floor(b.cost / 2))}`, 'win'); }
      if (d.t === 'bstock') V.note = `Stocked for ${n.stock} ${n.stock > 1 ? 'days' : 'day'}.`; if (d.t === 'bboss') V.note = n.boss ? 'Your manager starts today. You never have to come by, but you can.' : 'You are back behind the counter.';
      if (d.t === 'bfront') { V.note = `The first bag from the ${C} comes tonight. Respect up 5.`; pop('You are a front now', 'big'); W.coins(16); } if (d.t === 'bquit') V.note = `The ${C} take their money elsewhere. Respect down 12.`;
      if (d.t === 'bskim') { const l = S.last; if (l.win) { V.note = 'They never count that well.'; pop(`+${usd(l.n)}`, 'win'); W.coins(16); A.play('coin'); } else { V.note = l.off ? `The ${C} counted it twice. Respect down 25, and they pull their money out.` : `The ${C} counted it twice. You give it back. Respect down 25.`; pop('Caught!', 'lose'); A.play('hit'); } }
      redo(id); render(d.t === 'bopen' || d.t === 'bclose');
    }, sleep() { if (W.room) { W.room = null; A.inside(false); spotAt = null; fit(); } travel(S.at); },
    stock(d) { open('stock', { i: +d.i, side: S.port[d.i] ? 'ssell' : 'sbuy' }); }, deed(d) { if (!act({ t: d.t }, 'tap')) return; const l = S.last; V.note = d.t === 'rob' ? (l.win ? `You get ${usd(l.n)}. They don't chase you.` : 'They fight back. You lose 15 health.') : d.t === 'donate' ? `${usd(l.n)} buys a lot of soup.` : 'Forty bowls served. Someone calls you sweetheart.'; A.play(d.t === 'rob' ? (l.win ? 'coin' : 'hit') : 'good'); render(); },
    wrestle() { if (act({ t: 'wrestle' })) { V.note = S.last.win ? `You win ${usd(S.last.n)}.` : `Your arm hits the table. ${usd(S.last.n)} gone.`; A.play(S.last.win ? 'good' : 'bad'); render(); } },
    confirm() {
      const n = V.n, k = V.k; if (!n || V.pending) return; if (k === 'trade') { const ok = !S.prices[V.g] ? act({ t: 'dump', g: V.g, n }, 'tap') : V.side === 'buy' ? buy(V.g, n) : sell(V.g, n); if (ok) { V = X.V = { k: 'market', n: 0 }; render(); } return; }
      if (k === 'stock') { const b = V.side === 'sbuy', gain = b ? 0 : Math.round((G.stockPrice(S, V.i) - S.portCost[V.i]) * n); if (act({ t: V.side, i: V.i, n }, b ? 'buy' : 'sell')) { V.note = `${b ? 'Bought' : 'Sold'} ${n.toLocaleString('en-US')} ${n > 1 ? 'shares' : 'share'}.`; if (!b) pop(`${gain < 0 ? '-' : '+'}${usd(Math.abs(gain))}`, gain < 0 ? 'lose' : 'win'); V.n = 0; render(); } return; }
      if (k === 'deal') { if (act({ t: 'deal', n }, 'buy')) { V = X.V = { k: 'crew', n: 0, note: S.last.note }; render(true); } return; }
      if (k === 'casino') { if (act({ t: 'bet', on: V.side, n })) { const l = S.last; V.hit = l.hit; V.note = ''; V.pending = `${l.hit[0].toUpperCase() + l.hit.slice(1)}. ${l.win ? `You win ${usd(l.n)}.` : `You lose ${usd(l.n)}.`}`; V.n = Math.min(n, Pg.limit()); wheelTo = Pg.landing(l.hit); wheelT = now(); A.play('spin'); render(); } return; }
      if (k === 'box') { if (act({ t: V.side === 'in' ? 'pput' : 'ptake', id: V.id, g: V.g, n }, 'buy')) { V.n = 0; if (!(V.side === 'in' ? S.inv : S.own[V.id].inv)[V.g]) V.g = null; render(); } return; }
      const a = k === 'bank' ? { t: V.side === 'in' ? 'deposit' : 'withdraw', n } : k === 'shark' ? { t: V.side, n } : { t: V.side === 'in' ? 'stash' : 'unstash', g: V.g, n }; if (act(a, 'buy')) { if (k === 'shark' && !S.debt) { pop('Debt paid off', 'big'); A.play('rank'); } if (k === 'stash') { V.n = 0; if (!(V.side === 'in' ? S.inv : S.stash)[V.g]) V.g = null; } else V.n = 0; render(); }
    },
    do(d) { const a = { t: d.t }; if (d.i !== undefined) a.i = +d.i; if (act(a, 'buy')) { V.note = { home: 'Welcome home.', bag: 'Lighter already.', gun: 'Be careful with that.', hire: 'One more pair of hands.' }[d.t] || ''; render(); } },
    stop(d) { const i = +d.i; if (V.to === i && !(i === S.at && (!S.sk || V.drive))) return ON.go(); V.to = i; A.play('tap'); render(); }, go() { travel(V.to, V.drive); }, finish() { act({ t: 'finish' }); render(true); },
    ans(d) { const e = $('#type'); if (e) e.dataset.all = 1; if (act({ t: 'answer', yes: !!d.y, i: +d.i || 0 }, 'tap')) { me.look = Pe.walker(Pe.me(S.who)); if (!S.q.length && !S.fight && S.day === 1 && S.stats.trades === 0) banner(); render(true); } },
    fight(d) { const hp = S.hp, F = S.fight; drawFight.hurt = F.hurt; drawFight.how = d.h; if (act({ t: 'fight', how: d.h }, d.h === 'shoot' ? (G.gunCount(S) ? 'shot' : 'hit') : 'swing')) { shot = now(); if (!S.over && S.hp < hp) { setTimeout(() => A.play('shot'), 140); document.body.classList.add('ouch'); setTimeout(() => document.body.classList.remove('ouch'), 250); } if (d.h === 'leave') { W.stars = 0; A.music('day'); } render(d.h === 'leave'); } },
    chat(d) { const w = +d.w; for (const t of D.texts) if (t.w === w) t.new = 0; open('chat', { w }); }, ask(d) {
      const w = V.w, say = (q, a) => { text(w, q, 1); render(); A.play('tap'); setTimeout(() => { text(w, a); for (const t of D.texts) if (t.w === w && V && V.k === 'chat') t.new = 0; A.play('phone'); if (V && V.k === 'chat') render(); else hud(); save(); }, 650); };
      if (d.q === 'price') say(w === S.at ? "What's good today?" : 'What were you paying?', quote(w)); if (d.q === 'where') { const s = W.place.spots.filter(s => s.k === 'dealer').sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; W.way = { x: s.x, y: s.y + 6 }; say('Where are you?', s.door ? 'In the smoke shop by the Metro. I marked it for you.' : 'Standing where I always stand. I marked it for you.'); } if (d.q === 'meet') { const ok = !W.room && !me.car && W.call(w); say('Can you come to me?', ok ? 'On my way. Stay where you are.' : W.stars > 0 ? 'With all those sirens? No chance.' : W.room ? 'Step outside and I will.' : W.comer ? 'I said I am coming.' : "Can't get to you there. Try another corner."); }
    },
    mark(d) { V = X.V = null; if (W.room) W.outside(), fit(), A.inside(false), spotAt = null; const x = +d.x, y = +d.y + 10; W.way = { x, y }; if (!me.car) W.go(x, y); A.play('tap'); render(); },
    zoom(d) { zoom(+d.d); }, full() { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); setTimeout(render, 300); }, toggle(d) { D.set[d.s] = !D.set[d.s]; if (d.s === 'hints' && D.set.hints) { D.done = 0; D.tut = Math.min(D.tut, 5); } if (d.s === 'night') { W.late = D.set.night ? 26 : 16.5; W.hour = Math.min(W.hour, W.late); } A.play('tap'); save(); render(); }, hush() { D.done = 1; save(); hud(); },
    title() { title(); }, drop() { S = X.S = null; title(); }, resume() { load('roam'); if (S) play(); }, timed() { load('timed'); if (S) play(); }, run(d) { start(d.m); }, new() { start('roam'); }, daily() { start('daily'); }, again() { start(S.roam ? 'roam' : S.daily ? 'daily' : S.mode === 'classic' ? 'classic' : S.days > 30 ? 'long' : 'modern'); },
    copy(d, b) { const t = `Crosstown${S.daily ? ' daily ' + S.daily : ''}: ${usd(S.over.net)}, ${G.rank(S.over.net)}, score ${G.score(S.over.net)}/100`, ok = v => { b.textContent = v ? 'Copied' : "Couldn't copy"; }; navigator.clipboard ? navigator.clipboard.writeText(t).then(() => ok(1), () => ok(0)) : ok(0); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if (busy) return; ON[b.dataset.a](b.dataset, b); } else if (e.target.classList.contains('veil') && !$('.lock', ui) && !$('.talk', ui) && mode === 'play') close(); else if ($('#type')) $('#type').dataset.all = 1; });
  document.addEventListener('input', e => { const t = e.target; if (t.id === 'slide') setN(+t.value, t); if (t.id === 'amount') setN(+t.value.replace(/\D/g, ''), t); if (t.dataset.set) { D.set[t.dataset.set] = +t.value / 10; A.set({ [t.dataset.set]: +t.value / 10 }); if (t.dataset.set === 'fx') A.play('coin'); save(); } });
  document.addEventListener('focusin', e => { if (e.target.id === 'amount') e.target.select(); });
  document.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('.stop'); if (b && e.pointerType === 'mouse' && V && V.k === 'metro' && V.to !== +b.dataset.i) { V.to = +b.dataset.i; render(); } });
  const inspect = e => { const c = e.target.closest && e.target.closest('.chart[data-v]'); if (!c) return; const v = c.dataset.v.split(','), p = c.dataset.p.split(',').map(x => x.split(' ')), b = c.getBoundingClientRect(), i = clamp(Math.round(((e.clientX - b.left) / b.width * 360 - 12) / 336 * (v.length - 1)), 0, v.length - 1), g = $('.cross', c), day = +c.dataset.first + i; g.setAttribute('transform', `translate(${p[i][0]} 0)`); g.firstChild.setAttribute('opacity', 1); g.lastChild.setAttribute('y', p[i][1] - 5); $('#tip').textContent = `${day === S.day ? 'Today' : day > 0 ? `Day ${day}` : `${S.day - day} days ago`}: ${usd(+v[i])}`; };
  document.addEventListener('pointermove', inspect); document.addEventListener('pointerdown', inspect);

  /* ---------- keys ---------- */
  const held = {}, KEYS = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run', Space: 'brake' };
  addEventListener('blur', () => { for (const k in held) held[k] = 0; });
  addEventListener('keyup', e => { if (KEYS[e.code]) held[KEYS[e.code]] = 0; });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; keys = true; A.wake(); const c = e.code, typing = document.activeElement && document.activeElement.id === 'amount';
    if (ui.innerHTML) {
      const lock = $('.lock, .talk', ui); if (c === 'Escape' || (c === 'Backspace' && !typing)) { e.preventDefault(); if (V && !lock) return c === 'Backspace' && $('.bk', ui) || $('.bk', ui) && V.from === 'title' ? ON.back() : mode === 'title' ? ON.back() : close(); return; }

      if (V && !typing) { if (c === 'KeyQ' && V.k === 'market') { const g = document.activeElement.closest && document.activeElement.closest('.good'), b = g && $('[data-a=quick]', g) || $('.good [data-a=quick]:not(:disabled)', ui); if (b && !b.disabled) b.click(); return; } if (c === 'KeyX' && V.k === 'market') { const b = $('[data-a=sellall]', ui); if (b && !b.disabled) b.click(); return; } if (V.k === 'metro' && /^Digit[1-8]$/.test(c)) { const i = +c[5] - 1; if (G.placeIds(S).includes(i)) ON.stop({ i }); return; } if ((c === 'KeyT' || c === 'KeyM') && $('.phone', ui)) return close(); }
      const L = focusable(), i = L.indexOf(document.activeElement), dir = c === 'ArrowDown' || c === 'KeyS' && !typing ? 1 : c === 'ArrowUp' || c === 'KeyW' && !typing ? -1 : 0, sd = c === 'ArrowRight' || c === 'KeyD' && !typing ? 1 : c === 'ArrowLeft' || c === 'KeyA' && !typing ? -1 : 0;
      if (dir || (sd && document.activeElement.type !== 'range')) { if (typing && sd) return; e.preventDefault(); if (e.repeat && !dir) return; const cur = L[i], r = cur && cur.getBoundingClientRect(); let n = null; if (r) { let bd = 1e9; const cx = r.left + r.width / 2, cy = r.top + r.height / 2; for (const b of L) { if (b === cur) continue; const q = b.getBoundingClientRect(), dx = clamp(cx, q.left, q.right) - cx, dy = q.top + q.height / 2 - cy, a = dir ? dy * dir : (q.left + q.width / 2 - cx) * sd, o = dir ? Math.abs(dx) : Math.abs(dy); if (a > 4) { const s = a + o * 3; if (s < bd) { bd = s; n = b; } } } } if (!r) n = L[0]; if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); A.play('move'); } return; }
      if (c === 'KeyE' && !typing) { e.preventDefault(); if (e.repeat) return; const b = i >= 0 ? L[i] : L[0]; if (b) b.click(); return; } if (c === 'Enter' && typing) { e.preventDefault(); const b = $('#confirm'); if (b && !b.disabled) b.click(); } if (c === 'Space' && i < 0) e.preventDefault(); return;
    }
    if (mode !== 'play') return; if (KEYS[c]) { held[KEYS[c]] = 1; if (c !== 'ShiftLeft') e.preventDefault(); } if (e.repeat || busy) return;
    if (c === 'KeyE' || c === 'Enter') { e.preventDefault(); near = reach(); if (near && !near.f) doUse(); } if (c === 'KeyF') { e.preventDefault(); doCar(); } if (c === 'KeyT') { e.preventDefault(); open('phone'); } if (c === 'KeyM') { e.preventDefault(); open('map'); } if (c === 'Space' && !me.car) W.punch(); if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); if (W.room) return leaveRoom(); open('pause'); } if (c === 'Tab') { e.preventDefault(); open('you'); }
  });

  /* ---------- mouse and touch ---------- */
  let touch = matchMedia('(pointer: coarse)').matches, st = null; const stick = $('#stick'); document.body.classList.toggle('touch', touch);
  addEventListener('pointerdown', e => { A.wake(); keys = false; if (e.pointerType === 'touch' !== touch) { touch = e.pointerType === 'touch'; document.body.classList.toggle('touch', touch); tutShown = ''; if (S && mode === 'play') hud(); } }, true);
  const view = $('#view');
  view.addEventListener('pointerdown', e => { if (mode !== 'play' || V || busy || e.button) return; st = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, t: now(), stick: false, touch: e.pointerType === 'touch' }; try { view.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ } });
  view.addEventListener('pointermove', e => { if (!st || e.pointerId !== st.id) return; st.cx = e.clientX; st.cy = e.clientY; if (st.touch && !st.stick && Math.hypot(st.cx - st.x, st.cy - st.y) > 12) { st.stick = true; stick.style.display = 'block'; stick.style.left = st.x + 'px'; stick.style.top = st.y + 'px'; } if (st.stick) { const dx = st.cx - st.x, dy = st.cy - st.y, l = Math.hypot(dx, dy), m = Math.min(l, 44); stick.firstChild.style.transform = `translate(${dx / l * m}px,${dy / l * m}px)`; } });
  const up = e => { if (!st || e.pointerId !== st.id) return; const s = st; st = null; stick.style.display = 'none'; if (!s.stick && e.type === 'pointerup' && now() - s.t < 500) tap(e.clientX, e.clientY); }; view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  function tap(cx, cy) {
    if (mode !== 'play' || V || busy || me.car) return; const [x, y] = W.toWorld(cx, cy); if (W.room) { if (y > W.room.H - 14) return leaveRoom(); if (y < 104) return menu(W.room.kind); return W.go(x, y); }
    for (const s of W.place.spots) if (s.door || s.k === 'metro' || s.k === 'shut' ? Math.abs(x - s.x) < (s.k === 'metro' ? 34 : 60) && y < s.y + 4 && y > s.y - 100 : Math.abs(x - s.x) < (s.k === 'crew' ? 26 : 14) && y < s.y + 10 && y > s.y - 36) { const go = () => use(s); return Math.hypot(s.x - me.x, s.y + 8 - me.y) < 22 ? go() : W.go(s.x, s.y + (s.door || s.k === 'metro' || s.k === 'shut' ? 8 : 16), go); }
    const c = W.comer; if (c && Math.abs(x - c.x) < 14 && y < c.y + 6 && y > c.y - 34) return W.go(c.x + 14, c.y, () => menu('dealer')); const o = W.peds.find(o => !o.cop && !o.down && Math.abs(x - o.x) < 11 && y < o.y + 4 && y > o.y - 32); if (o) { o.wait = 6; return W.go(o.x + (me.x < o.x ? -13 : 13), o.y, () => { if (Math.hypot(o.x - me.x, o.y - me.y) < 30) talkTo(o); }); }
    const car = W.cars.find(c => Math.abs(x - c.x) < 24 && Math.abs(y - c.y) < 16 && c.v < 20); if (car) return W.go(car.x, car.y + (car.d === 'left' || car.d === 'right' ? 18 : 26), doCar); W.way = null; W.go(x, y); W.fx.push({ x: x - 1, y, vx: 0, vy: 0, g: 0, t: .35, c: '#fff', s: 3 });
  }
  addEventListener('wheel', e => { if (mode === 'play' && !ui.innerHTML) zoom(e.deltaY < 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('pointerdown', e => { const b = e.target.closest('#touch button, #prompt'); if (!b || busy) return; e.preventDefault(); if (b.id === 't-use' || b.id === 'prompt') { near = reach(); doUse(); } if (b.id === 't-car') doCar(); if (b.id === 't-hit') { if (me.car) held.brake = 1; else W.punch(); } }); document.addEventListener('pointerup', () => { held.brake = 0; });
  function fit() { const d = window.devicePixelRatio || 1, h = innerHeight * d, w = innerWidth * d, base = clamp(Math.round(Math.min(h / 300, w / (w < h ? 220 : 400))), 1, 12); W.scale = clamp(base + D.set.zoom, Math.max(1, Math.ceil(Math.max(w / 1472, h / 1024))), 14); if (W.room) W.scale = Math.max(1, Math.floor(Math.min(h * .74 / W.room.H, w * .92 / W.room.W))); W.resize(); document.documentElement.style.fontSize = clamp(Math.min(innerWidth / (innerWidth < innerHeight ? 27 : 74), innerHeight / 42), 13, 26) + 'px'; }
  let zoomT = 0; function zoom(d) { if (now() - zoomT < 90) return; zoomT = now(); const was = W.scale; D.set.zoom = clamp(D.set.zoom + d, -6, 6); fit(); if (W.scale === was) D.set.zoom -= d; save(); }
  addEventListener('resize', fit);

  /* ---------- every frame ---------- */
  let lastT = 0, slow = 0, walked = 0; const k = { x: 0, y: 0, run: 0, brake: 0 };
  function frame(t) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (t - lastT) / 1000 || 0); lastT = t; k.x = (held.r ? 1 : 0) - (held.l ? 1 : 0); k.y = (held.d ? 1 : 0) - (held.u ? 1 : 0); k.run = held.run; k.brake = held.brake;
    if (st && st.stick) { const dx = st.cx - st.x, dy = st.cy - st.y, l = Math.hypot(dx, dy); if (l > 8) { k.x = dx / l; k.y = dy / l; if (l < 40 && !me.car) { k.x *= .75; k.y *= .75; } k.run = l > 75; } } else if (st && me.car && now() - st.t > 80) { const [x, y] = W.toScreen(me.x, me.y); const dx = st.cx - x, dy = st.cy - y, l = Math.hypot(dx, dy) || 1; if (l > 20) { k.x = dx / l; k.y = dy / l; } }
    if (mode !== 'play' || V || busy) { k.x = k.y = k.run = k.brake = 0; } if (W.pan) { W.pan.t += dt; W.pan.x = 640 + Math.sin(W.pan.t * .07) * 330; W.pan.y = 470 + Math.sin(W.pan.t * .05) * 60; }
    const ox = me.x, oy = me.y; if (!ride.on) W.step(dt, k); if (!D.set.shake) W.shake = 0; if (mode === 'play' && D.tut === 0 && !D.done) { walked += Math.hypot(me.x - ox, me.y - oy); if (walked > 50) { D.tut = 1; walked = 0; hud(); } }
    if (ride.on) drawRide(); else W.draw(); if (W.stars > 0 && !W.frozen && (slow2 -= dt) < 0) { slow2 = 1.4; A.play('siren'); }
    if (mode === 'play' && !ride.on) { labels(); drawFight(); drawWheel(); if ((slow += dt) > .25) { slow = 0; clock(); if (D.tut === 5) tut(); if (!W.stars && !W.frozen) A.music(W.hour > 19 ? 'night' : 'day'); } if (cashShown !== S.cash) { const d = S.cash - cashShown; cashShown = Math.abs(d) < 3 ? S.cash : cashShown + Math.trunc(d * Math.min(1, dt * 9)) + Math.sign(d); put('#h-cash', Math.max(0, cashShown).toLocaleString('en-US')); } } else $('#prompt').style.display = 'none';
  }
  let slow2 = 0;
  root.Play = { get S() { return S; }, get V() { return V; }, get D() { return D; }, get mode() { return mode; }, get busy() { return busy; }, peek, W, use, open, close, render, travel, start, ON };
  A.set({ fx: D.set.fx, music: D.set.music }); hudBuild(); fit(); title(); $('#load').remove(); requestAnimationFrame(frame);
})(window);
