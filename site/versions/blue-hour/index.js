import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/alfa-slab-one/latin-400.css'; import '@fontsource/anton/latin-400.css'; import '@fontsource/besley/latin-800.css'; import '@fontsource/grenze-gotisch/latin-700.css'; import '@fontsource/michroma/latin-400.css'; import '@fontsource/overpass/latin-900.css'; import '@fontsource/racing-sans-one/latin-400.css'; import '@fontsource/yellowtail/latin-400.css'; import '@fontsource/young-serif/latin-400.css';
import './style.css';
import { el, list, switches } from '../../app.js';
import { panel } from './panels.js';
import { blueHour } from './world.js';

// A night street, and a plaza's sign lit up beside it. The projects are the tenants.
export default {
  id: 'blue-hour', world: blueHour,
  build(app, root) {
    const names = list(app, 'lettering', (what) => { if (what === 'pick') root.classList.add('chosen'); }), sign = el('div', { class: 'pylon' }, el('i', { class: 'post' }), el('i', { class: 'post' }), el('h1', { class: 'top' }, el('span', { class: 'ny' }, 'North York '), el('span', { class: 'st' }, 'Studio')), el('nav', { class: 'cabinet', 'aria-label': 'Projects' }, Object.values(names))); root.append(sign, switches(app));
    for (const id of ['ranger', 'wiz']) names[id].style.setProperty('--picture', `url(${panel(id)})`);
    return { lean(x, y) { sign.style.transform = `translate3d(${(-x * 8).toFixed(2)}px, ${(-y * 3).toFixed(2)}px, 0)`; } }; // it's part of the street, so it leans away from the cursor too: only a little, or it'd slip out from under it
  },
};
