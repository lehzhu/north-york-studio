// The skater. Nothing here works out how to skate: every movement was performed in North York Skate, by its own physics, and
// written down sixty times a second (see tools/takes). This plays those takes back in a loop that never ends: the trick, a push to
// get the speed back, the trick again. It says how far he rolled, so the world goes past at exactly the speed his foot is pushing
// it, and it lays the course ahead: whatever he does the trick on, arriving over and over, just when he needs it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import TAKES from '../skater/takes.json';
import { HIM, TRICKS, open } from './files.js';

const clamp = THREE.MathUtils.clamp, smooth = (w) => w * w * (3 - 2 * w), SHIRT = [87 / 255, 88 / 255, 92 / 255];
const sample = (list, x) => { const i = clamp(x, 0, list.length - 1), a = Math.floor(i), b = Math.min(list.length - 1, a + 1); return list[a] + (list[b] - list[a]) * (i - a); };

const FIRST = 'kickflip', PUSH = 'push1'; // what he does until you choose, and what he does in between
const FADE = 0.24, FRAME = 1 / 60, AHEAD = 3; // tricks laid out in front of him at any time

// He comes in two parts. First himself, and the two takes he starts with, which is all it takes to put him on the street. Then the
// other tricks: rest is a promise of those. Ask him for one before it's here, and he does it as soon as it is
export function loadRider(progress) { // takes: what he can do, known at once. here: a promise of him
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), part = async (url, tell) => loader.parseAsync(await open(url, tell), ''), takes = structuredClone(TAKES); for (const t of Object.values(takes)) plan(t);
  return { takes, here: part(HIM, progress).then((gltf) => { const him = new Rider(gltf, takes); him.rest = async () => him.learn((await part(TRICKS)).animations); return him; }) };
}

// What the loop needs to know about a take. All times are seconds into it.
//   from, done: the part that's used; he's standing the same way at both ends, so any take can follow any other
//   hold: while he's committed (on the ramp, in the air, on the rail) and can't change his mind
//   mark: the moment he reaches the front of the ramp or rail, or is highest over the cone
//   stand, free: up to the one he's still just standing there, and from the other he's as good as standing again
//   kind: what he does it on
function plan(t) {
  const off = [...(t.air ?? []), ...(t.grind ?? [])], up = Math.min(...off.map((q) => q[0])), down = Math.max(...off.map((q) => q[1]));
  t.from = t.ramp || t.rail ? 0 : 0.1; t.done = off.length ? down + (t.ramp ? 0.3 : 0.36) : 2.2; t.hold = off.length ? [up - (t.ramp ? 0.45 : 0.1), down + 0.1] : [9, 9]; t.settle = t.ramp || t.rail ? 3.2 : 1.1; t.stand = t.ramp || t.rail ? 0.45 : off.length ? 0.18 : 0.3; t.free = t.done - (t.ramp ? 0.05 : off.length ? 0.14 : 0.02);
  t.kind = t.ramp ? 'ramp' : t.rail ? 'rail' : t.air ? 'cone' : null; const front = (t.ramp ?? t.rail)?.from; t.mark = null; if (front) { let x = 0; t.mark = 0; while (x < front) { x += sample(t.v, t.mark * 20) * 0.001; t.mark += 0.001; } } else if (t.air) t.mark = (t.air[0][0] + t.air[0][1]) / 2;
}
const TOP = -0.024; // how high the top of the deck is at its edge, in the model
const PART = { [PUSH]: { from: 0.15, done: 1.2 } }, FOOTDOWN = 0.24; // one stroke of the long take, and when his foot leaves the board for it

// A take, being played. ease carries over the speed he already had; it evens out in a second or so
const play = (name, take, v, fade = FADE, at = null) => { const { from, done } = PART[name] ?? take; return { name, take, t: at ?? from, from, done, w: fade ? 0 : 1, fade, ease: v ? clamp(v / sample(take.v, (at ?? from) * 20), 0.5, 1.8) : 1, show: 0, trick: name !== PUSH }; };
// Moves what's playing on by dt and says how fast he's going. The newest fades in over whatever is still showing beneath it
const roll = (live, dt) => {
  const now = live.at(-1); let left = 1, v = 0; now.w = now.fade ? Math.min(1, now.w + dt / now.fade) : 1;
  for (let i = live.length - 1; i >= 0; i--) { const l = live[i]; l.t = Math.min(l.take.long, l.t + dt); l.show = i ? smooth(l.w) * left : left; left -= l.show; v += l.show * sample(l.take.v, l.t * 20) * l.ease; l.ease += (1 - l.ease) * (1 - Math.exp(-dt * l.take.settle)); }
  return v;
};

