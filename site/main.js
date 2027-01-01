import { createApp, el } from './app.js';
import { asked, inside } from './inside.js';
import blueHour from './versions/blue-hour/index.js';
import fisheye from './versions/fisheye/index.js';

// Two homepages that take turns. Which one this visit gets is settled in home.html, before anything's drawn. Both their pages are in here,
// and all of this, with its styles and its lettering, is written into the HTML by the build (vite.config.mjs). So the names are up as soon
// as that one file has arrived, and can be pressed while the street is still on its way. Nothing in here may need three.js, or share a file
// with what does: the build checks.
const site = document.getElementById('site'), canvas = document.getElementById('world'), root = document.documentElement.dataset, base = new URL('./', document.baseURI).href, look = { 'blue-hour': blueHour, fisheye }[root.look];
// The song is the drone film's, in a file of its own
const app = createApp({ base, canvas, smooth: root.look === 'fisheye', music: [[`${base}media/music.mp3`, 'audio/mpeg']] }); if (import.meta.env.DEV || import.meta.env.MODE === 'test') window.app = app; /* for trying things on it */ addEventListener('hashchange', () => location.reload());
for (const [what, gone] of [['webglcontextlost', true], ['webglcontextrestored', false]]) canvas.addEventListener(what, () => site.classList.toggle('flat', gone)); // the browser can take the picture away when it's short of memory

// What each street is made of, by the names the build gave it: { code, rest }. Its code is sent for at once, all together, and only then him
// and the ground, which are about as big again: that way he's on the line while the street is being built, instead of holding its code up
const FILES = __NYS_FILES__, sent = (window.nysSent = {}), kind = 'phone' in root ? 'phone' : 'large', hint = (rel, href, more) => new Promise((ok) => document.head.append(el('link', { rel, href, ...more, onload: ok, onerror: ok })));
async function street() {
  const mine = FILES?.[look.id]; if (!mine) return; await Promise.all(mine.code.map((f) => hint('modulepreload', f, { crossOrigin: '' }))); for (const f of mine[kind]) if (f.endsWith('.bin')) { if (!(f in sent)) (sent[f] = fetch(f)).catch(() => {}); } else hint('preload', f, { as: 'image', type: 'image/avif' }); // site/engine/files.js picks up what's been sent for, or, if it gets there first, says so. (A preload would do for that too, but Safari fetches it again)
}
// Next time it's the other one's turn, so once this one's settled, have that ready too
function next() { const other = FILES?.[look.id === 'fisheye' ? 'blue-hour' : 'fisheye']; if (other && !navigator.connection?.saveData) for (const f of [...other.code, ...other[kind]]) if (!(f in sent) && !document.querySelector(`link[href="${f}"]`)) hint('prefetch', f); }

const first = asked(); if (!first) { street(); void app.ready; }
const pause = () => new Promise((r) => setTimeout(r)); await pause(); // so that a tap, or a frame, can come in between: here, and below
const room = [site.clientWidth, site.clientHeight], page = el('div', { class: `page ${look.id} dressing` }), wait = el('p', { class: 'wait', role: 'status' }); site.dataset.look = look.id; site.append(page);
const built = look.build(app, page, room); page.append(wait);
const lettering = (s) => { const { fontWeight, fontFamily } = getComputedStyle(s); return document.fonts.load(`${fontWeight} 20px ${fontFamily}`, s.textContent); }; // it came with the page's styles, so this is only the moment it takes to open
const drawn = (async () => { for (const draw of built.later ?? []) { await pause(); draw(); } })(); await pause(); Promise.race([Promise.all([drawn, ...[...page.querySelectorAll('.item span')].map(lettering)]).catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(() => page.classList.remove('dressing'));
let far = 0, slow = false; const say = () => { if (slow) wait.textContent = `He’s on his way: ${Math.round(far * 100)}%`; }, patience = setTimeout(() => { slow = true; say(); }, 2500); app.listen((what, k) => { if (what === 'loading') { far = k; say(); } if (what === 'flat') done(); }); const done = () => { clearTimeout(patience); slow = false; wait.remove(); }; // only if it's taking a while
const over = inside(app, page, built); if (first) await over.arrive(first); // straight to /curl: Curl comes first, and the street once that's in

try {
  await app.show(look.world, built); done(); requestAnimationFrame(() => requestAnimationFrame(() => { site.classList.remove('changing'); setTimeout(() => site.classList.add('there'), 800); })); setTimeout(() => { over.ask(); next(); }, 2500);
} catch (e) { console.warn('no picture, just the page:', e); over.ask(); site.classList.add('flat'); site.classList.remove('changing'); again(e); }
// Something didn't arrive: the line dropped, or a new version went up just as this one was coming. So once more from the top, and the same one
// again, unless someone's already busy with it. (No 3D at all is a different sort of error, and nothing would change)
function again(e) { try { if (!(e instanceof TypeError) || app.pointed || app.picked || asked() || sessionStorage.getItem('nys-again')) return; sessionStorage.setItem('nys-again', '1'); setTimeout(() => { if (app.pointed || asked()) return; localStorage.setItem('nys-look', look.id === 'fisheye' ? 'blue-hour' : 'fisheye'); location.reload(); }, 3000); } catch { /* a private window: then it stays as it is */ } }
