// The skater. Nothing here works out how to skate: every movement was performed in North York Skate, by its own physics, and
// written down sixty times a second (see tools/takes). This plays those takes back, blends one into the next, and says how far he
// rolled, so the world can go past at exactly the speed his foot is pushing it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const clamp = THREE.MathUtils.clamp, SHIRT = [87 / 255, 88 / 255, 92 / 255];
const sample = (list, x) => { const i = clamp(x, 0, list.length - 1), a = Math.floor(i), b = Math.min(list.length - 1, a + 1); return list[a] + (list[b] - list[a]) * (i - a); };

// How idle goes: a couple of pushes, a coast, another push
const IDLE = ['cruise', 'push', 'cruise', 'push1'], COAST = 5.2, FADE = 0.28;

export async function loadRider(base, progress = () => {}) {
  const [gltf, takes] = await Promise.all([model(base, progress), fetch(`${base}takes.json`).then((r) => r.json())]);
  return new Rider(gltf, takes);
}
async function model(base, progress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (import.meta.env.MODE !== 'preview') return loader.loadAsync(`${base}rider.glb`, (e) => progress(e.loaded, e.total));
  // the preview gets looked at in places that won't serve a .glb, so there the same bytes travel as text (see vite.config.mjs)
  const { size, glb } = JSON.parse(await new THREE.FileLoader().loadAsync(`${base}rider.json`, (e) => progress(e.loaded, 1.24e6)));
  const bytes = Uint8Array.from(atob(glb), (c) => c.charCodeAt(0)); if (bytes.length !== size) throw new Error('rider.json is cut short');
  return loader.parseAsync(bytes.buffer, '');
}