class Rider {
  constructor(gltf, takes) {
    this.takes = takes; this.root = gltf.scene;
    // he was recorded rolling along z with his chest to +x: turn him to roll along +x, chest to the camera
    this.group = new THREE.Group(); this.group.rotation.y = Math.PI / 2; this.group.scale.x = -1; this.group.add(this.root);
    this.mixer = new THREE.AnimationMixer(this.root); this.actions = {};
    this.learn(gltf.animations);
    this.parts = {}; this.root.traverse((o) => { this.parts[o.name] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    this.tee = { value: new THREE.Color('#e9e7e1') };
    const body = this.root.getObjectByProperty('isSkinnedMesh', true); this.body = body; body.material.onBeforeCompile = (s) => this.#dressed(s);
    this.wheels = [0, 1, 2, 3].map((i) => this.root.getObjectByName(`wheel${i}`));
    this.live = []; this.v = 0; this.spin = 0; this.doing = FIRST; this.wait = null; this.count = 0; this.rep = 0; this.course = []; this.place = null; this.on = { trick() {}, done() {} };
    this.#start(PUSH, 0);
  }
  learn(clips) { for (const clip of clips) this.actions[clip.name] = [clip, clip.clone()].map((c) => { const a = this.mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; return a; }); } // two of each, so a take can blend into itself
  // the scan's T-shirt is one flat grey, marked in the picture's alpha: any colour you like
  #dressed(s) {
    s.uniforms.tee = this.tee; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tee;').replace('#include <map_fragment>', `#include <map_fragment>
      { float shirt = clamp((1.0 - sampledDiffuseColor.a) * 2.0, 0.0, 1.0); vec3 grey = vec3(${SHIRT.map((c) => new THREE.Color().setRGB(c, c, c, THREE.SRGBColorSpace).r.toFixed(4)).join(',')}); diffuseColor.rgb = mix(sampledDiffuseColor.rgb, clamp(sampledDiffuseColor.rgb / grey, 0.0, 1.6) * tee, shirt) * diffuse; diffuseColor.a = 1.0; }`);
  }
  // under him: what's printed on it, the grip, the coloured layer in its edge, the wheels
  ride({ id, under, top, ply, wheel }) {
    this.board = id;
    for (const [name, map] of [['art', under], ['grip', top]]) { const m = this.root.getObjectByName(name).material; m.color.set('#ffffff'); m.map = map; m.needsUpdate = true; }
    const edge = this.root.getObjectByName('ply'), size = edge.scale.x, m = edge.material; m.color.set('#ffffff'); m.onBeforeCompile = (s) => { s.uniforms.ply = { value: new THREE.Color(ply) }; // seven plies, the middle one dyed
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 spot;').replace('#include <begin_vertex>', `#include <begin_vertex>\nspot = position * ${size.toFixed(5)};`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 spot; uniform vec3 ply;').replace('#include <map_fragment>', `float down = (${TOP} + 0.003 * cos(spot.x * 14.96) + max(0.0, abs(spot.z) - 0.27) * 0.38 - spot.y) / 0.015, layer = floor(clamp(down, 0.0, 0.999) * 7.0); diffuseColor.rgb = layer == 3.0 ? ply : mod(layer, 3.0) == 1.0 ? vec3(0.57, 0.32, 0.12) : vec3(0.7, 0.46, 0.21);`); }; m.needsUpdate = true;
    const paint = new THREE.Color(wheel); for (const w of this.wheels) { const c = w.geometry.attributes.color; for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.75) c.setXYZ(i, paint.r, paint.g, paint.b); c.needsUpdate = true; }
  }

  get now() { return this.live.at(-1); }
  get height() { return this.parts.rider.position.y; } // of the wheels, off the ground

  // Ask for a different trick, over and over from now on. He only changes where the one runs
  // into the other without a join you could see: standing on the board, either side of a push or at the end of a trick; or still
  // crouching, if the new one starts the same way. With patience he finishes this time round, push and all
  loop(name, { patience = false } = {}) { if (!this.takes[name]) throw new Error(`no take called ${name}`); this.wait = name === this.doing ? null : { name, patience }; }

