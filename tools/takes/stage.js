// Runs inside the game's own page. Plays a script of keys and mouse flicks through the real physics on an endless
// flat plane (plus whatever ramp or rail a take asks for) and writes down every joint, 60 times a second.
import { BONES } from '/src/pose.js';
import { PARK, GRINDS } from '/src/park.js';
import { seg } from '/src/parks/shape.js';
import { takeHeard } from '/src/audio.js';
import { key, move, btn } from '/tools/play-check.js';
const X = 600, Z0 = -100, H = 1 / 240, KEEP = GRINDS.length;
Object.assign(PARK, { xMin: -4000, xMax: 4000, zMin: -4000, zMax: 4000 });
const EVERY = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'Space', 'ShiftLeft', 'KeyZ'];
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const T = window.__scene.position.constructor, Q = window.__rider.quaternion.constructor, M = window.__rider.matrixWorld.constructor;
const p = new T(), q = new Q(), s = new T(), m = new M(); let bones = null;
function stand() {
  const rider = window.__rider, board = window.__board, real = window.__real, f = [];
  rider.updateMatrixWorld(true); bones ??= BONES.map((n) => real.root.getObjectByName(n));
  f.push(rider.position.x - X, rider.position.y, rider.position.z - Z0, ...rider.quaternion.toArray());
  m.copy(rider.matrixWorld).invert().multiply(board.matrixWorld).decompose(p, q, s); f.push(...p.toArray(), ...q.toArray());
  f.push(...bones[0].position.toArray()); for (const b of bones) f.push(...b.quaternion.toArray());
  for (const o of real.shoes) f.push(...o.position.toArray(), ...o.quaternion.toArray());
  return f;
}
export function play({ v = 3.4, keys = [], long = 2400, surface = null, rails = [], seed = 1, settle = 1.5 }) {
  const { S, B } = window; Math.random = dice(seed);
  window.__setHeight(surface ? new Function('x', 'z', `const X=${X}, Z=${Z0}; x-=X; z-=Z; ${surface}`) : () => 0);
  GRINDS.length = KEEP; for (const r of rails) GRINDS.push(seg(r.kind || 'rail', X + r.a[0], r.a[1], Z0 + r.a[2], X + r.b[0], r.b[1], Z0 + r.b[2]));
  for (const k of EVERY) key(k, false); btn(0, false); btn(2, false);
  S.air = true; window.__respawn(X, Z0, 0, v); S.line = []; S.turn = 0; S.charging = false; S.charge = 0;
  // stand on it for a moment at this speed, so the body has settled before the take starts
  for (let i = 0; i < settle * 60; i++) { for (let k = 0; k < 4; k++) window.__step(H); S.v = v; S.x = X; S.z = Z0; window.__sync(1 / 60); }
  S.v = v; S.x = X; S.z = Z0; takeHeard();
  const todo = keys.flatMap((e) => { if (e[1] !== 'flick') return [e]; const n = Math.max(2, Math.round(e[3] / 16)); return Array.from({ length: n }, (_, i) => [e[0] + (i * e[3]) / n, 'flick', e[2] / n, (e[4] || 0) / n]); }).sort((a, b) => a[0] - b[0]);
  const frames = [], info = [], sound = [], names = []; let t = 0, why = '';
  for (let f = 0; t < long; f++) {
    frames.push(stand()); info.push([+S.v.toFixed(3), S.air ? 1 : 0, S.grind ? 1 : 0, +(S.gs || 0).toFixed(3), +(S.push || 0).toFixed(3)]);
    for (let i = 0; i < 4; i++) {
      while (todo.length && todo[0][0] <= t) { const [, what, a, b] = todo.shift(); if (what === 'down') key(a, true); else if (what === 'up') key(a, false); else if (what === 'rear') key('KeyE', a); else if (what === 'right') btn(2, a); else move(a, b || 0); }
      window.__step(H); t += 1000 / 240; for (const l of S.line) if (!names.includes(l.n)) names.push(l.n);
      if (S.bailT > 0 || S.off) { why = S.why || 'stepped off'; break; }
    }
    window.__sync(1 / 60); const h = takeHeard(); for (const e of h.ev) sound.push([f + 1, ...e]); if (why) break;
  }
  for (const k of EVERY) key(k, false); btn(0, false); btn(2, false);
  return { frames, info, sound, names, why, bones: BONES };
}
window.__stage = { play };
