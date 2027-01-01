// What both versions share: the canvas, the skater, the music, and what happens when you point at something.
import { byId, ITEMS } from './content.js';
import { parallax } from './engine/parallax.js';
import { sound } from './engine/sound.js';
import { SKIES, TIMES, toronto } from './engine/toronto.js';

export function createApp({ base, canvas, music, smooth }) { // smooth: whether anything's drawn straight onto the canvas that has edges
  const listeners = new Set(), lean = parallax(), audio = sound(music), air = toronto(new URL('weather.json', base).href), touch = matchMedia('(hover: none)'); let stage = null, rider = null, pointed = null, picked = null, soon = 0, ready = null, brush = 0; // the stage and the rider come later: three.js is most of the download, and the page doesn't wait for it
  const tell = (what, data) => { for (const f of listeners) f(what, data); };
  const app = {
    base, canvas, audio, lean, air, held: false, open: () => false, near() {}, // near: someone's going for a name. Both are inside.js's to fill in
    get pointed() { return pointed; }, get picked() { return picked; }, get stage() { return stage; }, get rider() { return rider; }, get paused() { return !!stage?.paused; },
    listen(f) { listeners.add(f); },
    // The mouse is on something, or has just left it. The name answers at once. He changes trick if you stay a moment, so crossing
    // the list on your way somewhere doesn't set him off, and he keeps at it after you've gone
    point(id) { const item = byId[id] ?? null; if (item === pointed) return; pointed = item; tell('point', item); if (item) app.near(); clearTimeout(soon); if (item && item !== picked) soon = setTimeout(() => app.pick(id), 80); },
    pick(id, how) { const item = byId[id]; if (!item) return; picked = item; tell('pick', item); if (stage?.still) app.paint(); else rider?.loop(item.trick, how); },
    pause(want = !(stage?.paused || stage?.still)) { if (!stage) return; if (stage.still) { if (want) return; stage.sure = true; app.limit('light'); stage.crisp(false); } stage.paused = want; tell('pause', want); }, // pressing play on a picture sets it going, whatever the machine makes of it
    // The menu's open, so nobody's watching him: he waits
    rest(on) { if (stage) stage.rest = on; },
    // Another time of day, or weather, has been saved. It's got ready under a picture of how it was, and what comes back lifts that off.
    // Never quicker than the loading sign takes to be seen
    async weather(want) { if (!stage?.up) { air.set(want); air.jump(); return async () => {}; } stage.rest = true; const [lift] = await Promise.all([stage.under(() => { air.set(want); air.jump(); }), new Promise((r) => setTimeout(r, 500))]); return lift; },
    // Less is asked of a machine that can't keep up (stage.js)
    limit(tier) { stage.tier = tier; stage.still = tier === 'still'; air.plain = tier !== 'full'; if (air.plain) { air.set(); air.jump(); } tell('limit', tier); tell('pause', stage.still || stage.paused); if (stage.still) { stage.crisp(); app.paint(); } },
    paint() { clearTimeout(brush); brush = setTimeout(() => { if (stage.still && !stage.held) stage.picture((picked ?? ITEMS[0]).trick); }, 30); }, // the picture, of whatever he's been asked for. The name you're pointing at lights up first
    // make: sends for the version's street and builds it. page: what its page gave back
    async show(make, page) {
      const [build, { board, him }] = await Promise.all([make(), app.ready]), world = await build();
      const here = Promise.all([him.here, air.ready]).then(async ([r]) => { r.tee.value.set(world.tee ?? '#f3f1ea'); r.ride(await board()); return r; }); here.catch(() => {}); await stage.show(world, { takes: him.takes, here }, page); rider.rest().then(() => { if (stage.still) app.paint(); }, () => {}); return world;
    },
  };
  // No mouse to point with? Then he goes through the list himself, twice round each. A tap opens one, like any link
  const tour = (_, count) => { if (!touch.matches || rider.wait || count < (picked ? 2 : 1)) return; const next = ITEMS[(ITEMS.indexOf(picked) + 1) % ITEMS.length]; pointed = next; tell('point', next); app.pick(next.id, { patience: true }); };
  // him: what he can do, and a promise of himself, because the street can get on without him for a while (rider.js)
  const fetching = async () => { try {
    const { Stage, board, loadRider } = await import('./engine/index.js'); await new Promise((r) => setTimeout(r)); stage = new Stage(canvas, { lean, air, smooth }); stage.limit = app.limit; stage.hold(app.held);
    const him = loadRider((got, all) => tell('loading', got / all)); him.here.then((r) => { rider = r; r.on.trick = (name) => tell('trick', name); r.on.done = tour; if (picked) app.pick(picked.id); tell('ready'); }, () => tell('flat')); return { board, him };
  } catch (e) { tell('flat'); throw e; } }; Object.defineProperty(app, 'ready', { get() { if (!ready) { ready = fetching(); ready.catch(() => {}); } return ready; } }); // he's sent for the first time anyone asks
  return app;
}

