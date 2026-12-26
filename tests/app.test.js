// node tests/app.test.js [screenshot] : the Home Screen app in play/ starts, keeps its save, and opens with no connection.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), dir = path.join(__dirname, '../play'), TYPE = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
const web = http.createServer((q, r) => { const f = path.join(dir, path.basename(q.url.replace(/^\/crosstown\/play\/$/, 'index.html'))); if (!q.url.startsWith('/crosstown/play/') || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[f.split('.').pop()] }); r.end(fs.readFileSync(f)); });
web.listen(0, async () => {
  const url = `http://localhost:${web.address().port}/crosstown/play/`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => r.status() >= 400 && errs.push(r.url()));
  try {
    await p.goto(url); await p.waitForFunction(() => window.Play); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
    const cdp = await c.newCDPSession(p), m = await cdp.send('Page.getAppManifest'), bad = await cdp.send('Page.getInstallabilityErrors'); assert.deepEqual(m.errors, []); assert.deepEqual(bad.installabilityErrors.filter(e => e.errorId !== 'in-incognito'), []);
    await p.click('[data-a=new]'); await p.click('.who button >> nth=1'); await p.evaluate(() => { Play.S.cash = 4321; Play.ON.pause(); Play.ON.title(); }); web.close(); web.closeAllConnections(); await p.reload(); await p.waitForFunction(() => window.Play); await p.click('[data-a=resume]'); assert.equal(await p.evaluate(() => Play.S.cash), 4321); if (process.argv[2]) await p.screenshot({ path: process.argv[2] }); assert.deepEqual(errs, []); console.log('app ok: installs, saves and opens offline');
  } catch (e) { console.error(e.message, errs); process.exitCode = 1; } await b.close(); web.close();
});
