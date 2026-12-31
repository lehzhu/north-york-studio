import '@fontsource-variable/national-park/wght.css';
import './style.css';
import { el, list, switches } from '../../app.js';
import { CALLED } from '../../content.js';
import { fisheye } from './world.js';

const NS = 'http://www.w3.org/2000/svg', svg = (tag, props = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...kids); return e; };

// A round lens on a white page, or a black one. The list runs down its edge; point at a word and the ring turns until the red dot is
// beside it. Point at the top of the lens and it says what trick he's doing.
export default {
  id: 'fisheye', world: fisheye,
  build(app, root) {
    // one unit is a hundredth of the lens's own box, which is 108 across
    const trick = svg('textPath', { href: '#rim', startOffset: '25%' }), ring = svg('g', { class: 'ring' }, svg('circle', { r: 51.3, class: 'grip' }), svg('circle', { r: 51.3, class: 'knurl' }), svg('circle', { cx: 51.3, r: 1.25, class: 'dot' }));
    const lens = svg('svg', { viewBox: '-54 -54 108 108', class: 'lens', 'aria-hidden': 'true' }, svg('defs', {}, svg('path', { id: 'rim', d: 'M -45.9 0 A 45.9 45.9 0 1 1 45.9 0 A 45.9 45.9 0 1 1 -45.9 0' })), svg('circle', { r: 46.65, class: 'bezel' }), svg('circle', { r: 44.1, class: 'lip' }), ring, svg('path', { class: 'crown', d: 'M -46.8 -27 A 54 54 0 0 1 46.8 -27 Z' }), svg('text', { class: 'cut' }, trick));
    const names = list(app, 'word', (what, name) => { if (what === 'point' || what === 'pick') aim(); if (what === 'trick') called(name); if (what === 'ready') called(app.rider.doing); }), called = (name) => { trick.textContent = (CALLED[name] ?? '').toUpperCase(); }; called(app.rider?.doing);
    const page = { paper: '',
      // Open one, and the lens opens up until it's all there is. What's left of the ring is the bar, with its red dot at the name
      poster: (q) => el('div', { class: 'poster' }, q.word), name: (q) => el('div', { class: 'name' }, q.word), from(_, box) { const r = lens.getBoundingClientRect(), x = r.left + r.width / 2 - box.left, y = r.top + r.height / 2 - box.top, hole = (far) => `circle(${far.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`; return [{ clipPath: hole(r.width * 0.405), opacity: 0 }, { opacity: 1, offset: 0.28 }, { clipPath: hole(Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y))), opacity: 1 }]; },
    }, tint = () => { page.paper = getComputedStyle(root).getPropertyValue('--paper').trim(); }; // the picture's canvas fills the window, so it has to be told what colour the page is
    const menu = el('nav', { class: 'list', 'aria-label': 'Projects' }, Object.values(names).map((a) => el('div', {}, a))); root.append(lens, el('div', { class: 'side' }, el('div', { class: 'bulge' }), switches(app, tint), el('h1', { class: 'unseen' }, 'North York Studio'), menu)); tint();

    // The ring and the list turn together, about the middle of the lens, a degree or so with the cursor
    let turned = ''; const turn = (t) => { lens.style.transform = menu.style.transform = t; }, straight = (f) => { turn(''); const r = f(); turn(turned); return r; }, calm = matchMedia('(prefers-reduced-motion: reduce), (hover: none)'); // not without a cursor
    page.lean = (x, y) => { const t = calm.matches ? '' : `rotate(${(y * 1.15 + x * 0.45).toFixed(3)}deg)`; if (t !== turned) turn((turned = t)); };
    const middle = () => straight(() => { const L = lens.getBoundingClientRect(), r = menu.getBoundingClientRect(); menu.style.transformOrigin = `${L.left + L.width / 2 - r.left}px ${L.top + L.height / 2 - r.top}px`; });
    function aim() { straight(point); } function point() { const b = names[(app.pointed ?? app.picked)?.id]; if (!b) return; const L = lens.getBoundingClientRect(), r = b.getBoundingClientRect(), y = (r.top + r.height / 2 - (L.top + L.height / 2)) / (L.height * 0.475); ring.style.transform = `rotate(${((Math.asin(Math.max(-0.98, Math.min(0.98, y))) * 180) / Math.PI).toFixed(2)}deg)`; }
    new ResizeObserver(() => { middle(); aim(); }).observe(root); document.fonts.ready.then(aim); return page;
  },
};