// ---- small things for building pages
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === null || v === undefined || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'role') e[k] = v; else e.setAttribute(k, v); } e.append(...kids.flat().filter((q) => q !== null && q !== undefined)); return e; };

// The list. Point at one (or tab to it) and he changes trick; click it and it opens, here if it can (inside.js). inside: the class its name gets.
// 'on' is the one being pointed at, 'riding' the one whose trick he's doing
export function list(app, inside = 'word', more = () => {}) {
  const items = {}; for (const q of ITEMS) {
    const a = (items[q.id] = el('a', { class: `item ${q.id}`, href: q.href, target: '_blank', rel: 'noopener' }, el('span', { class: inside }, q.word))), mouse = (f) => (e) => { if (e.pointerType !== 'touch') f(); };
    a.addEventListener('pointerenter', mouse(() => app.point(q.id))); a.addEventListener('pointerleave', mouse(() => app.point(null))); a.addEventListener('pointerdown', () => app.point(q.id)); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) app.point(q.id); }); a.addEventListener('blur', () => app.point(null));
    a.addEventListener('click', (e) => { if (!e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && app.open(q.id)) e.preventDefault(); });
  }
  const mark = (what, q) => { for (const id in items) items[id].classList.toggle(what, id === q?.id); }; mark('on', app.pointed); mark('riding', app.picked);
  app.listen((what, q) => { if (what === 'point') mark('on', q); if (what === 'pick') mark('riding', q); more(what, q); }); return items;
}

