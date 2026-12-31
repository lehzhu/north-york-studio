import '@fontsource-variable/radio-canada-big/wght.css';
import './style.css';
import { GAMES, ME, PROJECTS } from '../../content.js';
import { el, links, switches } from '../../app.js';
import { blueHour } from './world.js';

// The end of a film: tricks where the parts would be, projects where the names would be, and subtitles for what's being said.
export default {
  id: 'blue-hour', name: 'Blue hour', world: blueHour,
  build(app, root) {
    const rows = {}, row = (q) => (rows[q.id] = el('button', { type: 'button', onclick: () => app.pick(q.id) }, el('span', { class: 'part' }, q.move), el('span', { class: 'name' }, q.name)));
    const group = (title, list) => el('section', {}, el('h2', {}, title), el('ul', {}, list.map((q) => el('li', {}, row(q)))));
    const credits = el('nav', { class: 'credits', 'aria-label': 'Projects' }, group('Games', GAMES), group('Projects', PROJECTS), group('And', ME)), say = el('p', { class: 'say', 'aria-live': 'polite' }), { music, pause, off } = switches(app);
    root.append(el('h1', {}, 'North York Studio'), el('div', { class: 'switches' }, music, pause), credits, say);
    const speak = (q) => { say.replaceChildren(...(q ? [el('span', {}, q.say), el('span', { class: 'go' }, links(q))] : [el('span', {}, 'Pick a credit and he’ll do the trick beside it.')])); say.classList.remove('new'); void say.offsetWidth; say.classList.add('new'); }; speak(app.picked);
    const stop = app.listen((what, q) => { if (what !== 'pick') return; for (const id in rows) rows[id].setAttribute('aria-pressed', id === q?.id); speak(q); if (q) rows[q.id].scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); /* on a phone the credits scroll: keep the one he's doing clear of the subtitle */ if (app.picked) rows[app.picked.id].setAttribute('aria-pressed', true);
    return { lit(a, b) { const r = credits.getBoundingClientRect(), w = app.canvas.clientWidth; credits.style.setProperty('--a', `${(a * w - r.left).toFixed(0)}px`); credits.style.setProperty('--b', `${(b * w - r.left).toFixed(0)}px`); }, leave() { off(); stop(); } };
  },
};
