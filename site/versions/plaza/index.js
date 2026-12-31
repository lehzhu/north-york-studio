import '@fontsource/yellowtail/latin-400.css'; import '@fontsource/alfa-slab-one/latin-400.css'; import '@fontsource/michroma/latin-400.css'; import '@fontsource/young-serif/latin-400.css'; import '@fontsource/racing-sans-one/latin-400.css'; import '@fontsource/besley/latin-800.css'; import '@fontsource/overpass/latin-900.css'; import '@fontsource/league-gothic/latin-400.css'; import '@fontsource/saira-stencil-one/latin-400.css'; import '@fontsource/anton/latin-400.css';
import './style.css';
import { el, list, switches } from '../../app.js';
import { lettering } from '../../engine/boards.js';
import { drawDeck } from '../../engine/decks.js';
import { plaza } from './world.js';

const IDLE = ['OPEN LATE', 'PLENTY OF PARKING'], LAID = ['orion', 'ranger', 'wiz']; // panels backed with the project's own board, lying on its side
// A letter board has no full stops, and two lines: break at a comma or a sentence if there's enough on both sides, or else near the
// middle, before a small word if there's one about
const lines = (say) => { const t = say.toUpperCase().replace(/\.$/, ''), cut = t.match(/^(.{8,}?)[.,] (.{8,})$/); if (cut) return [cut[1], cut[2]]; const w = t.replace(/[.,]/g, '').split(' '), all = w.join(' ').length; let best = 1, least = 99, at = 0; w.forEach((_, i) => { if (!i) return; at += w[i - 1].length + 1; const d = Math.abs(at - 1 - all / 2) - (/^(IN|OF|FOR|WITH|AND|OR|AROUND)$/.test(w[i]) ? 6 : 0); if (d < least) { least = d; best = i; } }); return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; };

// The big sign out front. The projects are the tenants, and the letter board under them says what the one you're pointing at does.
export default {
  id: 'plaza', name: 'Plaza', world: plaza,
  build(app, root) {
    const { music, pause, off } = switches(app), letters = el('div', { class: 'letters', 'aria-hidden': 'true' }, el('div'), el('div')), names = list(app, (q) => [el('span', { class: 'lettering' }, q.word), el('span', { class: 'say' }, q.say)], (what, q) => { if (what === 'point') spell(q); if (what === 'pick') root.classList.add('chosen'); });
    root.classList.toggle('chosen', !!app.picked);
    root.append(el('div', { class: 'pylon' }, el('i', { class: 'post' }), el('i', { class: 'post' }), el('h1', { class: 'top' }, el('span', { class: 'ny' }, 'North York '), el('span', { class: 'st' }, 'Studio')), el('nav', { class: 'cabinet', 'aria-label': 'Projects' }, Object.values(names.items)), el('div', { class: 'reader' }, letters)), el('div', { class: 'switches' }, music, pause));
    lettering().then(() => { for (const id of LAID) { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.translate(0, 256); x.rotate(-Math.PI / 2); drawDeck(x, id, 0.5); names.items[id].style.setProperty('--board', `url(${c.toDataURL('image/webp', 0.85)})`); } });

    // letters go up one at a time, quickly, and never quite straight
    let job = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)'), jig = (i) => [Math.sin(i * 12.9) * 0.028, Math.sin(i * 78.2) * 1.3];
    function spell(q, now) {
      const mine = ++job, want = (q ? lines(q.say) : IDLE).map((l) => [...l]), todo = []; [...letters.children].forEach((r, j) => { while (r.children.length < want[j].length) r.append(el('b')); while (r.children.length > want[j].length) r.lastChild.remove(); [...r.children].forEach((b, i) => todo.push([b, want[j][i], i + j * 40])); });
      const set = ([b, ch, k]) => { b.textContent = ch === ' ' ? '\u2007' : ch; b.className = /\d/.test(ch) ? 'red' : ''; const [y, t] = jig(k); b.style.transform = `translateY(${y}em) rotate(${t}deg)`; }; if (now || calm.matches) return todo.forEach(set);
      for (const [b] of todo) b.textContent = '\u2007'; const t0 = performance.now(); let i = 0; const step = (t) => { if (mine !== job) return; for (const upto = Math.ceil(((t - t0) / 240) * todo.length); i < upto && i < todo.length;) set(todo[i++]); if (i < todo.length) requestAnimationFrame(step); }; requestAnimationFrame(step);
    }
    spell(app.pointed, true); return { leave() { job++; off(); names.off(); } };
  },
};
