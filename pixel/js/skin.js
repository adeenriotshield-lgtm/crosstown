/* Wooden frames, buttons and small pictures for the menus. */
(function (root) {
  'use strict';
  const { mk, box, oval, line, outline, blow, sh, h2 } = root.Paint, T = root.Things, K = '#33213a', Z = 3;
  // Rings of colour from the outside in, with the corners nibbled off; stretched by the style sheet
  function ring(rings, fill, o = {}) {
    const n = rings.length, S = n * 2 + 6; return mk(S, S, g => {
      rings.forEach((c, i) => { const [a, b] = Array.isArray(c) ? c : [c, c], w = S - i * 2; box(g, i, i, w, w, b); box(g, i, i, w, 1, a); box(g, i, i, 1, w, a); }); box(g, n, n, 6, 6, fill);
      for (const [x, y] of [[0, 0], [S - 1, 0], [0, S - 1], [S - 1, S - 1]]) g.clearRect(x, y, 1, 1); if (o.nib) for (const [x, y] of [[1, 1], [S - 2, 1], [1, S - 2], [S - 2, S - 2]]) box(g, x, y, 1, 1, K);
      if (o.pin) for (const x of [2, S - 3]) for (const y of [2, S - 3]) box(g, x, y, 1, 1, '#ffd890');
    });
  }
  const url = c => `url(${c.toDataURL()})`, V = {
    wood: ring([K, ['#f0b468', '#8a4f2c'], ['#d08a48', '#b87038'], ['#c07a3c', '#d08a48'], ['#7a4426', '#e8a860'], K], '#f8e4b4', { nib: 1, pin: 1 }),
    plaque: ring([K, ['#f0b468', '#8a4f2c'], ['#d08a48', '#a8602e']], '#c47c3e', { nib: 1 }), paper: ring([['#c89a5c', '#e8c888'], '#f0d498'], '#fbeec8'), slot: ring([K, ['#8a5a34', '#f0c078'], '#c89050'], '#d8a462'), say: ring([K, '#fffaf0'], '#fffaf0', { nib: 1 }),
    btn: ring([K, ['#fff6dc', '#b87a42'], ['#f8dca4', '#e0b070']], '#f0cc8c', { nib: 1 }), go: ring([K, ['#c8f0a0', '#2f6a3a'], ['#86c860', '#4a9a48']], '#62b054', { nib: 1 }), red: ring([K, ['#ffb8a0', '#8a2430'], ['#f0705c', '#c03c3c']], '#e0523f', { nib: 1 }), sel: ring([K, ['#fffbe0', '#c88a2c'], ['#ffec98', '#f0b848']], '#ffdc6c', { nib: 1 }),
    row: ring([['#dcb47c', '#dcb47c']], '#f6e2b0'), dark: ring([K, ['#5a4a72', '#231a30'], '#3a2e4c'], '#3a2e4c', { nib: 1 }), phone: ring([K, ['#6a6484', '#221c30'], ['#4a4460', '#352f48'], ['#3a3450', '#3a3450'], K], '#f4ead4', { nib: 1 })
  };
  const style = document.documentElement.style; for (const k in V) style.setProperty('--f-' + k, url(blow(V[k], Z)));
  style.setProperty('--grain', url(blow(mk(48, 48, g => { box(g, 0, 0, 48, 48, '#c47c3e'); for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const b = y >> 4, r = h2((x + b * 17) >> 3, y, 5); if (y % 16 === 15) box(g, x, y, 1, 1, '#8a4f2c'); else if (y % 16 === 0) box(g, x, y, 1, 1, '#dc9a58'); else if (r > .8) box(g, x, y, 1, 1, '#b06c34'); else if (r < .1) box(g, x, y, 1, 1, '#d08c4c'); } }), 3)));

  const arrow = (c, d) => blow(outline(mk(10, 13, g => { for (let i = 0; i < 10; i++) box(g, 0, i, i + 1, 1, c); box(g, 0, 10, 4, 1, c); box(g, 4, 8, 3, 3, c); box(g, 5, 10, 3, 3, c); for (let i = 2; i < 9; i++) box(g, i, i, 1, 1, d); }), K), 2);
  style.setProperty('--cur', url(arrow('#fff8e4', '#e0b070')) + ' 2 2, auto'); style.setProperty('--hand', url(arrow('#ffdc6c', '#e0862c')) + ' 2 2, pointer');

  /* ---------- small pictures ---------- */
  const I = fn => outline(mk(16, 16, fn), K), P = {
    dog: I(g => { box(g, 2, 6, 9, 6, '#c08a50'); box(g, 9, 2, 6, 6, '#d8a468'); box(g, 9, 1, 2, 5, '#8a5a34'); box(g, 13, 5, 3, 2, '#3a2430'); box(g, 12, 3, 1, 2, K); box(g, 2, 12, 2, 4, '#a87440'); box(g, 9, 12, 2, 4, '#a87440'); box(g, 0, 3, 2, 5, '#d8a468'); }),
    halo: I(g => { oval(g, 7.500, 3, 6, 2.500, '#ffd85a'); oval(g, 7.500, 3, 3, 1, '#fff8dc'); oval(g, 7.500, 10, 5, 5, '#e8b48c'); box(g, 5, 9, 1, 2, K); box(g, 10, 9, 1, 2, K); box(g, 6, 13, 4, 1, '#a8503c'); }),
    horns: I(g => { box(g, 1, 0, 2, 5, '#c03c3c'); box(g, 13, 0, 2, 5, '#c03c3c'); oval(g, 7.500, 9, 6, 6, '#e0523f'); box(g, 4, 8, 3, 2, '#ffe08a'); box(g, 9, 8, 3, 2, '#ffe08a'); box(g, 5, 12, 6, 1, K); }),
    cross: I(g => { box(g, 1, 3, 14, 12, '#f4efe6'); box(g, 5, 1, 6, 2, '#a8a0b8'); box(g, 6, 5, 4, 8, '#e0404c'); box(g, 4, 7, 8, 4, '#e0404c'); }), wallet: I(g => { box(g, 1, 4, 14, 10, '#8a5434'); box(g, 1, 4, 14, 2, '#a86c44'); box(g, 3, 2, 10, 2, '#8ac878'); box(g, 10, 8, 5, 3, '#ffd85a'); }),
    house: I(g => { for (let i = 0; i < 7; i++) box(g, 7 - i, 1 + i, 2 + i * 2, 1, '#d8584a'); box(g, 2, 8, 12, 7, '#f4e4c4'); box(g, 6, 10, 4, 5, '#8a5434'); }), weight: I(g => { box(g, 3, 7, 10, 2, '#a8a0b8'); for (const x of [1, 12]) { box(g, x, 3, 3, 10, '#4a4460'); } box(g, 0, 5, 1, 6, '#4a4460'); box(g, 15, 5, 1, 6, '#4a4460'); }),
    shoe: I(g => { box(g, 1, 4, 6, 8, '#3fa3a0'); box(g, 6, 7, 5, 5, '#3fa3a0'); box(g, 10, 9, 5, 3, '#3fa3a0'); box(g, 0, 12, 16, 2, '#f4efe6'); box(g, 4, 6, 4, 1, '#fff'); }), book: I(g => { box(g, 2, 1, 12, 14, '#4a7ab8'); box(g, 2, 1, 2, 14, '#2f5488'); box(g, 5, 13, 9, 2, '#f4efe6'); box(g, 6, 4, 6, 2, '#ffd85a'); }),
    lips: I(g => { oval(g, 7.500, 8, 7, 5, '#e0508a'); box(g, 2, 7, 11, 2, '#fff'); box(g, 7, 2, 1, 2, '#e0508a'); }), shield: I(g => { box(g, 2, 1, 12, 8, '#8a94b0'); for (let i = 0; i < 6; i++) box(g, 2 + i, 9 + i, 12 - i * 2, 1, '#8a94b0'); box(g, 7, 2, 2, 11, '#c8d0e4'); }),
    dice: I(g => { box(g, 1, 1, 14, 14, '#f4efe6'); for (const [x, y] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]) box(g, x, y, 2, 2, '#d62828'); }), burger: I(g => { oval(g, 7.500, 5, 7, 4, '#e0a050'); box(g, 0, 7, 16, 2, '#5fae5a'); box(g, 1, 9, 14, 3, '#7a4426'); box(g, 1, 12, 14, 3, '#d08c44'); }),
    flask: I(g => { box(g, 6, 0, 4, 6, '#d8ecf0'); for (let i = 0; i < 9; i++) box(g, 6 - i * .7, 6 + i, 4 + i * 1.400, 1, i < 3 ? '#d8ecf0' : '#8ee07a'); }), bag: I(g => { box(g, 1, 4, 14, 11, '#c8702c'); box(g, 5, 1, 6, 3, '#7a4426'); box(g, 6, 2, 4, 2, '#f8e4b4'); box(g, 1, 8, 14, 1, '#8a4a20'); box(g, 7, 7, 2, 4, '#ffd85a'); }),
    fort: I(g => { box(g, 1, 5, 14, 10, '#7a5bb0'); box(g, 11, 5, 4, 10, '#5a4090'); for (const x of [1, 6, 11]) box(g, x, 2, 4, 3, '#7a5bb0'); box(g, 1, 2, 4, 1, '#b090e0'); box(g, 6, 2, 4, 1, '#b090e0'); box(g, 6, 9, 4, 6, '#33213a'); box(g, 3, 8, 2, 2, '#ffd85a'); box(g, 11, 8, 2, 2, '#ffd85a'); }),
    badge: I(g => { box(g, 2, 2, 12, 7, '#ffd85a'); for (let i = 0; i < 6; i++) box(g, 2 + i, 9 + i, 12 - i * 2, 1, '#e8b53c'); box(g, 1, 1, 3, 3, '#ffd85a'); box(g, 12, 1, 3, 3, '#ffd85a'); box(g, 7, 0, 2, 3, '#ffd85a'); box(g, 3, 3, 1, 5, '#fff0b0'); box(g, 5, 4, 6, 6, '#3f5f9a'); box(g, 7, 3, 2, 8, '#3f5f9a'); box(g, 7, 5, 2, 3, '#fff'); }),
    news: I(g => { box(g, 1, 1, 14, 14, '#f4efe6'); box(g, 3, 3, 10, 2, K); box(g, 3, 7, 4, 5, '#a89a90'); for (const y of [7, 9, 11]) box(g, 8, y, 5, 1, '#a89a90'); }), gear: I(g => { oval(g, 7.500, 7.500, 5, 5, '#a8a0b8'); for (const [x, y] of [[6, 0], [6, 13], [0, 6], [13, 6], [2, 2], [11, 2], [2, 11], [11, 11]]) box(g, x, y, 3, 3, '#a8a0b8'); oval(g, 7.500, 7.500, 2, 2, '#4a4460'); }),
    cup: I(g => { box(g, 3, 1, 10, 7, '#ffd85a'); box(g, 0, 2, 16, 4, '#ffd85a'); box(g, 4, 2, 2, 5, '#fff2b0'); box(g, 6, 8, 4, 4, '#e8a83c'); box(g, 3, 12, 10, 3, '#8a5434'); }), run: I(g => { box(g, 7, 0, 4, 4, '#e8b48c'); line(g, 8, 5, 6, 9, '#c79a5b', 3); line(g, 6, 10, 10, 13, '#3a4a6a', 2); line(g, 6, 10, 1, 12, '#3a4a6a', 2); line(g, 9, 5, 13, 7, '#c79a5b', 2); line(g, 7, 5, 2, 5, '#c79a5b', 2); }),
    mug: I(g => { box(g, 2, 5, 9, 10, '#f0b040'); box(g, 1, 2, 11, 4, '#fff8ec'); box(g, 11, 7, 4, 6, '#d8ecf0'); box(g, 11, 8, 2, 4, '#7a5a40'); box(g, 4, 7, 1, 7, '#ffd890'); }), pot: I(g => { box(g, 2, 6, 12, 8, '#8a94a4'); box(g, 0, 7, 16, 2, '#5b646c'); box(g, 3, 4, 10, 2, '#e0884a'); box(g, 5, 0, 1, 3, '#f4efe6'); box(g, 9, 0, 1, 3, '#f4efe6'); }),
    ball: I(g => { oval(g, 7.500, 7.500, 6, 6, '#4a8ae0'); oval(g, 5, 5, 2, 2, '#a8ccff'); }), moon: I(g => { oval(g, 7, 7.500, 6, 6, '#f8ecc0'); oval(g, 10, 6, 5, 5, '#3a2e4c'); }), sun: I(g => { oval(g, 7.500, 7.500, 4, 4, '#ffd85a'); for (const [x, y] of [[7, 0], [7, 14], [0, 7], [14, 7], [2, 2], [12, 2], [2, 12], [12, 12]]) box(g, x, y, 2, 2, '#f0a03c'); }),
    help: I(g => { oval(g, 7.500, 7.500, 7, 7, '#4a7ab8'); box(g, 5, 3, 6, 2, '#fff'); box(g, 9, 4, 2, 4, '#fff'); box(g, 7, 7, 3, 2, '#fff'); box(g, 7, 8, 2, 2, '#fff'); box(g, 7, 12, 2, 2, '#fff'); }), crew: I(g => { for (const [x, c] of [[1, '#4a7ab8'], [10, '#c8508a'], [5, '#3fa3a0']]) { box(g, x + 1, x === 5 ? 1 : 4, 4, 4, '#d79b74'); box(g, x, x === 5 ? 6 : 9, 6, 9, c); } })
  };
  const seen = new Map(), src = c => { if (!seen.has(c)) seen.set(c, c.toDataURL()); return seen.get(c); };
  /** A picture for a menu, z screen dots to a pixel */
  const pic = (c, z = 2, more = '') => `<i class="ic ${more}" style="width:${c.width * z / 16}rem;height:${c.height * z / 16}rem;background-image:url(${src(c)})"></i>`;
  root.Skin = { pic, src, P: { ...T.UI, ...P }, V, url };
})(window);
