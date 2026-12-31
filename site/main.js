import './site.css';
import { createApp, el } from './app.js';

// Four directions for the same homepage. Each brings its own world, page and type; only the one being looked at is loaded.
const LOOKS = { 'blue-hour': ['Blue hour', () => import('./versions/blue-hour/index.js')], 'plaza': ['Plaza', () => import('./versions/plaza/index.js')], 'deck-wall': ['Deck wall', () => import('./versions/deck-wall/index.js')], 'fisheye': ['Fisheye', () => import('./versions/fisheye/index.js')] };
const PREVIEW = import.meta.env.DEV || import.meta.env.MODE === 'preview'; // the bar for flicking between them isn't part of any of them

const site = document.getElementById('site'), canvas = document.getElementById('world'), base = new URL('./', document.baseURI).href;
// The music is the drone film's own soundtrack, copied out of it. If that copy ever goes missing, the film still has it.
const music = import.meta.env.MODE === 'preview' ? [[`${base}media/music.mp3`, 'audio/mpeg']] : [['/media/music.m4a', 'audio/mp4'], ['/media/video1.mp4', 'video/mp4']];
const app = createApp({ base, canvas, music }), worlds = {}; let up = null, turn = 0;

async function show(id) {
  const mine = ++turn, { default: look } = await LOOKS[id][1](); if (mine !== turn) return;
  site.classList.add('changing'); up?.leave?.(); document.querySelectorAll('#site > .page').forEach((p) => p.remove()); const page = el('div', { class: `page ${look.id}` }); site.append(page); site.dataset.look = look.id; up = look.build(app, page); const built = up;
  page.classList.add('dressing'); void page.offsetWidth; Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => page.classList.remove('dressing')); // laying it out is what sends for the fonts
  if (!app.rider) { const wait = el('p', { class: 'wait', role: 'status' }), off = app.listen((what, k) => { if (what === 'loading' && k) wait.textContent = `He’s on his way: ${Math.round(k * 100)}%`; if (what === 'ready' || what === 'flat') { wait.remove(); off(); } }); page.append(wait); }
  for (const a of document.querySelectorAll('#looks a')) if (a.hash === `#${id}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  try { const world = await app.show((b) => (worlds[id] ??= look.world(`${b}skate/`))); if (mine !== turn) return; world.page = built; if (app.picked) app.pick(app.picked.id); requestAnimationFrame(() => requestAnimationFrame(() => site.classList.remove('changing'))); } catch (e) { console.warn('no picture, just the page:', e); site.classList.add('flat'); site.classList.remove('changing'); }
}
const wanted = () => { const id = location.hash.slice(1); return LOOKS[id] ? id : Object.keys(LOOKS)[0]; };
if (PREVIEW) {
  const bar = el('nav', { id: 'looks', 'aria-label': 'Directions' }, el('span', {}, 'Four directions'), Object.entries(LOOKS).map(([id, [name]]) => el('a', { href: `#${id}` }, name)), el('button', { type: 'button', onclick: () => bar.remove() }, 'Hide this bar')); document.body.prepend(bar);
  addEventListener('keydown', (e) => { const id = Object.keys(LOOKS)[+e.key - 1]; if (id && !e.metaKey && !e.ctrlKey && !e.altKey) location.hash = id; });
}
addEventListener('hashchange', () => show(wanted())); show(wanted()); if (import.meta.env.DEV) window.app = app;
