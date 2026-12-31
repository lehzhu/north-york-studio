import '@fontsource-variable/radio-canada-big/wght.css';
import '@fontsource/alfa-slab-one/latin-400.css'; import '@fontsource/anton/latin-400.css'; import '@fontsource/besley/latin-800.css'; import '@fontsource/league-gothic/latin-400.css'; import '@fontsource/michroma/latin-400.css'; import '@fontsource/overpass/latin-900.css'; import '@fontsource/racing-sans-one/latin-400.css'; import '@fontsource/yellowtail/latin-400.css'; import '@fontsource/young-serif/latin-400.css';
import './style.css';
import { el, list, switches } from '../../app.js';
import { lettering } from '../../engine/boards.js';
import { drawDeck } from '../../engine/decks.js';
import { blueHour } from './world.js';

const IDLE = 'OPEN LATE', LAID = ['orion', 'ranger', 'wiz']; // panels backed with the project's own board, lying on its side

// A night street, and a plaza's sign lit up beside it. The projects are the tenants, and the letter board under them says what the
// one you're pointing at is.
export default {
  id: 'blue-hour', world: blueHour,
  build(app, root) {
    const letters = el('div', { class: 'letters', 'aria-hidden': 'true' }), names = list(app, (q) => [el('span', { class: 'lettering' }, q.word)], (what, q) => { if (what === 'point') spell(q?.say); if (what === 'pick') root.classList.add('chosen'); });
    const pylon = el('div', { class: 'pylon' }, el('i', { class: 'post' }), el('i', { class: 'post' }), el('h1', { class: 'top' }, el('span', { class: 'ny' }, 'North York '), el('span', { class: 'st' }, 'Studio')), el('nav', { class: 'cabinet', 'aria-label': 'Projects' }, Object.values(names)), el('div', { class: 'reader' }, letters)); root.append(pylon, switches(app));
    lettering().then(() => { for (const id of LAID) { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.translate(0, 256); x.rotate(-Math.PI / 2); drawDeck(x, id, 0.5); names[id].style.setProperty('--board', `url(${c.toDataURL('image/webp', 0.85)})`); } });

    // letters go up one at a time, quickly, and never quite straight
    let job = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)'), jig = (i) => [Math.sin(i * 12.9) * 0.028, Math.sin(i * 78.2) * 1.3];
    function spell(say = IDLE, now) {
      const mine = ++job, want = [...say.toUpperCase().replace(/,/g, '')], all = want.map((ch, i) => letters.children[i] ?? letters.appendChild(el('b'))); while (letters.children.length > want.length) letters.lastChild.remove();
      const set = (i) => { const b = all[i], [y, t] = jig(i); b.textContent = want[i] === ' ' ? '\u2007' : want[i]; b.className = /\d/.test(want[i]) ? 'red' : ''; b.style.transform = `translateY(${y}em) rotate(${t}deg)`; }; if (now || calm.matches) return all.forEach((_, i) => set(i));
      for (const b of all) b.textContent = '\u2007'; const t0 = performance.now(); let i = 0; const step = (t) => { if (mine !== job) return; for (const upto = Math.ceil(((t - t0) / 200) * all.length); i < upto && i < all.length;) set(i++); if (i < all.length) requestAnimationFrame(step); }; requestAnimationFrame(step);
    }
    spell(app.pointed?.say, true);
    return { lean(x, y) { pylon.style.transform = `translate3d(${(-x * 8).toFixed(2)}px, ${(-y * 3).toFixed(2)}px, 0)`; } }; // it's part of the street, so it leans away from the cursor too: only a little, or it'd slip out from under it
  },
};
