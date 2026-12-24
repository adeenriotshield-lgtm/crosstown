/* All pictures are drawn here as SVG: borough scenes, the route map and the character sprites. */
(function (root) {
  'use strict';
  const rect = (x, y, w, h, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
  const path = (d, f, e = '') => `<path d="${d}" fill="${f}" ${e}/>`;
  const line = (d, c, w, e = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${e}/>`;
  const circ = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
  const SKY = [['#ffb27a', '#d2486a'], ['#ffc07a', '#b03a78'], ['#ffd9a0', '#ef7f5a'], ['#ffb08a', '#5b4b9a'], ['#ffe09a', '#f2785c'], ['#ffc9a0', '#8a5ab0'], ['#ffe9b8', '#5fb3c4'], ['#ffd7a8', '#7a93c4']];

  // A building lit from the left: face, shade plane on the right, a few lit windows.
  function block(x, y, w, h, c, shade, win, seed) {
    let o = rect(x, y, w, h, c) + rect(x + w * .7, y, w * .3, h, shade);
    for (let r = 0, yy = y + 9; yy < y + h - 12; yy += 15, r++) for (let i = 0, xx = x + 6; xx < x + w - 8; xx += 12, i++)
      if ((r * 7 + i * 5 + seed) % 4) o += rect(xx, yy, 5, 8, (r * 3 + i + seed) % 3 ? win : shade);
    return o;
  }
  const tank = (x, y, c, d) => path(`M${x} ${y}l11-9 11 9z`, d) + rect(x + 2, y, 18, 16, c) + rect(x + 13, y, 7, 16, d) + line(`M${x + 4} ${y + 16}v10M${x + 18} ${y + 16}v10M${x + 4} ${y + 25}l14-8`, d, 2);
  const palm = (x, g, h) => { const t = g - h, d = x > 200 ? -5 : 5, c = '#1f5a48', b = '#174437'; return line(`M${x} ${g}Q${x + d} ${g - h / 2} ${x + d} ${t}`, '#5b3a34', 4) + [[-24, 5, b], [24, 5, b], [-16, 15, b], [16, 15, b], [-21, -8, c], [21, -8, c], [-9, -15, c], [9, -15, c]].map(([u, v, f]) => path(`M${x + d} ${t}q${u * .45} ${v - 11} ${u} ${v}q${-u * .5} ${-v * .3 - 3} ${-u} ${-v}z`, f)).join('') + circ(x + d, t + 1, 3, '#5b3a34'); };
  const tree = (x, y, r, c, d) => rect(x - 2, y, 5, r * 1.5, '#4a2f27') + circ(x, y, r, d) + circ(x - r * .22, y - r * .2, r * .78, c);

  const LAND = [
    // Boyle Heights: the viaduct, low houses, palms
    () => path('M0 120Q90 84 190 108T400 92V200H0z', '#b8577a') + [0, 1, 2, 3].map(i => line(`M${-10 + i * 108} 134q54-74 108 0`, '#ffe9d6', 6) + line([18, 36, 54, 72, 90].map(k => `M${-10 + i * 108 + k} 134v${-(k < 54 ? k : 108 - k) * 1.02 + 16 - (k === 54 ? 0 : 14)}`).join(''), '#f0c4b4', 1.6)).join('') + rect(0, 132, 400, 7, '#ffe9d6') + rect(0, 137, 400, 3, '#c98a86') + [['#f0a03c', '#cf7d2a'], ['#3f9fa6', '#2c7a83'], ['#e8556a', '#bf3a52'], ['#f4d06a', '#d3a944']].map(([a, b], i) => { const x = 14 + i * 98, y = 146 - (i % 2) * 6; return rect(x, y, 80, 40, a) + rect(x + 56, y, 24, 40, b) + path(`M${x - 5} ${y}l10-12h70l10 12z`, '#8c3a3a') + rect(x + 10, y + 11, 13, 11, '#fff3d6') + rect(x + 34, y + 9, 12, 24, '#5a2a35'); }).join('') + palm(8, 178, 84) + palm(106, 178, 104) + palm(302, 178, 92) + palm(392, 178, 110),
    // Hollywood: the hill, the sign, theatre row
    () => path('M0 116Q70 62 170 52T400 92V200H0z', '#7b4a86') + path('M0 138Q120 82 240 98T400 112V200H0z', '#5e3672') + `<g transform="rotate(3 200 90)"><text x="200" y="88" text-anchor="middle" font-size="30" font-weight="900" fill="#fff" textLength="186" lengthAdjust="spacingAndGlyphs">HOLLYWOOD</text></g>` + block(0, 130, 58, 60, '#c0506f', '#96385a', '#ffe3b0', 2) + rect(66, 122, 92, 60, '#e07a5a') + rect(130, 122, 28, 60, '#b95a47') + rect(100, 98, 22, 30, '#e07a5a') + rect(114, 98, 8, 30, '#b95a47') + path('M97 98l14-22 14 22z', '#2f8f7f') + rect(74, 144, 76, 13, '#fff3d6') + [80, 92, 104, 116, 128, 140].map(x => circ(x, 150, 2.6, '#d62828')).join('') + rect(88, 157, 48, 24, '#3d1f3c') + block(222, 124, 60, 64, '#a8456f', '#82325a', '#ffe3b0', 4) + block(296, 134, 48, 56, '#d0647a', '#a84a62', '#ffe3b0', 1) + palm(178, 180, 62) + palm(210, 180, 54) + palm(356, 178, 104) + palm(384, 178, 82),
    // Griffith Park: the observatory above the city
    () => [250, 272, 296, 318, 342, 366].map((x, i) => rect(x, [112, 96, 84, 100, 92, 114][i], 18, 70, '#e8a08c')).join('') + path('M0 128Q60 92 150 96T290 140T400 132V200H0z', '#4f8a5a') + path('M0 158Q100 126 220 150T400 152V200H0z', '#356b48') + rect(58, 78, 130, 24, '#fff6e6') + rect(150, 78, 38, 24, '#e2d3bd') + rect(106, 62, 36, 18, '#fff6e6') + rect(130, 62, 12, 18, '#e2d3bd') + path('M102 62q0-28 22-28t22 28z', '#3f8f86') + path('M124 34q22 0 22 28h-14q2-18-8-28z', '#2d6f69') + path('M54 78q0-17 14-17t14 17z', '#3f8f86') + path('M164 78q0-17 14-17t14 17z', '#2d6f69') + [66, 80, 94, 148, 162, 176].map(x => rect(x, 84, 5, 12, '#8a6f5e')).join('') + rect(118, 82, 12, 20, '#8a6f5e') + rect(50, 100, 146, 6, '#d9c6ab') + tree(24, 146, 19, '#4f9f62', '#2b6843') + tree(228, 150, 17, '#4f9f62', '#2b6843') + tree(352, 146, 22, '#4f9f62', '#2b6843') + tree(314, 156, 14, '#66b06c', '#37784c') + palm(388, 180, 92),
    // Downtown: City Hall, the crowned tower, the rest
    () => block(4, 96, 40, 96, '#6a5cab', '#51458f', '#ffe3b0', 1) + rect(56, 66, 34, 126, '#fff1dc') + rect(80, 66, 10, 126, '#d8c3b4') + rect(46, 116, 54, 76, '#fff1dc') + rect(84, 116, 16, 76, '#d8c3b4') + path('M56 66h34l-6-14H62z', '#e8d5c2') + path('M62 52h22L73 32z', '#d8c3b4') + [64, 73, 82].map(x => rect(x - 2, 74, 3, 90, '#8f7a86')).join('') + block(108, 62, 44, 130, '#5c4f9e', '#453a80', '#ffe3b0', 2) + rect(166, 34, 46, 158, '#7668b8') + rect(196, 34, 16, 158, '#5a4d9c') + rect(162, 62, 54, 130, '#7668b8') + rect(200, 62, 16, 130, '#5a4d9c') + path('M166 34q0-10 8-14h30q8 4 8 14z', '#c9c1ec') + [172, 181, 190, 199, 207].map(x => rect(x - 1, 18, 2.5, 16, '#fff')).join('') + [0, 1, 2, 3, 4, 5, 6, 7].map(k => rect(170, 70 + k * 14, 24, 4, k % 3 ? '#ffe3b0' : '#5a4d9c')).join('') + block(226, 78, 40, 114, '#54479a', '#3b3172', '#ffe3b0', 6) + block(276, 54, 42, 138, '#665aac', '#4a3f8a', '#ffe3b0', 4) + block(328, 88, 66, 104, '#5c4f9e', '#453a80', '#ffe3b0', 7) + palm(106, 180, 66) + palm(222, 180, 54) + palm(322, 180, 72),
    // Santa Monica: the pier
    () => { let o = path('M0 132q40-6 80 0t80 0 80 0 80 0 80 0v60H0z', '#2f8a9c') + path('M0 150q40-5 80 0t80 0 80 0 80 0 80 0v40H0z', '#3fa3ae'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = 118 + 54 * Math.cos(a), y = 84 + 54 * Math.sin(a); o += line(`M118 84L${x.toFixed(1)} ${y.toFixed(1)}`, '#fff', 1.5) + circ(x.toFixed(1), y.toFixed(1), 6.5, ['#f4c02e', '#d62828', '#1f5fbf'][i % 3]); } o += circ(118, 84, 54, 'none', 'stroke="#fff" stroke-width="4"') + circ(118, 84, 7, '#d62828') + line('M118 84l-24 66M118 84l24 66', '#fff', 5); let t = ''; for (let x = 212; x < 396; x += 13) { const y = 104 - 34 * Math.sin((x - 196) / 26); t += `M${x} ${y.toFixed(0)}V150`; } o += line(t, '#fff3d6', 2) + line('M205 92 C222 44 242 54 258 100 S296 160 318 96 S356 54 372 90 S396 142 410 134', '#d62828', 5); o += rect(0, 148, 400, 9, '#8a5a3c') + rect(0, 148, 400, 3, '#c08a5c'); for (let x = 12; x < 400; x += 34) o += rect(x, 157, 6, 24, '#5e3a26'); return o; },
    // Venice: lifeguard tower, bars and rings, the ramp
    () => path('M0 118q40-6 80 0t80 0 80 0 80 0 80 0v40H0z', '#4a6fa8') + path('M0 128q40-4 80 0t80 0 80 0 80 0 80 0v30H0z', '#6f93c4') + path('M0 142Q120 132 240 142T400 138V200H0z', '#f3c98b') + rect(64, 98, 58, 34, '#5fc3c9') + rect(104, 98, 18, 34, '#43a0a8') + path('M56 98l8-12h58l8 12z', '#f7f1e6') + rect(74, 106, 22, 14, '#24566a') + rect(54, 130, 78, 5, '#f7f1e6') + line('M66 135l-8 30M120 135l8 30M84 135v30M102 135v30', '#f7f1e6', 3.5) + line('M132 134l26 30', '#f7f1e6', 4) + rect(122, 62, 2.5, 26, '#f7f1e6') + path('M124 62h16l-4 5 4 5h-16z', '#d62828') + line('M196 170V112h56V170M196 122h56', '#8a3ab9', 5) + line('M212 122v18M236 122v18', '#6a2a92', 2) + circ(212, 144, 4.5, 'none', 'stroke="#d62828" stroke-width="3"') + circ(236, 144, 4.5, 'none', 'stroke="#d62828" stroke-width="3"') + path('M286 178V136q4 30 40 34h20q36-4 40-34v42z', '#b9a7c9') + path('M286 136h-12v42h12zM386 136h12v42h-12z', '#9583ab') + palm(20, 178, 112) + palm(170, 178, 122) + palm(268, 178, 98) + palm(394, 178, 116),
    // Westwood: the college
    () => path('M0 146Q100 128 200 138T400 136V200H0z', '#4fa36a') + rect(96, 104, 208, 60, '#d98a5c') + rect(268, 104, 36, 60, '#b96d48') + [104, 268].map(x => rect(x, 56, 32, 108, '#e39a68') + rect(x + 22, 56, 10, 108, '#b96d48') + path(`M${x - 3} 56l19-16 19 16z`, '#a8452f') + path(`M${x + 6} 88V74q6-10 12 0v14z`, '#5a2f2f') + rect(x + 6, 98, 12, 18, '#5a2f2f')).join('') + path('M136 104l64-24 64 24z', '#a8452f') + circ(200, 95, 6, '#ffe9c4') + [148, 170, 192, 214, 236].map(x => path(`M${x} 164v-24q8-13 16 0v24z`, '#5a2f2f')).join('') + rect(136, 118, 132, 5, '#f4c493') + path('M176 164h48l22 24h-92z', '#f0dcb8') + tree(44, 140, 24, '#5fb878', '#36896a') + tree(76, 152, 15, '#7cc683', '#469a68') + tree(352, 138, 25, '#5fb878', '#36896a') + palm(326, 178, 96) + palm(18, 180, 88),
    // Long Beach: the old liner and the port
    () => [[8, 1], [62, 1], [330, -1]].map(([x, d]) => line(`M${x + 8} 150V88M${x + 34} 150V88M${x - 6 * d} 90h${64}M${x + 21} 90V66M${x + 21} 66l${28 * d} 24`, '#e8590c', 4)).join('') + rect(0, 140, 400, 60, '#35608f') + path('M0 144q25-5 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v5H0z', '#6f9ac4') + path('M92 138h262l-24 40H118z', '#1b1a22') + path('M108 164h232l-8 14H118z', '#b3262b') + rect(118, 122, 210, 16, '#fbf6ec') + rect(138, 108, 164, 14, '#fbf6ec') + rect(158, 97, 116, 11, '#e6dccb') + [168, 210, 252].map(x => path(`M${x} 97l3-36h20l-1 36z`, '#d8412f') + path(`M${x + 14} 97l1-36h8l-1 36z`, '#a92c24') + rect(x + 3, 60, 20, 7, '#1b1a22')).join('') + Array.from({ length: 14 }, (_, i) => circ(128 + i * 14.5, 130, 2.6, '#35608f')).join('') + Array.from({ length: 11 }, (_, i) => rect(145 + i * 14, 112, 8, 5, '#35608f')).join('') + line('M130 122V74M314 122V74', '#8a7a68', 2.5)
  ];

  function train(c, letter) {
    const car = x => rect(x, 0, 176, 40, '#dfe3e6', 'rx="5"') + rect(x, 27, 176, 13, '#a9b0b6', 'rx="4"') + rect(x, 22, 176, 5, c) + [14, 74, 134].map(d => rect(x + d, 6, 24, 34, '#c3c9cd') + rect(x + d + 3, 9, 8, 12, '#26323a') + rect(x + d + 13, 9, 8, 12, '#26323a')).join('') + [44, 104].map(d => rect(x + d, 8, 25, 12, '#ffe7ad')).join('') + circ(x + 28, 42, 5, '#22262a') + circ(x + 148, 42, 5, '#22262a');
    return `<g class="train">${car(-364)}${car(-182)}${circ(-12, 14, 8, c)}<text x="-12" y="18" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${letter}</text></g>`;
  }
  function scene(at, P, moving) {
    const [a, b] = SKY[at];
    let track = rect(0, 176, 400, 8, '#2b2226') + rect(0, 176, 400, 2, '#6e5a5e') + rect(0, 184, 400, 30, '#171315');
    for (let x = 20; x < 400; x += 72) track += rect(x, 184, 12, 30, '#40353a') + rect(x + 8, 184, 4, 30, '#2b2226');
    return `<svg viewBox="0 0 400 206" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${P.name}"><defs><linearGradient id="sky" x1="0" y1="1" x2="0" y2="0"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${rect(0, -200, 400, 410, 'url(#sky)')}${circ([340, 330, 232, 348, 348, 320, 200, 300][at], [60, 44, 70, 66, 58, 92, 50, 62][at], 20, '#fff4d8', 'opacity=".85"')}${LAND[at]()}${track}<g transform="translate(0 132)">${moving ? train(P.color, P.b) : ''}</g></svg>`;
  }

  // Schematic lines, in a 360 x 400 box. Label sides: right, top, bottom.
  const ST = [[292, 200, 'b'], [160, 88, 't'], [236, 50, 'r'], [216, 160, 'r'], [58, 190, 'b'], [96, 278, 'r'], [62, 116, 't'], [232, 340, 'r']];
  const LINES = [['#d62828', [2, 1, 3, 0]], ['#e8590c', [5, 4, 6, 1]], ['#8a3ab9', [4, 3]], ['#1f5fbf', [3, 7]], ['#5c677d', [5, 7], 1]];
  function map(s, sel, Game) {
    const ids = Game.placeIds(s), ok = i => ids.includes(i);
    let o = path('M0 0H360V400H0z', 'var(--water)') + path('M0 0H360V384L300 378 236 372 178 344 120 314 84 292 60 240 26 200 0 188z', 'var(--land)') + path('M0 34Q60 20 120 46T230 22T340 44Q300 92 240 84T120 74T0 82z', 'var(--green)') + path('M196 372l22-18 26 8 24 14z', 'var(--water)');
    for (const [c, l, dot] of LINES) { const p = l.filter(ok); if (p.length > 1) o += line('M' + p.map(i => ST[i].slice(0, 2).join(' ')).join('L'), c, 7, `stroke-linejoin="round" stroke-linecap="round" ${dot ? 'stroke-dasharray="1 13"' : ''}`); }
    for (const i of ids) {
      const [x, y, side] = ST[i], P = Game.PLACES[i], here = i === s.at, on = i === sel, r = side === 'r';
      const lx = r ? x + 25 : x, an = r ? 'start' : 'middle', ly = r ? y - (i === 3 ? 4 : here ? 1 : -5) : side === 't' ? y - (here ? 40 : 25) : y + 37;
      o += `<g class="st" data-to="${i}" role="button" tabindex="0" aria-label="${P.name}${here ? ', you are here' : ''}" aria-pressed="${on}">${rect(r ? x - 24 : x - 48, side === 't' ? y - 46 : y - 24, r ? 124 : 96, 70, 'transparent')}${on ? circ(x, y, 21, 'var(--ink)') : ''}${circ(x, y, 16, P.color, 'stroke="#fff" stroke-width="3"')}<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${P.b}</text><text class="nm" x="${lx}" y="${ly}" text-anchor="${an}">${P.name}</text>${here ? `<text class="you" x="${lx}" y="${ly + 15}" text-anchor="${an}">You are here</text>` : ''}</g>`;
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
  /* Stock lines: one series, drawn in ink. The last day carries the marker. */
  const pts = (v, w, h, pad) => { const lo = Math.min(...v), hi = Math.max(...v), y = p => pad + (hi - p) / Math.max(1, hi - lo) * (h - 2 * pad); return v.map((p, i) => [pad + i / Math.max(1, v.length - 1) * (w - 2 * pad), y(p)]); };
  function spark(v) {
    const p = pts(v, 72, 30, 5), e = p[p.length - 1];
    return `<svg class="spark" viewBox="0 0 72 30" aria-hidden="true">${line('M' + p.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L'), 'var(--ink)', 2, 'stroke-linejoin="round" stroke-linecap="round"')}${circ(e[0].toFixed(1), e[1].toFixed(1), 4, 'var(--ink)', 'stroke="var(--bg)" stroke-width="2"')}</svg>`;
  }
  function chart(v, first, cost) {
    const W = 358, H = 108, p = pts(v, W, H, 10), e = p[p.length - 1], lo = Math.min(...v), hi = Math.max(...v);
    const cy = cost && cost >= lo && cost <= hi ? 10 + (hi - cost) / Math.max(1, hi - lo) * (H - 20) : 0;
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Price by day, from $${v[0]} to $${v[v.length - 1]}" data-v="${v.join()}" data-first="${first}" data-p="${p.map(q => q.map(n => n.toFixed(1)).join(' ')).join()}">${line(`M10 ${H - 4}H${W - 10}`, 'var(--line)', 1)}${cy ? line(`M10 ${cy.toFixed(1)}H${W - 10}`, 'var(--dim)', 1, 'stroke-dasharray="3 5"') : ''}${line('M' + p.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L'), 'var(--ink)', 2, 'stroke-linejoin="round" stroke-linecap="round"')}<g class="cross" transform="translate(${e[0].toFixed(1)} 0)"><path d="M0 6V${H - 4}" stroke="var(--dim)" opacity="0"/><circle cy="${e[1].toFixed(1)}" r="5" fill="var(--red)" stroke="var(--bg)" stroke-width="2"/></g></svg>`;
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
  root.Art = { scene, map, cop, icon, me, face, wheel, spark, chart };
})(window);
