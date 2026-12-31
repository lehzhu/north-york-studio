import '@fontsource-variable/national-park/wght.css';
import './style.css';
import { GAMES, ME, PROJECTS } from '../../content.js';
import { el, links, switches } from '../../app.js';
import { fisheye } from './world.js';

const NS = 'http://www.w3.org/2000/svg', svg = (tag, props = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in props) e.setAttribute(k, props[k]); e.append(...kids); return e; };

// A round lens on a white page. The list runs down its edge; turn the ring and the red dot comes to rest beside what you've picked.
export default {
  id: 'fisheye', name: 'Fisheye', world: fisheye,
  build(app, root) {
    // one unit is a hundredth of the lens's own box, which is 108 across
    const trick = svg('textPath', { href: '#rim', startOffset: '25%' }), maker = svg('textPath', { href: '#under', startOffset: '50%' }); maker.textContent = 'NORTH YORK STUDIO   TORONTO';
    const ring = svg('g', { class: 'ring' }, svg('circle', { r: 51.3, class: 'grip' }), svg('circle', { r: 51.3, class: 'knurl' }), svg('circle', { cx: 51.3, r: 1.25, class: 'dot' }));
    const lens = svg('svg', { viewBox: '-54 -54 108 108', class: 'lens', 'aria-hidden': 'true' }, svg('defs', {}, svg('path', { id: 'rim', d: 'M -45.9 0 A 45.9 45.9 0 1 1 45.9 0 A 45.9 45.9 0 1 1 -45.9 0' }), svg('path', { id: 'under', d: 'M -48 0 A 48 48 0 1 0 48 0' })), svg('circle', { r: 46.9, class: 'bezel' }), svg('circle', { r: 44.6, class: 'lip' }), ring, svg('text', { class: 'cut' }, trick), svg('text', { class: 'cut' }, maker));

    const rows = {}, open = el('div', { class: 'open', 'aria-live': 'polite' }), calm = matchMedia('(prefers-reduced-motion: reduce)'), { music, pause, off } = switches(app);
    const row = (q) => { const b = el('button', { type: 'button', onclick: () => app.pick(q.id), onpointerenter: () => aim(b), onpointerleave: () => aim(), onfocus: () => aim(b), onblur: () => aim() }, q.name); rows[q.id] = b; return el('li', {}, b); };
    const list = el('nav', { class: 'list', 'aria-label': 'Projects' }, [GAMES, PROJECTS, ME].map((g) => el('ul', {}, g.map(row)))), title = el('h1', {}, 'North York Studio');
    const side = el('div', { class: 'side' }, el('div', { class: 'bulge' }), el('div', { class: 'switches' }, music, pause), title, list); root.append(lens, side);

    let turn = 0; function aim(b = rows[app.picked?.id] ?? title) { const L = lens.getBoundingClientRect(), r = b.getBoundingClientRect(), y = (r.top + r.height / 2 - (L.top + L.height / 2)) / (L.height * 0.475); turn = (Math.asin(Math.max(-0.98, Math.min(0.98, y))) * 180) / Math.PI; ring.style.transform = `rotate(${turn.toFixed(2)}deg)`; }
    const show = (q, picking) => { for (const id in rows) rows[id].setAttribute('aria-pressed', id === q?.id); open.remove(); if (q) { open.replaceChildren(el('p', {}, q.say), el('p', { class: 'go' }, links(q))); rows[q.id].after(open); if (picking && getComputedStyle(side).overflowY === 'auto') rows[q.id].scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); } trick.textContent = (q?.move ?? 'Turn the ring').toUpperCase(); requestAnimationFrame(() => aim()); };
    show(app.picked); const stop = app.listen((what, q) => what === 'pick' && show(q, true)), seen = new ResizeObserver(() => aim()); seen.observe(root); document.fonts.ready.then(() => aim()); side.addEventListener('scroll', () => aim(), { passive: true });
    return { leave() { off(); stop(); seen.disconnect(); } };
  },
};
