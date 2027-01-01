import { createApp, el } from './app.js';
import { asked, inside } from './inside.js';

// Two homepages that take turns. Which one this visit gets is settled in home.html, before anything's drawn; only that one is loaded.
// First its page, which is small: the names are up, and can be pressed, while the street is still on its way.
const LOOKS = { 'blue-hour': () => import('./versions/blue-hour/index.js'), fisheye: () => import('./versions/fisheye/index.js') };
const site = document.getElementById('site'), canvas = document.getElementById('world'), base = new URL('./', document.baseURI).href;
// The song is the drone film's, in a file of its own
const app = createApp({ base, canvas, smooth: document.documentElement.dataset.look === 'fisheye', music: [[`${base}media/music.mp3`, 'audio/mpeg']] }); if (import.meta.env.DEV) window.app = app; addEventListener('hashchange', () => location.reload());
for (const [what, gone] of [['webglcontextlost', true], ['webglcontextrestored', false]]) canvas.addEventListener(what, () => site.classList.toggle('flat', gone)); // the browser can take the picture away when it's short of memory
const first = asked(); if (!first) { window.nysStreet?.(); void app.ready; } // the page is as good as here by now, so the street can have the line

const { default: look } = await LOOKS[document.documentElement.dataset.look](), page = el('div', { class: `page ${look.id} dressing` }), wait = el('p', { class: 'wait', role: 'status' }); site.dataset.look = look.id; site.append(page);
const built = look.build(app, page); page.append(wait); app.listen((what, k) => { if (what === 'loading') wait.textContent = `He’s on his way: ${Math.round(k * 100)}%`; if (what === 'flat') wait.remove(); });
const lettering = (s) => { const { fontWeight, fontFamily } = getComputedStyle(s); return document.fonts.load(`${fontWeight} 20px ${fontFamily}`, s.textContent); }; // it came with the page's styles, so this is only the moment it takes to open
Promise.race([Promise.all([...page.querySelectorAll('.item span')].map(lettering)).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(() => page.classList.remove('dressing'));
const over = inside(app, page, built); if (first) await over.arrive(first); // straight to /curl: Curl comes first, and the street once that's in

try {
  await app.show(look.world, built); wait.remove(); requestAnimationFrame(() => requestAnimationFrame(() => { site.classList.remove('changing'); setTimeout(() => site.classList.add('there'), 800); })); setTimeout(next, 4000);
} catch (e) { console.warn('no picture, just the page:', e); site.classList.add('flat'); site.classList.remove('changing'); }

// Next time it's the other one's turn, so once this one's settled, have that ready too
function next() {
  const other = window.nysNext; if (other && !navigator.connection?.saveData) for (const [href, , leaves] of [...other.page, ...other.street, ...other['phone' in document.documentElement.dataset ? 'phone' : 'large']]) if (!leaves && !document.querySelector(`link[href="${href}"]`)) document.head.append(el('link', { rel: 'prefetch', href }));
}
