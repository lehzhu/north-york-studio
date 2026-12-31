import '@fontsource/caprasimo/latin-400.css'; import '@fontsource/yellowtail/latin-400.css'; import '@fontsource/lilita-one/latin-400.css'; import '@fontsource/alfa-slab-one/latin-400.css'; import '@fontsource/michroma/latin-400.css'; import '@fontsource/young-serif/latin-400.css'; import '@fontsource/racing-sans-one/latin-400.css'; import '@fontsource/silkscreen/latin-700.css'; import '@fontsource/baloo-2/latin-800.css'; import '@fontsource/besley/latin-800.css'; import '@fontsource/overpass/latin-900.css'; import '@fontsource/league-gothic/latin-400.css'; import '@fontsource/saira-stencil-one/latin-400.css'; import '@fontsource/anton/latin-400.css';
import './style.css';
import { ALL, byId } from '../../content.js';
import { el, links, switches } from '../../app.js';
import { lettering } from '../../engine/boards.js';
import { drawDeck } from '../../engine/decks.js';
import { plaza } from './world.js';

// What goes up on the letter board: three lines, about 34 letters each, in the voice of someone on a ladder with a box of them
const BOARD = {
  '': ['NORTH YORK STUDIO', 'PICK A STORE  HE DOES A TRICK', 'OPEN LATE'],
  skate: ['THE MOUSE IS YOUR FEET', 'ASHBRIDGES  VANDERHOOF  NORTH YORK', 'RIDE ALONE OR WITH STRANGERS'], curling: ['NOW CURLING IN CAMBRIDGE BAY NU', 'PLAY THE COMPUTER OR A FRIEND', 'BRING OWN BROOM'], baseball: ['1 DIE BATS  8 DICE FIELD', 'FLICK TO HIT', '3  6  OR 9 INNINGS'], mgk: ['CARDS FOR 3 TO 6', 'CALL YOUR TRICKS THEN TAKE THEM', 'NO MORE NO LESS'],
  desertwar: ['THE CAMPAIGN FOR NORTH AFRICA  1979', '111 WEEKS OF WAR IN SECONDS', 'OVERRULE ANY ORDER'], path: ['COMMUTERS HAVE TURNED INTO SHAWARMA', '10 ROUNDS UNDER THE CITY', 'SOLO OR CO-OP'], ranger: ['HOW FAR WILL TRANSIT TAKE YOU', 'TORONTO  NEW YORK  VANCOUVER', 'MONTREAL  SAN FRANCISCO  PARIS'], gym: ['31% OF THE GTA LIVES OVER 8 MIN', 'BY CAR FROM A FULL SIZE GYM', 'SEE THE MAP'],
  wiz: ['PICK AN AIRLINE  PICK A PLANE', 'SIT IN ANY SEAT IN 3D', 'NO BOARDING PASS'], orion: ['ARTEMIS II', 'AROUND THE MOON AND HOME AGAIN', 'NOW SHOWING IN 3D'], hinge: ['REAL APP STORE REVIEWS OF HINGE', 'FROM THE US AND CANADA', 'SOME OF THEM FOUND LOVE'], terry: ['WE ROAST YOUR REPO', 'CLAUDE CODE AND CODEX', 'WALK INS WELCOME'], goblins: ['CALCULUS TUTORING', 'ASK A QUESTION  GET A QUESTION', 'KEYBOARD FIRST'],
  leon: ['LEON ZHU  NEW YORK', 'CONSUMER PSYCHOLOGY', 'AND AGENTS THAT DO THINGS'], work: ['FORWARD DEPLOYED ENGINEER', 'AT INSIGHT', 'FORMERLY SAPIEN AND VERIS'], writing: ['SHORT ESSAYS', 'FEAR  LAYERS  8 AND 80', 'TWO QUESTIONS'], recordings: ['STREET SOUNDS OF HONG KONG', 'CHRISTMAS EVE  GRACE CHURCH NYC', 'HEADPHONES RECOMMENDED'], contact: ['SPACE FOR LEASE', 'BNLEONZ@GMAIL.COM', 'ASK FOR LEON'],
};
// lettering for each tenant: what's painted on its panel
const SIGN = { skate: ['North York', ' Skate'], curling: ['Curling Club'], baseball: ['Tabletop ', 'Baseball'], mgk: ['mgk'], desertwar: ['Desertwar'], path: ['PATH 2067'], ranger: ['Ranger'], gym: ['Gym Desert Map'], wiz: ['Wiz'], orion: ['Orion'], hinge: ['Hinge Reviews'], terry: ['Terry'], goblins: ['Goblins Calc II'], leon: ['Leon Zhu'], work: ['Work'], writing: ['Writing'], recordings: ['Field Recordings'], contact: ['Contact'] };
const LAID = ['orion', 'ranger', 'wiz', 'curling']; // panels backed with the project's own board, lying on its side