// The switches: a speaker, a pause sign, the weather, and a half-dark circle if the page can go dark. The speaker's the one from the drone page
const CLOUD = '<path d="M7.2 17.5h9.6a3.9 3.9 0 0 0 .5-7.77A5.4 5.4 0 0 0 6.9 8.7a4.4 4.4 0 0 0 .3 8.8z"/>', UP = '<path d="M7.4 14h9.4a3.6 3.6 0 0 0 .4-7.18A5 5 0 0 0 7.6 6a4 4 0 0 0-.2 8z"/>';
const SIGNS = { quiet: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22.5 9.5-5 5m0-5 5 5"/>', loud: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>', pause: '<path d="M8.5 5.5v13m7-13v13"/>', play: '<path d="M7.5 5v14L19 12z"/>', out: '<path d="M13.5 5H19v5.5M19 5l-8.2 8.2M10.5 6.5H7A1.8 1.8 0 0 0 5.2 8.3V17A1.8 1.8 0 0 0 7 18.8h8.7a1.8 1.8 0 0 0 1.8-1.8v-3.5"/>', shut: '<path d="m6.2 6.2 11.6 11.6m0-11.6L6.2 17.8"/>', half: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8v16.4a8.2 8.2 0 0 0 0-16.4z" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4.1"/><path d="M12 2.6v2.2m0 14.4v2.2M2.6 12h2.2m14.4 0h2.2M5.4 5.4l1.5 1.5m10.2 10.2 1.5 1.5m0-13.2-1.5 1.5M6.9 17.1l-1.5 1.5"/>', moon: '<path d="M20 14.2A8.2 8.2 0 1 1 9.8 4a6.6 6.6 0 0 0 10.2 10.2z"/>', cloud: CLOUD, rain: `${UP}<path d="m8.6 17.4-1.2 3m5.2-3-1.2 3m5.2-3-1.2 3"/>`, snow: `${UP}<path d="M8 18v.01M12 18v.01M16 18v.01M10 21v.01M14 21v.01" stroke-width="2.6"/>`, fog: '<path d="M4 8.2h11m3.4 0H20M4 12.4h3.2m3.4 0H20M4 16.6h9.4m3.4 0H20"/>' };
export const icon = (sign) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SIGNS[sign]}</svg>`;
export function switches(app, dark) { // dark(on): called when someone changes it. home.html puts it back the way they left it
  const make = (press) => el('button', { type: 'button', class: 'switch', onclick: press }), show = (b, sign, label, down) => { b.innerHTML = icon(sign); b.dataset.sign = sign; b.setAttribute('aria-label', label); if (down !== undefined) b.setAttribute('aria-pressed', down); };
  const speaker = make(() => app.audio.toggle()), pause = make(() => app.pause()); app.audio.change((on) => show(speaker, on ? 'loud' : 'quiet', 'Music', on)); show(pause, 'pause', 'Pause'); app.listen((what, still) => { if (what === 'pause') show(pause, still ? 'play' : 'pause', still ? 'Play' : 'Pause'); if (what === 'flat') pause.hidden = true; }); const all = el('div', { class: 'switches' }, speaker, pause, outside(app, make, show)); if (!dark) return all;
  const root = document.documentElement, half = make(() => { const on = root.toggleAttribute('data-dark'); try { if (on) localStorage.setItem('nys-dark', '1'); else localStorage.removeItem('nys-dark'); } catch { /* it lasts till they leave */ } said(on); dark(on); }), said = (on) => { show(half, 'half', 'Dark mode', on); document.querySelector('meta[name="theme-color"]').content = on ? '#000000' : '#ffffff'; }; said(root.hasAttribute('data-dark')); all.append(half); return all;
}
// What it's like out. The sign says it; hover, and you can leave it as it really is in Toronto, or have any time of day and any
// weather. The street waits while this is open, and nothing changes until you press Save
function outside(app, make, show) {
  const { air } = app, as = () => ({ time: air.time, sky: air.sky }); let draft = null, busy = false, touch = false, soon = 0, bye = 0; // draft: what's been picked, and not saved
  const say = (n, what) => el('button', { type: 'button', class: 'choice', onclick: () => choose(what, n) }, n), live = say('Live', 'live'), now = el('small'), times = Object.keys(TIMES).map((n) => say(n, 'time')), skies = Object.keys(SKIES).map((n) => say(n, 'sky')), group = (name, kids) => el('div', { class: 'group', role: 'group', 'aria-label': name }, el('span', {}, name), el('div', {}, kids));
  const sign = make((e) => { if (touch || !e.detail) open(!isOpen()); }), save = el('button', { type: 'button', class: 'save', onclick: () => keep() }, 'Save'); // a mouse only has to be over the sign. A finger or the Enter key opens and shuts it
  const menu = el('div', { class: 'menu' }, el('div', { class: 'card' }, el('div', { class: 'group now' }, live, now), group('Time of day', times), group('Weather', skies), el('div', { class: 'foot' }, el('a', { href: 'https://weather.gc.ca/en/location/index.html?coords=43.655,-79.383', target: '_blank', rel: 'noopener' }, 'Weather from Environment Canada'), save))), box = el('div', { class: 'outside' }, sign, menu);
  const isOpen = () => box.classList.contains('open'), put = (on) => { box.classList.toggle('open', on); sign.setAttribute('aria-expanded', on); };
  const place = () => { menu.style.translate = ''; const q = menu.firstChild.getBoundingClientRect(), m = 12; menu.style.translate = `${Math.max(m - q.left, Math.min(0, innerWidth - m - q.right))}px ${Math.min(0, innerHeight - m - q.bottom)}px`; }; // all of it on screen, in any window
  const mark = () => { const d = draft ?? as(); live.setAttribute('aria-pressed', !d.time && !d.sky); for (const [list, on] of [[times, d.time], [skies, d.sky]]) for (const b of list) b.setAttribute('aria-pressed', b.textContent === on); save.disabled = !draft || busy; };
  function choose(what, n) { if (busy) return; const d = draft ?? as(); draft = what === 'live' ? { time: null, sky: null } : { ...d, [what]: d[what] === n ? null : n }; if (draft.time === air.time && draft.sky === air.sky) draft = null; mark(); }
  function open(on) { clearTimeout(bye); if (busy || on === isOpen()) return; clearTimeout(soon); draft = null; if (on) soon = setTimeout(() => app.rest(true), 150); else app.rest(false); put(on); if (on) place(); mark(); } // passing over it doesn't stop him
  async function keep() {
    if (!draft || busy) return; clearTimeout(soon); busy = true; mark(); save.classList.add('loading'); save.setAttribute('aria-label', 'Loading'); const lift = await app.weather(draft);
    save.classList.remove('loading'); save.removeAttribute('aria-label'); busy = false; draft = null; put(false); mark(); if (document.activeElement === document.body || box.contains(document.activeElement)) sign.focus({ preventScroll: true }); await lift(); if (!isOpen()) app.rest(false);
  }
  const mouse = (f) => (e) => { if (e.pointerType === 'mouse') f(); }; box.addEventListener('pointerenter', mouse(() => open(true))); box.addEventListener('pointerleave', mouse(() => { if (!draft) bye = setTimeout(() => open(false), 120); })); // it stays while there's something to save
  sign.addEventListener('pointerdown', (e) => { touch = e.pointerType !== 'mouse'; }); addEventListener('pointerdown', (e) => { if (!box.contains(e.target)) open(false); }); box.addEventListener('focusout', ({ relatedTarget: to }) => { if (!touch && !box.contains(to) && (to || (!draft && !box.matches(':hover')))) open(false); }); box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); sign.focus(); } }); put(false);
  app.listen((what, tier) => { if (what === 'limit') box.hidden = tier !== 'full'; if (what === 'flat') box.hidden = true; }); // nothing to change, or no strength to
  air.change(() => {
    const w = air.sky ? air.sky.toLowerCase() : /snow|flurr|pellet/i.test(air.words) ? 'snow' : /rain|drizzle|thunder|shower|hail/i.test(air.words) ? 'rain' : /fog|mist|haze|smoke/i.test(air.words) ? 'fog' : /cloudy|overcast/i.test(air.words) && !/partly/i.test(air.words) ? 'cloudy' : 'clear';
    show(sign, w === 'clear' ? (air.night ? 'moon' : 'sun') : w === 'cloudy' ? 'cloud' : w, `Weather and time of day: ${air.live ? 'live from Toronto' : [air.time, air.sky].filter(Boolean).join(', ')}`); mark(); now.textContent = air.words ? `Toronto, ${air.temp}°, ${air.words.toLowerCase()}` : 'Toronto time';
  }); return box;
}
