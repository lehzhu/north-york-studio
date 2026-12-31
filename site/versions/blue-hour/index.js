import '@fontsource-variable/radio-canada-big/wght.css';
import './style.css';
import { el, list, switches } from '../../app.js';
import { blueHour } from './world.js';

// Titles over a night street. The lamps he passes under light them too.
export default {
  id: 'blue-hour', name: 'Blue hour', world: blueHour,
  build(app, root) {
    const { music, pause, off } = switches(app), caption = el('p', { class: 'caption', 'aria-hidden': 'true' }, app.pointed?.say ?? ''), names = list(app, undefined, (what, q) => { if (what === 'point') caption.textContent = q?.say ?? ''; });
    const nav = el('nav', { class: 'list', 'aria-label': 'Projects' }, Object.values(names.items)); root.append(el('h1', {}, 'North York Studio'), el('div', { class: 'switches' }, music, pause), nav, caption);
    return { lit(a, b) { const r = nav.getBoundingClientRect(), w = app.canvas.clientWidth; nav.style.setProperty('--a', `${(a * w - r.left).toFixed(0)}px`); nav.style.setProperty('--b', `${(b * w - r.left).toFixed(0)}px`); }, leave() { off(); names.off(); } };
  },
};
