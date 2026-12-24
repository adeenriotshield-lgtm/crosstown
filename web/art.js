/* All pictures are drawn here as SVG: borough scenes, the route map and the character sprites. */
(function (root) {
  'use strict';
  const rect = (x, y, w, h, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
  const path = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`;
  const line = (d, c, w, e = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${e}/>`;
  const circ = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
  const SKY = [['#ff9a76', '#c9385f'], ['#ffd08a', '#e4663f'], ['#b8e0d2', '#4f9d8f'], ['#ffc3a0', '#5b4b9a'], ['#ffe1a1', '#f0725c'], ['#f7b2c4', '#6a3d8f'], ['#c8ecec', '#2f8fa3'], ['#d5dff0', '#6c7fa8']];

  // A building lit from the left: face, shade plane on the right, a few lit windows.
  function block(x, y, w, h, c, shade, win, seed) {
    let o = rect(x, y, w, h, c) + rect(x + w * .7, y, w * .3, h, shade);
    for (let r = 0, yy = y + 9; yy < y + h - 12; yy += 15, r++) for (let i = 0, xx = x + 6; xx < x + w - 8; xx += 12, i++)
      if ((r * 7 + i * 5 + seed) % 4) o += rect(xx, yy, 5, 8, (r * 3 + i + seed) % 3 ? win : shade);
    return o;
  }
  const tank = (x, y, c, d) => path(`M${x} ${y}l11-9 11 9z`, d) + rect(x + 2, y, 18, 16, c) + rect(x + 13, y, 7, 16, d) + line(`M${x + 4} ${y + 16}v10M${x + 18} ${y + 16}v10M${x + 4} ${y + 25}l14-8`, d, 2);
  const tree = (x, y, r, c, d) => rect(x - 2, y, 5, r * 1.5, '#4a2f27') + circ(x, y, r, d) + circ(x - r * .22, y - r * .2, r * .78, c);

  const LAND = [
    // Bronx: walk-ups, water tanks, elevated track
    () => block(20, 78, 62, 110, '#a5394a', '#7c2740', '#ffd9a0', 1) + tank(38, 52, '#6d3a3a', '#4c2433') + block(88, 58, 74, 130, '#8c2f45', '#66213a', '#ffd9a0', 2) + block(168, 88, 66, 100, '#b5474a', '#8c2f45', '#ffd9a0', 5) + tank(190, 62, '#6d3a3a', '#4c2433') + block(240, 66, 60, 122, '#97344a', '#6c2440', '#ffd9a0', 3) + block(306, 82, 80, 106, '#a83c49', '#7c2740', '#ffd9a0', 4),
    // Lower East Side: tenements with fire escapes
    () => [10, 104, 198, 292].map((x, i) => { const y = [66, 82, 58, 76][i]; let o = block(x, y, 88, 130, ['#b4572f', '#8d3f2a', '#c26a3a', '#9c4a2c'][i], ['#8a3f25', '#6b2d22', '#96502c', '#763522'][i], '#ffe9b8', i); o += rect(x - 3, y - 6, 94, 7, '#5e2a20'); for (let k = 0; k < 4; k++) o += line(`M${x + 26} ${y + 26 + k * 24}h36m-36-7h36m-36 0v7m36-7v7m-34 0l28 24`, '#38191a', 1.8); return o; }).join(''),
    // Central Park: towers behind trees and the lake
    () => [30, 72, 118, 236, 286, 338].map((x, i) => block(x, [70, 48, 84, 60, 40, 78][i], 36, 110, '#8cc0b2', '#74aa9e', '#d9f2e4', i)).join('') + path('M0 150Q90 118 200 140T400 132V200H0z', '#3c8a5b') + path('M60 176Q200 146 350 178Q220 196 60 176z', '#a7dcd8') + tree(30, 128, 27, '#3f9a5c', '#2a7348') + tree(82, 140, 19, '#58ad63', '#358450') + tree(352, 126, 30, '#3f9a5c', '#2a7348') + tree(306, 142, 19, '#58ad63', '#358450') + tree(384, 146, 18, '#6cbb68', '#3f8f55'),
    // Manhattan: two towers everybody knows
    () => block(6, 92, 44, 100, '#6a5cab', '#51458f', '#ffe3b0', 1) + block(52, 72, 42, 120, '#5c4f9e', '#453a80', '#ffe3b0', 2) + rect(149, 14, 4, 34, '#3b3172') + path('M136 62h30v-10l-8-10h-14l-8 10z', '#4c4090') + block(126, 60, 50, 132, '#5a4c9c', '#3f3578', '#ffe3b0', 3) + block(112, 104, 78, 90, '#54479a', '#3b3172', '#ffe3b0', 6) + path('M262 22l5 34h-10z', '#dfe3f5') + path('M242 84q2-34 20-36 18 2 20 36z', '#c3c8e6') + path('M249 84q2-22 13-24 11 2 13 24z', '#8f93c8') + block(240, 84, 44, 110, '#665aac', '#4a3f8a', '#ffe3b0', 4) + block(196, 98, 38, 96, '#7668b8', '#5a4d9c', '#ffe3b0', 5) + block(292, 80, 48, 112, '#5c4f9e', '#453a80', '#ffe3b0', 2) + block(346, 100, 50, 92, '#6a5cab', '#51458f', '#ffe3b0', 7),
    // Coney Island: the wheel, the coaster and the sea
    () => { let o = rect(0, 132, 400, 60, '#e98d5f') + path('M0 128q40-6 80 0t80 0 80 0 80 0 80 0v26H0z', '#3f8fa6'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = 118 + 58 * Math.cos(a), y = 88 + 58 * Math.sin(a); o += line(`M118 88L${x.toFixed(1)} ${y.toFixed(1)}`, '#a83246', 1.5) + circ(x.toFixed(1), y.toFixed(1), 6.5, i % 2 ? '#fff3d6' : '#d62828'); } o += circ(118, 88, 58, 'none', 'stroke="#a83246" stroke-width="4"') + circ(118, 88, 7, '#7d2238') + line('M118 88l-30 100M118 88l30 100', '#7d2238', 5); let t = ''; for (let x = 212; x < 400; x += 13) { const y = 108 - 40 * Math.sin((x - 196) / 26); t += `M${x} ${y.toFixed(0)}V190`; } return o + line(t, '#fff3d6', 2) + line('M205 95 C222 40 242 50 258 104 S296 168 318 100 S356 50 372 92 S396 150 410 140', '#c22f3f', 5); },
    // Brooklyn: the bridge
    () => { const tw = x => rect(x, 46, 40, 130, '#a4647c') + rect(x + 28, 46, 12, 130, '#7d4767') + rect(x - 4, 42, 48, 8, '#c98a94') + path(`M${x + 6} 112V76l7-12 7 12v36zM${x + 21} 112V76l7-12 7 12v36z`, '#5c3568'); let c = ''; for (let x = 112; x < 288; x += 12) { const u = (x - 200) / 88, y = 54 + 66 * (1 - u * u); c += `M${x} ${y.toFixed(0)}V132`; } return [0, 34, 300, 344].map((x, i) => block(x, [112, 98, 104, 90][i], 44, 80, '#8a5a9a', '#6f4585', '#ffd9d0', i)).join('') + rect(0, 150, 400, 50, '#4d3a86') + line(c + 'M30 90V132M50 78V132M350 78V132M370 90V132', '#f3d3d0', 1.4) + line('M-10 108Q50 84 90 48Q200 190 310 48Q350 84 410 108', '#f3d3d0', 3.5) + tw(70) + tw(290) + rect(0, 130, 400, 9, '#52306b') + rect(0, 130, 400, 3, '#d99aa0'); },
    // Queens: the globe
    () => path('M0 150Q100 128 200 140T400 138V200H0z', '#3f9a7a') + tree(36, 132, 22, '#5fb878', '#36896a') + tree(362, 130, 24, '#5fb878', '#36896a') + rect(300, 74, 9, 90, '#7fa9b0') + circ(304, 70, 15, '#e8f6f4') + path('M289 70a15 6 0 0 0 30 0z', '#4f8b98') + rect(328, 92, 7, 70, '#7fa9b0') + circ(331, 90, 12, '#e8f6f4') + path('M319 90a12 5 0 0 0 24 0z', '#4f8b98') + path('M178 172l14-40h16l14 40z', '#4f7c88') + circ(200, 86, 56, '#dff3f1', 'opacity=".45"') + line('M144 86h112M152 58h96M152 114h96M200 30v112', '#2c6675', 2) + `<g fill="none" stroke="#2c6675" stroke-width="2"><ellipse cx="200" cy="86" rx="28" ry="56"/><circle cx="200" cy="86" r="56" stroke-width="4"/></g>` + path('M164 62q14-16 30-10l4 14-14 10-4 14-14-8zM204 78l20-8 18 10-6 22-16 12-10-14z', '#2f7f8f') + `<g fill="none" stroke="#f4c95d" stroke-width="3"><ellipse cx="200" cy="86" rx="76" ry="16" transform="rotate(-18 200 86)"/></g>` + rect(140, 166, 120, 8, '#8fd3d6'),
    // Staten Island: the ferry and the statue
    () => [0, 26, 54, 80].map((x, i) => rect(x, [116, 100, 108, 122][i], 24, 40, '#a9b7d6')).join('') + rect(0, 140, 400, 60, '#4a6796') + path('M0 144q25-5 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v5H0z', '#7d97c0') + path('M310 146h56l-8-24h-40z', '#8b93a8') + rect(326, 96, 24, 28, '#a8b0c2') + rect(341, 96, 9, 28, '#8b93a8') + path('M328 98q-2-34 8-44h5q10 14 8 44z', '#6fb3a2') + path('M341 54q10 16 8 44h-7z', '#4d8f84') + circ(338, 48, 6, '#6fb3a2') + path('M330 44l3-7 2 5 3-8 3 8 3-5 2 7z', '#4d8f84') + line('M333 60L322 32', '#6fb3a2', 5) + path('M318 32h8l-2-4 2-6-5-6-4 7 2 5z', '#f4b942') + path('M96 158h164l-16 22H112z', '#c2501f') + rect(110, 136, 136, 22, '#f08a3c') + rect(128, 118, 100, 18, '#f7a75c') + rect(164, 100, 22, 18, '#c2501f') + rect(178, 100, 8, 18, '#93390f') + [116, 134, 152, 170, 188, 206, 224].map(x => rect(x, 142, 11, 8, '#5b2a18')).join('') + [134, 152, 170, 188, 206].map(x => rect(x, 123, 11, 7, '#5b2a18')).join('')
  ];

  function train(c, letter) {
    const car = x => rect(x, 0, 176, 40, '#dfe3e6', 'rx="5"') + rect(x, 27, 176, 13, '#a9b0b6', 'rx="4"') + rect(x, 22, 176, 5, c) + [14, 74, 134].map(d => rect(x + d, 6, 24, 34, '#c3c9cd') + rect(x + d + 3, 9, 8, 12, '#26323a') + rect(x + d + 13, 9, 8, 12, '#26323a')).join('') + [44, 104].map(d => rect(x + d, 8, 25, 12, '#ffe7ad')).join('') + circ(x + 28, 42, 5, '#22262a') + circ(x + 148, 42, 5, '#22262a');
    return `<g class="train">${car(-364)}${car(-182)}${circ(-12, 14, 8, c)}<text x="-12" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${letter}</text></g>`;
  }
  function scene(at, P, moving) {
    const [a, b] = SKY[at];
    let track = rect(0, 176, 400, 8, '#2b2226') + rect(0, 176, 400, 2, '#6e5a5e') + rect(0, 184, 400, 30, '#171315');
    for (let x = 20; x < 400; x += 72) track += rect(x, 184, 12, 30, '#40353a') + rect(x + 8, 184, 4, 30, '#2b2226');
    return `<svg viewBox="0 0 400 206" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${P.name}"><defs><linearGradient id="sky" x1="0" y1="1" x2="0" y2="0"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${rect(0, -200, 400, 410, 'url(#sky)')}${circ([330, 60, 200, 330, 330, 200, 90, 220][at], [62, 40, 66, 66, 62, 74, 64, 74][at], 20, '#fff4d8', 'opacity=".85"')}${LAND[at]()}${track}<g transform="translate(0 132)">${moving ? train(P.color, P.b) : ''}</g></svg>`;
  }

  // Schematic lines, in a 360 x 400 box
  const ST = [[186, 42], [250, 226], [128, 112], [186, 170], [214, 366], [262, 296], [288, 150], [58, 338]];
  const LINES = [['#d62828', [0, 3, 1, 5]], ['#e8590c', [2, 3, 5, 4]], ['#0f8b8d', [2, 6, 1]], ['#5c677d', [7, 3], 1]];
  function map(s, sel, Game) {
    const ids = Game.placeIds(s), ok = i => ids.includes(i);
    let o = path('M0 0H360V400H0z', 'var(--water)') + path('M118 0H252L236 86 200 92 130 60z', 'var(--land)') + path('M96 60L166 84 222 232 200 262 178 254z', 'var(--land)') + path('M236 116L360 88V360L290 392H176L214 330 208 288 272 210z', 'var(--land)') + path('M0 296L92 282 116 336 60 400H0z', 'var(--land)') + path('M118 78L144 88 158 132 134 126z', 'var(--green)');
    for (const [c, l, ferry] of LINES) { const p = l.filter(ok); if (p.length > 1) o += line('M' + p.map(i => ST[i].join(' ')).join('L'), c, 7, `stroke-linejoin="round" stroke-linecap="round" ${ferry ? 'stroke-dasharray="1 13"' : ''}`); }
    for (const i of ids) {
      const [x, y] = ST[i], P = Game.PLACES[i], here = i === s.at, on = i === sel;
      const left = i === 2 || i === 3, lx = i === 7 ? x : left ? x - 25 : x + 25, an = i === 7 ? 'middle' : left ? 'end' : 'start', ly = i === 7 ? y + 38 : y + 5;
      const two = i === 1 ? ['Lower', 'East Side'] : i === 2 ? ['Central', 'Park'] : [P.name];
      o += `<g class="st" data-to="${i}" role="button" tabindex="0" aria-label="${P.name}${here ? ', you are here' : ''}" aria-pressed="${on}">${rect(left ? x - 98 : i === 7 ? x - 50 : x - 24, y - 24, 122, i === 7 ? 66 : 48, 'transparent')}${on ? circ(x, y, 21, 'var(--ink)') : ''}${circ(x, y, 16, P.color, 'stroke="#fff" stroke-width="3"')}<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${P.b}</text>${two.map((t, k) => `<text class="nm" x="${lx}" y="${ly + (two.length > 1 ? k * 15 - 7 : 0)}" text-anchor="${an}">${t}</text>`).join('')}${here ? `<text class="you" x="${lx}" y="${ly + (two.length > 1 ? 23 : 15)}" text-anchor="${an}">You are here</text>` : ''}</g>`;
    }
    return `<svg class="map" viewBox="0 0 360 400" aria-label="Route map">${o}</svg>`;
  }

  // Character sprites
  function cop(boss, down) {
    const u = boss ? '#22386b' : '#2f5597', d = boss ? '#162650' : '#223f75';
    return `<svg class="cop${down ? ' down' : ''}${boss ? ' boss' : ''}" viewBox="0 0 60 78" aria-hidden="true">${path('M6 78V58q0-14 16-16h16q16 2 16 16v20z', u) + path('M36 42h2q16 2 16 16v20H42z', d) + path('M22 42l8 12 8-12z', '#dfe7f5') + path('M28 46h4l2 16-4 6-4-6z', '#11182c')}${circ(17, 58, 4, '#f4c95d')}${rect(20, 18, 20, 24, '#e3a985', 'rx="8"') + path('M33 18h3q4 2 4 8v8q0 8-7 8z', '#c98a69')}${rect(22, 25, 7, 4, '#14181f') + rect(31, 25, 7, 4, '#14181f')}${boss ? path('M22 35q8-7 16 0l-2 3q-6-4-12 0z', '#5a3a26') : line('M26 36h8', '#8a5139', 2)}${path('M14 20q-2-14 16-15 18 1 16 15z', u) + path('M34 5q14 2 12 15h-8z', d) + rect(14, 18, 32, 4, '#11182c')}${circ(30, 12, 3, '#f4c95d')}</svg>`;
  }
  const ICON = {
    mug: path('M20 78q-6-34 20-38 26 4 20 38z', '#33303a') + path('M22 34q0-22 18-22t18 22l-4 14H26z', '#4a4652') + path('M30 32h20v10q-10 6-20 0z', '#e3a985') + rect(28, 30, 24, 6, '#111'),
    shark: path('M6 54q20-28 58-24l10-14 2 26q-8 22-36 24-24 0-34-12z', '#8a97a8') + path('M40 32l4-22 14 22z', '#6b7888') + path('M10 56q24 8 44-2l-6 10q-24 6-38-8z', '#fff') + circ(24, 46, 3, '#111') + rect(18, 42, 12, 3, '#111'),
    gun: path('M8 28h58v14H42l-4 8h-8l-6 24H8l6-28-6-4z', '#3b3f47') + rect(8, 28, 58, 5, '#6b7078') + path('M12 48h12l-5 22H9z', '#7d4e2d'),
    coat: path('M26 10h28l16 14-6 26-6-4v30H22V46l-6 4-6-26z', '#c79a5b') + path('M44 10h10l16 14-6 26-6-4v30H44z', '#a67b41') + path('M30 10l10 16 10-16z', '#33303a') + rect(22, 46, 36, 5, '#6b4b25') + circ(34, 36, 2, '#4d3518') + circ(34, 60, 2, '#4d3518'),
    smoke: line('M40 44q-10-10 0-18t-2-20', '#b9bfb8', 5) + path('M14 54l46-12 4 8-46 14z', '#f3ead2') + path('M60 42l8-2 2 8-6 2z', '#e8590c'),
    find: path('M12 34h56l-6 38H18z', '#a3764a') + path('M50 34h18l-6 38H48z', '#82592f') + path('M26 34q0-20 14-20t14 20', 'none', 'stroke="#5e3d1c" stroke-width="5"'),
    friend: circ(28, 28, 12, '#e3a985') + path('M8 74q0-30 20-30t20 30z', '#d62828') + circ(54, 32, 11, '#8a5a3c') + path('M36 74q0-27 18-27t18 27z', '#1f5fbf'),
    dog: path('M10 40q4-22 26-20l10-10 6 14 18 8-4 12-16 2v26H18V56z', '#5a4330') + path('M10 40q-4-14 4-18l8 8z', '#3b2a1c') + circ(48, 28, 3, '#fff') + circ(48, 28, 1.5, '#111') + rect(22, 50, 26, 6, '#1f5fbf'),
    stash: rect(12, 22, 56, 50, '#6c7683', 'rx="4"') + rect(52, 22, 16, 50, '#525b67') + circ(38, 47, 12, '#cfd5dc') + line('M38 47l6-7', '#33303a', 3),
    train: rect(14, 8, 52, 58, '#dfe3e6', 'rx="10"') + rect(20, 16, 18, 20, '#26323a') + rect(42, 16, 18, 20, '#26323a') + rect(14, 42, 52, 7, '#d62828') + circ(24, 57, 4, '#ffe7ad') + circ(56, 57, 4, '#ffe7ad') + rect(10, 68, 60, 5, '#33303a'),
    halo: '<ellipse cx="40" cy="14" rx="22" ry="7" fill="none" stroke="#f2b72e" stroke-width="5"/>' + path('M40 70Q10 50 16 36q8-12 24 2 16-14 24-2 6 14-24 34z', '#d62828') + path('M40 70V38q16-14 24-2 6 14-24 34z', '#a81f2b'),
    horns: path('M20 34Q6 26 10 6q8 14 22 14zM60 34q14-8 10-28-8 14-22 14z', '#a81f2b') + circ(40, 46, 25, '#d62828') + path('M40 21a25 25 0 0 1 0 50z', '#b4202a') + path('M26 38l12 6-10 4zM54 38l-12 6 10 4z', '#fff') + line('M28 58q12 8 24 0', '#fff', 3),
    wallet: rect(10, 22, 60, 42, '#7d4e2d', 'rx="6"') + rect(44, 22, 26, 42, '#5f3920', 'rx="6"') + rect(16, 15, 44, 12, '#8fc29a') + rect(48, 36, 22, 14, '#a3673c', 'rx="4"') + circ(56, 43, 3, '#f2c75c'),
    doctor: path('M12 26h56v44H12z', '#7b3b2a') + rect(52, 26, 16, 44, '#5e2a1d') + path('M30 26v-8h20v8', 'none', 'stroke="#3d1a11" stroke-width="5"') + rect(35, 34, 10, 28, '#fff') + rect(26, 43, 28, 10, '#fff')
  };
  const icon = k => ICON[k] ? `<svg class="ico" viewBox="0 0 80 80" aria-hidden="true">${ICON[k]}</svg>` : '';
  // You: the coat gets wider with strength, and each start has its own prop.
  function me(k, karma = 0) {
    const w = 15 + (k.str || 0) * 1.1, r = 40 + w, l = 40 - w, best = ['str', 'agi', 'smarts', 'charm'].sort((a, b) => (k[b] || 0) - (k[a] || 0))[0], any = k[best];
    let o = rect(31, 76, 7, 20, '#22262a') + rect(42, 76, 7, 20, '#22262a') + rect(28, 94, 11, 5, '#111') + rect(42, 94, 11, 5, '#111');
    o += path(`M40 34Q${l} 34 ${l - 2} 46L${l - 5} 66l7 2 3-10V84H${r - 5}V58l3 10 7-2-3-20Q${r} 34 40 34z`, '#c79a5b') + path(`M42 34Q${r} 34 ${r + 2} 46L${r + 5} 66l-7 2-3-10V84H42z`, '#a67b41') + path('M33 34l7 14 7-14z', '#d62828') + rect(l + 5, 58, 2 * w - 10, 4, '#6b4b25');
    o += rect(32, 14, 16, 21, '#d79b74', 'rx="7"') + path('M41 14q7 1 7 8v6q0 7-7 7z', '#b97a55') + rect(35, 23, 3, 3, '#111') + rect(42, 23, 3, 3, '#111');
    if (any && best === 'agi') o += path('M30 18q0-12 11-12 9 0 10 12z', '#0f8b8d') + rect(28, 17, 25, 3, '#0a5f61');
    else if (any && best === 'str') o += path('M31 18q0-10 9-10t9 10z', '#3b2a1c') + rect(30, 16, 20, 4, '#d62828');
    else if (any && best === 'smarts') o += path('M31 18q0-10 9-10t9 10z', '#3b2a1c') + line('M33 24.500h5M42 24.500h5M38 24.500h4', '#111', 1) + circ(36, 24.5, 3.6, 'none', 'stroke="#111" stroke-width="1.4"') + circ(44.5, 24.5, 3.6, 'none', 'stroke="#111" stroke-width="1.4"');
    else o += path('M24 17h32l-6-3-2-9H33l-2 9z', '#33303a') + rect(31, 11, 18, 3, '#d62828');
    if (any && best === 'charm') o += line('M36 29q4 4 9 0', '#fff', 2);
    if (karma >= 20) o += '<ellipse cx="40" cy="1" rx="11" ry="3" fill="none" stroke="#f2b72e" stroke-width="2.4"/>';
    if (karma <= -20) o += path('M31 12q-7-3-6-12 3 6 11 6zM49 12q7-3 6-12-3 6-11 6z', '#d62828');
    return `<svg class="me" viewBox="6 -5 68 105" aria-hidden="true">${o}</svg>`;
  }
  // A head-and-shoulders portrait from a few plain settings
  function face(p) {
    const s = p.style, h = p.hair; let o = '<rect width="100" height="100" rx="50" fill="var(--soft)"/><g clip-path="url(#fc)">';
    if (s === 'long') o += path('M27 42q0-26 23-26t23 26l4 36H23z', h);
    if (s === 'bun') o += circ(50, 14, 10, h);
    if (s === 'scarf') o += path('M26 44q0-30 24-30t24 30l5 34H21z', h);
    o += path('M12 104q0-32 30-34h16q30 2 30 34z', p.top) + path('M56 70h2q30 2 30 34H62z', '#000', 'opacity=".16"') + rect(42, 56, 16, 20, p.skin) + path('M42 64q8 8 16 2v4q-8 8-16 0z', '#000', 'opacity=".18"');
    o += rect(32, 24, 36, 42, p.skin, 'rx="17"') + path('M54 24q14 2 14 17v8q0 17-14 17z', '#000', 'opacity=".1"');
    if (s !== 'bald' && s !== 'scarf') o += path('M31 40q-2-22 19-22t19 22q-6-11-19-11T31 40z', h);
    if (s === 'bald') o += path('M31 46q-3-8 1-12v14zM69 46q3-8-1-12v14z', h);
    if (s === 'scarf') o += path('M29 40q0-24 21-24t21 24q-21-12-42 0z', h) + circ(33, 60, 3, '#f2c75c') + circ(67, 60, 3, '#f2c75c');
    if (s === 'beard') o += path('M32 48q3 6 9 5 9-4 18 0 6 1 9-5v10q-2 17-18 17T32 58z', h) + path('M44 58q6 4 12 0', 'none', 'stroke="#fff" stroke-width="2"');
    if (s === 'cap') o += path('M29 32q0-18 21-18t21 18z', h === '#22386b' ? h : p.top) + rect(27, 30, 46, 5, '#141113', 'rx="2"');
    if (s === 'beanie') o += path('M30 34q-1-22 20-22t20 22z', p.top) + rect(29, 30, 42, 8, '#a81f2b', 'rx="3"');
    if (s === 'hat') o += path('M34 26l3-16h26l3 16z', '#33303a') + rect(22, 25, 56, 5, '#33303a', 'rx="2"') + rect(35, 20, 30, 5, p.top);
    o += circ(42, 45, 2.6, '#141113') + circ(58, 45, 2.6, '#141113') + line('M38 39h8M54 39h8', s === 'bald' || s === 'bun' ? '#8d8480' : '#2a1f1c', 2);
    if (p.glasses) o += '<g fill="none" stroke="#141113" stroke-width="2"><circle cx="42" cy="45" r="6.500"/><circle cx="58" cy="45" r="6.500"/><path d="M48.500 45h3"/></g>';
    if (s !== 'beard') o += line('M44 57q6 4 12 0', '#7a3b2c', 2.2);
    return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="fc"><circle cx="50" cy="50" r="50"/></clipPath></defs>${o}</g></svg>`;
  }
  function wheel(hit, spin) {
    let o = '';
    for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, b = a + Math.PI / 10, c = i % 10 ? (i % 2 ? '#d62828' : '#17131a') : '#1c7a45'; o += path(`M60 60L${(60 + 50 * Math.cos(a)).toFixed(2)} ${(60 + 50 * Math.sin(a)).toFixed(2)}A50 50 0 0 1 ${(60 + 50 * Math.cos(b)).toFixed(2)} ${(60 + 50 * Math.sin(b)).toFixed(2)}z`, c); }
    // turn the pocket that came up to the marker at the top
    const at = hit === 'green' ? 0 : hit === 'red' ? 3 : 4, turn = -90 - (at + .5) * 18;
    return `<svg class="wheel" viewBox="0 0 120 120" aria-hidden="true">${circ(60, 60, 58, '#7b3b2a')}<g transform="rotate(${turn} 60 60)"><g class="${spin ? 'spin' : ''}">${o}</g></g>${circ(60, 60, 24, '#a3563a')}${circ(60, 60, 9, '#f0c36a')}${circ(60, 18, 5, '#fff')}${path('M54 0h12l-6 10z', '#fff')}</svg>`;
  }
  root.Art = { scene, map, cop, icon, me, face, wheel };
})(window);
