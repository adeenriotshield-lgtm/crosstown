// Conduit bend math. All lengths are inches, all angles degrees.
// Marks are where the pencil goes; bends are where the pipe turns (for drawing).
(function (root) {
  const rad = d => d * Math.PI / 180, csc = d => 1 / Math.sin(rad(d)), tan2 = d => Math.tan(rad(d) / 2);
  // od: outside diameter, r: centerline radius of the shoe, take: 90° take-up.
  const SIZES = [
    { id: 'e12', name: '1/2" EMT', od: .706, r: 4.625, take: 5 },
    { id: 'e34', name: '3/4" EMT', od: .922, r: 5.5, take: 6 },
    { id: 'e1', name: '1" EMT', od: 1.163, r: 6.5, take: 8 },
    { id: 'e114', name: '1-1/4" EMT', od: 1.51, r: 7.25, take: 11, check: 1 },
    { id: 'r12', name: '1/2" rigid', od: .84, r: 5.5, take: 6, check: 1 },
    { id: 'r34', name: '3/4" rigid', od: 1.05, r: 6.5, take: 8, check: 1 },
    { id: 'r1', name: '1" rigid', od: 1.315, r: 7.25, take: 11, check: 1 }
  ];
  const ANG = [10, 22.5, 30, 45, 60];
  const L = (id, label, def, help) => ({ id, label, def, help });
  const A = (def, opts = ANG) => ({ id: 'a', label: 'Bend angle', def, opts });
  const TYPES = [
    { id: 'stub', name: '90° stub', f: [L('s', 'Stub height', 12, 'Floor to the top of the stub'), L('l', 'Length of the other leg', 30, 'Back of the bend to the far end')] },
    { id: 'offset', name: 'Offset', f: [L('h', 'Offset height', 4, 'How far the pipe has to move over'), L('d', 'Distance to obstruction', 36, 'Pipe end to where the offset must be finished'), A(30)] },
    { id: 'roll', name: 'Rolling offset', f: [L('v', 'Rise', 4, 'Up or down'), L('w', 'Roll', 3, 'Left or right'), L('d', 'Distance to obstruction', 36, 'Pipe end to where the offset must be finished'), A(30)] },
    { id: 's3', name: '3-point saddle', f: [L('h', 'Obstruction height', 2, 'For a pipe, its outside diameter'), L('c', 'Clearance', .25, 'Extra room over the top'), L('d', 'Distance to center', 36, 'Pipe end to the middle of the obstruction'), { id: 'a', label: 'Center bend', def: 45, opts: [30, 45, 60] }] },
    { id: 's4', name: '4-point saddle', f: [L('h', 'Obstruction height', 4, 'Surface to its top'), L('c', 'Clearance', .25, 'Extra room over the top'), L('w', 'Obstruction width', 10, 'Include room on each side'), L('d', 'Distance to near edge', 36, 'Pipe end to the first edge'), A(30)] },
    { id: 'b2b', name: 'Back-to-back 90s', f: [L('s', 'First stub height', 12, ''), L('b', 'Back to back', 36, 'Outside of one 90 to outside of the other'), L('s2', 'Second stub height', 12, '')] },
    { id: 'kick', name: 'Kicked 90', f: [L('s', 'Stub height', 12, ''), L('h', 'Kick height', 3, 'How far the 90 lifts off the surface'), A(22.5)] },
    { id: 'para', name: 'Parallel offsets', f: [L('h', 'Offset height', 4, ''), L('d', 'Distance to obstruction', 36, 'Measured for the first conduit'), L('p', 'Center-to-center spacing', 2, 'Gap you want kept all the way through'), { id: 'n', label: 'Conduits', def: 3, opts: [2, 3, 4, 5, 6], plain: 1 }, A(30)] }
  ];
  const gain = b => b.od + (2 - Math.PI / 2) * b.r;

  function calc(type, v, b) {
    const R = { marks: [], bends: [], anchor: 0, facts: [], warn: [], total: 0, deg: 0 }, g = gain(b);
    const def = TYPES.find(t => t.id === type);
    for (const f of def.f) {
      const optional = f.id === 'c' || (type === 'stub' && f.id === 'l');
      if (!isFinite(v[f.id]) || v[f.id] < 0 || (!optional && v[f.id] === 0)) { R.error = f.label + ' needs a number above zero.'; return R; }
    }
    // at: pencil position; pos: bend corner along the pipe; sign: which way it turns
    const add = (at, sym, ang, turn, pos, o) => { R.marks.push({ at, sym, ang, ...o }); R.bends.push({ pos: pos ?? at, turn }); };
    const fact = (k, len, deg) => R.facts.push({ k, len, deg });
    const a = v.a;
    if (type === 'stub') {
      add(v.s - b.take, 'arrow', 90, 90, v.s, { hook: 'end' });
      R.anchor = 1; R.height = v.s;
      fact('Take-up', b.take); fact('Gain', g);
      if (v.l > 0) { R.cut = v.s + v.l - g; fact('Cut length', R.cut); }
      R.total = v.s + (v.l || 24);
    } else if (type === 'offset' || type === 'roll' || type === 'para') {
      const h = type === 'roll' ? Math.hypot(v.v, v.w) : v.h, gap = h * csc(a), sh = h * tan2(a), far = v.d + sh;
      add(far - gap, 'arrow', a, a, null, { hook: 'end' });
      add(far, 'arrow', a, -a, null, { hook: 'end', flip: 1 });
      R.height = h; R.total = far + 24; R.block = { x: v.d, h };
      if (type === 'roll') { R.rollAngle = Math.atan2(v.v, v.w) * 180 / Math.PI; fact('True offset', h); fact('Roll from level', null, R.rollAngle); }
      fact('Between marks', gap); fact('Shrink', sh);
      if (type === 'para') {
        const step = v.p * tan2(a); fact('Shift per conduit', step);
        R.rows = Array.from({ length: v.n }, (_, i) => [far - gap - i * step, far - i * step]);
        if (R.rows.at(-1)[0] <= 0) R.warn.push('The last conduit’s first mark falls off the end of the pipe. Add distance or use a steeper angle.');
        if (v.p < b.od) R.warn.push('That spacing is tighter than the pipe is wide.');
      }
    } else if (type === 's3') {
      const h = v.h + v.c, gap = h * csc(a / 2), sh = h * tan2(a / 2), m = v.d + sh;
      add(m - gap, 'arrow', a / 2, a / 2, null, { hook: 'center' });
      add(m, 'notch', a, -a, null, { hook: 'end', flip: 1 });
      add(m + gap, 'arrow', a / 2, a / 2, null, { hook: 'center' });
      R.order = [1, 0, 2]; R.height = h; R.total = m + gap + 24; R.saddle = { x: v.d, h: v.h, w: 0 };
      fact('Center to outer marks', gap); fact('Shrink to center', sh); fact('Shrink overall', 2 * sh);
      const drop = b.r * (1 / Math.cos(rad(a / 2)) - 1);
      R.crown = drop;
    } else if (type === 's4') {
      const h = v.h + v.c, gap = h * csc(a), sh = h * tan2(a), m = v.d + sh;
      add(m - gap, 'arrow', a, a, null, { hook: 'end' });
      add(m, 'arrow', a, -a, null, { hook: 'end', flip: 1 });
      add(m + v.w, 'arrow', a, -a, null, { hook: 'end', flip: 1 });
      add(m + v.w + gap, 'arrow', a, a, null, { hook: 'end' });
      R.height = h; R.total = m + v.w + gap + 24; R.saddle = { x: v.d, h: v.h, w: v.w };
      fact('Between marks, each side', gap); fact('Shrink, each side', sh); fact('Shrink overall', 2 * sh);
    } else if (type === 'b2b') {
      add(v.s - b.take, 'arrow', 90, 90, v.s, { hook: 'end' });
      add(v.s + v.b - g, 'star', 90, 90, v.s + v.b, { hook: 'far', rel: v.b });
      R.anchor = 1; R.height = Math.max(v.s, v.s2); R.cut = v.s + v.b + v.s2 - 2 * g; R.total = v.s + v.b + v.s2;
      fact('Take-up', b.take); fact('Gain, each 90', g); fact('Cut length', R.cut);
      if (v.b < 2 * b.r + b.od) R.warn.push('The two 90s are too close for this shoe. They need at least twice the bend radius between them.');
    } else if (type === 'kick') {
      const x = v.h * csc(a);
      add(v.s - b.take, 'arrow', 90, 90, v.s, { hook: 'end' });
      add(v.s + x - g, 'arrow', a, a, v.s + x, { hook: 'end', rel: x });
      R.anchor = 2; R.total = v.s + x + 24;
      fact('Take-up', b.take); fact('Back of 90 to kick', x); fact('Gain', g);
      if (x < b.r + b.od) R.warn.push('The kick lands inside the 90. Use a smaller angle or a taller kick.');
    }
    R.deg = R.marks.reduce((s, m) => s + m.ang, 0);
    R.order = R.order || R.marks.map((_, i) => i);
    if (R.marks[0].at <= 0) R.warn.push(['stub', 'b2b', 'kick'].includes(type) ? 'The stub is shorter than the bender’s take-up, so it can’t be bent this way.' : 'The first mark falls off the end of the pipe. Add distance or use a steeper angle.');
    else if (R.marks[0].at < 2) R.warn.push('The first mark is very close to the end, so the hook may have nothing to grip.');
    if (!['b2b', 'kick', 'stub'].includes(type)) for (let i = 1; i < R.marks.length; i++) {
      const need = b.r * (tan2(R.marks[i - 1].ang) + tan2(R.marks[i].ang));
      if (R.marks[i].at - R.marks[i - 1].at < need) { R.warn.push('Two of these bends would run into each other on this shoe. Use a smaller angle.'); break; }
    }
    const end = R.cut || R.marks.at(-1).at;
    if (end > 120) R.warn.push('This runs past a 10 ft stick. Plan for a coupling.');
    return R;
  }

  // Corners of the pipe with only the bends in `done` (a Set of indexes) made.
  function path(R, done) {
    const on = R.bends.map((b, i) => done.has(i) ? b.turn : 0);
    let hd = -on.slice(0, R.anchor).reduce((s, t) => s + t, 0), x = 0, y = 0, last = 0;
    const pts = [[0, 0]];
    [...R.bends, { pos: R.total }].forEach((b, i) => {
      x += (b.pos - last) * Math.cos(rad(hd)); y += (b.pos - last) * Math.sin(rad(hd)); last = b.pos;
      pts.push([x, y]); hd += on[i] || 0;
    });
    return pts;
  }

  // "12 3/8", "1' 4 1/2", "3/4", "12.5" -> inches; metric reads millimetres.
  function parse(s, metric) {
    s = String(s).trim().replace(/[”″]|''/g, '"').replace(/[’′]/g, "'").replace(/["]|in\b|mm\b/g, '').trim();
    if (!s) return NaN;
    if (metric) return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) / 25.4 : NaN;
    const m = s.match(/^(?:(\d+(?:\.\d+)?)\s*')?\s*-?\s*(?:(\d+\.?\d*|\.\d+)(?![\d/]))?(?:[\s-]*(\d+)\/(\d+))?$/);
    if (!m || (m[4] && !+m[4])) return NaN;
    return (+m[1] || 0) * 12 + (+m[2] || 0) + (m[3] ? m[3] / m[4] : 0);
  }
  function fmt(x, metric, den = 16) {
    if (!isFinite(x)) return '–';
    if (metric) return Math.round(x * 25.4) + ' mm';
    const neg = x < 0 ? '-' : ''; let n = Math.round(Math.abs(x) * den), w = Math.floor(n / den), d = den; n %= den;
    while (n && n % 2 === 0) { n /= 2; d /= 2; }
    return neg + (w || !n ? w : '') + (n ? (w ? ' ' : '') + n + '/' + d : '') + '"';
  }
  const M = { SIZES, TYPES, ANG, gain, calc, path, parse, fmt, csc, tan2 };
  if (typeof module !== 'undefined') module.exports = M; else root.Bend = M;
})(this);
