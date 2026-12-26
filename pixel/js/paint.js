/* Painting tools: colours, seeded randomness, small canvases. Every picture in the pixel version is made with these. */
(function (root) {
  'use strict';
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; if (fn) fn(g, c); return c; };
  const rng = seed => { let r = seed >>> 0; const f = () => { r = (r + 0x6D2B79F5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.int = (a, b) => a + Math.floor(f() * (b - a + 1)); f.pick = a => a[Math.floor(f() * a.length)]; f.chance = p => f() < p; return f; };
  const rgb = h => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };
  // Shadows lean to violet and lights to warm yellow, which is what makes flat colours look like a sunny evening
  const cache = new Map();
  const sh = (c, n) => { const k = c + n; let v = cache.get(k); if (!v) { v = n < 0 ? mix(c, '#2b1840', Math.min(.92, -n * .2)) : mix(c, '#fff2c0', Math.min(.92, n * .2)); cache.set(k, v); } return v; };
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const dot = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); };
  // A filled ellipse without soft edges
  const oval = (g, cx, cy, rx, ry, c) => { g.fillStyle = c; for (let y = Math.ceil(-ry); y <= ry; y++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))) + .3); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
  const line = (g, x0, y0, x1, y1, c, t = 1) => { g.fillStyle = c; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n - (t - 1) / 2), Math.round(y0 + (y1 - y0) * i / n - (t - 1) / 2), t, t); };
  // Rows of letters, one letter a pixel, and what colour each letter is
  const map = (g, rows, pal, ox = 0, oy = 0) => { for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) { const c = pal[rows[y][x]]; if (c) { g.fillStyle = c; g.fillRect(ox + x, oy + y, 1, 1); } } };
  // Draws a dark line round whatever is on the canvas
  const outline = (src, c) => mk(src.width + 2, src.height + 2, g => {
    const s = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, W = src.width, H = src.height, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && s[(y * W + x) * 4 + 3] > 40;
    g.fillStyle = c;
    for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1);
    g.drawImage(src, 1, 1);
  });
  const flip = src => mk(src.width, src.height, g => { g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); });
  const blow = (src, n) => mk(src.width * n, src.height * n, g => g.drawImage(src, 0, 0, src.width * n, src.height * n));
  // Smooth noise between 0 and 1, for patches of light and dark grass
  const h2 = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (h2(a, b, s) * (1 - p) + h2(a + 1, b, s) * p) * (1 - q) + (h2(a, b + 1, s) * (1 - p) + h2(a + 1, b + 1, s) * p) * q; };

  /* A 5-tall letter set for signs painted on buildings */
  const F = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '1000111011101011000110001', N: '1001110110111001', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '1000110001101011101110001', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '-': '000000111000000', '$': '011110010011110', '&': '010101010101011', '.': '00001', "'": '11000', '!': '11101', '/': '001001010100100', '%': '101001010100101' };
  const glyph = ch => { const s = F[ch]; if (!s) return null; const w = ch === 'N' ? 4 : s.length / 5; return [s, w]; };
  const wide = t => [...t.toUpperCase()].reduce((a, c) => a + (c === ' ' ? 3 : (glyph(c) || ['', 0])[1] + 1), -1);
  function text(g, t, x, y, c, k = 1) {
    g.fillStyle = c;
    for (const ch of t.toUpperCase()) {
      if (ch === ' ') { x += 3 * k; continue; }
      const q = glyph(ch); if (!q) continue;
      const [s, w] = q; if (ch === 'N') { ['1001', '1101', '1011', '1001', '1001'].forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') g.fillRect(x + i * k, y + j * k, k, k); })); }
      else for (let i = 0; i < s.length; i++) if (s[i] === '1') g.fillRect(x + (i % w) * k, y + Math.floor(i / w) * k, k, k);
      x += (w + 1) * k;
    }
    return x;
  }
  const label = (g, t, cx, y, c, k = 1) => text(g, t, Math.round(cx - wide(t) * k / 2), y, c, k);
  root.Paint = { mk, rng, rgb, hex, mix, sh, box, dot, oval, line, map, outline, flip, blow, h2, noise, text, wide, label };
})(window);
