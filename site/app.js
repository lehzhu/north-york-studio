// What every direction shares: the canvas, the skater, the music, and what happens when something's picked.
import { ALL, byId } from './content.js';
import { board, lettering } from './engine/boards.js';
import { loadRider } from './engine/rider.js';
import { parallax } from './engine/parallax.js';
import { sound } from './engine/sound.js';
import { Stage } from './engine/stage.js';

export function createApp({ base, canvas, music }) {
  const listeners = new Set(), lean = parallax(), audio = sound(music); let stage = null, rider = null, picked = null, waiting = null, view = null;
  const tell = (what, data) => { for (const f of listeners) f(what, data); };
  const app = {
    base, canvas, audio, lean, get picked() { return picked; }, get stage() { return stage; }, get rider() { return rider; }, get paused() { return !!stage?.paused; },
    listen(f) { listeners.add(f); return () => listeners.delete(f); },
    // pick something: its board goes under his feet and he does its trick
    pick(id) {
      const item = byId[id]; if (!item) return; picked = item; tell('pick', item); if (!rider || !stage) { waiting = id; return; }
      rider.deck(board(view?.deckFor?.(item) ?? item.id)); view?.picked?.(item); if (stage.calm.matches || stage.paused) rider.still(item.trick); else rider.trick(item.trick);
    },
    drop() { picked = null; tell('pick', null); view?.picked?.(null); },
    pause(want = !stage?.paused) { if (!stage) return; stage.paused = want; tell('pause', want); },
    async show(make) { // make: builds the direction's world
      const [world] = await Promise.all([make(base), app.ready]); view = world; rider.look(world.look?.(rider)); rider.tee.value.set(world.tee ?? '#f3f1ea'); rider.rate = 1; rider.makeProp = (name, take) => { const g = world.props(name, take); world.scene.add(g); return g; }; rider.prop?.object.removeFromParent(); rider.prop = null; stage.show(world); return world;
    },
  };
  app.ready = (async () => { try {
    [rider] = await Promise.all([loadRider(`${base}skate/`, (got, all) => tell('loading', all ? Math.min(1, got / all) : null)), lettering()]); rider.deck(board('skate')); stage = new Stage(canvas, { rider, lean, sound: audio }); if (stage.calm.matches) rider.still('cruise');
    rider.on.trick = (name) => tell('trick', ALL.find((q) => q.trick === name)); rider.on.land = () => tell('land', picked); if (waiting) { const id = waiting; waiting = null; setTimeout(() => app.pick(id), 400); } tell('ready'); } catch (e) { tell('flat'); throw e; }
  })(); app.ready.catch(() => {});
  return app;
}

// ---- small things for building pages
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === null || v === undefined || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'role') e[k] = v; else e.setAttribute(k, v); } e.append(...kids.flat().filter((q) => q !== null && q !== undefined)); return e; };
export const link = ([text, href]) => el('a', { href, ...(href.startsWith('http') && { target: '_blank', rel: 'noopener' }) }, text);
export const links = (item) => [item.go, ...(item.more ?? [])].map(link);
// two plain switches every direction needs somewhere
export function switches(app, words = { music: ['Music off', 'Music on'], move: ['Pause', 'Play'] }) {
  const m = el('button', { type: 'button', class: 'music', 'data-sound': '', onclick: () => app.audio.toggle() }), p = el('button', { type: 'button', class: 'pause', onclick: () => app.pause() }); app.audio.change((on) => { m.textContent = words.music[+on]; m.setAttribute('aria-pressed', on); });
  const say = (q) => { p.textContent = words.move[+q]; }; say(false); const off = app.listen((what, q) => { if (what === 'pause') say(q); }); for (const b of [m, p]) b.classList.add('switch'); return { music: m, pause: p, off };
}
