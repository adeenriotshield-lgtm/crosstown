// node tools/pixel.js : packs the pixel version into one file, pixel/play.html, that opens anywhere with nothing to install,
// and into play/, the same page as an app for the Home Screen (play/ also holds the icons, sw.js and the manifest).
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../pixel'), app = path.join(__dirname, '../play'), read = (...p) => fs.readFileSync(path.join(dir, ...p), 'utf8');
const css = read('style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')})`);
const page = read('index.html').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${css}</style>`).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f).replace(/<\/script/g, '<\\/script')}</script>`);
const head = `<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Crosstown">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
</head>`, end = `<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});</script>\n</body>`;
const swap = (s, a, b) => { const i = s.lastIndexOf(a); return s.slice(0, i) + b + s.slice(i + a.length); }, cut = page.indexOf('</head>'), installed = swap(page.slice(0, cut) + head + page.slice(cut + 7), '</body>', end);
const out = [[path.join(dir, 'play.html'), page], [path.join(app, 'index.html'), installed]];
if (process.argv[2] === 'check') { for (const [f, s] of out) if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== s) { console.error(path.relative(path.join(__dirname, '..'), f) + ' is out of date: run node tools/pixel.js'); process.exit(1); } } else { for (const [f, s] of out) fs.writeFileSync(f, s); console.log(`built pixel/play.html and play/, ${Math.round(page.length / 1024)} KB`); }
