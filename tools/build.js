// node tools/build.js : builds both editions, street/ and store/, from src/ and editions/. Run it after every change.
const fs = require('fs'), path = require('path'), at = (...p) => path.join(__dirname, '..', ...p);
for (const ed of ['street', 'store']) {
  fs.mkdirSync(at(ed), { recursive: true });
  for (const f of ['stories.js', 'engine.js', 'art.js', 'app.js', 'style.css']) fs.copyFileSync(at('src', f), at(ed, f));
  fs.copyFileSync(at('editions', ed + '.js'), at(ed, 'goods.js'));
  const page = fs.readFileSync(at('src/index.html'), 'utf8');
  fs.writeFileSync(at(ed, 'index.html'), ed === 'store' ? page.replace(/<meta name="claude:search"[^>]*>\n/, '') : page);
}
console.log('built street/ and store/');
