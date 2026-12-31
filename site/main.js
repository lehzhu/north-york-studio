import './site.css';
import { createApp, el } from './app.js';
import { asked, inside } from './inside.js';

// Two homepages that take turns. Which one this visit gets is settled in home.html, before anything's drawn; only that one is loaded.
const LOOKS = { 'blue-hour': () => import('./versions/blue-hour/index.js'), fisheye: () => import('./versions/fisheye/index.js') };
const site = document.getElementById('site'), canvas = document.getElementById('world'), base = new URL('./', document.baseURI).href;
// The music is the drone film's own soundtrack, copied out of it. If that copy ever goes missing, the film still has it.
const music = import.meta.env.MODE === 'preview' ? [[`${base}media/music.mp3`, 'audio/mpeg']] : [['/media/music.m4a', 'audio/mp4'], ['/media/video1.mp4', 'video/mp4']];
const app = createApp({ base, canvas, music }); if (import.meta.env.DEV) window.app = app; addEventListener('hashchange', () => location.reload());
const first = asked(); if (!first) void app.ready;

const { default: look } = await LOOKS[document.documentElement.dataset.look](), page = el('div', { class: `page ${look.id} dressing` }), wait = el('p', { class: 'wait', role: 'status' }); site.dataset.look = look.id; site.append(page);
const built = look.build(app, page); page.append(wait); app.listen((what, k) => { if (what === 'loading' && k) wait.textContent = `He’s on his way: ${Math.round(k * 100)}%`; if (what === 'ready' || what === 'flat') wait.remove(); });
void page.offsetWidth; Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => page.classList.remove('dressing')); // laying it out is what sends for the fonts
const over = inside(app, page, built); if (first) await over.arrive(first); // straight to /curl: Curl comes first, and the street once that's in
try { const world = await app.show((b) => look.world(`${b}skate/`)); world.page = built; app.stage.size(); requestAnimationFrame(() => requestAnimationFrame(() => site.classList.remove('changing'))); } catch (e) { console.warn('no picture, just the page:', e); site.classList.add('flat'); site.classList.remove('changing'); }
