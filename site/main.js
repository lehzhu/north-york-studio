import './site.css';
import { createApp, el } from './app.js';
import { asked, inside } from './inside.js';

// Two homepages that take turns. Which one this visit gets is settled in home.html, before anything's drawn; only that one is loaded.
const LOOKS = { 'blue-hour': () => import('./versions/blue-hour/index.js'), fisheye: () => import('./versions/fisheye/index.js') };
const site = document.getElementById('site'), canvas = document.getElementById('world'), base = new URL('./', document.baseURI).href;
// The song is the drone film's, in a file of its own
const app = createApp({ base, canvas, smooth: document.documentElement.dataset.look === 'fisheye', music: [[`${base}media/music.mp3`, 'audio/mpeg']] }); if (import.meta.env.DEV) window.app = app; addEventListener('hashchange', () => location.reload());
for (const [what, gone] of [['webglcontextlost', true], ['webglcontextrestored', false]]) canvas.addEventListener(what, () => site.classList.toggle('flat', gone)); // the browser can take the picture away when it's short of memory
const first = asked(); if (!first) void app.ready;

const { default: look } = await LOOKS[document.documentElement.dataset.look](), page = el('div', { class: `page ${look.id} dressing` }), wait = el('p', { class: 'wait', role: 'status' }); site.dataset.look = look.id; site.append(page);
const built = look.build(app, page); page.append(wait); app.listen((what, k) => { if (what === 'loading' && k) wait.textContent = `He’s on his way: ${Math.round(k * 100)}%`; if (what === 'ready' || what === 'flat') wait.remove(); });
void page.offsetWidth; Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => page.classList.remove('dressing')); // laying it out is what sends for the fonts
const over = inside(app, page, built); if (first) await over.arrive(first); // straight to /curl: Curl comes first, and the street once that's in
try { const world = await app.show((b) => look.world(`${b}skate/`)); world.page = built; app.stage.size(); app.stage.weigh(); requestAnimationFrame(() => requestAnimationFrame(() => site.classList.remove('changing'))); } catch (e) { console.warn('no picture, just the page:', e); site.classList.add('flat'); site.classList.remove('changing'); }
