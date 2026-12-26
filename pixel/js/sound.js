/* Sound effects and music, all made by the browser from simple waves. The tunes are original. */
(function (root) {
  'use strict';
  let ac, out, fx, mus, muffle, noise, timer, song = null, step = 0, next = 0; const set = { fx: .8, music: .5 };
  function wake() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
      fx = ac.createGain(); fx.connect(out); mus = ac.createGain(); muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 9000; mus.connect(muffle).connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      level(); timer = setInterval(feed, 90); return true;
    } catch (e) { return false; }
  }
  const level = () => { if (ac) { fx.gain.value = set.fx * .8; mus.gain.setTargetAtTime(set.music * .42, ac.currentTime, .2); } };
  function tone(f, t, d, v = .2, type = 'square', to, bus = fx) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + .02); }
  function hiss(t, d, v, f, type = 'bandpass', bus = fx, to) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
  const run = (notes, gap, d, v, type) => t => notes.forEach((f, i) => tone(f, t + i * gap, i === notes.length - 1 ? d * 2 : d, v, type));
  const FX = {
    tap: t => tone(620, t, .05, .09), move: t => tone(440, t, .03, .05), open: run([392, 587], .05, .07, .08), close: run([523, 349], .05, .06, .07), no: run([180, 150], .09, .1, .12),
    buy: t => { hiss(t, .05, .1, 3000); run([392, 523], .06, .08, .12)(t); }, sell: (t, k = 0) => { const p = 2 ** (Math.min(k, 12) / 12); [784, 988, 1319].forEach((f, i) => tone(f * p, t + i * .055, i === 2 ? .22 : .08, .11)); hiss(t + .11, .08, .06, 7000, 'highpass'); },
    good: run([523, 659, 784], .08, .12, .12, 'triangle'), bad: run([233, 196, 147], .12, .18, .13, 'sawtooth'), rank: run([523, 659, 784, 1047, 784, 1047, 1319], .09, .16, .13), end: run([392, 523, 659, 784, 659, 784, 1047], .13, .22, .14, 'triangle'),
    ride: t => { [784, 622].forEach((f, i) => tone(f, t + i * .2, .4, .16, 'triangle')); hiss(t + .3, .8, .13, 300, 'lowpass', fx, 900); for (let i = 0; i < 6; i++) hiss(t + .35 + i * .11, .04, .16, 1200); },
    engine: t => { tone(70, t, .7, .18, 'sawtooth', 190); hiss(t, .6, .06, 500, 'lowpass'); }, door: t => { tone(150, t, .07, .2, 'triangle', 90); hiss(t, .05, .12, 900); }, bell: run([1568, 1976], .09, .2, .07, 'triangle'),
    step: t => hiss(t, .035, .035, 900 + Math.random() * 500), swing: t => hiss(t, .12, .12, 900, 'bandpass', fx, 2600), hit: t => { tone(170, t, .11, .25, 'square', 60); hiss(t, .07, .22, 1400); }, crash: t => { hiss(t, .3, .3, 900, 'lowpass'); tone(110, t, .2, .2, 'sawtooth', 45); },
    shot: t => { hiss(t, .22, .4, 1800, 'lowpass', fx, 200); tone(220, t, .1, .22, 'square', 50); }, honk: t => { tone(392, t, .24, .06); tone(494, t, .24, .06); }, wings: t => { for (let i = 0; i < 5; i++) hiss(t + i * .06, .04, .05, 1600); },
    siren: t => { for (let i = 0; i < 4; i++) { tone(660, t + i * .32, .16, .07); tone(880, t + i * .32 + .16, .16, .07); } }, phone: run([1047, 1319, 1047, 1319], .07, .06, .07), spin: t => { for (let i = 0, a = 0; i < 16; i++) { tone(1100, t + a, .02, .06); a += .035 + i * .008; } }, coin: run([988, 1319], .06, .12, .08)
  };
  function play(k, a) { if (!set.fx || !wake()) return; try { (FX[k] || FX.tap)(ac.currentTime + .005, a); } catch (e) { /* no audio here */ } }

  /* ---------- music: eight steps to a bar; '.' is a rest, '-' holds ---------- */
  const N = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 }, hz = n => { const m = /^([A-G][b#]?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] + (m[2] - 4) * 12 - 9) / 12); };
  const SONGS = {
    day: { bpm: 92, lead: 'triangle', drum: 1, chords: ['C3 E3 G3 B3', 'A2 E3 G3 C4', 'F2 C3 E3 A3', 'G2 D3 F3 B3', 'E3 G3 B3 D4', 'A2 E3 G3 C4', 'D3 F3 A3 C4', 'G2 D3 F3 A3'],
      tune: ['E5 . G5 . A5 G5 E5 .', 'D5 . E5 . C5 . . .', 'A4 . C5 D5 E5 . D5 C5', 'D5 . . . B4 . G4 .', 'G5 . . E5 D5 . E5 .', 'C5 . A4 . C5 D5 . .', 'F5 . E5 D5 . C5 A4 .', 'B4 . D5 . . . . .', 'E5 . G5 . C6 . B5 G5', 'A5 . . E5 G5 . . .', 'F5 . A5 . G5 . E5 .', 'D5 . . . . . G4 A4', 'B4 . D5 . G5 . . E5', 'C5 . E5 . A5 . G5 .', 'F5 E5 D5 . C5 . D5 .', 'C5 . . . . . . .'] },
    night: { bpm: 72, lead: 'sine', drum: .5, chords: ['A2 E3 G3 C4', 'F2 C3 E3 A3', 'D3 F3 A3 C4', 'E2 B2 D3 Ab3', 'A2 E3 G3 B3', 'F2 C3 G3 A3', 'Bb2 D3 F3 A3', 'E2 B2 D3 Ab3'],
      tune: ['. . E5 . . D5 C5 .', 'A4 . . . . . C5 .', '. . F5 . E5 . D5 .', 'B4 . . . . . . .', 'E5 . . G5 . . E5 .', '. . C5 . D5 . . .', 'F5 . . D5 . . Bb4 .', 'Ab4 . . . B4 . . .', '. . . . . . . .', 'C5 . . . A4 . . .', 'D5 . F5 . . . A5 .', 'Ab5 . . . E5 . . .', '. . G5 . E5 . . .', 'A5 . . . G5 . C5 .', 'D5 . . . . . . .', 'E5 . . . . . . .'] },
    chase: { bpm: 132, lead: 'square', drum: 1.500, chords: ['E2 B2 E3 G3', 'E2 B2 E3 G3', 'G2 D3 G3 Bb3', 'A2 E3 A3 C4'], tune: ['E4 . E4 G4 . E4 Bb4 A4', 'E4 . E4 G4 . B4 . .', 'G4 . G4 Bb4 . G4 D5 .', 'C5 B4 A4 G4 A4 . E4 .'] }
  };
  for (const k in SONGS) { const s = SONGS[k]; s.t = s.tune.map(b => b.split(' ')); s.c = s.chords.map(b => b.split(' ').map(hz)); }
  function feed() {
    if (!song || !set.music || ac.state !== 'running') return; const s = SONGS[song], len = 30 / s.bpm; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const bar = Math.floor(step / 8), b = step % 8, c = s.c[bar % s.c.length], n = s.t[bar % s.t.length][b], t = next + (b % 2 ? len * .08 : 0);
      if (n !== '.') { tone(hz(n), t, len * 2.6, song === 'chase' ? .07 : .2, s.lead, 0, mus); if (song === 'day') tone(hz(n) * 2, t, len * .9, .025, 'square', 0, mus); }
      if (b === 0 || b === 5) tone(c[0] / (c[0] > 150 ? 2 : 1), t, len * 3, .3, 'triangle', 0, mus); if (b % 2 || b === 2 || b === 4) tone(c[1 + (b * 2 + bar) % 3], t, len * 1.7, .055, song === 'night' ? 'triangle' : 'square', 0, mus);
      if (b % 4 === 2) hiss(t, .05, .05 * s.drum, 5200, 'highpass', mus); else if (b % 2 === 0) tone(110, t, .09, .22 * s.drum, 'sine', 45, mus); if (b % 2) hiss(t, .02, .02 * s.drum, 9000, 'highpass', mus);
      step++; next += len;
    }
  }
  const music = k => { if (song === k) return; song = k; step = 0; if (ac) next = ac.currentTime + .15; };
  root.Sound = { play, music, wake, set(o) { Object.assign(set, o); if (o.fx || o.music) wake(); level(); }, inside(on) { if (ac) muffle.frequency.setTargetAtTime(on ? 1100 : 9000, ac.currentTime, .15); }, hush(on) { if (ac) on ? ac.suspend() : ac.resume(); } };
})(window);
