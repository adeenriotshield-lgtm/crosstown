{
const B = window.Bend, $ = i => document.getElementById(i), KEY = 'takeup.v1';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const defaults = Object.fromEntries(B.TYPES.map(t => [t.id, Object.fromEntries(t.f.map(f => [f.id, f.def]))]));
let S = { type: 'offset', size: 'e12', metric: false, den: 16, vals: {}, own: {}, saved: [] };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
for (const t in defaults) S.vals[t] = { ...defaults[t], ...S.vals[t] };
const fmt = x => B.fmt(x, S.metric, S.den), type = () => B.TYPES.find(t => t.id === S.type);
const plain = x => S.metric ? String(Math.round(x * 25.4)) : B.fmt(x, false, 16).replace('"', '');
const shoe = (id = S.size) => ({ ...B.SIZES.find(s => s.id === id), ...S.own[id] });
const letter = i => 'ABCDEF'[i], SYM = { arrow: 'arrow', star: 'star', notch: 'center notch' };
let R, tab = 'bend';

/* Drawings */
const round = (pts, r) => { // polyline -> path with real bend radii
  let d = `M${pts[0]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, c, n] = [pts[i - 1], pts[i], pts[i + 1]], l1 = Math.hypot(c[0] - p[0], c[1] - p[1]), l2 = Math.hypot(n[0] - c[0], n[1] - c[1]);
    const turn = Math.abs(Math.atan2((c[0] - p[0]) * (n[1] - c[1]) - (c[1] - p[1]) * (n[0] - c[0]), (c[0] - p[0]) * (n[0] - c[0]) + (c[1] - p[1]) * (n[1] - c[1])));
    const t = Math.min(r * Math.tan(turn / 2), l1 / 2, l2 / 2), at = (q, l) => [c[0] + (q[0] - c[0]) * t / l, c[1] + (q[1] - c[1]) * t / l];
    d += `L${at(p, l1 || 1)}Q${c} ${at(n, l2 || 1)}`;
  }
  return d + `L${pts.at(-1)}`;
};
function drawShape(svg, R, done, active) {
  const W = svg.clientWidth || 360, H = svg.clientHeight || 220; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (R.error) { svg.innerHTML = ''; return; }
  // Shorten long straight ends so the bends stay readable
  const p = R.bends.map(b => b.pos), span = Math.max(p.at(-1) - p[0], R.height || 0, 8), tail = span * .55, vertical = R.anchor > 0;
  const cut0 = vertical ? 0 : Math.max(0, p[0] - tail), endLen = R.total - p.at(-1), cut1 = S.type === 'b2b' ? 0 : Math.max(0, endLen - (S.type === 'stub' ? Math.max(tail, R.height * 1.3) : tail));
  const V = { ...R, bends: R.bends.map(b => ({ ...b, pos: b.pos - cut0 })), total: R.total - cut0 - cut1 };
  const all = new Set(R.bends.map((_, i) => i)), fin = B.path(V, all), now = B.path(V, done), full = done.size === R.bends.length;
  const box = full ? fin : [...fin, ...now], xs = box.map(q => q[0]), ys = box.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), od = shoe().od;
  const k = Math.min((W - 110) / (x1 - x0 || 1), (H - 76) / (y1 - y0 || 1)), ox = (W - 30 - k * (x1 - x0)) / 2 - k * x0, oy = (H + k * (y1 - y0)) / 2 + k * y0;
  const T = ([x, y]) => [+(ox + k * x).toFixed(1), +(oy - k * y).toFixed(1)], w = Math.max(9, od * k), d = round(now.map(T), shoe().r * k);
  let s = '';
  if (full) {
    const base = T([0, 0])[1] + w / 2 + 3, top = Math.min(...fin.map(q => T(q)[1]));
    if (R.saddle) { const c = T([R.saddle.x - cut0, 0])[0], h = R.saddle.h * k; s += R.saddle.w ? `<rect x="${c}" y="${base - h}" width="${R.saddle.w * k}" height="${h}" fill="#fff" opacity=".28"/>` : `<circle cx="${c}" cy="${base - h / 2}" r="${h / 2}" fill="#fff" opacity=".28"/>`; }
    if (R.block) { const x = T([R.block.x - cut0, 0])[0]; s += `<rect x="${x}" y="${top + w / 2 + 3}" width="${W - x}" height="${Math.max(0, base - top - w / 2 - 3)}" fill="#fff" opacity=".22"/>`; }
    if (R.height) { const x = Math.min(W - 58, T([x1, 0])[0] + 14), a = T([0, y0 + (S.type === 'b2b' ? 0 : 0)])[1], b = T([0, y0 + R.height])[1];
      s += `<path d="M${x - 5} ${a}h10M${x - 5} ${b}h10M${x} ${a}V${b}" stroke="#ffd83d" stroke-width="2"/><text x="${x + 9}" y="${(a + b) / 2 + 5}" fill="#ffd83d" font-size="16" font-weight="700">${esc(fmt(R.height))}</text>`; }
  } else s += `<path d="${round(fin.map(T), shoe().r * k)}" fill="none" stroke="#fff" opacity=".3" stroke-width="2" stroke-dasharray="6 6"/>`;
  s += `<g fill="none" stroke-linejoin="round"><path d="${d}" stroke="#7f8cab" stroke-width="${w}"/><path d="${d}" stroke="#e6eaf4" stroke-width="${w * .72}"/><path d="${d}" stroke="#fff" stroke-width="${w * .22}"/></g>`;
  now.slice(1, -1).forEach((q, i) => { const [x, y] = T(q), on = active == null || active === i; if (!on) return;
    const up = y > H - 46 || i % 2 === 0 && y > 44 ? -1 : 1, yy = y + up * (w / 2 + 17); s += `<circle cx="${x}" cy="${yy}" r="13" fill="#ff4a36"/><text x="${x}" y="${yy + 5}" text-anchor="middle" font-size="15" font-weight="700" fill="#1c0400">${letter(i)}</text>`; });
  if (R.rollAngle && full) { const r = 24, a = R.rollAngle * Math.PI / 180, x = 20, y = 58; s += `<path d="M${x} ${y}h${r * 1.6}M${x} ${y}l${r * 1.5 * Math.cos(a)} ${-r * 1.5 * Math.sin(a)}" stroke="#ffd83d" stroke-width="3"/><text x="${x}" y="${y + 18}" fill="#ffd83d" font-size="14" font-weight="700">End view, ${R.rollAngle.toFixed(0)}°</text>`; }
  svg.innerHTML = s;
}
function drawTape(svg, R) {
  const W = svg.clientWidth || 360; svg.setAttribute('viewBox', `0 0 ${W} 128`);
  if (R.error) { svg.innerHTML = ''; return; }
  const u = S.metric ? 1 / 2.54 : 1, m = R.marks.map(x => x.at), sp = Math.max(m.at(-1) - m[0], 8), a = Math.max(0, m[0] - sp * .35), b = m.at(-1) + sp * .35, k = W / (b - a), X = v => (v - a) * k;
  let s = `<rect y="40" width="${W}" height="24" fill="#7f8cab"/><rect y="43" width="${W}" height="16" fill="#e6eaf4"/><rect y="47" width="${W}" height="4" fill="#fff"/><rect y="76" width="${W}" height="52" fill="#ffd83d"/>`;
  const pitch = k * u, lab = [1, 2, 5, 10, 20, 50].find(n => n * pitch > 34) || 100, sub = pitch > 80 ? 8 : pitch > 34 ? 4 : pitch > 14 ? 2 : 1;
  for (let i = Math.floor(a / u) * sub; i <= b / u * sub; i++) { const x = X(i * u / sub), whole = i % sub === 0, n = i / sub; if (!whole || pitch > 4 || n % lab === 0) s += `<path d="M${x} 76v${whole ? 20 : 11}" stroke="#171200" stroke-width="${whole ? 2 : 1}"/>`; if (whole && n % lab === 0) s += `<text x="${x}" y="116" text-anchor="middle" font-size="17" font-weight="700" fill="#171200">${n}</text>`; }
  let prev = -99, row = 0;
  R.marks.forEach((q, i) => { const x = X(q.at), t = `${letter(i)}  ${fmt(q.at)}`; row = x - prev < 84 ? 1 - row : 0; prev = x; const tx = Math.min(W - 44, Math.max(44, x));
    s += `<path d="M${x} ${row ? 34 : 38}V96" stroke="#ff4a36" stroke-width="3"/><text x="${tx}" y="${row ? 14 : 31}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${esc(t)}</text>`; });
  svg.innerHTML = s;
}
const shoeArt = (sym, flip) => { // generic hand bender shoe, hook on the left
  const on = n => sym === n ? '#ff4a36' : '#ffffff80', t = flip ? 'translate(320 0) scale(-1 1)' : '';
  return `<svg class="shoe" viewBox="0 0 320 170" role="img" aria-label="Bender shoe, ${SYM[sym]} highlighted"><g transform="${t}"><rect y="118" width="320" height="16" rx="3" fill="#8d99b6"/><rect y="121" width="320" height="6" fill="#dfe4f0"/><path d="M52 112q-16 0-16 14v12q0 10 12 10h14v-10h-10v-22z" fill="#142c8c"/><path d="M52 116H112C190 116 246 82 270 24L232 10C214 50 180 66 140 66H76Q52 70 52 116Z" fill="#1c3fc4"/><path d="M118 68L128 4h22L144 66z" fill="#8d99b6"/>
  <path d="M88 112l-9-17h18z" fill="${on('arrow')}"/><path d="M146 106l-6-12h12z M146 88a5 5 0 1 0 .1 0" fill="${on('notch')}"/><path d="M222 62l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="${on('star')}"/></g><text x="${flip ? 276 : 44}" y="166" text-anchor="middle" font-size="15" font-weight="600" fill="currentColor">hook</text></svg>`; };

/* Walkthrough text */
function steps(R) {
  const list = R.marks.map((m, i) => m.rel ? null : `${letter(i)} at ${fmt(m.at)}`).filter(Boolean), rel = R.marks.findIndex(m => m.rel), out = [];
  if (R.cut) out.push({ t: 'Cut the pipe', p: [`Cut to ${fmt(R.cut)} and ream both ends. If you’d rather trim later, leave it long.`], done: 0 });
  out.push({ t: 'Mark the pipe', p: [`Hook your tape on one end and mark ${list.join(', ')}.`, 'Run each mark all the way around so you can still see it once the pipe is in the shoe. Draw a straight line down the pipe too, to keep every bend in the same plane.'], tape: 1, done: 0 });
  R.order.forEach((i, n) => {
    const m = R.marks[i], p = [], first = n === 0;
    if (m.rel) p.push(`From the back of the finished 90, measure ${fmt(m.rel)} along the pipe and mark ${letter(i)}.`);
    const hook = m.hook === 'center' ? 'Point the hook toward mark B' : m.hook === 'far' ? 'Turn the bender around so the hook points at the free end' : first ? 'Point the hook at the end you measured from' : 'Keep the hook pointing at the end you measured from';
    p.push(`${hook}, and line up the ${SYM[m.sym]} with mark ${letter(i)}.`);
    if (S.type === 'kick' && i === 1) p.push('Set the pipe so the kick tips the stub the way you need it.');
    else if (!first && R.bends[i].turn * R.bends[R.order[n - 1]].turn < 0) p.push('Roll the pipe half a turn, so this bend goes the opposite way. Sight down your line before you pull.');
    else if (!first) p.push('Keep the pipe in the same plane as the last bend.');
    p.push(`Heavy foot pressure, steady pull, stop at ${m.ang}°. Check it with a level or angle finder, and allow a little for spring-back.`);
    out.push({ t: `Bend ${letter(i)} to ${m.ang}°`, p, sym: m.sym, flip: m.hook === 'far' || (m.hook === 'center' && i === 0), done: n + 1, active: i });
  });
  const c = { stub: () => `Measure floor to top of stub. You want ${fmt(R.height)}.`, b2b: () => `Measure outside to outside. You want ${fmt(S.vals.b2b.b)}.`, kick: () => `Lay it flat and measure the lift. You want ${fmt(S.vals.kick.h)}.`, roll: () => `Measure the offset at ${fmt(R.height)}, then rotate the pipe ${R.rollAngle.toFixed(0)}° up from level when you install it.`, para: () => 'Repeat for each conduit using its own marks, then lay them side by side and check the gaps.' };
  out.push({ t: 'Check it', p: [(c[S.type] || (() => `Lay it on a flat floor and measure the height. You want ${fmt(R.height)}.`))(), 'If one leg lifts off the floor, the bends are out of plane. Put it back in the shoe and twist it true before you install it.'], done: R.marks.length });
  return out;
}
function walk() {
  const st = steps(R), d = $('walk'); let i = 0;
  const show = () => { const s = st[i];
    d.innerHTML = `<div class="stage"><div class="top"><span>Step ${i + 1} of ${st.length}</span><button id="w-x">Close</button></div><svg class="p"></svg></div><div class="body"><h1>${s.t}</h1>${s.p.map(x => `<p>${esc(x)}</p>`).join('')}${s.sym ? shoeArt(s.sym, s.flip) : ''}</div><div class="foot"><button id="w-b" ${i ? '' : 'disabled'}>Back</button><button class="go" id="w-n">${i < st.length - 1 ? 'Next' : 'Done'}</button></div>`;
    const v = d.querySelector('svg.p'); if (s.tape) { v.style.height = '128px'; drawTape(v, R); } else drawShape(v, R, new Set(R.order.slice(0, s.done)), s.active);
    $('w-x').onclick = () => d.close(); $('w-b').onclick = () => { i--; show(); }; $('w-n').onclick = () => { if (++i < st.length) show(); else d.close(); }; $('w-n').focus({ preventScroll: true }); };
  d.showModal(); show();
}

/* Bend screen */
const icons = { stub: 'M10 2V30H56', offset: 'M2 30H18L36 6H56', roll: 'M2 32H16L34 14H56M40 6h14l-5-4m5 4l-5 4', s3: 'M2 28H12L29 8L46 28H56', s4: 'M2 28H10L20 8H38L48 28H56', b2b: 'M6 2V30H52V2', kick: 'M8 2L14 18L30 30H56', para: 'M2 32H20L34 16H56M2 20H16L30 4H56' };
function types() {
  $('types').innerHTML = B.TYPES.map(t => `<button data-t="${t.id}" aria-pressed="${t.id === S.type}"><svg viewBox="0 0 58 36" aria-hidden="true"><path d="${icons[t.id]}"${/roll|para/.test(t.id) ? ' stroke-width="4"' : ''}/></svg>${t.name}</button>`).join('');
}
function form() {
  const v = S.vals[S.type]; $('title').textContent = type().name;
  $('form').innerHTML = type().f.map(f => f.opts ? `<fieldset><legend>${f.label}</legend><div class="seg">${f.opts.map(o => `<button type="button" data-f="${f.id}" data-o="${o}" aria-pressed="${v[f.id] === o}">${o}${f.plain ? '' : '°'}</button>`).join('')}</div></fieldset>`
    : `<div class="f"><label for="i-${f.id}">${f.label}</label><small>${f.help || ''}</small><input id="i-${f.id}" data-f="${f.id}" inputmode="decimal" value="${esc(plain(v[f.id]))}"></div>`).join('');
}
function result() {
  R = B.calc(S.type, S.vals[S.type], shoe());
  drawShape($('shape'), R, new Set(R.bends.map((_, i) => i))); drawTape($('tape'), R);
  if (R.error) { $('out').innerHTML = `<p class="warn">${esc(R.error)}</p>`; return; }
  const b = shoe(), rows = R.rows;
  $('out').innerHTML = R.warn.map(w => `<p class="warn">${esc(w)}</p>`).join('') +
    (rows ? `<table><tr><th>Conduit</th><th>Mark A</th><th>Mark B</th></tr>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${fmt(r[0])}</td><td>${fmt(r[1])}</td></tr>`).join('')}</table><p class="note">Conduit 1 is the one closest to the obstruction. Each one after it sits further in the direction of the offset.</p>`
    : R.marks.map((m, i) => `<div class="mark"><i>${letter(i)}</i><span>Bend ${m.ang}° on the ${SYM[m.sym]}<small>${m.rel ? `${esc(fmt(m.rel))} from the back of the 90, once it’s bent` : 'From the end of the pipe'}</small></span><span class="num">${esc(fmt(m.rel || m.at))}</span></div>`).join('')) +
    `<div class="acts"><button class="go" id="b-walk">Walk me through it</button><button id="b-save">Save</button><button id="b-copy">Copy marks</button><button id="b-reset">Reset</button></div>
    <dl class="facts">${R.facts.map(f => `<div><dt>${f.k}</dt><dd class="num">${f.deg != null ? f.deg.toFixed(1) + '°' : esc(fmt(f.len))}</dd></div>`).join('')}<div><dt>Bend total, of 360° allowed between pull points</dt><dd class="num">${R.deg}°</dd></div></dl>` +
    (R.crown > .1 ? `<p class="note">The center bend is a curve, not a point, so its crown can sit up to ${esc(fmt(R.crown))} lower than the height above. Add that to the clearance if the fit is tight.</p>` : '') +
    (b.check && !S.own[b.id] ? `<p class="warn">The ${esc(b.name)} shoe numbers are typical values. Check them against your bender in the Bender tab first.</p>` : '');
}
const refresh = () => { types(); form(); result(); keep(); };
$('types').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { const x = $('types').scrollLeft; S.type = b.dataset.t; refresh(); $('types').scrollLeft = x; $('types').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
$('form').onsubmit = e => { e.preventDefault(); document.activeElement.blur(); };
$('form').oninput = e => { const f = e.target.dataset.f; if (!f) return; const x = B.parse(e.target.value, S.metric); e.target.setAttribute('aria-invalid', isNaN(x)); S.vals[S.type][f] = x; result(); if (!isNaN(x)) keep(); };
$('form').onclick = e => {
  const o = e.target.closest('[data-o]'), q = e.target.closest('[data-q]');
  if (o) { S.vals[S.type][o.dataset.f] = +o.dataset.o; o.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === o)); result(); keep(); }
  if (q) { const i = q.closest('.f').querySelector('input'), x = B.parse(i.value) || 0; i.value = B.fmt(Math.floor(x + 1e-9) + +q.dataset.q / 16).replace('"', ''); i.dispatchEvent(new Event('input', { bubbles: true })); }
};
$('form').addEventListener('focusin', e => { // number pads have no slash, so offer fractions under the field
  if (e.target.tagName !== 'INPUT') return; e.target.select();
  if (S.metric || e.target.closest('.f').querySelector('.fr')) return;
  document.querySelectorAll('.fr').forEach(x => x.remove());
  e.target.closest('.f').insertAdjacentHTML('beforeend', `<div class="fr" aria-label="Fractions">${[0, 8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15].map(n => `<button type="button" data-q="${n}">${n ? B.fmt(n / 16).replace('"', '') : '.0'}</button>`).join('')}</div>`);
});
$('form').addEventListener('pointerdown', e => { if (e.target.closest('[data-q]') && e.pointerType === 'mouse') e.preventDefault(); });
const summary = (t, v, id) => { const r = B.calc(t.id, v, shoe(id)); return r.error ? r.error : r.rows ? r.rows.map((x, i) => `${i + 1}: ${x.map(fmt).join(' / ')}`).join(', ') : r.marks.map((m, i) => `${letter(i)} ${fmt(m.rel || m.at)}${m.rel ? ' from back of 90' : ''}, ${m.ang}°`).join('; '); };
$('out').onclick = async e => {
  const id = e.target.id, v = S.vals[S.type];
  if (id === 'b-walk') walk();
  if (id === 'b-reset') { const old = { ...v }, t = S.type; S.vals[t] = { ...defaults[t] }; refresh(); toast('Reset', () => { S.vals[t] = old; refresh(); }); }
  if (id === 'b-copy') { try { await navigator.clipboard.writeText(`${type().name}, ${shoe().name}\n${summary(type(), v, S.size)}`); toast('Marks copied'); } catch { toast('Copying is blocked here'); } }
  if (id === 'b-save') {
    const d = $('save'); d.innerHTML = `<form><h2 style="margin-top:0">Save this bend</h2><label for="s-n">Name</label><input id="s-n" maxlength="60" value="${esc(type().name)}"><label for="s-j">Job</label><input id="s-j" maxlength="60" list="jobs" value="${esc(S.saved[0]?.job || '')}"><datalist id="jobs">${[...new Set(S.saved.map(x => x.job))].map(j => `<option value="${esc(j)}">`).join('')}</datalist><div class="acts"><button type="button" id="s-x">Cancel</button><button class="go" style="flex-basis:50%">Save</button></div></form>`;
    d.showModal(); $('s-x').onclick = () => d.close();
    d.firstChild.onsubmit = ev => { ev.preventDefault(); S.saved.unshift({ id: Date.now(), name: $('s-n').value.trim() || type().name, job: $('s-j').value.trim(), type: S.type, size: S.size, vals: { ...v } }); keep(); d.close(); toast('Saved'); };
  }
};

/* Other tabs */
function saved() {
  const jobs = [...new Set(S.saved.map(x => x.job))];
  $('saved').innerHTML = S.saved.length ? jobs.map(j => `<h2>${esc(j || 'No job')}</h2>` + S.saved.filter(x => x.job === j).map(x => `<div class="item"><span><b>${esc(x.name)}</b><small>${esc(shoe(x.size).name)}. ${esc(summary(B.TYPES.find(t => t.id === x.type), x.vals, x.size))}</small></span><button data-open="${x.id}">Open</button><button data-del="${x.id}">Delete</button></div>`).join('')).join('') : '<p>Nothing saved yet. Work out a bend, tap Save, and it stays here on this device, grouped by job.</p>';
}
$('saved').onclick = e => { const { open, del } = e.target.dataset, i = S.saved.findIndex(x => x.id == (open || del)); if (i < 0) return; const x = S.saved[i];
  if (open) { S.type = x.type; S.size = x.size; S.vals[x.type] = { ...x.vals }; $('size').value = S.size; refresh(); go('bend'); }
  else { S.saved.splice(i, 1); keep(); saved(); toast('Deleted', () => { S.saved.splice(i, 0, x); keep(); saved(); }); } };
function bender() {
  const b = shoe(), row = (id, l, h) => `<div class="f"><label for="k-${id}">${l}</label><small>${h}</small><input id="k-${id}" data-k="${id}" inputmode="decimal" value="${esc(plain(b[id]))}"></div>`;
  $('bender').innerHTML = `<p>These numbers drive every 90, kick and cut length for ${esc(b.name)}. Take-up is usually cast or printed on the shoe, and yours beats ours.</p>${row('take', 'Take-up for a 90', 'Also called deduct')}${row('r', 'Bend radius', 'To the center of the pipe')}${row('od', 'Outside diameter', 'Of the conduit itself')}
  <div class="acts"><button id="k-reset">Back to typical values</button></div><h2>Find your take-up with one scrap piece</h2><p>Mark a scrap at 12", put the arrow on the mark with the hook toward the short end, and bend a true 90. Then measure from the floor to the top of the stub.</p><div class="f"><label for="k-test">Finished stub height</label><small>Take-up is this minus ${esc(fmt(12))}</small><input id="k-test" inputmode="decimal"></div><div class="acts"><button class="go" id="k-use">Use this take-up</button></div>
  <h2>Units</h2><div class="seg"><button data-u="16" aria-pressed="${!S.metric && S.den === 16}">1/16 in</button><button data-u="8" aria-pressed="${!S.metric && S.den === 8}">1/8 in</button><button data-u="mm" aria-pressed="${S.metric}">mm</button></div>`;
}
$('bender').oninput = e => { const k = e.target.dataset.k; if (!k) return; const x = B.parse(e.target.value, S.metric), ok = x > 0; e.target.setAttribute('aria-invalid', !ok); if (ok) { S.own[S.size] = { ...S.own[S.size], [k]: x }; keep(); result(); } };
$('bender').onclick = e => { const u = e.target.dataset.u;
  if (u) { S.metric = u === 'mm'; if (!S.metric) S.den = +u; keep(); form(); bender(); }
  if (e.target.id === 'k-reset') { delete S.own[S.size]; keep(); bender(); }
  if (e.target.id === 'k-use') { const x = B.parse($('k-test').value, S.metric) - 12; if (x > 0) { S.own[S.size] = { ...S.own[S.size], take: x }; keep(); bender(); toast(`Take-up set to ${fmt(x)}`); } else toast('Enter a height above 12 inches'); } };
$('guide').innerHTML = `<h2>Offset multipliers</h2><table><tr><th>Angle</th><th>Rule of thumb</th><th>Exact</th><th>Shrink per inch</th></tr>${[[10, 6, '1/16'], [22.5, 2.6, '3/16'], [30, 2, '1/4'], [45, 1.4, '3/8'], [60, 1.2, '1/2']].map(([a, m, s]) => `<tr><td>${a}°</td><td>${m}</td><td>${B.csc(a).toFixed(3)}</td><td>${s}"</td></tr>`).join('')}</table><p class="note" style="margin-top:10px">Takeup works from the exact figures, so its marks can differ slightly from the rules of thumb, most of all at 10°.</p>
<h2>Which symbol to use</h2><p><b>Arrow:</b> stubs, offsets, and the outer bends of a saddle. <b>Star:</b> the back of a 90, for back-to-back bends. <b>Center notch:</b> the middle of a 3-point saddle. Makers draw these differently, so match them to the guide that came with your bender.</p>
<h2>When a bend comes out wrong</h2><p><b>Legs don’t lie flat:</b> the pipe rolled between bends. Sight down a straight line drawn along it before each pull.</p><p><b>Kinked or flattened:</b> too little foot pressure, or the wrong size shoe.</p><p><b>90s always long or short by the same amount:</b> your take-up is off. Run the scrap test in the Bender tab.</p>
<h2>Before you pull wire</h2><p>Keep the bends between pull points to 360° in total, counting offsets, saddles and kicks. Your local code and inspector have the final word. Try a scrap piece first when the pipe is expensive or the fit is tight.</p>`;
$('tabs').innerHTML = [['bend', 'Bend'], ['saved', 'Saved'], ['bender', 'Bender'], ['guide', 'Guide']].map(([i, n]) => `<button data-v="${i}">${n}</button>`).join('');
function go(v) { tab = v; for (const n of ['bend', 'saved', 'bender', 'guide']) $('v-' + n).hidden = n !== v; $('tabs').querySelectorAll('button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); if (v === 'saved') saved(); if (v === 'bender') bender(); if (v === 'bend') result(); scrollTo(0, 0); }
$('tabs').onclick = e => e.target.dataset.v && go(e.target.dataset.v);
let timer; function toast(t, undo) { const el = $('toast'); el.innerHTML = `<span>${esc(t)}</span>${undo ? '<button>Undo</button>' : ''}`; el.className = 'on'; if (undo) el.lastChild.onclick = () => { undo(); el.className = ''; }; clearTimeout(timer); timer = setTimeout(() => el.className = '', undo ? 6000 : 2200); }
$('size').innerHTML = B.SIZES.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join(''); $('size').value = S.size;
$('size').onchange = e => { S.size = e.target.value; keep(); if (tab === 'bender') bender(); result(); };
// A half-typed field saves as null; fall back to the starting value
for (const t in S.vals) for (const f in S.vals[t]) if (S.vals[t][f] == null) S.vals[t][f] = defaults[t][f];
refresh(); go('bend');
const sizer = new ResizeObserver(() => tab === 'bend' && result()); sizer.observe($('shape'));
if ('serviceWorker' in navigator && location.hostname.match(/github\.io|localhost/)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