export default {
  id: 'plaza', name: 'Plaza', world: plaza,
  build(app, root) {
    const panels = {}, { music, pause, off } = switches(app), panel = (id) => (panels[id] = el('button', { type: 'button', class: `panel ${id}`, onclick: () => app.pick(id) }, el('span', { class: 'lettering' }, SIGN[id].map((t) => el('span', {}, t)))));
    const letters = el('div', { class: 'letters', 'aria-hidden': 'true' }), read = el('p', { class: 'read', 'aria-live': 'polite' }), open = el('div', { class: 'neon' });
    root.append(el('div', { class: 'pylon' }, el('i', { class: 'post' }), el('i', { class: 'post' }), el('h1', { class: 'top' }, el('span', { class: 'ny' }, 'North York '), el('span', { class: 'st' }, 'Studio')),
      el('nav', { class: 'cabinet', 'aria-label': 'Projects' }, ALL.slice(0, 13).map((q) => panel(q.id)), el('div', { class: 'upstairs' }, ALL.slice(13).map((q) => panel(q.id)))), el('div', { class: 'reader' }, letters, read, open)), el('div', { class: 'switches' }, music, pause));
    lettering().then(() => { for (const id of LAID) { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.translate(0, 256); x.rotate(-Math.PI / 2); drawDeck(x, id, 0.5); panels[id].style.setProperty('--board', `url(${c.toDataURL('image/webp', 0.85)})`); } });

    // letters come down and go up one at a time, never quite straight
    let job = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)'), jig = (i) => [Math.sin(i * 12.9) * 0.028, Math.sin(i * 78.2) * 1.3];
    function spell(lines, now) { const mine = ++job, want = lines.map((l) => [...l]), rows = [...letters.children].length ? [...letters.children] : [0, 1, 2].map(() => letters.appendChild(el('div'))), todo = []; rows.forEach((r, j) => { while (r.children.length < want[j].length) r.append(el('b')); while (r.children.length > want[j].length) r.lastChild.remove(); [...r.children].forEach((b, i) => todo.push([b, want[j][i], i + j * 40])); }); const set = ([b, ch, k]) => { b.textContent = ch === ' ' ? '\u2007' : ch; b.className = /\d/.test(ch) ? 'red' : ''; const [y, t] = jig(k); b.style.transform = `translateY(${y}em) rotate(${t}deg)`; }; if (now || calm.matches) return todo.forEach(set); for (const [b] of todo) b.textContent = '\u2007'; const t0 = performance.now(); let i = 0; const step = (t) => { if (mine !== job) return; for (const upto = Math.ceil(((t - t0) / 650) * todo.length); i < upto && i < todo.length;) set(todo[i++]); if (i < todo.length) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    const tell = (q, now) => { spell(BOARD[q?.id ?? ''], now); read.textContent = q?.say ?? 'Pick a store and he’ll do a trick.'; open.replaceChildren(...(q ? links(q) : [])); for (const id in panels) panels[id].setAttribute('aria-pressed', id === q?.id); root.classList.toggle('chosen', !!q); };
    tell(app.picked, true); const stop = app.listen((what, q) => what === 'pick' && tell(q)); void byId;
    return { leave() { job++; off(); stop(); } };
  },
};
