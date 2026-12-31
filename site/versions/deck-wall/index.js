import './style.css';
import { GAMES, ME, PROJECTS } from '../../content.js';
import { el, links, switches } from '../../app.js';
import { deckCanvas, lettering } from '../../engine/boards.js';
import { DECKS, deckOf } from '../../engine/decks.js';
import { deckWall } from './world.js';

const bright = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// A skate shop's wall. Each project is a board; take one down and it's under his feet before he pops.
export default {
  id: 'deck-wall', name: 'Deck wall', world: deckWall,
  build(app, root) {
    const [leon, ...rest] = ME, boards = [...GAMES, ...PROJECTS, leon], hooks = {}, { music, pause, off } = switches(app), calm = matchMedia('(prefers-reduced-motion: reduce)');
    const hook = (q) => { const pic = el('span', { class: 'deck' }); hooks[q.id] = el('button', { type: 'button', class: 'hook', onclick: () => app.pick(q.id) }, pic, el('span', { class: 'name' }, q.name)); return hooks[q.id]; };
    const wall = el('nav', { class: 'wall', 'aria-label': 'Projects' }, el('div', { class: 'rack' }, boards.slice(0, 7).map(hook)), el('div', { class: 'rack' }, boards.slice(7).map(hook)));
    const slaps = el('div', { class: 'slaps' }, rest.map((q) => (hooks[q.id] = el('button', { type: 'button', class: 'slap', onclick: () => app.pick(q.id) }, q.name)))), say = el('div', { class: 'say', 'aria-live': 'polite' });
    root.append(el('h1', {}, 'North York Studio'), say, wall, slaps, el('div', { class: 'switches' }, music, pause));
    lettering().then(() => { for (const q of boards) hooks[q.id].firstChild.append(deckCanvas(q.id, 0.32)); });

    const press = (inks) => { const s = root.style; root.parentNode?.style.setProperty("--ink0", inks[0]); const on = (bg) => (bright(bg) > 0.3 ? [inks[3], inks[1], inks[2]].sort((a, b) => bright(a) - bright(b))[0] : [inks[1], '#ffffff'].sort((a, b) => bright(b) - bright(a))[0]); inks.forEach((c, i) => s.setProperty(`--ink${i}`, c)); s.setProperty('--on-sky', on(inks[0])); s.setProperty('--on-road', on(inks[3])); s.setProperty('--on-hot', on(inks[2])); };
    const speak = (q) => say.replaceChildren(...(q ? [el('h2', {}, q.name), el('p', {}, q.say), el('p', { class: 'go' }, links(q))] : [el('h2', {}, 'Pick a board'), el('p', {}, 'Every project here has its own. He’ll ride whichever one you take down.')]));
    // off the wall and under his feet: it turns on its side as it goes, which is how you'd see it
    const fly = (from) => { const c = from?.querySelector('canvas'); if (!c || calm.matches || app.paused || !app.rider) return; const a = c.getBoundingClientRect(), r = root.getBoundingClientRect(), copy = el('canvas', { width: c.width, height: c.height, class: 'flying' }); copy.getContext('2d').drawImage(c, 0, 0); copy.style.cssText = `left:${a.left - r.left}px;top:${a.top - r.top}px;width:${a.width}px;height:${a.height}px`; root.append(copy); const f = root.feet ?? [r.width * 0.2, r.height * 0.93, r.height * 0.2], dx = f[0] - (a.left - r.left + a.width / 2), dy = f[1] - (a.top - r.top + a.height / 2), k = f[2] / a.height; copy.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) rotate(-55deg) scale(${(1 + k) / 2})`, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) rotate(-90deg) scale(${k}) scaleX(.12)`, opacity: 1, offset: 0.96 }, { transform: `translate(${dx}px, ${dy}px) rotate(-90deg) scale(${k}) scaleX(.1)`, opacity: 0 }], { duration: 430, easing: 'cubic-bezier(.5,0,.6,1)' }).finished.then(() => copy.remove(), () => copy.remove()); };
    const mark = (q) => { for (const id in hooks) { hooks[id].setAttribute('aria-pressed', id === q?.id); hooks[id].classList.toggle('gone', id === (q ? (hooks[q.id].classList.contains('hook') ? q.id : null) : 'skate')); } };
    const stop = app.listen((what, q) => { if (what !== 'pick') return; if (q && hooks[q.id]?.classList.contains('hook') && !hooks[q.id].classList.contains('gone')) fly(hooks[q.id]); mark(q); speak(q); if (q) hooks[q.id].scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); });
    press(DECKS[deckOf(app.picked?.id ?? 'skate')].inks); mark(app.picked); speak(app.picked);
    return { press, at(x, y, long) { root.feet = [x, y, long]; }, leave() { off(); stop(); } };
  },
};
