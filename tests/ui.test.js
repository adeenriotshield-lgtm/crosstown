// node tests/ui.test.js [screenshot dir] : plays whole games through the real interface at iPhone size.
const { chromium, devices } = require('playwright'), path = require('path');
const out = process.argv[2], url = 'file://' + path.resolve(__dirname, '../web/index.html');
(async () => {
  const b = await chromium.launch(), errs = [], { defaultBrowserType, ...phone } = devices['iPhone 13'];
  const page = async o => { const c = await b.newContext({ ...phone, deviceScaleFactor: 1, ...o }); const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.goto(url); return p; };
  const shot = (p, n) => out && p.screenshot({ path: `${out}/${n}.png` });
  const wide = async (p, n) => { if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('footer .btn')].some(b => b.scrollWidth > b.clientWidth) || [...document.querySelectorAll('dialog[open]')].some(d => d.scrollWidth > d.clientWidth))) errs.push('sideways overflow: ' + n); };
  const seen = {};
  const snap = async (p, n) => { if (!seen[n]) { seen[n] = 1; await wide(p, n); await p.waitForTimeout(260); await shot(p, n); } };
  const game = async mode => {
    const p = await page({ reducedMotion: 'reduce' }); await snap(p, '1-title');
    await p.click(`[data-m=${mode}]`); await p.click('[data-a=new]'); if (mode === 'modern') await p.click('dialog [data-i="2"]'); await snap(p, 'g-tour-offer'); await p.click('dialog [data-a=tour]');
    for (let k = 1; await p.locator('#coach .go').count(); k++) { await snap(p, `g-tour-${mode}-${k}`); const b = await p.locator('.tipbox').boundingBox(); if (b.y < 0 || b.y + b.height > 664 || b.x < 0) errs.push('tour box off screen, step ' + k); await p.click('#coach .go'); if (k > 6) break; }
    for (let i = 0; i < 400; i++) {
      if (await p.locator('[data-a=again]').count()) break;
      if (await p.locator('dialog[open] [data-a=fight]').count()) { await snap(p, '5-fight-' + mode); const l = p.locator('dialog [data-h=leave]'); await (await l.count() ? l : p.locator('dialog [data-h=run]')).click(); continue; }
      if (/Smells like/.test(await p.locator('dialog[open] h2').allInnerTexts())) { await p.locator('dialog [data-a=ans]').first().click(); continue; }
      if (await p.locator('dialog[open] [data-a=ans]').count()) { await snap(p, (await p.locator('dialog .face').count() ? 's-' : '6-event-') + (await p.locator('dialog h2').innerText()).replace(/\W+/g, '-') + (await p.locator('dialog .said').count() ? '-reply' : '')); await p.locator('dialog [data-a=ans]:enabled').nth(i % await p.locator('dialog [data-a=ans]:enabled').count()).click(); continue; }
      await snap(p, '2-game-' + (await p.locator('.sign h1').innerText()).replace(/\W+/g, '-'));
      for (const k of await p.locator('[data-a=sv]').evaluateAll(x => x.map(y => y.dataset.k))) { await p.click(`[data-k=${k}]`); await snap(p, '7-' + k); const go = p.locator('dialog [data-a=train]:enabled, dialog [data-a=work]:enabled, dialog [data-a=wrestle]:enabled, dialog [data-a=deed]:enabled'); while (await go.count()) await go.last().click(); if (k === 'casino' && await p.locator('dialog [data-f="0.25"]').count()) { await p.click('dialog [data-f="0.25"]'); const b = p.locator('dialog #confirm:enabled'); if (await b.count()) { await b.click(); if (!/win|lose/.test(await p.locator('.note').innerText())) errs.push('no casino result'); } } await snap(p, '7-' + k + '-after'); const c = p.locator('dialog #confirm:enabled'); if (k === 'shark' && i > 20 && await c.count()) await c.click(); else await p.click('dialog [data-a=close]'); }
      for (const g of await p.locator('.good small.up, .good small.dn').evaluateAll(x => x.map(y => y.closest('.good').dataset.g))) { await p.click(`.good[data-g=${g}]`); await snap(p, '3-sell'); await p.click('#confirm'); }
      const tk = p.locator('[data-a=talk]:enabled'); if (i % 2 && await tk.count()) { await tk.click(); continue; }
      if (mode === 'modern' && i % 3 === 0) { await p.click('[data-a=stocks]'); await snap(p, 'e-stocks' + (i > 20 ? '-held' : '')); await p.click(`dialog [data-a=stock][data-i="${i % 8}"]`); await p.click('dialog [data-s=sbuy]'); await p.click('dialog [data-f="0.25"]'); const b = p.locator('dialog #confirm:enabled'); if (await b.count()) { await b.click(); if (!/Bought/.test(await p.locator('.note').innerText())) errs.push('no stock receipt'); } await p.locator('.chart').hover({ position: { x: 150, y: 60 } }); if (!/Day|ago/.test(await p.locator('#tip').innerText())) errs.push('chart hover'); await snap(p, 'e-stock' + (i > 20 ? '-later' : '')); await p.click('dialog [data-a=close]'); }
      if (i > 12) { await p.click('[data-a=coat]'); await snap(p, 'c-you-' + mode); await p.click('dialog [data-a=close]'); }
      if (await p.locator('[data-a=finish]').count()) { await p.click('[data-a=finish]'); await snap(p, '8-finish'); await p.click('[data-a=end]'); break; }
      const rows = await p.locator('.good:has(.pr)').evaluateAll(x => x.map(y => [y.dataset.g, parseFloat(y.querySelector('.rng').style.getPropertyValue('--x'))]).sort((a, b) => a[1] - b[1]));
      for (const [g] of rows.slice(0, 4)) { await p.click(`.good[data-g=${g}]`); if (await p.locator('#confirm:enabled').count()) { await snap(p, '3-buy'); await p.click('#confirm'); break; } await p.click('dialog [data-a=close]'); }
      await p.click('[data-a=ride]'); const n = mode === 'classic' ? 6 : 8, here = await p.evaluate(() => +[...document.querySelectorAll('.st')].find(e => /you are here/.test(e.getAttribute('aria-label'))).dataset.to);
      await p.locator(`.st[data-to="${(here + 1 + Math.floor(Math.random() * (n - 1))) % n}"]`).click(); await snap(p, '4-map-' + mode); await p.click('[data-a=go]'); await p.waitForTimeout(100); await p.waitForFunction(() => !document.querySelector('#app').inert);
    }
    if (!await p.locator('[data-a=again]').count()) errs.push(mode + ' never reached the end');
    await wide(p, 'end'); await shot(p, '9-end-' + mode); await p.click('[data-a=home]'); await p.click('[data-a=menu]'); await p.click('[data-a=scores]'); if (await p.locator('dialog li').count() !== 1) errs.push('score not saved');
  };
  const layouts = async () => { // save survives a reload; number entry; smallest iPhone, dark
    const p = await page({ viewport: { width: 320, height: 568 }, colorScheme: 'dark' }); await p.click('[data-a=new]'); await p.waitForTimeout(260); await wide(p, 'small pick'); await shot(p, 'a-small-pick'); await p.click('dialog [data-i="0"]'); await p.click('dialog [data-a=skip]'); await p.click('.good >> nth=-1'); await p.fill('#amount', '7'); const g = await p.locator('#confirm').innerText(); if (!/^Buy 7 /.test(g)) errs.push('typed amount: ' + g);
    await p.click('#confirm'); await wide(p, 'small'); await shot(p, 'a-small-dark'); await p.click('[data-a=ride]'); await p.waitForTimeout(260); await wide(p, 'small map'); await shot(p, 'a-small-map'); await p.reload(); await p.click('[data-a=resume]'); if (!/Pockets\s+7\//.test(await p.locator('.meters').innerText())) errs.push('save lost');
    const q = await page({ viewport: { width: 720, height: 900 } }); await q.click('[data-a=new]'); await q.click('dialog [data-i="0"]'); await q.click('dialog [data-a=skip]'); await q.click('[data-a=ride]'); await q.click('.st[data-to="3"]'); await q.click('[data-a=go]'); if (!await q.locator('.train').count()) errs.push('no train'); await q.waitForFunction(() => !document.querySelector('#app').inert); if (!/Downtown/.test(await q.locator('.sign h1').innerText())) errs.push('did not travel'); await wide(q, 'pane'); await shot(q, 'b-pane');
  };
  // a third argument runs one part only, so the parts can run as separate processes
  const parts = { modern: () => game('modern'), classic: () => game('classic'), layouts }, only = process.argv[3];
  await Promise.all((only ? [only] : Object.keys(parts)).map(k => parts[k]()));
  await b.close(); if (errs.length) { console.error(errs); process.exit(1); } console.log('interface ok, screens seen:', Object.keys(seen).length);
})();
