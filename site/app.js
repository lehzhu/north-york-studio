// What both versions share: the canvas, the skater, the music, and what happens when you point at something.
import { byId, ITEMS } from './content.js';
import { board, lettering } from './engine/boards.js';
import { loadRider } from './engine/rider.js';
import { parallax } from './engine/parallax.js';
import { sound } from './engine/sound.js';
import { Stage } from './engine/stage.js';

export function createApp({ base, canvas, music }) {
  const listeners = new Set(), lean = parallax(), audio = sound(music), touch = matchMedia('(hover: none)'); let stage = null, rider = null, pointed = null, picked = null, soon = 0;
  const tell = (what, data) => { for (const f of listeners) f(what, data); };
  const app = {
    base, canvas, audio, lean, get pointed() { return pointed; }, get picked() { return picked; }, get stage() { return stage; }, get rider() { return rider; }, get paused() { return !!stage?.paused; },
    listen(f) { listeners.add(f); },
    // The mouse is on something, or has just left it. The words answer at once. He changes trick if you stay a moment, so crossing
    // the list on your way somewhere doesn't set him off, and he keeps at it after you've gone
    point(id) { const item = byId[id] ?? null; if (item === pointed) return; pointed = item; tell('point', item); clearTimeout(soon); if (item && item !== picked) soon = setTimeout(() => app.pick(id), 80); },
    pick(id, how) { const item = byId[id]; if (!item) return; picked = item; tell('pick', item); if (stage) rider.loop(item.trick, () => rider.deck(board(item.id)), how); }, // its board goes under his feet as he starts on it
    pause(want = !stage?.paused) { if (!stage) return; stage.paused = want; tell('pause', want); },
    async show(make) { const [world] = await Promise.all([make(base), app.ready]); rider.tee.value.set(world.tee ?? '#f3f1ea'); stage.show(world); return world; }, // make: builds the version's world
  };
  // No mouse to point with? Then he goes through the list himself, twice round each. A tap opens one, like any link
  const tour = (_, count) => { if (!touch.matches || count < (picked ? 2 : 1)) return; const next = ITEMS[(ITEMS.indexOf(picked) + 1) % ITEMS.length]; pointed = next; tell('point', next); app.pick(next.id, { patience: true }); };
  app.ready = (async () => { try {
    [rider] = await Promise.all([loadRider(`${base}skate/`, (got, all) => tell('loading', all ? Math.min(1, got / all) : null)), lettering()]); rider.deck(board('skate')); stage = new Stage(canvas, { rider, lean });
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60)), rest = ITEMS.map((q) => q.id), next = () => { const id = rest.shift(); if (!id) return; stage.gl.initTexture(board(id).map); idle(next); }; idle(next); // draw every board now, not when he changes onto it
    rider.on.trick = (name) => tell('trick', name); rider.on.done = tour; if (picked) app.pick(picked.id); tell('ready'); } catch (e) { tell('flat'); throw e; }
  })(); app.ready.catch(() => {});
  return app;
}

// ---- small things for building pages
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === null || v === undefined || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'role') e[k] = v; else e.setAttribute(k, v); } e.append(...kids.flat().filter((q) => q !== null && q !== undefined)); return e; };

// The list. Point at one (or tab to it) and he changes trick; click it and it opens. dress(q) says what goes inside each link.
// 'on' is the one being pointed at, 'riding' the one whose trick he's doing
export function list(app, dress = (q) => [el('span', { class: 'word' }, q.word), el('span', { class: 'say' }, q.say)], more = () => {}) {
  const items = {}; for (const q of ITEMS) {
    const a = (items[q.id] = el('a', { class: `item ${q.id}`, href: q.href, target: '_blank', rel: 'noopener', 'aria-label': `${q.word}. ${q.say}` }, ...dress(q))), mouse = (f) => (e) => { if (e.pointerType !== 'touch') f(); };
    a.addEventListener('pointerenter', mouse(() => app.point(q.id))); a.addEventListener('pointerleave', mouse(() => app.point(null))); a.addEventListener('pointerdown', () => app.point(q.id)); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) app.point(q.id); }); a.addEventListener('blur', () => app.point(null));
  }
  const mark = (what, q) => { for (const id in items) items[id].classList.toggle(what, id === q?.id); }; mark('on', app.pointed); mark('riding', app.picked);
  app.listen((what, q) => { if (what === 'point') mark('on', q); if (what === 'pick') mark('riding', q); more(what, q); }); return items;
}

// A speaker and a pause sign. The speaker's the one from the drone page
const SIGNS = { quiet: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22.5 9.5-5 5m0-5 5 5"/>', loud: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>', pause: '<path d="M8.5 5.5v13m7-13v13"/>', play: '<path d="M7.5 5v14L19 12z"/>' };
export function switches(app) {
  const make = (press) => el('button', { type: 'button', class: 'switch', onclick: press }), show = (b, sign, label, down) => { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SIGNS[sign]}</svg>`; b.dataset.sign = sign; b.setAttribute('aria-label', label); if (down !== undefined) b.setAttribute('aria-pressed', down); };
  const speaker = make(() => app.audio.toggle()), pause = make(() => app.pause()); app.audio.change((on) => show(speaker, on ? 'loud' : 'quiet', 'Music', on)); show(pause, 'pause', 'Pause'); app.listen((what, still) => { if (what === 'pause') show(pause, still ? 'play' : 'pause', still ? 'Play' : 'Pause'); }); return el('div', { class: 'switches' }, speaker, pause);
}
