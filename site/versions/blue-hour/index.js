import './letters.css';
import './style.css';
import { el, list, switches } from '../../app.js';
import { panel } from './panels.js';

// A night street, and a plaza's sign lit up beside it. The projects are the tenants.
// The sign is as big as it can be in whatever room he leaves: beside him on its posts, or under him
function place(his, w, h) {
  const edge = Math.max(12, Math.min(w, h) * 0.035); if (his.top) { const y = his.top + edge * 0.8, room = h - y - edge, wide = Math.min(w - edge * 2, room * 1.6, 620), tall = Math.min(room, wide * 0.92); return [(w - wide) / 2, y + (room - tall) * 0.35, wide, tall]; }
  const wide = Math.min(w - his.left - edge * 1.4, h * 0.94, 760), tall = Math.min(wide * 0.76, h * 0.66); return [w - wide - edge * 1.4, Math.max(edge * 1.2, h * 0.42 - tall * 0.58), wide, tall];
}
// What the street's camera will say he needs (size, in world.js), worked out without it, so the sign's in its place before there's a street. If
// the camera moves there, it has to move here
function his(w, h) {
  const wide = w / h; if (wide <= 1.35) return { left: 0, top: h * 0.43845 }; const k = Math.max(0, Math.min(1, (wide - 1.35) / 0.45)), far = k * k * (3 - 2 * k), sway = 0.4 + 0.6 * far, open = Math.tan(Math.PI / 12) * wide, x = 1.2 + 0.18 * far - open * 3.8 + 0.55 * sway, turn = 0.045 * sway;
  return { left: w * (0.5 + (0.5 * (x * Math.cos(turn) + 6.9 * Math.sin(turn))) / (6.9 * Math.cos(turn) - x * Math.sin(turn)) / open), top: 0 };
}
const calm = matchMedia('(prefers-reduced-motion: reduce), (hover: none)'); // or there's no cursor to go with
export default {
  id: 'blue-hour', world: () => import('./world.js').then((m) => m.blueHour),
  build(app, root, room) { // room: how much there is, so that nothing has to be laid out to find out
    const names = list(app, 'lettering', (what) => { if (what === 'pick') root.classList.add('chosen'); }), sign = el('div', { class: 'pylon' }, el('i', { class: 'post' }), el('i', { class: 'post' }), el('nav', { class: 'cabinet', 'aria-label': 'Projects' }, Object.values(names))); root.append(el('h1', { class: 'unseen' }, 'North York Studio'), sign, switches(app)); let was = ''; const day = 'day' in document.documentElement.dataset; root.classList.toggle('light', day); root.style.setProperty('--lit', day ? 0 : 1);
    const pictured = (e, id, tiles) => { if (id === 'ranger' || id === 'wiz') e.prepend(panel(id, tiles)); return e; }, later = [], copy = (q, as) => pictured(el('div', { class: `item ${q.id} riding ${as}` }, el('span', { class: 'lettering' }, q.word)), q.id, as === 'poster' && q.id === 'wiz' ? 9 : undefined); for (const id in names) later.push(() => pictured(names[id], id));
    // Before there's a picture to go by, or if there never is one, it goes where it will be
    const fit = (his, w, h) => { const [x, y, wide, tall] = place(his, w, h); for (const [k, v] of [['--x', x], ['--y', y], ['--w', wide], ['--t', tall]]) sign.style.setProperty(k, `${v.toFixed(1)}px`); }, guess = (w = root.clientWidth, h = root.clientHeight) => { if (w && h) fit(his(w, h), w, h); }; guess(...room); new ResizeObserver(() => { if (!app.stage?.world) guess(); }).observe(root);
    return {
      fit, later, // later: what's left to draw on it, which can wait a moment
      // Open one, and its panel comes off the sign and fills the window. A small one stays in the bar
      poster: (q) => copy(q, 'poster'), name: (q) => copy(q, 'name'), from(link, box) { const r = link.getBoundingClientRect(), at = (x, y, wide, tall) => ({ left: `${x}px`, top: `${y}px`, width: `${wide}px`, height: `${tall}px` }); return [at(r.left - box.left, r.top - box.top, r.width, r.height), at(0, 0, box.width, box.height)]; },
      lean(x, y) { sign.style.transform = `perspective(1100px) translate3d(${(-x * 6).toFixed(2)}px, ${(-y * 3).toFixed(2)}px, 0)${calm.matches ? '' : ` rotateX(${(y * 1.5).toFixed(3)}deg) rotateY(${(-x * 2.6).toFixed(3)}deg) rotateZ(${(x * y * 0.5).toFixed(3)}deg)`}`; }, // it's part of the street, so it leans away from the cursor too, and swings a little on its posts. Only a little, or it'd slip out from under it
      light({ dark, bright }, { cover, veiled }) { if (veiled) return; const now = `${dark.toFixed(2)} ${cover.toFixed(2)} ${bright > 0.3 ? 1 : 0}`; if (now === was) return; was = now; root.style.setProperty('--lit', dark.toFixed(2)); root.style.setProperty('--cover', cover.toFixed(2)); root.classList.toggle('light', bright > 0.3); }, // its tubes come on with the street lamps
    };
  },
};
