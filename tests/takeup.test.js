// node tests/takeup.test.js
const assert = require('assert'), B = require('../takeup/math.js');
const [half, three, one] = B.SIZES, near = (a, b, t = 1e-6) => assert(Math.abs(a - b) <= t, `${a} is not ${b}`);
// Published gain to the back of the 90 (Klein 51606/51607, Greenlee 842AH)
near(B.gain(half), 2 + 11 / 16, 1 / 16); near(B.gain(three), 3 + 5 / 16, 1 / 16); near(B.gain(one), 3 + 15 / 16, 1 / 16);
// Field multipliers and shrink per inch
[[10, 6, .3], [22.5, 2.6, .02], [30, 2, .001], [45, 1.4, .02], [60, 1.2, .05]].forEach(([a, m, t]) => near(B.csc(a), m, t));
[[10, 1 / 16], [22.5, 3 / 16], [30, 1 / 4], [45, 3 / 8], [60, 1 / 2]].forEach(([a, s]) => near(B.tan2(a), s, .08));
near(B.calc('stub', { s: 12, l: 30 }, half).marks[0].at, 7);
// Follow the bent pipe and check it ends up where the inputs asked
const all = R => new Set(R.bends.map((_, i) => i));
for (const a of B.ANG) for (const h of [2, 4, 7]) {
  let R = B.calc('offset', { h, d: 60, a }, half), p = B.path(R, all(R));
  near(p[2][0], 60); near(p[2][1], h);
  R = B.calc('roll', { v: h, w: 3, d: 60, a }, half); p = B.path(R, all(R)); near(p[2][1], Math.hypot(h, 3));
  R = B.calc('s4', { h, c: .5, w: 9, d: 60, a }, half); p = B.path(R, all(R));
  near(p[2][0], 60); near(p[3][0], 69); near(p[3][1], h + .5); near(p[4][1], 0);
}
for (const a of [30, 45, 60]) { const R = B.calc('s3', { h: 3, c: 0, d: 40, a }, half), p = B.path(R, all(R)); near(p[2][0], 40); near(p[2][1], 3); near(p[3][1], 0); }
{ const R = B.calc('kick', { s: 12, h: 3, a: 30 }, half), p = B.path(R, all(R)); near(p[1][1] - p[2][1], 3); }
{ // Parallel rows keep their perpendicular spacing on the slope
  const v = { h: 4, d: 40, p: 2, n: 3, a: 30 }, R = B.calc('para', v, half), t = Math.PI / 6;
  const dx = R.rows[1][0] - R.rows[0][0]; near(-dx * Math.sin(t) + 2 * Math.cos(t), 2); }
near(B.calc('b2b', { s: 12, b: 36, s2: 12 }, half).cut, 60 - 2 * B.gain(half));
[['12 3/8', 12.375], ["1' 4 1/2", 16.5], ['3/4', .75], ['12.5"', 12.5], ["2'", 24], ['12-1/2', 12.5], ['7', 7], ["1'6", 18]].forEach(([s, x]) => near(B.parse(s), x));
['', 'abc', '1/0', '1 2 3'].forEach(s => assert(isNaN(B.parse(s)), s));
near(B.parse('254', true), 10);
assert.equal(B.fmt(7.999), '8"'); assert.equal(B.fmt(.5), '1/2"'); assert.equal(B.fmt(12.375), '12 3/8"'); assert.equal(B.fmt(0), '0"'); assert.equal(B.fmt(1, true), '25 mm');
assert(B.calc('stub', { s: 4, l: 0 }, half).warn.length); assert(B.calc('offset', { h: 0, d: 3, a: 30 }, half).error);
for (const t of B.TYPES) { const v = Object.fromEntries(t.f.map(f => [f.id, f.def])); for (const b of B.SIZES) { const R = B.calc(t.id, v, b); assert(!R.error && R.marks.every(m => isFinite(m.at)), t.id); } assert.deepEqual(B.calc(t.id, v, half).warn, [], t.id); }
console.log('takeup: all checks pass');
