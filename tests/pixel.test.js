// node tests/pixel.test.js [screenshot folder] [map|walk|roam|modern|classic|street|homes] : plays the pixel version in a real browser.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const out = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null, only = process.argv[3], url = 'file://' + path.resolve(__dirname, '../pixel/play.html');
if (out) fs.mkdirSync(out, { recursive: true });
(async () => {
  execFileSync('node', [path.join(__dirname, '../tools/pixel.js'), 'check'], { stdio: 'inherit' });
  const b = await chromium.launch(), errs = [], note = (w, m) => errs.push(w + ': ' + m);
  const page = async (w, o = {}) => { const c = await b.newContext({ viewport: { width: 1100, height: 640 }, reducedMotion: 'reduce', ...o }), p = await c.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', e => note(w, e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && note(w, m.text())); await p.goto(url); await p.waitForFunction(() => window.Play); return p; };
  const shot = (p, n) => out && p.screenshot({ path: `${out}/${n}.png` });

  /* every place can be walked to, and nobody is asked to walk through a wall */
  const map = async () => {
    const p = await page('map'); const r = await p.evaluate(() => {
      const bad = [], W = World; for (let at = 0; at < 8; at++) {
        W.enter(at); W.cars = []; const q = W.place, F = W.flowTo(q.start.x, q.start.y), to = (x, y) => F[(y >> 4) * q.tw + (x >> 4)], N = Game.PLACES[at].name;
        for (const s of q.spots) if (![[0, 4], [0, 12], [0, 20], [-16, 8], [16, 8], [0, -14]].some(([x, y]) => to(s.x + x, s.y + y) >= 0)) bad.push(`${N}: ${s.name} cannot be reached`);
        q.nodes.forEach((n, i) => { for (const j of n.to) { const m = q.nodes[j]; let hit = 0; for (let u = 0; u <= 1; u += .02) { const x = n.x + (m.x - n.x) * u, y = n.y + (m.y - n.y) * u; if (x > 8 && y > 8 && x < q.W - 8 && y < q.H - 8 && !W.free(x, y, 6, 4)) hit++; } if (hit) bad.push(`${N}: path ${i}-${j} is blocked in ${hit} steps`); } });
        for (const d of ['left', 'right', 'up', 'down']) for (const l of q.lanes[d]) { let n = 0; const side = d === 'left' || d === 'right', far = side ? q.W : q.coast ? 800 : q.H; for (let u = 30; u < far - 30; u += 8) if (!W.free(side ? u : l, (side ? l : u) + 7, side ? 40 : 18, side ? 14 : 28)) n++; if (n) bad.push(`${N}: the ${d} lane is blocked in ${n} places`); }
        for (const k of Game.PLACES[at].sv) if (!q.spots.some(s => s.k === k)) bad.push(`${N}: no ${k}`); if (!q.exits.length) bad.push(N + ': no way out by car');
      } return bad; }); r.forEach(m => note('map', m));
  };

  /* walk from the Metro to every door and back, a step at a time */
  const walks = at => async () => {
    const p = await page('walk'); (await p.evaluate(at => { const W = World, bad = []; W.enter(at); W.frozen = false; W.pan = null; for (const h in W.hooks) W.hooks[h] = () => {}; const q = W.place, go = (x, y) => { W.go(x, y); for (let i = 0; i < 1100 && W.me.path; i++) W.step(.03, { x: 0, y: 0 }); return Math.hypot(W.me.x - x, W.me.y - y); };
      for (const s of q.spots) { const d = s.door || s.k === 'metro' || s.k === 'shut', x = s.x, y = s.y + (d ? 8 : 16), a = go(x, y); if (a > 14) bad.push(`${Game.PLACES[at].name}: walking to ${s.name} (${x},${y}) stopped at ${W.me.x | 0},${W.me.y | 0}`); const c = go(q.start.x, q.start.y); if (c > 14) { bad.push(`${Game.PLACES[at].name}: stuck coming back from ${s.name} at ${W.me.x | 0},${W.me.y | 0}`); W.me.x = q.start.x; W.me.y = q.start.y; } } return bad; }, at)).forEach(m => note('walk', m)); await p.context().close();
  };
  const walk8 = async () => { await Promise.all([0, 1, 2, 3].map(async i => { await walks(i)(); await walks(i + 4)(); })); };

  /* a whole run with keys and clicks */
  const run = mode => async () => {
    const p = await page(mode), seen = {}, snap = async n => { if (out && !seen[n]) { seen[n] = 1; await p.waitForTimeout(150); await shot(p, `${mode}-${n}`); } };
    if (mode === 'roam') await p.click('[data-a=new]'); else { await p.click('[data-k=timed]'); await p.click(`[data-m=${mode}]`); } if (mode !== 'classic') await p.click('.who button >> nth=1');
    const see = () => p.evaluate(() => { const S = Play.S; return { mode: Play.mode, busy: Play.busy, v: Play.V && Play.V.k, day: S && S.day, days: S && S.days, at: S && S.at, fight: S && S.fight && (S.fight.done || 'on'), q: S && S.q.length, qt: S && S.q[0] && S.q[0].id, room: !!World.room }; });
    const walk = async k => { // set off for a place from the map on the phone, then press E at the door
      const ok = await p.evaluate(k => { const s = World.place.spots.find(s => s.k === k); if (!s) return false; Play.ON.mark({ x: s.x, y: s.y - (s.door || k === 'metro' ? 2 : -6) }); return true; }, k); if (!ok) return false;
      await p.evaluate(() => { for (let i = 0; i < 900 && World.me.path; i++) World.step(.03, { x: 0, y: 0 }); }); // the same steps the game takes, without waiting for the clock
      await p.waitForTimeout(60); if ((await see()).v) return true;
      await p.keyboard.press('e'); for (let i = 0; i < 20; i++) { await p.waitForTimeout(60); if ((await see()).v) return true; } note(mode, `could not open ${k} on day ${(await see()).day}`); return false;
    };
    let last = 0, tried = 0; const visits = {};
    for (let i = 0; i < 900; i++) {
      const s = await see(); if (s.mode === 'end') break; if (s.busy) { await p.waitForTimeout(60); continue; }
      if (s.fight) { await snap('fight'); await p.click(s.fight === 'on' ? '[data-h=run]' : '[data-h=leave]'); continue; }
      if (s.q) { await snap('event-' + (s.qt || 'note')); const o = p.locator('.opt:enabled'); await o.nth(s.qt === 'risk' ? 1 : i % await o.count()).click(); continue; }
      if (s.v) { await p.keyboard.press('Escape'); await p.waitForTimeout(40); continue; }
      if (s.room) { await p.keyboard.down('s'); await p.waitForTimeout(260); await p.keyboard.up('s'); await p.waitForTimeout(200); continue; }
      if (mode === 'roam' && s.day > 33) { await p.keyboard.press('Escape'); await p.click('[data-k=quit]'); await p.click('[data-a=finish]'); continue; }
      if (s.day === last && tried > 5) { note(mode, 'stuck on day ' + s.day); break; } if (s.day !== last) { last = s.day; tried = 0; await snap('place-' + s.at); } else tried++;
      if (!await walk('dealer')) continue; await snap('market'); if (await p.locator('[data-a=sellall]:enabled').count()) { await p.keyboard.press('x'); await p.waitForTimeout(900); await snap('sold'); if ((await see()).q) continue; }
      if (s.day === s.days) { for (let k = 0; k < 14; k++) { const b = p.locator('[data-a=quick][data-w=sell]'); if (!await b.count()) break; await b.first().click(); } }
      else { const g = await p.evaluate(() => { const S = Play.S, G = Game.goods(S); return Object.keys(S.prices).filter(g => !G[g].mix && Game.maxBuy(S, g)).sort((a, b) => (S.prices[a] - G[a].lo) / (G[a].hi - G[a].lo) - (S.prices[b] - G[b].lo) / (G[b].hi - G[b].lo) - (G[a].hi > 1000 ? .1 : 0) + (G[b].hi > 1000 ? .1 : 0))[0]; }); if (g) { await p.click(`[data-a=trade][data-g=${g}]`); await snap('trade'); await p.click('[data-a=side][data-s=buy]'); await p.click('[data-a=part][data-f="1"]'); const c = p.locator('#confirm:enabled'); if (await c.count()) await c.click(); } }
      await p.keyboard.press('Escape');
      const sv = (await p.evaluate(() => Game.services(Play.S).filter(k => k !== 'talk'))).filter(k => (visits[k] || 0) < 2); if (sv.length && s.day % 2) { const k = sv[0]; visits[k] = (visits[k] || 0) + 1; if (await walk(k)) { await p.waitForTimeout(100); await snap('in-' + k); const g = p.locator('#ui .main .btn.go:enabled, #ui .main .row:enabled'); if (await g.count()) await g.first().click(); await p.waitForTimeout(80); await snap('did-' + k); await p.keyboard.press('Escape'); await p.waitForTimeout(80); await p.keyboard.press('Escape'); await p.waitForTimeout(300); while ((await see()).room && !(await see()).q) { await p.keyboard.down('s'); await p.waitForTimeout(300); await p.keyboard.up('s'); await p.waitForTimeout(220); } if ((await see()).v) await p.keyboard.press('Escape'); if ((await see()).q) continue; } }
      if (!await walk('metro')) continue; await snap('metro'); if (s.day === s.days) { await p.click('[data-a=finish]'); continue; }
      const n = mode === 'classic' ? 6 : 8, to = (s.at + 1 + (i * 3 + s.day) % (n - 1)) % n; await p.keyboard.press('Digit' + (to + 1)); if ((await see()).day === s.day && !(await see()).busy) await p.click('[data-a=go]'); await p.waitForTimeout(120); if ((await see()).day === s.day) note(mode, 'the ride did not leave on day ' + s.day);
    }
    if ((await see()).mode !== 'end') note(mode, 'never finished'); await p.waitForTimeout(400); await shot(p, mode + '-end'); await p.click('.endp [data-a=title]'); await p.click('[data-a=open][data-k=scores]'); if (await p.locator('.main .row').count() !== 1) note(mode, 'the score was not saved'); await shot(p, mode + '-scores'); console.log(mode, 'finished on day', last);
  };

  /* cars, police, the phone and saving */
  const street = async () => {
    const p = await page('street'); await p.click('[data-a=new]'); await p.click('.who button >> nth=0'); const ev = f => p.evaluate(f), key = async (k, ms) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); };
    const y = await ev(() => World.me.y); await key('s', 400); if (await ev(() => World.me.y) <= y) note('street', 'the player does not walk');
    await ev(() => { World.cars = World.cars.filter(c => c.who !== 'ai'); const c = World.cars[0]; Object.assign(c, { x: 736, y: 415, d: 'right', v: 0 }); World.me.x = 736; World.me.y = 432; }); await p.waitForTimeout(80); await p.keyboard.press('f'); if (!await ev(() => World.me.car)) note('street', 'could not get in the car');
    await key('d', 900); await shot(p, 'street-drive'); if (await ev(() => World.me.x) < 780) note('street', 'the car does not drive'); await ev(() => { World.cars = [World.me.car]; const c = World.me.car; c.d = 'right'; c.y = World.place.lanes.right[0]; c.x = World.place.W - 90; c.v = 100; }); await key('d', 1200); await p.waitForTimeout(100);
    if (!await ev(() => Play.V && Play.V.drive)) note('street', 'driving out of town did not ask where to go'); else { await shot(p, 'street-leave'); await p.click('.stop[data-i="4"]'); if (await ev(() => Play.S.day) === 1) await p.click('[data-a=go]'); await p.waitForTimeout(900); if (await ev(() => Play.S.at) !== 4 || !await ev(() => World.me.car)) note('street', 'did not arrive by car'); }
    await ev(() => { Play.S.q = []; Play.S.fight = null; Play.render(); }); await shot(p, 'street-arrive'); await key('d', 200); await key('Space', 500); await p.keyboard.press('f'); if (await ev(() => World.me.car)) note('street', 'could not get out');
    await ev(() => { World.me.x = 700; World.me.y = 366; World.cars = []; }); await p.keyboard.press('t'); await p.click('[data-k=msgs]'); await p.click('[data-a=chat][data-w="4"]'); await p.click('[data-q=price]'); await p.waitForTimeout(900); await p.click('[data-q=meet]'); await p.waitForTimeout(900); await shot(p, 'street-chat'); if (await p.locator('.msg').count() < 5) note('street', 'no answers on the phone'); await p.keyboard.press('Escape');
    let came = false; for (let i = 0; i < 120 && !came; i++) { await p.waitForTimeout(150); came = await ev(() => World.comer && World.comer.here); } if (!came) note('street', 'the dealer never came'); else { await p.keyboard.press('e'); await p.waitForTimeout(100); if (await ev(() => Play.V && Play.V.k) !== 'market') note('street', 'could not trade with the dealer who came'); await p.keyboard.press('Escape'); }
    await ev(() => { const o = World.peds.find(o => !o.cop); o.x = World.me.x + 14; o.y = World.me.y; o.wait = 3; World.me.d = 'right'; }); await p.keyboard.press('Space'); await p.waitForTimeout(100); if (!await ev(() => World.stars)) note('street', 'hitting someone went unnoticed'); let f = false; for (let i = 0; i < 160 && !f; i++) { await p.waitForTimeout(150); if (i === 14) await shot(p, 'street-chase'); f = await ev(() => !!Play.S.fight); } if (!f) note('street', 'the police never came'); else { await p.waitForTimeout(200); await shot(p, 'street-caught'); for (let i = 0; i < 40 && await ev(() => Play.S.fight); i++) { await p.click(await ev(() => Play.S.fight.done) ? '[data-h=leave]' : '[data-h=run]'); if (await ev(() => !!Play.S.over)) break; } }
    if (!await ev(() => Play.S.over)) { await ev(() => { Play.S.q = []; Play.render(); }); await ev(() => { World.hour = 22; }); await p.waitForTimeout(400); await shot(p, 'street-night'); const was = await ev(() => [Play.S.day, Play.S.cash].join()); await p.keyboard.press('Escape'); await p.click('[data-a=title]'); await p.reload(); await p.waitForFunction(() => window.Play); await p.click('[data-a=resume]'); if (await ev(() => [Play.S.day, Play.S.cash].join()) !== was) note('street', 'the run was not kept'); }
  };
  /* buying, living in, renting out and selling property with the real buttons, and keeping the two kinds of game apart */
  const homes = async () => {
    const p = await page('homes'), ev = (f, a) => p.evaluate(f, a), ok = (v, m) => v || note('homes', m), at = async id => { await ev(id => { World.cars = []; World.peds = []; const q = World.place.spots.find(s => s.id === id); World.me.x = q.x; World.me.y = q.y + 10; }, id); await p.waitForTimeout(80); await p.keyboard.press('e'); await p.waitForTimeout(700); }, quiet = () => ev(() => { Play.S.q = []; Play.S.fight = null; Play.render(); });
    await p.click('[data-a=new]'); await p.click('.who button >> nth=0'); await ev(() => { Play.S.cash = 100000; Play.S.inv = { weed: 5 }; Play.S.cost = { weed: 9 }; });
    await at('boyle2'); await shot(p, 'homes-buy'); await p.click('[data-t=pbuy]'); ok(await ev(() => Play.S.res) === 'boyle2', 'did not move in'); await p.keyboard.press('Escape'); await at('boyle2'); ok(await ev(() => World.room && World.room.kind) === 'pad', 'could not go inside'); await shot(p, 'homes-room'); if (!await ev(() => !!Play.V)) await p.keyboard.press('e');
    await p.click('[data-a=box]'); await p.click('#confirm'); ok(await ev(() => Play.S.own.boyle2.inv.weed) === 5, 'goods were not stored'); await p.click('.bk'); ok(await p.locator('[data-a=sellit]:disabled').count() === 1, 'could sell a home with goods in it'); await p.click('[data-a=sleep]'); await p.waitForTimeout(900); await quiet(); ok(await ev(() => Play.S.day === 2 && !World.room && Math.abs(World.me.x - World.place.spots.find(s => s.id === 'boyle2').x) < 2), 'did not wake up at home');
    await ev(() => { Play.S.cash = 400000; }); await at('boyle4'); await p.click('[data-t=pbuy]'); await p.keyboard.press('Escape'); await at('boyle4'); await shot(p, 'homes-tenant'); if (!await ev(() => !!Play.V)) await p.keyboard.press('e'); await p.click('[data-t=pfix]'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(400); const had = await ev(() => Play.S.bank); await ev(() => Play.travel(0)); await p.waitForTimeout(900); ok(await ev(() => Play.S.bank) > had + 1500, 'no rent came in'); await quiet();
    await p.keyboard.press('t'); await p.click('[data-k=property]'); await shot(p, 'homes-list'); await p.click('.row >> nth=1'); await p.click('[data-a=sellit]'); await p.click('[data-t=psell]'); ok(await ev(() => !Play.S.own.boyle4), 'could not sell by phone'); await p.keyboard.press('Escape');
    const was = await ev(() => [Play.S.day, Play.S.cash].join());
    await p.keyboard.press('Escape'); await p.click('[data-a=title]'); await p.click('[data-k=timed]'); await p.click('[data-m=classic]'); ok(await ev(() => Play.S.days) === 30, 'the timed run did not start'); await at('boyle1'); ok(!await ev(() => Play.V), 'property is for sale in Classic'); await p.keyboard.press('Escape'); await p.click('[data-a=title]'); await p.reload(); await p.waitForFunction(() => window.Play); await p.click('[data-a=resume]'); ok(await ev(() => [Play.S.day, Play.S.cash].join()) === was, 'a timed run touched the free roam game'); await p.keyboard.press('Escape'); await p.click('[data-a=title]'); await p.click('[data-k=timed]'); await p.click('[data-a=timed]'); ok(await ev(() => Play.S.mode) === 'classic', 'the timed run was lost');
    // a 30-day game saved by the first version carries on without a last day
    const old = await ev(() => { const g = Game.create({ seed: 4 }); g.day = 30; return JSON.stringify({ game: g, hour: 12, mode: 'modern', scores: [], run: {}, texts: [], textRun: 4, textDay: 30 }); }); const c = await b.newContext({ viewport: { width: 1100, height: 640 } }); await c.addInitScript(o => { if (!localStorage.getItem('crosstown.pixel.v1')) localStorage.setItem('crosstown.pixel.v1', o); }, old); const r = await c.newPage(); r.on('pageerror', e => note('homes', e.message)); await r.goto(url); await r.waitForFunction(() => window.Play); await r.click('[data-a=resume]'); ok(await r.evaluate(() => Play.S.roam && Play.S.day === 30), 'the old save did not carry on'); await r.evaluate(() => Play.travel(1)); await r.waitForTimeout(1600); ok(await r.evaluate(() => Play.S.day) === 31, 'day 31 never came');
  };
  const all = { map, walk: walk8, homes, roam: run('roam'), modern: run('modern'), classic: run('classic'), street }; await Promise.all(Object.keys(all).filter(k => !only || k === only).map(k => all[k]().catch(e => note(k, e.message.split('\n').slice(0, 3).join(' ')))));
  await b.close(); if (errs.length) { console.error(errs.length + ' problems:\n' + [...new Set(errs)].join('\n')); process.exit(1); } console.log('pixel version: all good');
})();
