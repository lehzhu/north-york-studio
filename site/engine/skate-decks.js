// Copied from the game, unchanged below this line (lehzhu/skate, src/decks.js at 07ff1c7). If Skate gets a new board, copy it again.
// What's printed under the board. Each one is drawn, nose up, in a space 512 wide and 2048 long, at whatever size is asked for. The
// trucks cover the middle at y 360-580 and 1470-1690, so the picture goes between them and at the ends. Always the same drawing: the
// film you see while the game loads (tools/film.mjs) is of these very boards.
const TAU = Math.PI * 2;
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const fill = (x, c, path) => { x.fillStyle = c; x.beginPath(); path(x); x.fill(); };
const line = (x, c, w, path) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); path(x); x.stroke(); };
const disc = (x, c, a, b, r, q = r, turn = 0) => fill(x, c, () => x.ellipse(a, b, r, q, turn, 0, TAU));
const fade = (x, y0, y1, ...stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
const glow = (x, a, b, r, c, end = 'rgba(0,0,0,0)') => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c); g.addColorStop(1, end); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); };
const word = (x, t, a, b, size, c, turn = 0, most = 440) => { x.save(); x.translate(a, b); x.rotate(turn); x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${size}px "Arial Black", Arial, sans-serif`; x.fillText(t, 0, 0, most); x.restore(); };
const outline = (x, by = 0) => { x.beginPath(); x.arc(256, 256, 256 - by, Math.PI, 0); x.lineTo(512 - by, 1792); x.arc(256, 1792, 256 - by, 0, Math.PI); x.closePath(); };

function classic(x, r) {
  x.fillStyle = '#2f6f73'; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 500; i++) { const a = r() * 512; line(x, `rgba(${r() < 0.5 ? '255,255,255' : '0,20,24'},${r() * 0.07})`, 1 + r() * 2, () => { x.moveTo(a, 0); x.bezierCurveTo(a + 14, 614, a - 14, 1434, a + 5, 2048); }); } // stained maple
  word(x, 'NORTH', 256, 774, 250, '#e9dcc0', Math.PI / 2, 470); word(x, 'YORK', 256, 1284, 250, '#e39b3c', Math.PI / 2, 400);
}
function raccoon(x, r) {
  x.fillStyle = fade(x, 0, 2048, '#160f38', '#3b1f6e', '#8a2f7f', '#e0586a'); x.fillRect(0, 0, 512, 2048);
  for (let i = 0; i < 120; i++) disc(x, `rgba(255,244,214,${0.3 + r() * 0.7})`, r() * 512, r() * 1100, 0.8 + r() * 2.4);
  disc(x, '#ffd97a', 256, 830, 236); disc(x, '#ffe9ae', 256, 830, 208); for (const [a, b, q] of [[150, 700, 26], [380, 760, 18], [345, 660, 30]]) disc(x, '#f6d287', a, b, q);
  for (let i = 0; i < 9; i++) { const w = 40 + r() * 50, h = 90 + r() * 260, a = -20 + i * 62; x.fillStyle = '#1c1238'; x.fillRect(a, 1420 - h, w, 700); for (let q = 0; q < h; q += 34) for (let p = 8; p < w - 10; p += 20) if (r() < 0.45) { x.fillStyle = '#ffd97a'; x.fillRect(a + p, 1430 - h + q, 9, 15); } } // the city behind it
  x.save(); x.translate(256, 960); // the head
  const mirror = (f) => { for (const s of [1, -1]) { x.save(); x.scale(s, 1); f(); x.restore(); } };
  mirror(() => { fill(x, '#2a2733', () => { x.moveTo(70, -150); x.bezierCurveTo(92, -262, 190, -268, 196, -214); x.bezierCurveTo(206, -150, 180, -84, 150, -70); x.closePath(); }); fill(x, '#d98a8f', () => { x.moveTo(108, -150); x.bezierCurveTo(120, -214, 168, -224, 172, -196); x.bezierCurveTo(176, -150, 160, -112, 146, -104); x.closePath(); }); });
  fill(x, '#8d8a99', () => { x.moveTo(0, -176); x.bezierCurveTo(120, -186, 196, -90, 204, 6); x.bezierCurveTo(212, 52, 236, 70, 222, 96); x.bezierCurveTo(180, 130, 96, 196, 0, 204); x.bezierCurveTo(-96, 196, -180, 130, -222, 96); x.bezierCurveTo(-236, 70, -212, 52, -204, 6); x.bezierCurveTo(-196, -90, -120, -186, 0, -176); });
  for (let i = 0; i < 260; i++) { const a = r() * TAU, q = 60 + r() * 120, px = Math.cos(a) * q, py = Math.sin(a) * q * 0.9 - 10; line(x, r() < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(40,36,54,.24)', 2, () => { x.moveTo(px, py); x.lineTo(px * 1.09, py * 1.09 + 5); }); } // fur
  mirror(() => {
    fill(x, '#f3efe6', () => { x.moveTo(12, -60); x.bezierCurveTo(70, -128, 160, -92, 190, -8); x.bezierCurveTo(140, -56, 70, -50, 20, -20); x.closePath(); });
    fill(x, '#211e2b', () => { x.moveTo(14, 4); x.bezierCurveTo(60, -62, 150, -54, 192, 12); x.bezierCurveTo(210, 56, 196, 84, 176, 94); x.bezierCurveTo(120, 88, 60, 84, 14, 40); x.closePath(); });
    disc(x, '#ffdf6b', 86, 16, 34); disc(x, '#fff6c9', 86, 16, 34 * 0.82); disc(x, '#17141f', 82, 20, 20); disc(x, '#fff', 92, 8, 7);
    for (const q of [0, 1, 2]) line(x, 'rgba(255,255,255,.75)', 3, () => { x.moveTo(62, 116 + q * 12); x.quadraticCurveTo(130, 108 + q * 20, 210, 118 + q * 34); });
  });
  fill(x, '#f3efe6', () => { x.moveTo(-34, 40); x.bezierCurveTo(-90, 90, -80, 176, 0, 188); x.bezierCurveTo(80, 176, 90, 90, 34, 40); x.closePath(); }); fill(x, '#17141f', () => { x.moveTo(-34, 78); x.bezierCurveTo(-30, 58, 30, 58, 34, 78); x.bezierCurveTo(30, 108, 12, 116, 0, 118); x.bezierCurveTo(-12, 116, -30, 108, -34, 78); }); disc(x, 'rgba(255,255,255,.6)', -10, 76, 9, 5, -0.3);
  line(x, '#17141f', 6, () => { x.moveTo(-44, 142); x.quadraticCurveTo(-18, 166, 0, 142); x.quadraticCurveTo(18, 166, 44, 142); x.moveTo(0, 118); x.lineTo(0, 142); }); x.restore();
  x.fillStyle = fade(x, 1160, 2048, '#2f9e5b', '#1c6e43'); x.fillRect(38, 1210, 436, 900); fill(x, '#3fbf70', () => x.roundRect(14, 1164, 484, 66, 22)); for (const a of [112, 208, 304, 400]) { x.fillStyle = 'rgba(0,40,20,.28)'; x.fillRect(a - 9, 1250, 18, 760); } // the bin
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = 256 + s * (92 + i * 26); fill(x, '#211e2b', () => x.roundRect(a - 13, 1130 + Math.abs(i - 1.5) * 8, 25, 74, 12)); } // paws over the rim
  word(x, 'TRASH', 256, 1772, 130, '#fff3cf', 0, 380); word(x, 'PANDA', 256, 1880, 106, '#ffd97a', 0, 320); word(x, 'NIGHT SHIFT', 256, 216, 80, '#ffd97a', 0, 350);
}
function flames(x, r) {
  x.fillStyle = '#0d0d10'; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 1500; i++) disc(x, `rgba(150,170,210,${r() * 0.35})`, r() * 512, r() * 2048, 0.6 + r()); // metal flake
  const licks = [[0, 760, 46], [128, 1120, -50], [256, 900, 40], [384, 1230, 52], [512, 800, -44]];
  const layer = (n, c, edge) => { const top = 430 - n * 26, hw = 49 - n * 13; x.beginPath(); x.moveTo(-120, -40); x.lineTo(-64 - 15, top); // down each lick to its tip, back up, and round the hollow before the next
    licks.forEach(([a, long, bend]) => { const L = long * (1 - n * 0.17); x.lineTo(a - hw, top); x.bezierCurveTo(a - hw, top + L * 0.3, a - hw * 0.9 - bend * 1.5, top + L * 0.52, a - hw * 0.12 - bend * 0.4, top + L * 0.74); x.quadraticCurveTo(a + bend * 0.5, top + L * 0.86, a + bend * 1.15, top + L); x.quadraticCurveTo(a + bend * 0.9 + hw * 0.4, top + L * 0.8, a + hw * 0.62 + bend * 0.1, top + L * 0.66); x.bezierCurveTo(a + hw * 0.95 - bend, top + L * 0.46, a + hw, top + L * 0.3, a + hw, top); x.bezierCurveTo(a + hw, top - (64 - hw) * 1.7, a + 128 - hw, top - (64 - hw) * 1.7, a + 128 - hw, top); });
    x.lineTo(700, -40); x.closePath(); x.fillStyle = c; x.fill(); if (edge) { x.strokeStyle = edge; x.lineWidth = 8; x.stroke(); } };
  layer(0, fade(x, 0, 1700, '#b3001b', '#e0201b', '#ff4a12'), '#7fd0ff'); layer(1, fade(x, 0, 1400, '#ff5a0a', '#ff8a12', '#ffae1f')); layer(2, fade(x, 0, 1150, '#ffd23a', '#ffe98a', '#fff6cf'));
  word(x, 'HOT', 256, 200, 170, '#0d0d10', 0, 330); word(x, 'LAP', 256, 1850, 150, '#ff6a12', 0, 320);
}
function pizza(x, r) {
  x.fillStyle = '#b8742c'; x.fillRect(0, 0, 512, 2048); outline(x, 0); x.save(); x.clip();
  for (let i = 0; i < 900; i++) { const a = r() * 512, b = r() * 2048; disc(x, `rgba(${r() < 0.6 ? '94,46,12' : '240,190,110'},${r() * 0.3})`, a, b, 3 + r() * 16, 3 + r() * 9, r() * 3); }
  outline(x, 12); x.strokeStyle = 'rgba(255,214,140,.5)'; x.lineWidth = 12; x.stroke(); outline(x, 44); x.fillStyle = '#a81f12'; x.fill();
  x.save(); outline(x, 52); x.clip(); x.fillStyle = '#f2b63c'; for (let i = 0; i < 130; i++) disc(x, '#f2b63c', 60 + r() * 392, 40 + r() * 1968, 50 + r() * 50, 40 + r() * 40, r() * 3); for (let i = 0; i < 260; i++) disc(x, `rgba(${r() < 0.5 ? '255,232,150' : '214,120,28'},${0.15 + r() * 0.3})`, r() * 512, r() * 2048, 8 + r() * 34, 6 + r() * 20, r() * 3); // cheese
  x.restore(); const put = []; const free = (a, b, q) => put.every(([c, d, e]) => Math.hypot(a - c, b - d) > q + e + 6);
  const each = (want, q0, q1, edge, f) => { for (let i = 0, k = 0; i < 4000 && k < want; i++) { const q = q0 + r() * (q1 - q0), a = edge + q + r() * (512 - 2 * edge - 2 * q), b = 90 + r() * 1868, d = b < 256 ? 256 - b : b > 1792 ? b - 1792 : 0; if (Math.hypot(a - 256, d) + q > 256 - edge || !free(a, b, q)) continue; put.push([a, b, q]); f(a, b, q); k++; } };
  each(27, 50, 62, 52, (a, b, q) => { disc(x, 'rgba(90,30,0,.4)', a + 4, b + 8, q + 3); disc(x, '#8f1c10', a, b, q); disc(x, '#c5371f', a - 1, b - 2, q * 0.9); glow(x, a - q * 0.25, b - q * 0.3, q * 0.8, 'rgba(255,150,90,.45)', 'rgba(255,150,90,0)'); for (let i = 0; i < 12; i++) { const t = r() * TAU, e = r() * q * 0.72; disc(x, r() < 0.5 ? 'rgba(110,16,8,.6)' : 'rgba(255,176,120,.55)', a + Math.cos(t) * e, b + Math.sin(t) * e, 2 + r() * 5); } });
  each(24, 16, 21, 56, (a, b, q) => { disc(x, 'rgba(60,30,0,.4)', a + 2, b + 5, q); x.lineWidth = q * 0.62; x.strokeStyle = '#26222b'; x.beginPath(); x.arc(a, b, q * 0.68, 0, TAU); x.stroke(); line(x, 'rgba(255,255,255,.35)', 3, () => x.arc(a, b, q * 0.8, 3.6, 4.8)); });
  each(18, 24, 32, 56, (a, b, q) => { const t = r() * TAU; x.save(); x.translate(a, b); x.rotate(t); fill(x, '#2c7a2f', () => { x.moveTo(-q * 1.1, 0); x.quadraticCurveTo(0, -q * 0.95, q * 1.1, 0); x.quadraticCurveTo(0, q * 0.95, -q * 1.1, 0); }); fill(x, 'rgba(140,210,90,.5)', () => { x.moveTo(-q, 0); x.quadraticCurveTo(0, -q * 0.8, q, 0); }); line(x, '#1d5522', 3, () => { x.moveTo(-q, 0); x.lineTo(q, 0); }); x.restore(); });
  x.restore();
}
function koi(x, r) {
  x.fillStyle = fade(x, 0, 2048, '#0a3a4d', '#0e6272', '#0b4a63', '#082c46'); x.fillRect(0, 0, 512, 2048);
  for (const [y0, y1] of [[-20, 330], [1740, 2070]]) for (let j = 0, y = y0; y < y1; y += 42, j++) for (let a = -64 + (j % 2) * 64; a < 600; a += 128) for (const [q, c] of [[64, '#f1e6cf'], [56, '#0f5c74'], [44, '#f1e6cf'], [36, '#0f5c74'], [24, '#f1e6cf'], [16, '#0f5c74']]) disc(x, c, a, y + 64, q); // the wave pattern
  x.fillStyle = fade(x, 230, 610, 'rgba(12,80,98,0)', '#0c5062', '#0c5062', 'rgba(12,86,102,0)'); x.fillRect(0, 230, 512, 380); x.fillStyle = fade(x, 1640, 1780, '#0a3f5a', 'rgba(10,63,90,0)'); x.fillRect(0, 1640, 512, 140);
  for (const [a, b, n] of [[380, 700, 5], [120, 1330, 6], [260, 1020, 4]]) for (let i = 1; i <= n; i++) line(x, `rgba(200,240,240,${0.34 - i * 0.045})`, 4, () => x.ellipse(a, b, i * 34, i * 30, 0, 0, TAU));
  const fish = (cx, cy, turn, main, patch, seed) => { const q = dice(seed), at = (t) => [Math.sin(t * 3.4 - 0.6) * 74, (t - 0.42) * 640], wide = (t) => 74 * Math.sin(Math.min(1, t * 1.25 + 0.1) * Math.PI * 0.94) ** 0.75 * (1 - t * 0.35); x.save(); x.translate(cx, cy); x.rotate(turn);
    const side = (t, s) => { const [a, b] = at(t), [c, d] = at(t + 0.01), l = Math.hypot(c - a, d - b), w = wide(t) * s; return [a + ((d - b) / l) * w, b - ((c - a) / l) * w]; }, body = () => { x.beginPath(); for (let t = 0; t <= 1; t += 0.02) x.lineTo(...side(t, 1)); for (let t = 1; t >= 0; t -= 0.02) x.lineTo(...side(t, -1)); x.closePath(); };
    x.save(); x.translate(18, 26); body(); x.fillStyle = 'rgba(0,20,34,.34)'; x.fill(); x.restore();
    const [ta, tb] = at(0.98); x.save(); x.translate(ta, tb); x.rotate(0.35); for (const s of [1, -1]) { fill(x, 'rgba(255,236,214,.88)', () => { x.moveTo(0, -26); x.bezierCurveTo(s * 34, 30, s * 96, 70, s * 74, 150); x.bezierCurveTo(s * 44, 120, s * 14, 80, 0, 30); }); for (let i = 1; i < 6; i++) line(x, 'rgba(220,120,70,.5)', 2.5, () => { x.moveTo(0, 0); x.quadraticCurveTo(s * i * 12, 50, s * (12 + i * 11), 62 + i * 13); }); } x.restore();
    for (const [t, s, len] of [[0.27, 1, 100], [0.27, -1, 100], [0.6, 1, 62], [0.6, -1, 62]]) { const [a, b] = side(t, s * 0.8); x.save(); x.translate(a, b); x.scale(s, 1); fill(x, 'rgba(255,240,222,.86)', () => { x.moveTo(-8, -26); x.bezierCurveTo(len * 0.5, -30, len, 10, len * 0.95, len * 0.75); x.bezierCurveTo(len * 0.5, len * 0.7, 6, len * 0.45, -8, 26); }); for (let i = 0; i < 5; i++) line(x, 'rgba(220,130,80,.5)', 2.2, () => { x.moveTo(0, 0); x.quadraticCurveTo(len * 0.4, i * 7, len * (0.95 - i * 0.12), len * (0.2 + i * 0.13)); }); x.restore(); }
    body(); x.fillStyle = main; x.fill(); x.save(); body(); x.clip(); for (let i = 0; i < 6; i++) { const t = 0.06 + i * 0.17 + q() * 0.05, [a, b] = at(t); disc(x, patch, a + (q() - 0.5) * 60, b, 40 + q() * 34, 44 + q() * 30, q() * 3); } if (q() < 0.8) for (let i = 0; i < 5; i++) { const [a, b] = at(0.15 + q() * 0.7); disc(x, '#1d1a24', a + (q() - 0.5) * 70, b, 10 + q() * 16, 8 + q() * 20, q() * 3); }
    for (let t = 0.2; t < 0.96; t += 0.034) for (let s = -0.9; s <= 0.9; s += 0.225) { const [a, b] = side(t, s + (Math.round(t / 0.034) % 2) * 0.11); line(x, 'rgba(120,40,10,.22)', 2.4, () => x.arc(a, b, 11, 0.2, Math.PI - 0.2)); } const g = x.createLinearGradient(-80, 0, 80, 0); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(0.35, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,0,0,.26)'); x.fillStyle = g; x.fillRect(-200, -400, 400, 900); x.restore();
    for (const s of [1, -1]) { const [a, b] = side(0.075, s * 0.7); disc(x, '#fff', a, b, 11); disc(x, '#14121a', a, b, 7); const [c, d] = side(0.01, s * 0.5); line(x, main, 5, () => { x.moveTo(c, d); x.quadraticCurveTo(c + s * 14, d - 20, c + s * 26, d - 14); }); } x.restore(); };
  fish(196, 850, 0.32, '#fff4e6', '#ee4b1c', 5); fish(330, 1260, Math.PI + 0.3, '#f7941d', '#fff1dd', 11);
  for (const [a, b, q] of [[430, 610, 60], [70, 1120, 46], [90, 1500, 64], [452, 1490, 42]]) { fill(x, 'rgba(0,20,30,.35)', () => { x.moveTo(a + 8, b + 12); x.arc(a + 8, b + 12, q, 0.5, TAU - 0.1); }); fill(x, '#3f9a55', () => { x.moveTo(a, b); x.arc(a, b, q, 0.5, TAU - 0.1); }); for (let i = 0; i < 9; i++) line(x, 'rgba(190,240,170,.4)', 2.4, () => { x.moveTo(a, b); x.lineTo(a + Math.cos(0.7 + i * 0.62) * q * 0.92, b + Math.sin(0.7 + i * 0.62) * q * 0.92); }); }
  for (let i = 0; i < 6; i++) fill(x, '#ff9ec0', () => { const t = (i / 6) * TAU; x.ellipse(430 + Math.cos(t) * 20, 606 + Math.sin(t) * 20, 22, 11, t, 0, TAU); }); disc(x, '#ffd95e', 430, 606, 10);
}
function cosmos(x, r) {
  x.fillStyle = '#080618'; x.fillRect(0, 0, 512, 2048); x.globalCompositeOperation = 'screen';
  for (let i = 0; i < 70; i++) { const t = r(), b = t * 2048, a = 256 + Math.sin(t * 7) * 150 + (r() - 0.5) * 190; glow(x, a, b, 90 + r() * 190, ['rgba(120,40,190,.26)', 'rgba(220,40,130,.22)', 'rgba(20,130,200,.24)', 'rgba(255,120,50,.12)'][Math.floor(r() * 4)]); } x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 900; i++) disc(x, `rgba(${r() < 0.2 ? '255,214,170' : r() < 0.3 ? '170,210,255' : '255,255,255'},${0.25 + r() * 0.75})`, r() * 512, r() * 2048, 0.5 + r() ** 5 * 3.4);
  for (let i = 0; i < 9; i++) { const a = 30 + r() * 452, b = 60 + r() * 1928, q = 12 + r() * 20; glow(x, a, b, q, 'rgba(255,255,255,.8)', 'rgba(255,255,255,0)'); for (const t of [0, Math.PI / 2]) line(x, 'rgba(255,255,255,.75)', 2, () => { x.moveTo(a - Math.cos(t) * q * 1.4, b - Math.sin(t) * q * 1.4); x.lineTo(a + Math.cos(t) * q * 1.4, b + Math.sin(t) * q * 1.4); }); }
  const ball = (a, b, q, cs, turn = 0.4) => { x.save(); x.beginPath(); x.arc(a, b, q, 0, TAU); x.clip(); x.translate(a, b); x.rotate(turn); let y = -q; while (y < q) { const h = q * (0.08 + r() * 0.24); x.fillStyle = cs[Math.floor(r() * cs.length)]; x.beginPath(); x.moveTo(-q, y); for (let k = -q; k <= q; k += q / 9) x.lineTo(k, y + Math.sin(k * 0.05 + y) * q * 0.035); x.lineTo(q, y + h + 30); x.lineTo(-q, y + h + 30); x.fill(); y += h; } x.rotate(-turn); const g = x.createRadialGradient(-q * 0.42, -q * 0.46, q * 0.1, -q * 0.1, -q * 0.1, q * 1.25); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(0.4, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,0,20,.95)'); x.fillStyle = g; x.fillRect(-q, -q, 2 * q, 2 * q); x.restore(); };
  const ring = (from, to) => { x.save(); x.translate(262, 960); x.rotate(-0.42); x.scale(1, 0.27); for (const [q, w, c] of [[238, 22, 'rgba(255,226,170,.92)'], [264, 14, 'rgba(236,150,110,.85)'], [212, 14, 'rgba(200,120,170,.7)'], [282, 6, 'rgba(255,240,210,.7)']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(0, 0, q, from, to); x.stroke(); } x.restore(); };
  glow(x, 262, 960, 330, 'rgba(255,150,90,.32)', 'rgba(255,150,90,0)'); ring(Math.PI, TAU); ball(262, 960, 158, ['#f6b26b', '#e8875a', '#c9584f', '#f8d49a', '#a8456a'], -0.42); ring(0, Math.PI);
  ball(128, 1330, 62, ['#5ec8d8', '#2f8fb8', '#8be0d8', '#2a6aa0']); ball(398, 670, 40, ['#d9cfe8', '#a99bc6', '#8d7fb0']); ball(256, 196, 118, ['#3a7bd5', '#2a5db0', '#56b56a', '#e8f4ff', '#3a7bd5'], 0.2); ball(290, 1850, 128, ['#c4432f', '#a83325', '#e07a4a', '#8a2a24'], 0.5);
  const g = x.createLinearGradient(420, 1240, 250, 1450); g.addColorStop(0, 'rgba(160,220,255,0)'); g.addColorStop(1, 'rgba(230,248,255,.95)'); x.fillStyle = g; x.beginPath(); x.moveTo(452, 1190); x.lineTo(276, 1424); x.arc(286, 1434, 12, 2.4, 0.2, true); x.closePath(); x.fill(); glow(x, 284, 1432, 40, 'rgba(255,255,255,.95)', 'rgba(150,220,255,0)');
}
function sunset(x, r) {
  x.fillStyle = '#f4e3c1'; x.fillRect(0, 0, 512, 2048); const C = ['#5a2a27', '#b23a2e', '#e2632f', '#f0983a', '#f6c65b'];
  C.forEach((c, i) => { const q = 236 - i * 44; fill(x, c, () => { x.moveTo(256 - q, 2100); x.lineTo(256 - q, 1010); x.arc(256, 1010, q, Math.PI, 0); x.lineTo(256 + q, 2100); }); }); // stripes up from the tail, over in an arch
  x.fillStyle = '#f4e3c1'; x.fillRect(256 - 16, 1010, 32, 1100); disc(x, '#f4e3c1', 256, 1010, 16);
  x.save(); x.beginPath(); x.arc(256, 560, 196, 0, TAU); x.clip(); x.fillStyle = fade(x, 364, 756, '#f9d56a', '#f0823a', '#c93a3a'); x.fillRect(0, 300, 512, 500); for (let i = 0; i < 7; i++) { x.fillStyle = '#f4e3c1'; x.fillRect(0, 590 + i * 25, 512, 3 + i * 2.6); } x.restore();
  const palm = (a, b, h, lean, k) => { line(x, '#3b1c1e', 15 * k, () => { x.moveTo(a, b); x.quadraticCurveTo(a + lean * 0.2, b - h * 0.6, a + lean, b - h); }); for (let i = 0; i < 9; i++) { const t = -Math.PI * (0.02 + (i / 8) * 0.96), l = (104 + r() * 26) * k, p = a + lean, q = b - h, ex = p + Math.cos(t) * l, ey = q + Math.sin(t) * l * 0.55 + 46 * k; fill(x, '#3b1c1e', () => { x.moveTo(p, q); x.quadraticCurveTo(p + Math.cos(t) * l * 0.6, q + Math.sin(t) * l * 1.05 - 6, ex, ey); x.quadraticCurveTo(p + Math.cos(t) * l * 0.5, q + Math.sin(t) * l * 0.66 + 10 * k, p, q + 9 * k); }); } };
  palm(108, 800, 330, 34, 1); palm(424, 800, 250, -30, 0.8); fill(x, '#3b1c1e', () => { x.moveTo(-10, 806); x.quadraticCurveTo(256, 748, 522, 806); x.lineTo(522, 816); x.quadraticCurveTo(256, 772, -10, 816); });
  for (const [a, b] of [[210, 250], [262, 226], [318, 262]]) line(x, '#3b1c1e', 6, () => { x.moveTo(a - 24, b - 8); x.quadraticCurveTo(a - 10, b - 20, a, b); x.quadraticCurveTo(a + 10, b - 20, a + 24, b - 8); }); word(x, 'LAKESHORE', 256, 140, 74, '#b23a2e', 0, 330);
  for (let i = 0; i < 2600; i++) disc(x, `rgba(${r() < 0.5 ? '255,248,226' : '70,30,20'},${r() * 0.13})`, r() * 512, r() * 2048, 0.6 + r() * 1.7); // print grain
}
function warp(x) {
  x.fillStyle = '#f5f2ea'; x.fillRect(0, 0, 512, 2048); const balls = [[256, 1024, 300], [120, 330, 190], [400, 1720, 200]], n = 9, s = 512 / n;
  const at = (a, b) => { let p = a, q = b; for (const [cx, cy, R] of balls) { const dx = a - cx, dy = b - cy, d = Math.hypot(dx, dy); if (d < R && d > 0.01) { const k = Math.sin((d / R) * (Math.PI / 2)) * R / d, m = (1 - d / R) ** 0.4; p = a + dx * (k - 1) * m; q = b + dy * (k - 1) * m; } } return [p + Math.sin(b * 0.006) * 14, q]; };
  for (let j = -1; j < 2048 / s + 1; j++) for (let i = -1; i <= n; i++) if ((i + j) & 1) fill(x, j * s > 900 && j * s < 1140 && (i + j) % 4 === 1 ? '#e8394a' : '#15141a', () => { const N = 6; for (let e = 0; e < 4; e++) for (let k = 0; k < N; k++) { const t = k / N, [u, v] = [[t, 0], [1, t], [1 - t, 1], [0, 1 - t]][e]; x.lineTo(...at((i + u) * s, (j + v) * s)); } });
  for (const [cx, cy, R] of balls) { const g = x.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.08, cx, cy, R); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(0.93, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); }
}
// ply: the coloured layer in the edge. wheel, ink: urethane and what's printed on it. grip: the stripe cut into the griptape, if any
export const DECKS = {
  classic: { name: 'North York', draw: classic, ply: '#2f6f73', wheel: '#e6dfcd', ink: ['#1f4e79', '#b8431f'] },
  raccoon: { name: 'Trash Panda', draw: raccoon, ply: '#7a2f86', wheel: '#f0e6c8', ink: ['#2f9e5b', '#3b1f6e'], grip: ['#3fbf70', '#ffd97a'] },
  flames: { name: 'Hot Lap', draw: flames, ply: '#c4201b', wheel: '#f2ead8', ink: ['#e0201b', '#e0201b'], grip: ['#ff5a0a', '#ffd23a'] },
  pizza: { name: 'Extra Cheese', draw: pizza, ply: '#c5371f', wheel: '#f4d58a', ink: ['#a81f12', '#2c7a2f'], grip: ['#f2b63c', '#c5371f'] },
  koi: { name: 'Koi Pond', draw: koi, ply: '#0e6272', wheel: '#f6efe2', ink: ['#0f5c74', '#ee4b1c'], grip: ['#ee4b1c', '#f1e6cf'] },
  cosmos: { name: 'Deep Space', draw: cosmos, ply: '#5a2a9e', wheel: '#cfd6f2', ink: ['#5a2a9e', '#c9584f'], grip: ['#8a5be0', '#f6b26b'] },
  sunset: { name: 'Lakeshore', draw: sunset, ply: '#e2632f', wheel: '#f6d9a0', ink: ['#b23a2e', '#5a2a27'], grip: ['#e2632f', '#f6c65b'] },
  warp: { name: 'Warp', draw: warp, ply: '#15141a', wheel: '#fafafa', ink: ['#15141a', '#e8394a'], grip: ['#f5f2ea', '#e8394a'] },
};
export const deckId = (id) => (Object.hasOwn(DECKS, id) ? id : 'classic');
// draw one, k times the size it's designed at; worn: scraped back to the wood by rails and ledges
export function drawDeck(x, id, k = 1, worn = 0) {
  const r = dice(7); x.save(); x.scale(k, k); x.lineJoin = x.lineCap = 'round'; DECKS[id].draw(x, r);
  for (let i = 0; i < 90 * worn; i++) { const b = r() < 0.7 ? 2048 * (0.38 + r() * 0.24) : 2048 * (r() < 0.5 ? 0.04 + r() * 0.07 : 0.89 + r() * 0.07), a = r() * 512; line(x, `rgba(214,184,140,${0.15 + r() * 0.5})`, 1 + r() * 6, () => { x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 220, b + (r() - 0.5) * 40); }); } x.restore();
}