class Rider {
  constructor(gltf, takes) {
    this.takes = takes; this.root = gltf.scene;
    // he was recorded rolling along z with his chest to +x: turn him to roll along +x, chest to the camera
    this.group = new THREE.Group(); this.group.rotation.y = Math.PI / 2; this.group.scale.x = -1; this.group.add(this.root);
    this.mixer = new THREE.AnimationMixer(this.root); this.actions = {};
    for (const clip of gltf.animations) this.actions[clip.name] = [clip, clip.clone()].map((c) => { const a = this.mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; return a; }); // two of each, so a take can blend into itself
    this.parts = {}; this.root.traverse((o) => { this.parts[o.name] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    this.tee = { value: new THREE.Color('#e9e7e1') };
    const body = this.root.getObjectByProperty('isSkinnedMesh', true); this.body = body; body.material.onBeforeCompile = (s) => this.#dressed(s);
    this.art = this.root.getObjectByName('art').material; this.art.color.set('#ffffff'); this.ply = this.root.getObjectByName('ply').material;
    this.wheels = [0, 1, 2, 3].map((i) => this.root.getObjectByName(`wheel${i}`)); this.plain = new Map(); this.root.traverse((o) => { if (o.isMesh) this.plain.set(o, o.material); });
    this.live = []; this.beat = 0; this.v = 3; this.wait = null; this.rate = 1; this.events = []; this.prop = null; this.makeProp = null; this.on = { trick() {}, land() {}, sound() {} };
    this.start('cruise', 0);
  }
  // the scan's T-shirt is one flat grey, marked in the picture's alpha: any colour you like
  #dressed(s) {
    s.uniforms.tee = this.tee; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tee;').replace('#include <map_fragment>', `#include <map_fragment>
      { float shirt = clamp((1.0 - sampledDiffuseColor.a) * 2.0, 0.0, 1.0); vec3 grey = vec3(${SHIRT.map((c) => new THREE.Color().setRGB(c, c, c, THREE.SRGBColorSpace).r.toFixed(4)).join(',')}); diffuseColor.rgb = mix(sampledDiffuseColor.rgb, clamp(sampledDiffuseColor.rgb / grey, 0.0, 1.6) * tee, shirt) * diffuse; diffuseColor.a = 1.0; }`);
  }
  // materials for a whole look: a function of each mesh, or nothing for his own clothes
  look(of = null) { for (const [mesh, own] of this.plain) mesh.material = (of && of(mesh, own)) || own; }
  deck({ map, ply }) { this.art.map = map; this.art.needsUpdate = true; const m = this.root.getObjectByName('art').material; if (m !== this.art) { m.map = map; m.needsUpdate = true; } if (ply) this.ply.color.set(ply); }

  get now() { return this.live.at(-1); }
  get busy() { const n = this.now; return n.trick && n.t < n.done; }
  get flying() { const n = this.now; return n.trick && [...(n.take.air || []), ...(n.take.grind || [])].some(([a, b]) => n.t > a - 0.12 && n.t < b + 0.1); }

  start(name, fade = FADE, { trick = false, from = 0 } = {}) {
    const take = this.takes[name]; if (!take) throw new Error(`no take called ${name}`);
    let action = this.actions[name].find((a) => !this.live.some((l) => l.action === a)); if (!action) { const i = this.live.findIndex((l) => l.name === name); action = this.live[i].action; action.stop(); this.live.splice(i, 1); }
    action.reset(); action.time = from; action.setEffectiveWeight(fade ? 0 : 1); action.play();
    const ease = this.live.length ? clamp(this.v / sample(take.v, from * 20), 0.5, 1.8) : 1; // carry the speed he had into this take; it evens out in a second or so
    const down = Math.max(0, ...(take.air || []).map((q) => q[1]), ...(take.grind || []).map((q) => q[1])), rest = take.long - 0.3;
    this.live.push({ name, take, action, ease, t: from, w: fade ? 0 : 1, fade, trick, from, landed: false, done: trick ? (down ? Math.min(rest, down + 0.45) : rest) : name === 'cruise' ? COAST : rest, ev: (take.ev || []).filter((e) => e[0] >= from) });
    if (trick) { this.on.trick(name, take); const p = take.rail || take.ramp; if (this.prop && !p && this.prop.x + this.prop.long > -0.6) this.prop.sinking = true; // changed your mind: the ledge he was heading for sinks out of the way
      if (p && this.makeProp) { this.prop?.object.removeFromParent(); this.prop = { object: this.makeProp(name, take), x: p.from, long: p.long ?? p.to - p.from, of: this.now }; } }
  }
  // Ask for a trick. Mid-air he finishes what he's doing first; otherwise he goes straight into it.
  trick(name) { if (this.flying) this.wait = name; else { this.wait = null; this.start(name, 0.22, { trick: true }); } }

  // dt: seconds. Returns how far the world went by
  update(dt) {
    dt *= this.rate; this.events.length = 0; let speed = 0, total = 0; const now = this.now;
    for (const l of this.live) { const was = l.t; l.t = Math.min(l.take.long, l.t + dt); l.action.time = l.t; if (l === now) { l.w = l.fade ? Math.min(1, l.w + dt / l.fade) : 1; for (const e of l.ev) if (e[0] > was && e[0] <= l.t) { this.events.push(e); this.on.sound(e); } } }
    // the newest fades in over whatever is still showing beneath it
    let left = 1; for (let i = this.live.length - 1; i >= 0; i--) { const l = this.live[i], s = l.w * l.w * (3 - 2 * l.w), w = i ? s * left : left; left -= w; l.action.setEffectiveWeight(w); speed += w * sample(l.take.v, l.t * 20) * l.ease; total += w; l.ease += (1 - l.ease) * (1 - Math.exp(-dt * (l.take.rail || l.take.ramp ? 3.2 : 1.1))); }
    if (now.w >= 1 && this.live.length > 1) for (const l of this.live.splice(0, this.live.length - 1)) l.action.stop();
    this.mixer.update(0); this.v = speed / (total || 1);
    const step = this.v * dt; this.spin = ((this.spin || 0) + step / 0.027) % (Math.PI * 2); for (const w of this.wheels) w.rotation.x = this.spin;
    if (this.prop) { const p = this.prop; p.x -= p.of === this.now ? sample(p.of.take.v, p.of.t * 20) * dt : step; p.object.position.x = p.x; if (p.sinking) p.object.position.y -= dt * 4; if (p.x < -16 || p.object.position.y < -1.2) { p.object.removeFromParent(); this.prop = null; } }
    const down = (now.take.air || []).at(-1)?.[1]; if (now.trick && down && !now.landed && now.t >= down) { now.landed = true; this.on.land(now.name); }
    if (this.wait && !this.flying) { const n = this.wait; this.wait = null; this.start(n, 0.22, { trick: true }); }
    else if (now.t >= now.done) { if (now.trick) this.beat = 1; this.start(IDLE[this.beat++ % IDLE.length], now.trick ? 0.4 : 0.35); }
    return step;
  }
  // a still: the top of a trick (for people who've asked for less motion)
  still(name = 'cruise') { const t = this.takes[name], a = t.air?.[0], at = a ? (a[0] + a[1]) / 2 : t.grind ? t.grind[0][0] + 0.4 : 1.2; for (const l of this.live) l.action.stop(); this.live = []; this.start(name, 0, { trick: name !== 'cruise', from: at }); this.live[0].t = at; this.live[0].action.time = at; this.mixer.update(0); if (this.prop) { const v = t.v; let gone = 0; for (let s = 0; s < at; s += 0.05) gone += sample(v, s * 20) * 0.05; this.prop.object.position.x = this.prop.x - gone; } }
  get height() { return this.parts.rider.position.y; } // of the wheels, off the ground
}
