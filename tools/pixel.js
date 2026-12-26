// node tools/pixel.js : packs the pixel version into one file, pixel/play.html, that opens anywhere with nothing to install.
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../pixel'), read = (...p) => fs.readFileSync(path.join(dir, ...p), 'utf8');
const css = read('style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')})`);
const page = read('index.html').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${css}</style>`).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f).replace(/<\/script/g, '<\\/script')}</script>`);
if (process.argv[2] === 'check') { if (read('play.html') !== page) { console.error('pixel/play.html is out of date: run node tools/pixel.js'); process.exit(1); } } else { fs.writeFileSync(path.join(dir, 'play.html'), page); console.log(`built pixel/play.html, ${Math.round(page.length / 1024)} KB`); }