  #start(name, fade = FADE, at = null) {
    const take = this.takes[name], l = play(name, take, this.v, fade, at); let action = this.actions[name].find((a) => !this.live.some((q) => q.action === a));
    if (!action) { const i = this.live.findIndex((q) => q.name === name); action = this.live[i].action; action.stop(); this.live.splice(i, 1); } // both busy: take over the older
    action.reset(); action.time = l.t; action.setEffectiveWeight(0); action.play(); l.action = action; this.live.push(l); if (!l.trick) return;
    if (at === null) this.rep++; this.count++; this.#lay(); this.on.trick(name, this.count);
  }
  #change() {
    if (!this.actions[this.wait.name]) return false; // he hasn't been sent that one yet
    const { name, patience } = this.wait, now = this.now, next = this.takes[name], same = next.kind === now.take.kind && next.kind !== 'rail' && next.kind !== null; let at = null;
    if (now.trick) { if (now.t > now.take.stand && now.t < now.take.free) { if (patience || !same || now.t > now.take.hold[0] - 0.08) return false; at = Math.max(next.from, (now.t * next.hold[0]) / now.take.hold[0]); } else if (patience && now.t < now.take.done + 9) return false; } else if (now.t > (patience ? 0 : FOOTDOWN) && now.t < now.done - 0.02) return false;
    this.wait = null; if (this.takes[this.doing].kind !== next.kind || next.kind === 'rail') for (const o of this.course) if (o.x > 0) o.going = true; this.doing = name; this.count = 0; this.#start(name, at === null ? 0.28 : 0.16, at); return true;
  }

  // The middle of a trick, for a picture that doesn't move. He does it from the start, all at once
  pose(name) {
    if (!this.actions[name]) name = FIRST;
    const { air, grind } = this.takes[name], [a, b] = (grind ?? air)?.[0] ?? [1.2, 1.2]; for (const o of this.course.splice(0)) { o.object.removeFromParent(); o.spare.push(o.object); } for (const l of this.live.splice(0)) l.action.stop();
    this.doing = name; this.wait = null; this.v = 0; this.#start(name, 0); for (let i = 0; i < 400 && this.now.t < (a + b) / 2; i++) this.update(FRAME);
  }

  // dt: seconds. Returns how far the world went by
  update(dt) {
    const now = this.now; this.v = roll(this.live, dt); const step = this.v * dt;
    for (const l of this.live) { l.action.time = l.t; l.action.setEffectiveWeight(l.show); }
    if (now.w >= 1) for (const l of this.live.splice(0, this.live.length - 1)) l.action.stop();
    this.mixer.update(0); this.spin = (this.spin + step / 0.027) % (Math.PI * 2); for (const w of this.wheels) w.rotation.x = this.spin;
    this.#pass(step, dt);
    const over = now.t >= now.done; if (over && now.trick) this.on.done(now.name, this.count);
    if (!(this.wait && this.#change()) && over) this.#start(now.trick ? PUSH : this.doing);
    return step;
  }

  // ---- the course
  // A world brings its own things to ride: make(name, take) gives one, standing with its front at x = 0 (a cone: its middle)
  // back: how far behind him they're still in sight
  settle(scene, make, pool, back = 16) { const kinds = {}; this.place = { scene, pool, back, make: (what, take) => (kinds[what] ??= make(what, take)).clone() }; }
  #lay() {
    const { place, doing } = this, take = this.takes[doing]; if (!place || take.mark === null) return;
    this.#reach().forEach((x, k) => {
      const mine = this.rep + k, there = this.course.find((o) => o.rep === mine && !o.going); if (there) { if (Math.abs(x - there.x) < 0.6) { there.off = x - there.x; return; } there.going = true; } // been watching it come: take out the last centimetre on the way
      const what = take.kind === 'rail' ? doing : take.kind, spare = (place.pool[what] ??= []), object = spare.pop() ?? place.make(what, take); object.visible = true; object.position.x = x; object.scale.y = 0.001; place.scene.add(object); this.course.push({ rep: mine, x, off: 0, up: 0, tall: 0, going: false, object, spare }); // it's drawn before it's next moved, so it has to be in its place, and still flat, from the start
    });
  }
  // How far off the next few marks are. Nobody can know but him, so he skates it first on paper
  #reach() {
    let live = this.live.map((l) => ({ ...l })), far = 0, v = this.v, seen = false; const out = [], { doing } = this;
    for (let i = 0; i < 1500 && out.length < AHEAD; i++) {
      const now = live.at(-1); v = roll(live, FRAME); far += v * FRAME; if (now.w >= 1) live = [now];
      if (now.trick && !seen && now.t >= now.take.mark) { out.push(far); seen = true; }
      if (now.t >= now.done - 1e-6) { const next = now.trick ? PUSH : doing; if (!now.trick) seen = false; live.push(play(next, this.takes[next], v)); }
    }
    return out;
  }
  #pass(step, dt) {
    for (const o of [...this.course]) {
      const fix = o.off * Math.min(1, dt * 5); o.off -= fix; o.x += fix - step; o.object.position.x = o.x;
      if (o.going) o.tall -= dt * 5; else if (o.up < 1) { o.up = Math.min(1, o.up + dt * 3); o.tall = smooth(o.up); } o.object.scale.y = Math.max(0.001, o.tall); // comes up out of the ground, and goes back into it from however far up it had got
      const { back } = this.place; if (back > 60 && o.x < 40 - back) o.object.scale.y *= clamp((o.x + back) / 40, 0.01, 1); // a dot by now, and smaller every step
      if (o.x < -back || (o.going && o.tall <= 0)) { o.object.removeFromParent(); o.spare.push(o.object); this.course.splice(this.course.indexOf(o), 1); }
    }
  }
}
