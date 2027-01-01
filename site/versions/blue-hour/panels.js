// The two tenants whose panels are pictures. Each is drawn upright, 512 wide and 2048 long, and laid on its side for the sign.
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // the same as the street's (bits.js), but the page can't share a file with that
const TAU = Math.PI * 2;
const fill = (x, c, f) => { x.fillStyle = c; x.beginPath(); f(x); x.fill(); };
const line = (x, c, w, f) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); f(x); x.stroke(); };
const disc = (x, c, a, b, r) => fill(x, c, () => x.arc(a, b, r, 0, TAU));
const poly = (x, c, p) => fill(x, c, () => p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))));
const box = (x, c, a, b, w, h, r = 0) => fill(x, c, () => x.roundRect(a, b, w, h, r));

const DRAW = {
  // everywhere you can be in an hour, and the lines that get you there
  ranger(x, r) {
    x.fillStyle = '#12161d'; x.fillRect(0, 0, 512, 2048); for (let i = 0; i < 26; i++) line(x, 'rgba(255,255,255,.07)', 3, () => { const v = i < 14; x.moveTo(v ? 0 : (i - 14) * 46, v ? i * 160 : 0); x.lineTo(v ? 512 : (i - 14) * 46 - 60, v ? i * 160 - 90 : 2048); });
    const cx = 240, cy = 1080, ph = [r() * 6, r() * 6, r() * 6, r() * 6], blob = (q, c) => fill(x, c, () => { for (let i = 0; i <= 160; i++) { const t = (i / 160) * TAU, stretch = 1 + 0.85 * Math.abs(Math.sin(t)) ** 6 + 0.16 * Math.sin(t * 3 + ph[0]) + 0.1 * Math.sin(t * 7 + ph[1]) + 0.07 * Math.sin(t * 13 + ph[2]) + 0.05 * Math.sin(t * 23 + ph[3]); x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * q * stretch, cy + Math.sin(t) * q * stretch); } });
    for (const [q, c] of [[455, '#1b2fae'], [370, '#1f58dc'], [286, '#1690d8'], [206, '#16bdb4'], [134, '#3be08a'], [70, '#c9f76a']]) blob(q, c);
    x.lineCap = x.lineJoin = 'round'; for (const [c, p] of [['#ffffff', [[180, 60], [180, 620], [216, 760], [232, 1500], [330, 1660], [350, 2000]]], ['#ffffff', [[-20, 1310], [120, 1240], [232, 1200], [380, 1200], [540, 1090]]]]) { line(x, 'rgba(8,14,24,.65)', 26, () => p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b))); line(x, c, 13, () => p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b))); } for (const [a, b] of [[180, 220], [180, 420], [180, 620], [220, 860], [232, 1200], [232, 1370], [120, 1240], [380, 1200], [330, 1660], [342, 1850]]) { disc(x, '#12161d', a, b, 19); disc(x, '#fff', a, b, 12); }
  },
  // a seat map: two rows of business, then economy, with one seat ringed
  wiz(x, r) {
    x.fillStyle = '#9fb3c8'; x.fillRect(0, 0, 512, 2048); x.save(); x.beginPath(); x.roundRect(26, 26, 460, 1996, 230); x.clip(); x.fillStyle = '#f7f8fa'; x.fillRect(0, 0, 512, 2048); poly(x, '#1d2b45', [[150, 150], [240, 118], [240, 196], [132, 226]]); poly(x, '#1d2b45', [[362, 150], [272, 118], [272, 196], [380, 226]]); x.fillStyle = '#dfe5ec'; x.fillRect(0, 268, 512, 12);
    const seat = (a, b, w, c) => { box(x, c, a, b, w, w * 0.92, w * 0.24); box(x, 'rgba(255,255,255,.28)', a + w * 0.14, b + w * 0.6, w * 0.72, w * 0.22, w * 0.1); }; for (let j = 0; j < 4; j++) for (const a of [62, 146, 296, 380]) seat(a, 312 + j * 86, 70, '#7b1f33'); x.fillStyle = '#dfe5ec'; x.fillRect(0, 664, 512, 10);
    for (let j = 0; j < 17; j++) { const b = 700 + j * 62 + (j > 6 ? 34 : 0) + (j > 12 ? 20 : 0); [44, 100, 156, 306, 362, 418].forEach((a, i) => { const hot = j === 9 && i === 5; seat(a, b, 50, hot ? '#ff3b30' : r() < 0.1 ? '#9db4d6' : '#25406e'); if (hot) line(x, '#ff3b30', 7, () => x.arc(a + 25, b + 23, 46, 0, TAU)); }); }
    x.restore(); for (const s of [0, 1]) poly(x, '#6d8199', s ? [[512, 1080], [486, 1110], [486, 1420], [512, 1470]] : [[0, 1080], [26, 1110], [26, 1420], [0, 1470]]); line(x, '#1d2b45', 10, () => x.roundRect(26, 26, 460, 1996, 230));
  },
};
// Each is drawn once, and everywhere it goes gets a copy. tiles: how many, one above another, for the seat map, which carries on past the
// edges of its panel like wallpaper. Give an odd number, so there's one in the middle
const drawn = {}, sheet = (height) => Object.assign(document.createElement('canvas'), { width: 1024, height, className: 'picture' });
export function panel(id, tiles = id === 'wiz' ? 3 : 1) {
  if (!drawn[id]) { const x = (drawn[id] = sheet(256)).getContext('2d'); x.translate(0, 256); x.rotate(-Math.PI / 2); x.scale(0.5, 0.5); DRAW[id](x, dice(7)); }
  const c = sheet(256 * tiles), x = c.getContext('2d'); for (let i = 0; i < tiles; i++) x.drawImage(drawn[id], 0, 256 * i); return c;
}
