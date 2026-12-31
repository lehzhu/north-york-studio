import './style.css';
import { el, list, switches } from '../../app.js';
import { deckCanvas, lettering } from '../../engine/boards.js';
import { DECKS, deckOf } from '../../engine/decks.js';
import { deckWall } from './world.js';

const bright = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// A skate shop's wall. Each project is a board; point at one and it's under his feet before he pops.
export default {
  id: 'deck-wall', name: 'Deck wall', world: deckWall,
  build(app, root) {
    const { music, pause, off } = switches(app), calm = matchMedia('(prefers-reduced-motion: reduce)'), caption = el('p', { class: 'caption', 'aria-hidden': 'true' }), names = list(app, (q) => [el('span', { class: 'deck' }), el('span', { class: 'word' }, q.word), el('span', { class: 'say' }, q.say)], (what, q) => { if (what === 'point') caption.textContent = q?.say ?? ''; });
    root.append(el('h1', {}, 'North York Studio'), el('nav', { class: 'wall', 'aria-label': 'Projects' }, Object.values(names.items)), caption, el('div', { class: 'switches' }, music, pause)); caption.textContent = app.pointed?.say ?? '';
    lettering().then(() => { for (const id in names.items) names.items[id].firstChild.append(deckCanvas(id, 0.32)); });

    const press = (inks) => { const s = root.style; root.parentNode?.style.setProperty('--ink0', inks[0]); const on = (bg) => (bright(bg) > 0.3 ? [inks[3], inks[1], inks[2]].sort((a, b) => bright(a) - bright(b))[0] : [inks[1], '#ffffff'].sort((a, b) => bright(b) - bright(a))[0]); inks.forEach((c, i) => s.setProperty(`--ink${i}`, c)); s.setProperty('--on-sky', on(inks[0])); s.setProperty('--on-road', on(inks[3])); s.setProperty('--on-hot', on(inks[2])); };
    // only the outline's left of the one he's on. He starts out on Skate's
    let under = null; const taken = (id) => { under = id; for (const k in names.items) names.items[k].classList.toggle('gone', k === id); }; taken(app.picked?.id ?? 'skate'); press(DECKS[deckOf(under)].inks);
    // off the wall and under his feet: it turns on its side as it goes, which is how you'd see it. Says how long that takes
    const bring = (item) => {
      const c = names.items[item.id].querySelector('canvas'), same = under === item.id; if (!c || same) return 0; const a = c.getBoundingClientRect(), r = root.getBoundingClientRect(); taken(item.id); if (calm.matches || app.paused) return 0;
      const copy = el('canvas', { width: c.width, height: c.height, class: 'flying' }), f = root.feet ?? [r.width * 0.2, r.height * 0.93, r.height * 0.2], dx = f[0] - (a.left - r.left + a.width / 2), dy = f[1] - (a.top - r.top + a.height / 2), k = f[2] / a.height; copy.getContext('2d').drawImage(c, 0, 0); copy.style.cssText = `left:${a.left - r.left}px;top:${a.top - r.top}px;width:${a.width}px;height:${a.height}px`; root.append(copy);
      copy.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) rotate(-55deg) scale(${(1 + k) / 2})`, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) rotate(-90deg) scale(${k}) scaleX(.12)`, opacity: 1, offset: 0.96 }, { transform: `translate(${dx}px, ${dy}px) rotate(-90deg) scale(${k}) scaleX(.1)`, opacity: 0 }], { duration: 400, easing: 'cubic-bezier(.5,0,.6,1)' }).finished.then(() => copy.remove(), () => copy.remove()); return 370;
    };
    return { press, bring, at(x, y, long) { root.feet = [x, y, long]; }, leave() { off(); names.off(); } };
  },
};
