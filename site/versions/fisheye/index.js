import '@fontsource-variable/national-park/wght.css';
import './style.css';
import { el, list, switches } from '../../app.js';
import { CALLED } from '../../content.js';
import { fisheye } from './world.js';

const NS = 'http://www.w3.org/2000/svg', svg = (tag, props = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...kids); return e; };

// A round lens on a white page. The list runs down its edge; point at a word and the ring turns until the red dot is beside it.
export default {
  id: 'fisheye', name: 'Fisheye', world: fisheye,
  build(app, root) {
    // one unit is a hundredth of the lens's own box, which is 108 across
    const trick = svg('textPath', { href: '#rim', startOffset: '25%' }), maker = svg('textPath', { href: '#under', startOffset: '50%' }); maker.textContent = 'NORTH YORK STUDIO   TORONTO';
    const ring = svg('g', { class: 'ring' }, svg('circle', { r: 51.3, class: 'grip' }), svg('circle', { r: 51.3, class: 'knurl' }), svg('circle', { cx: 51.3, r: 1.25, class: 'dot' }));
    const lens = svg('svg', { viewBox: '-54 -54 108 108', class: 'lens', 'aria-hidden': 'true' }, svg('defs', {}, svg('path', { id: 'rim', d: 'M -45.9 0 A 45.9 45.9 0 1 1 45.9 0 A 45.9 45.9 0 1 1 -45.9 0' }), svg('path', { id: 'under', d: 'M -48 0 A 48 48 0 1 0 48 0' })), svg('circle', { r: 46.9, class: 'bezel' }), svg('circle', { r: 44.6, class: 'lip' }), ring, svg('text', { class: 'cut' }, trick), svg('text', { class: 'cut' }, maker));

    const { music, pause, off } = switches(app), caption = el('p', { class: 'caption', 'aria-hidden': 'true' }), names = list(app, undefined, (what, q) => { if (what === 'point') caption.textContent = q?.say ?? ''; if (what === 'point' || what === 'pick') aim(); if (what === 'trick') called(q); }), title = el('h1', {}, 'North York Studio');
    const called = (name) => { trick.textContent = (CALLED[name] ?? '').toUpperCase(); }; called(app.rider?.doing); caption.textContent = app.pointed?.say ?? '';
    root.append(lens, el('div', { class: 'side' }, el('div', { class: 'bulge' }), el('div', { class: 'switches' }, music, pause), title, el('nav', { class: 'list', 'aria-label': 'Projects' }, Object.values(names.items).map((a) => el('div', {}, a))), caption));

    function aim() { const b = names.items[(app.pointed ?? app.picked)?.id]?.querySelector('.word') ?? title, L = lens.getBoundingClientRect(), r = b.getBoundingClientRect(), y = (r.top + r.height / 2 - (L.top + L.height / 2)) / (L.height * 0.475); ring.style.transform = `rotate(${((Math.asin(Math.max(-0.98, Math.min(0.98, y))) * 180) / Math.PI).toFixed(2)}deg)`; }
    const seen = new ResizeObserver(aim); seen.observe(root); document.fonts.ready.then(aim);
    return { leave() { off(); names.off(); seen.disconnect(); } };
  },
};
