// A deck for every project. Each is drawn nose up in a space 512 wide and 2048 long, at any size. On a complete board the trucks
// sit over y 360-580 and 1470-1690. inks: the colours it's printed in, for a world that wants to match.
import { dice } from './kit.js';
const TAU = Math.PI * 2;
const fill = (x, c, f) => { x.fillStyle = c; x.beginPath(); f(x); x.fill(); };
const line = (x, c, w, f) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); f(x); x.stroke(); };
const disc = (x, c, a, b, r, q = r, t = 0) => fill(x, c, () => x.ellipse(a, b, r, q, t, 0, TAU));
const poly = (x, c, p) => fill(x, c, () => p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))));
const box = (x, c, a, b, w, h, r = 0) => fill(x, c, () => x.roundRect(a, b, w, h, r));
const at = (x, a, b, t, f, s = 1) => { x.save(); x.translate(a, b); x.rotate(t); x.scale(s, s); f(); x.restore(); };
const word = (x, t, a, b, px, c, { turn = 0, most = 440, font = '"Archivo Variable", "Arial Black", Arial', weight = 900, wide = 100 } = {}) => { x.save(); x.translate(a, b); x.rotate(turn); x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${weight} ${px}px ${font}`; try { x.fontStretch = wide > 110 ? 'expanded' : wide < 90 ? 'condensed' : 'normal'; } catch { /* not everywhere */ } x.fillText(t, 0, px * 0.04, most); x.restore(); };
const star = (x, a, b, r, k = 0.46) => { for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * k : r; x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.closePath(); };

const DRAW = {
  // the board he learned on: stained maple, the way it's printed in the game
  skate(x, r) {
    x.fillStyle = '#2f6f73'; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 260; i++) { const a = r() * 512; line(x, `rgba(${r() < 0.5 ? '255,255,255' : '0,20,24'},${r() * 0.08})`, 1 + r() * 3, () => { x.moveTo(a, 0); x.bezierCurveTo(a + 14, 614, a - 14, 1434, a + 5, 2048); }); }
    word(x, 'NORTH', 256, 760, 262, '#f1e6cc', { turn: Math.PI / 2, most: 520 }); word(x, 'YORK', 256, 1290, 262, '#eda33c', { turn: Math.PI / 2, most: 430 });
  },
  // the house, from straight above
  curling(x, r) {
    x.fillStyle = '#eaf4f7'; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 900; i++) disc(x, r() < 0.5 ? 'rgba(255,255,255,.9)' : 'rgba(150,190,205,.28)', r() * 512, r() * 2048, 1.5 + r() * 2.5);
    for (const [q, c] of [[300, '#1f5fa8'], [205, '#eaf4f7'], [112, '#d2232a'], [36, '#eaf4f7']]) disc(x, c, 256, 1000, q); line(x, '#16324f', 5, () => { x.moveTo(256, 0); x.lineTo(256, 2048); x.moveTo(0, 1000); x.lineTo(512, 1000); }); box(x, '#d2232a', 0, 292, 512, 34);
    line(x, 'rgba(22,50,79,.55)', 9, () => { x.moveTo(420, 2048); x.bezierCurveTo(440, 1700, 430, 1420, 338, 1236); });
    const stone = (a, b, t, c) => at(x, a, b, t, () => { disc(x, 'rgba(20,40,60,.25)', 10, 14, 86); disc(x, '#7d848b', 0, 0, 84); for (let i = 0; i < 90; i++) { const g = r() * TAU, q = Math.sqrt(r()) * 80; disc(x, r() < 0.5 ? '#5e656c' : '#a7adb3', Math.cos(g) * q, Math.sin(g) * q, 2 + r() * 3); } disc(x, c, 0, 0, 52); box(x, '#fff', -15, -44, 30, 96, 15); box(x, c, -9, -38, 18, 84, 9); });
    stone(322, 1170, 0.7, '#ffc52e'); stone(150, 868, -0.5, '#d2232a'); stone(396, 846, 2.1, '#ffc52e');
    word(x, 'HURRY', 256, 1772, 118, '#d2232a', { most: 380 }); word(x, 'HARD', 256, 1876, 104, '#1f5fa8', { most: 300 }); word(x, 'SKIP', 256, 190, 96, '#1f5fa8', { most: 250 });
  },
  // nine dice on a ball field
  baseball(x, r) {
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#1d6a3c' : '#237a46'; x.fillRect(0, i * 128, 512, 128); } fill(x, '#b9713c', () => x.ellipse(256, 1230, 330, 470, 0, 0, TAU)); at(x, 256, 1260, Math.PI / 4, () => { box(x, '#237a46', -205, -205, 410, 410, 10); }, 1);
    line(x, '#f7efdc', 9, () => { x.moveTo(256, 1572); x.lineTo(-260, 1056); x.moveTo(256, 1572); x.lineTo(772, 1056); }); disc(x, '#b9713c', 256, 1240, 58); for (const [a, b] of [[256, 950], [-20, 1262], [532, 1262]]) at(x, a, b, Math.PI / 4, () => box(x, '#f7efdc', -24, -24, 48, 48));
    const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }, die = (a, b, n, t, s, c = '#fdf8ea', d = '#1d2a24') => at(x, a, b, t, () => { box(x, 'rgba(0,30,10,.3)', -s + 8, -s + 12, s * 2, s * 2, s * 0.3); box(x, c, -s, -s, s * 2, s * 2, s * 0.3); for (const [p, q] of pips[n]) disc(x, d, p * s * 0.52, q * s * 0.52, s * 0.17); });
    die(256, 1240, 1, 0.2, 44); die(120, 1010, 4, -0.3, 44); die(394, 1000, 3, 0.5, 44); die(110, 700, 2, 0.3, 46); die(402, 690, 6, -0.2, 46); die(256, 640, 5, 0.1, 46); die(74, 1330, 5, 0.6, 44); die(438, 1330, 2, 0.15, 44); die(256, 1618, 6, 0.32, 84, '#d8232a', '#fff');
    word(x, 'PLAY', 256, 168, 128, '#f7efdc', { most: 300 }); word(x, 'BALL', 256, 296, 128, '#f7efdc', { most: 340 }); word(x, '9TH', 256, 1862, 120, '#f7efdc', { most: 240 });
  },
  // a penguin who knows exactly how many he'll take
  mgk(x, r) {
    const g = x.createLinearGradient(0, 0, 0, 2048); g.addColorStop(0, '#0f2f57'); g.addColorStop(0.6, '#1c5c8c'); g.addColorStop(1, '#8fd3e8'); x.fillStyle = g; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 90; i++) disc(x, 'rgba(255,255,255,.85)', r() * 512, r() * 1500, 3 + r() * 6);
    fill(x, '#e9f7fb', () => { x.moveTo(0, 1560); x.bezierCurveTo(120, 1500, 380, 1520, 512, 1580); x.lineTo(512, 2048); x.lineTo(0, 2048); }); disc(x, 'rgba(20,70,110,.25)', 256, 1570, 200, 34);
    for (const s of [-1, 1]) disc(x, '#ff9b2f', 256 + s * 74, 1556, 62, 26); fill(x, '#101b33', () => { x.moveTo(256, 640); x.bezierCurveTo(420, 640, 440, 860, 448, 1100); x.bezierCurveTo(460, 1420, 390, 1560, 256, 1560); x.bezierCurveTo(122, 1560, 52, 1420, 64, 1100); x.bezierCurveTo(72, 860, 92, 640, 256, 640); });
    fill(x, '#fdfdf8', () => { x.moveTo(256, 800); x.bezierCurveTo(300, 720, 392, 760, 380, 870); x.bezierCurveTo(372, 960, 396, 1060, 396, 1180); x.bezierCurveTo(396, 1420, 340, 1510, 256, 1510); x.bezierCurveTo(172, 1510, 116, 1420, 116, 1180); x.bezierCurveTo(116, 1060, 140, 960, 132, 870); x.bezierCurveTo(120, 760, 212, 720, 256, 800); });
    for (const s of [-1, 1]) { disc(x, '#101b33', 256 + s * 58, 846, 22); disc(x, '#fff', 256 + s * 58 + 7, 838, 7); disc(x, 'rgba(230,52,112,.55)', 256 + s * 96, 902, 26, 17); } poly(x, '#ff9b2f', [[214, 880], [298, 880], [256, 946]]);
    [[-0.66, '#e63470', '♥'], [-0.22, '#101b33', '♠'], [0.22, '#e63470', '♦'], [0.66, '#101b33', '♣']].forEach(([t, c, k]) => at(x, 256, 1560, t, () => { box(x, '#101b33', -84, -446, 168, 250, 24); box(x, '#fffdf4', -74, -436, 148, 230, 16); x.fillStyle = c; x.font = '118px "Apple Symbols", "Segoe UI Symbol", "DejaVu Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, 0, -350); }));
    for (const s of [-1, 1]) at(x, 256 + s * 196, 1190, s * -0.42, () => disc(x, '#101b33', 0, 60, 46, 170)); word(x, 'mgk', 256, 1830, 230, '#e63470', { font: '"Grenze Gotisch", serif', weight: 700, most: 360 }); word(x, '0', 256, 270, 330, '#ffffff', { font: '"Grenze Gotisch", serif', weight: 700 });
  },
  // the map: coast at the top, sand to the bottom, counters where it hurts
  desertwar(x, r) {
    x.fillStyle = '#eccf87'; x.fillRect(0, 0, 512, 2048); const hex = (a, b, q) => { for (let i = 0; i < 6; i++) { const t = (i * Math.PI) / 3; x[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * q, b + Math.sin(t) * q); } x.closePath(); }, Q = 62, cells = []; for (let i = -1; i < 7; i++) for (let j = -1; j < 21; j++) cells.push([i * Q * 1.5, (j + (i & 1) / 2) * Q * Math.sqrt(3), i, j]);
    const coast = (a) => 560 + Math.sin(a * 0.011) * 90 + a * 0.28; for (const [a, b] of cells) { const sea = b < coast(a), high = !sea && Math.sin(a * 0.013 + b * 0.0052) > 0.55; if (sea || high) fill(x, sea ? '#8fcdd2' : '#cf9f4f', () => hex(a, b, Q + 1)); } for (const [a, b] of cells) line(x, 'rgba(90,66,20,.32)', 3, () => hex(a, b, Q));
    line(x, '#c4161c', 15, () => { x.moveTo(-20, 700); x.lineTo(110, 790); x.lineTo(240, 800); x.lineTo(330, 940); x.lineTo(330, 1180); x.lineTo(160, 1330); x.lineTo(210, 1560); x.lineTo(420, 1640); x.lineTo(560, 1800); });
    const unit = (a, b, c, k) => { box(x, 'rgba(60,40,10,.35)', a - 50, b - 48, 116, 116, 8); box(x, c, a - 58, b - 58, 116, 116, 8); x.lineJoin = 'miter'; line(x, '#fff', 7, () => { x.rect(a - 36, b - 26, 72, 52); if (k) x.ellipse(a, b, 23, 13, 0, 0, TAU); else { x.moveTo(a - 36, b - 26); x.lineTo(a + 36, b + 26); x.moveTo(a + 36, b - 26); x.lineTo(a - 36, b + 26); } }); };
    unit(148, 900, '#c4161c', 1); unit(286, 1000, '#c4161c', 0); unit(118, 1090, '#c4161c', 0); unit(382, 1230, '#2160ad', 0); unit(262, 1312, '#2160ad', 1); unit(404, 1420, '#2160ad', 0);
    box(x, '#17211f', 0, 1716, 512, 340); word(x, '111', 256, 1812, 180, '#f2c14b', { most: 340 }); word(x, 'WEEKS', 256, 1926, 84, '#f2c14b', { most: 260 }); word(x, 'TOBRUK', 256, 330, 92, '#17606a', { most: 380 });
  },
  // the spit. He's looking at you
  path(x, r) {
    x.fillStyle = '#c9c3ae'; x.fillRect(0, 0, 512, 2048); for (let j = 0; j < 33; j++) for (let i = -1; i < 5; i++) box(x, ['#f2ead3', '#eee4c9', '#f6f0de'][Math.floor(r() * 3)], i * 128 + (j % 2) * 64 + 3, j * 64 + 3, 122, 58, 5); box(x, '#0f6b46', 0, 236, 512, 78); word(x, 'UNION', 256, 276, 62, '#f6f0de', { most: 300 });
    box(x, '#8b9297', 242, 330, 28, 1500, 8); disc(x, '#8b9297', 256, 372, 96, 26); disc(x, '#6b7277', 256, 1800, 170, 34); const wide = (y) => { const t = (y - 420) / 1340; return 60 + 172 * Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI * 0.72) ** 0.8; };
    for (let y = 410; y < 1770; y += 30) { const w = wide(y), n = 5, c = ['#8a4a1f', '#a65c26', '#7a3d18', '#bd7231', '#93501f'][Math.floor(r() * 5)]; fill(x, c, () => { x.moveTo(256 - w - r() * 14, y); for (let i = 0; i <= n; i++) x.quadraticCurveTo(256 - w + ((i - 0.5) * 2 * w) / n, y - 14 - r() * 14, 256 - w + (i * 2 * w) / n + (i === n ? r() * 14 : 0), y); x.lineTo(256 + w, y + 34); x.quadraticCurveTo(256, y + 62, 256 - w, y + 34); }); line(x, 'rgba(60,24,6,.5)', 5, () => { x.moveTo(256 - w, y + 30); x.quadraticCurveTo(256, y + 54, 256 + w, y + 30); }); for (let i = 0; i < 4; i++) disc(x, 'rgba(255,196,110,.5)', 256 + (r() - 0.5) * w * 1.7, y + 12 + r() * 16, 10 + r() * 20, 4 + r() * 5); }
    for (const [s, q] of [[-1, 74], [1, 62]]) { disc(x, '#3c1606', 256 + s * 88, 930, q + 14); disc(x, '#f4ffd0', 256 + s * 88, 930, q); disc(x, '#b8e03c', 256 + s * 84, 942, q * 0.52); disc(x, '#141b08', 256 + s * 84, 946, q * 0.24); } fill(x, '#2b0d05', () => { x.moveTo(98, 1130); x.quadraticCurveTo(256, 1080, 414, 1130); x.quadraticCurveTo(430, 1320, 256, 1352); x.quadraticCurveTo(82, 1320, 98, 1130); }); for (let i = 0; i < 6; i++) { poly(x, '#fff6dc', [[118 + i * 48, 1118], [158 + i * 48, 1112], [140 + i * 48, 1176]]); poly(x, '#fff6dc', [[136 + i * 42, 1322], [172 + i * 42, 1326], [154 + i * 42, 1266]]); }
    for (const [a, b, l, c] of [[120, 700, 260, '#fffdf3'], [196, 640, 180, '#fffdf3'], [330, 660, 330, '#fffdf3'], [404, 760, 200, '#d8261c'], [80, 1380, 180, '#d8261c'], [300, 1390, 240, '#fffdf3']]) { box(x, c, a - 15, b, 30, l, 15); disc(x, c, a, b + l, 21, 26); }
    word(x, '2067', 256, 1908, 130, '#0f6b46', { most: 300 });
  },
  // everywhere you can be in an hour
  ranger(x, r) {
    x.fillStyle = '#12161d'; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 26; i++) line(x, 'rgba(255,255,255,.07)', 3, () => { const v = i < 14; x.moveTo(v ? 0 : (i - 14) * 46, v ? i * 160 : 0); x.lineTo(v ? 512 : (i - 14) * 46 - 60, v ? i * 160 - 90 : 2048); });
    const cx = 240, cy = 1080, ph = [r() * 6, r() * 6, r() * 6, r() * 6], blob = (q, c) => fill(x, c, () => { for (let i = 0; i <= 160; i++) { const t = (i / 160) * TAU, stretch = 1 + 0.85 * Math.abs(Math.sin(t)) ** 6 + 0.16 * Math.sin(t * 3 + ph[0]) + 0.1 * Math.sin(t * 7 + ph[1]) + 0.07 * Math.sin(t * 13 + ph[2]) + 0.05 * Math.sin(t * 23 + ph[3]); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * q * stretch, cy + Math.sin(t) * q * stretch); } });
    for (const [q, c] of [[455, '#1b2fae'], [370, '#1f58dc'], [286, '#1690d8'], [206, '#16bdb4'], [134, '#3be08a'], [70, '#c9f76a']]) blob(q, c);
    x.lineCap = x.lineJoin = 'round'; for (const [c, p] of [['#ffffff', [[180, 60], [180, 620], [216, 760], [232, 1500], [330, 1660], [350, 2000]]], ['#ffffff', [[-20, 1310], [120, 1240], [232, 1200], [380, 1200], [540, 1090]]]]) { line(x, 'rgba(8,14,24,.65)', 26, () => p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b))); line(x, c, 13, () => p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b))); } for (const [a, b] of [[180, 220], [180, 420], [180, 620], [220, 860], [232, 1200], [232, 1370], [120, 1240], [380, 1200], [330, 1660], [342, 1850]]) { disc(x, '#12161d', a, b, 19); disc(x, '#fff', a, b, 12); }
    at(x, 228, 1034, 0, () => { fill(x, '#ff4b33', () => { x.moveTo(0, 0); x.bezierCurveTo(-20, -60, -78, -96, -78, -160); x.arc(0, -160, 78, Math.PI, 0); x.bezierCurveTo(78, -96, 20, -60, 0, 0); }); disc(x, '#fff', 0, -160, 31); });
  },
  // no gym for miles
  gym(x, r) {
    x.fillStyle = '#e8431d'; x.fillRect(0, 0, 512, 2048); disc(x, '#ffcf6b', 256, 700, 226); fill(x, '#c72f12', () => { x.moveTo(0, 1500); x.bezierCurveTo(150, 1420, 260, 1540, 512, 1430); x.lineTo(512, 2048); x.lineTo(0, 2048); }); fill(x, '#8e1d0c', () => { x.moveTo(0, 1690); x.bezierCurveTo(200, 1600, 340, 1740, 512, 1650); x.lineTo(512, 2048); x.lineTo(0, 2048); });
    const K = '#23120e'; x.lineCap = 'round'; x.lineJoin = 'round'; line(x, K, 118, () => { x.moveTo(256, 1720); x.lineTo(256, 830); }); for (const s of [-1, 1]) line(x, K, 74, () => { x.moveTo(256, 1200 + s * 60); x.lineTo(256 + s * 120, 1200 + s * 60); x.quadraticCurveTo(256 + s * 158, 1200 + s * 60, 256 + s * 158, 1130 + s * 60); x.lineTo(256 + s * 158, 690); });
    for (let i = -1; i < 2; i++) line(x, 'rgba(255,207,107,.32)', 5, () => { x.moveTo(256 + i * 28, 1700); x.lineTo(256 + i * 28, 860); }); box(x, '#f4efe6', -20, 636, 552, 22, 8); for (const s of [-1, 1]) for (const [d, h, c] of [[196, 330, K], [232, 260, '#f4efe6'], [262, 180, K]]) box(x, c, 256 + s * d - 16, 647 - h / 2, 32, h, 12);
    for (const [a, b, q] of [[70, 1840, 26], [410, 1790, 34], [250, 1900, 22]]) { disc(x, K, a, b, q, q * 0.7); } word(x, '31%', 256, 236, 150, '#fff3d6', { most: 330 }); word(x, '8 MIN', 256, 1890, 92, '#ffcf6b', { most: 260 });
  },
  // a deck is the shape of a plane, so: seat map
  wiz(x, r) {
    x.fillStyle = '#9fb3c8'; x.fillRect(0, 0, 512, 2048); x.save(); x.beginPath(); x.roundRect(26, 26, 460, 1996, 230); x.clip(); x.fillStyle = '#f7f8fa'; x.fillRect(0, 0, 512, 2048); poly(x, '#1d2b45', [[150, 150], [240, 118], [240, 196], [132, 226]]); poly(x, '#1d2b45', [[362, 150], [272, 118], [272, 196], [380, 226]]); x.fillStyle = '#dfe5ec'; x.fillRect(0, 268, 512, 12);
    const seat = (a, b, w, c) => { box(x, c, a, b, w, w * 0.92, w * 0.24); box(x, 'rgba(255,255,255,.28)', a + w * 0.14, b + w * 0.6, w * 0.72, w * 0.22, w * 0.1); }; for (let j = 0; j < 4; j++) for (const a of [62, 146, 296, 380]) seat(a, 312 + j * 86, 70, '#7b1f33'); x.fillStyle = '#dfe5ec'; x.fillRect(0, 664, 512, 10);
    for (let j = 0; j < 17; j++) { const b = 700 + j * 62 + (j > 6 ? 34 : 0) + (j > 12 ? 20 : 0); [44, 100, 156, 306, 362, 418].forEach((a, i) => { const hot = j === 9 && i === 5; seat(a, b, 50, hot ? '#ff3b30' : r() < 0.1 ? '#9db4d6' : '#25406e'); if (hot) line(x, '#ff3b30', 7, () => x.arc(a + 25, b + 23, 46, 0, TAU)); }); }
    x.restore(); for (const s of [0, 1]) poly(x, '#6d8199', s ? [[512, 1080], [486, 1110], [486, 1420], [512, 1470]] : [[0, 1080], [26, 1110], [26, 1420], [0, 1470]]); line(x, '#1d2b45', 10, () => x.roundRect(26, 26, 460, 1996, 230)); word(x, '18F', 256, 1880, 120, '#25406e', { most: 240 });
  },
  // out, round, and home
  orion(x, r) {
    const g = x.createLinearGradient(0, 0, 0, 2048); g.addColorStop(0, '#05060f'); g.addColorStop(1, '#131b46'); x.fillStyle = g; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 260; i++) disc(x, `rgba(255,255,255,${0.25 + r() * 0.75})`, r() * 512, r() * 2048, 0.8 + r() ** 4 * 4.5);
    x.lineCap = 'round'; line(x, '#fff', 11, () => { x.moveTo(330, 1720); x.bezierCurveTo(560, 1330, 420, 1060, 256, 900); x.bezierCurveTo(90, 740, 20, 480, 130, 330); x.bezierCurveTo(200, 236, 330, 240, 388, 330); }); x.setLineDash([4, 34]); line(x, '#ffb03a', 13, () => { x.moveTo(388, 330); x.bezierCurveTo(490, 490, 420, 740, 256, 900); x.bezierCurveTo(90, 1060, -40, 1330, 182, 1720); }); x.setLineDash([]);
    disc(x, '#d9dbe0', 258, 470, 116); x.save(); x.beginPath(); x.arc(258, 470, 116, 0, TAU); x.clip(); disc(x, '#a5a9b5', 320, 500, 130); disc(x, '#d9dbe0', 216, 440, 122); for (const [a, b, q] of [[210, 430, 24], [270, 500, 17], [236, 530, 12], [280, 410, 13], [190, 490, 10]]) { disc(x, '#b9bcc6', a, b, q); disc(x, '#c9ccd4', a + 3, b + 3, q * 0.7); } x.restore();
    disc(x, 'rgba(90,170,255,.28)', 256, 2010, 330); disc(x, '#2b7de0', 256, 2010, 300); x.save(); x.beginPath(); x.arc(256, 2010, 300, 0, TAU); x.clip(); for (const [a, b, q, h, t] of [[150, 1850, 110, 60, -0.5], [360, 1900, 90, 80, 0.4], [250, 2000, 130, 50, 0.1]]) disc(x, '#3fa564', a, b, q, h, t); x.lineCap = 'round'; for (const [a, b, l] of [[90, 1800, 180], [260, 1760, 130], [60, 1930, 220], [300, 1970, 180]]) line(x, 'rgba(255,255,255,.9)', 20, () => { x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b - 26, a + l, b + 6); }); x.restore();
    at(x, 414, 1200, -0.42, () => { poly(x, '#fff', [[0, -58], [40, 22], [-40, 22]]); box(x, '#ff7a1a', -40, 22, 80, 18); box(x, '#9aa3b5', -30, 40, 60, 48, 6); box(x, '#4a6fd0', -150, 52, 112, 22); box(x, '#4a6fd0', 38, 52, 112, 22); });
  },
  // one out of five
  hinge(x, r) {
    x.fillStyle = '#3a2350'; x.fillRect(0, 0, 512, 2048); [290, 610, 930, 1250, 1570].forEach((b, i) => { at(x, 256, b, [-0.08, 0.05, -0.03, 0.09, -0.06][i], () => { x.lineJoin = 'round'; if (i === 0) { fill(x, '#ffcb45', () => star(x, 0, 0, 160)); line(x, '#ffcb45', 26, () => star(x, 0, 0, 160)); } else line(x, '#e9d8f7', 17, () => star(x, 0, 0, 158)); }); });
    at(x, 256, 1830, 0, () => { const h = (s) => fill(x, '#ff7d9c', () => { x.moveTo(s * 6, 62); x.bezierCurveTo(s * 96, -10, s * 74, -70, s * 40, -64); x.bezierCurveTo(s * 16, -62, s * 6, -40, s * 6, -28); x.lineTo(s * 20, -6); x.lineTo(s * 2, 16); }); h(-1); h(1); }, 1.5);
  },
  // sixteen colours and no mercy
  terry(x, r) {
    const C = { b: '#0000aa', B: '#5555ff', r: '#aa0000', R: '#ff5555', y: '#ffff55', w: '#ffffff', o: '#aa5500', k: '#000000' }, P = 32, put = (i, j, c) => { x.fillStyle = C[c]; x.fillRect(i * P, j * P, P, P); }; for (let j = 0; j < 64; j++) for (let i = 0; i < 16; i++) put(i, j, 'b'); for (let i = 0; i < 16; i++) { const t = 34 - Math.round(9 * Math.abs(Math.sin(i * 1.07 + 0.5)) + r() * 5); for (let j = t; j < 64; j++) { const d = j - t; put(i, j, d < 3 ? (r() < 0.75 ? 'r' : 'b') : d < 9 ? (r() < 0.82 ? 'R' : 'r') : d < 18 ? (r() < 0.8 ? 'y' : 'R') : r() < 0.85 ? 'w' : 'y'); } for (let k = 0; k < 2; k++) if (r() < 0.6) put(i, t - 2 - Math.floor(r() * 7), r() < 0.5 ? 'R' : 'y'); }
    const F = { R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'], O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'], x: ['.....'] }; const p = 13, L = (ch, a, b, c, q = p) => F[ch].forEach((row, j) => [...row].forEach((v, i) => { if (v === '#') { x.fillStyle = c; x.fillRect(a + i * q, b + j * q, q + 0.5, q + 0.5); } }));
    'ROAST'.split('').forEach((ch, i) => { const q = 24, a = 256 - 2.5 * q, b = 236 + i * 210; L(ch, a + 8, b + 8, '#000', q); L(ch, a, b, i % 2 ? '#ffff55' : '#ffffff', q); });
    x.fillStyle = '#0000aa'; x.fillRect(96, 1700, 320, 200); x.fillStyle = '#ffffff'; x.fillRect(96, 1700, 320, 40); L('T', 120, 1764, '#ffff55', 14); x.fillStyle = '#ffffff'; x.fillRect(210, 1850, 70, 14);
  },
  // the integral, and what lives in it
  goblins(x, r) {
    x.fillStyle = '#cdd6ff'; x.fillRect(0, 0, 512, 2048); for (let j = 0; j < 33; j++) line(x, 'rgba(90,100,200,.2)', 3, () => { x.moveTo(0, j * 64); x.lineTo(512, j * 64); }); line(x, 'rgba(230,60,110,.35)', 5, () => { x.moveTo(74, 0); x.lineTo(74, 2048); });
    x.lineCap = 'round'; const S = () => { x.moveTo(424, 330); x.bezierCurveTo(424, 150, 286, 150, 272, 380); x.bezierCurveTo(262, 640, 268, 1400, 240, 1660); x.bezierCurveTo(222, 1890, 90, 1890, 90, 1716); }; line(x, '#33248c', 104, S); line(x, '#5a45d6', 58, S); disc(x, '#33248c', 420, 334, 66); disc(x, '#33248c', 94, 1712, 66);
    const G = '#79c24d', D = '#3f7f2c'; for (const s of [-1, 1]) { poly(x, D, [[256 + s * 110, 960], [256 + s * 262, 850], [256 + s * 236, 1010], [256 + s * 120, 1070]]); poly(x, '#f2a8a0', [[256 + s * 130, 978], [256 + s * 228, 896], [256 + s * 212, 992], [256 + s * 130, 1040]]); } disc(x, D, 256, 1018, 160, 142); disc(x, G, 256, 1006, 156, 136); for (const s of [-1, 1]) { disc(x, '#fff7a8', 256 + s * 60, 980, 42, 46); disc(x, '#1c1630', 256 + s * 54, 988, 17, 24); line(x, D, 13, () => { x.moveTo(256 + s * 22, 936); x.lineTo(256 + s * 104, 912); }); } fill(x, D, () => { x.moveTo(256, 990); x.bezierCurveTo(300, 1040, 290, 1076, 256, 1072); x.bezierCurveTo(222, 1076, 212, 1040, 256, 990); }); line(x, '#1c1630', 9, () => { x.moveTo(180, 1086); x.quadraticCurveTo(256, 1134, 332, 1080); }); for (const a of [208, 296]) poly(x, '#fff', [[a - 12, 1104], [a + 14, 1106], [a + 2, 1070]]);
    for (const [a, b] of [[176, 1190], [330, 1220]]) for (let i = 0; i < 4; i++) disc(x, G, a + i * 24 - 36, b + Math.abs(i - 1.5) * 6, 16, 28); word(x, '∞', 150, 470, 190, '#e63c6e', { most: 200, font: '"DejaVu Sans", "Segoe UI Symbol", Arial', weight: 700 }); word(x, '0', 366, 1590, 170, '#e63c6e'); word(x, 'dx', 364, 1310, 120, '#33248c');
  },
  // his own: bare maple and stickers
  maple(x, r) {
    const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, '#c9975a'); g.addColorStop(0.5, '#dfb47c'); g.addColorStop(1, '#c69254'); x.fillStyle = g; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 300; i++) { const a = r() * 512, k = (r() - 0.5) * 60; line(x, `rgba(${r() < 0.6 ? '120,72,30' : '255,226,180'},${0.05 + r() * 0.13})`, 1 + r() * 4, () => { x.moveTo(a, 0); x.bezierCurveTo(a + k, 700, a - k, 1300, a + k * 0.4, 2048); }); }
    const cut = (a, b, t, f) => at(x, a, b, t, f); cut(250, 800, -0.09, () => { box(x, 'rgba(70,40,10,.3)', -192, -118, 396, 260, 26); box(x, '#fff', -200, -130, 400, 262, 26); box(x, '#d8232a', -188, -118, 376, 238, 18); box(x, '#fff', -188, -30, 376, 112); word(x, 'HELLO', 0, -84, 62, '#fff', { most: 260 }); word(x, 'my name is', 0, -46, 26, '#fff', { weight: 700 }); word(x, 'Leon', 4, 28, 100, '#1b1b22', { font: '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive', weight: 700 }); });
    cut(148, 1110, 0.2, () => { disc(x, '#fff', 0, 0, 104); disc(x, '#1f5fa8', 0, 0, 94); line(x, '#fff', 14, () => x.arc(0, 8, 48, Math.PI, 0)); box(x, '#fff', -62, 4, 26, 48, 10); box(x, '#fff', 36, 4, 26, 48, 10); }); cut(370, 1180, -0.24, () => { box(x, '#fff', -96, -70, 192, 140, 16); box(x, '#ffc52e', -86, -60, 172, 120, 10); line(x, '#1b1b22', 10, () => { x.moveTo(-82, -56); x.lineTo(0, 14); x.lineTo(82, -56); }); });
    cut(250, 1370, 0.05, () => { box(x, '#fff', -168, -40, 336, 84, 14); box(x, '#101a30', -160, -32, 320, 68, 8); word(x, 'NORTH YORK', 0, 2, 46, '#fff', { most: 296 }); }); cut(262, 270, 0.12, () => { disc(x, '#fff', 0, 0, 108); disc(x, '#d8232a', 0, 0, 98); word(x, 'NYS', 0, 0, 84, '#fff', { most: 160 }); });
  },
};
export const DECKS = {
  skate: { ply: '#eda33c', inks: ['#2f6f73', '#f1e6cc', '#eda33c', '#173c40', '#7fb3a9'] }, curling: { ply: '#d2232a', inks: ['#cfe6ee', '#ffffff', '#d2232a', '#16324f', '#1f5fa8'] }, baseball: { ply: '#d8232a', inks: ['#237a46', '#f7efdc', '#d8232a', '#10351f', '#b9713c'] }, mgk: { ply: '#e63470', inks: ['#8fd3e8', '#ffffff', '#e63470', '#101b33', '#1c5c8c'] }, desertwar: { ply: '#c4161c', inks: ['#f2c14b', '#fff1c9', '#c4161c', '#17211f', '#c08a3e'] }, path: { ply: '#0f6b46', inks: ['#f2ead3', '#b8e03c', '#d8261c', '#2b0d05', '#a65c26'] },
  ranger: { ply: '#3be08a', inks: ['#1f58dc', '#e3fff2', '#ff4b33', '#0d1220', '#16bdb4'] }, gym: { ply: '#ffcf6b', inks: ['#e8431d', '#ffcf6b', '#fff3d6', '#23120e', '#a52410'] }, wiz: { ply: '#ff3b30', inks: ['#9fb3c8', '#f7f8fa', '#ff3b30', '#1d2b45', '#25406e'] }, orion: { ply: '#ffb03a', inks: ['#131b46', '#d9dbe0', '#ffb03a', '#05060f', '#2b7de0'] }, hinge: { ply: '#ffcb45', inks: ['#3a2350', '#e9d8f7', '#ffcb45', '#1c0f29', '#ff7d9c'] }, terry: { ply: '#ff5555', inks: ['#0000aa', '#ffff55', '#ff5555', '#000033', '#aa0000'] }, goblins: { ply: '#79c24d', inks: ['#cdd6ff', '#79c24d', '#e63c6e', '#241a5e', '#5a45d6'] }, maple: { ply: '#d8232a', inks: ['#dfb47c', '#ffffff', '#d8232a', '#2b1a0c', '#1f5fa8'] },
};
export const deckOf = (id) => (DECKS[id] ? id : 'maple');
// k: how many times the size it's designed at. shape: cut to the outline of a deck, with its eight bolts, to hang on a wall
export function drawDeck(x, id, k = 1, shape = false) {
  x.save(); x.scale(k, k); if (shape) { x.beginPath(); x.roundRect(0, 0, 512, 2048, 256); x.clip(); } x.save(); DRAW[id](x, dice(7)); x.restore(); if (shape) for (const b of [420, 520, 1530, 1630]) for (const a of [214, 298]) { disc(x, 'rgba(0,0,0,.55)', a, b, 11); disc(x, 'rgba(255,255,255,.35)', a - 2, b - 3, 4); } x.restore();
}
