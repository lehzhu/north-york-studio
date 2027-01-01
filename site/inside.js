// A project opens right here, over the street: its own site in a frame, under a bar that closes it or gives it a tab of its own. The
// street stops while it's open, so a game gets the whole machine. It has an address, like /curl, so Back closes it and you can link to it.
import { el, icon } from './app.js';
import { byId, ITEMS } from './content.js';

const ASKS = 'autoplay; fullscreen; gamepad; clipboard-read; clipboard-write; web-share; screen-wake-lock; accelerometer; gyroscope; magnetometer; geolocation'; // what they'd be allowed to ask for in a tab of their own
export const asked = () => ITEMS.find((q) => location.pathname === `/${q.id}`);

// look: what each version adds. poster(q): what's in the frame's place until the site turns up. name(q): what the bar calls it.
// from(link, box): where the poster starts out, before it fills the box
export function inside(app, page, look) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), colour = document.querySelector('meta[name="theme-color"]'), plain = document.title; let now = null, can = null, asking = null, closing = null;
  // Which of them can open here. Nobody needs to know that until the street's up, or someone goes for a name. No answer: every project gets its own tab
  const ask = () => (asking ??= (import.meta.env.MODE === 'preview' ? Promise.resolve([]) : fetch('/frames.json').then((r) => r.json()).catch(() => [])).then((ids) => { can = new Set(ids); }));

  // grow: from its place on the page, or (if you came straight here) already open
  function open(q, { push = true, grow = true } = {}) {
    if (now?.q === q) return now.there; if (now) shut(false); closing?.();
    const link = page.querySelector(`a.${q.id}`), poster = look.poster(q), frame = el('iframe', { title: q.word, allow: ASKS, src: q.href }), room = el('div', { class: 'room' }, poster, frame);
    const bar = el('div', { class: 'bar' }, look.name(q), el('a', { class: 'switch', href: q.href, target: '_blank', rel: 'noopener', 'aria-label': `Open ${q.word} in its own tab`, innerHTML: icon('out'), onclick: () => leave() }), el('button', { type: 'button', class: 'switch', 'aria-label': `Close ${q.word}`, innerHTML: icon('shut'), onclick: () => leave() }));
    const root = el('div', { class: 'inside', role: 'dialog', 'aria-modal': 'true', 'aria-label': q.word, onkeydown: (e) => { if (e.key === 'Escape') leave(); } }, bar, room); if (push) history.pushState(null, '', `/${q.id}${location.hash}`);
    let came; now = { q, root, poster, frame, link, push, length: history.length, was: colour.content, there: new Promise((r) => { came = r; }) }; now.came = came; page.append(root); for (const e of page.children) if (e !== root) e.inert = true;
    app.audio.hush(true); document.title = `${q.word} | ${plain}`; colour.content = getComputedStyle(bar).backgroundColor;
    const mine = now, take = () => { if (now === mine && !bar.contains(document.activeElement)) frame.focus(); }; frame.addEventListener('load', () => { came(); take(); }); setTimeout(came, 8000);
    const ready = () => { if (now !== mine) return; frame.style.visibility = ''; take(); app.stage?.hold(true); app.held = true; }; if (!grow || calm.matches) { ready(); return now.there; }
    frame.style.visibility = 'hidden'; bar.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); poster.animate(look.from(link, poster.getBoundingClientRect()), { duration: 420, easing: 'cubic-bezier(.3, .7, .2, 1)' }).finished.then(ready, () => {}); return now.there;
  }
  // The game goes at once, and its sound with it. What's left shrinks back to where it came from
  function shut(slowly = true) {
    if (!now) return; const { root, poster, frame, link, was, came } = now; now = null; came(); for (const e of page.children) e.inert = false; app.held = false; app.stage?.hold(false); app.audio.hush(false); document.title = plain; colour.content = was;
    for (const a of poster.getAnimations()) a.cancel(); const box = poster.getBoundingClientRect(); frame.remove(); link.focus({ preventScroll: true }); link.blur(); if (!slowly || calm.matches) return root.remove(); root.inert = true; root.classList.add('leaving');
    const back = poster.animate(look.from(link, box), { duration: 340, easing: 'cubic-bezier(.5, 0, .5, 1)', direction: 'reverse', fill: 'forwards' }), done = () => { root.remove(); if (closing === done) closing = null; }; closing = done; back.finished.then(done, done);
  }
  // Closed from the bar, so take it out of the address too. If the site inside has moved about since, going back would only undo that
  function leave() { if (!now) return; const { push, length } = now; shut(); if (push && history.length === length && length < 50) history.back(); else history.replaceState(null, '', `/${location.hash}`); }

  addEventListener('popstate', () => { const q = asked(); if (q) ask().then(() => { if (can.has(q.id) && asked() === q) open(q, { push: false }); }); else shut(); });
  // pressed before the answer's here? Then it opens when it is, in here or, if it has to, in its own tab (or this one, if the browser won't have that)
  app.open = (id) => { const q = byId[id]; if (can) return can.has(id) && (open(q), true); ask().then(() => { if (can.has(id)) return open(q); const tab = window.open(q.href, '_blank'); if (tab) tab.opener = null; else location.assign(q.href); }); return true; };
  app.near = ask; return { ask, arrive: (q) => { ask(); return open(q, { push: false, grow: false }); } };
}
