// The canvas. Draws the street he's on, as sharply as the machine can keep smooth. It never stands still unless someone presses
// Pause or has the weather menu open: the loop is the page, so it runs for people who've asked their computer for less motion too,
// with Pause in reach. On a machine that can't manage it, it's a picture instead.
import * as THREE from 'three';
import { breath } from './bits.js';
import { coming, surfaces } from './kit.js';

const STORM = { sun: { high: -9, way: 250 }, hour: 22, cloud: 0.6, rain: 1, snow: 1, fog: 0, wet: 1, cover: 0.5, wind: 10, thunder: 0 }; // everything at once
const LEAST = 0.55, TIERS = ['still', 'light', 'full']; // the fewest dots it'll come down to, as a share of each side; and what a machine can be asked for

export class Stage {
  constructor(canvas, { lean, air, smooth = false }) {
    this.canvas = canvas; this.rider = null; this.up = false; // up: it's all there, and being drawn
    this.lean = lean; this.air = air; this.world = null; this.far = 0; this.time = 0; this.sharp = 1; this.mean = 0.0167; this.seen = 0; this.stuck = 0; this.late = 0; this.last = 0; this.found = LEAST;
    this.paused = false; this.held = false; this.rest = false; this.still = false; // by whoever's looking; something's open over it; the menu's open; it's only a picture
    this.tier = 'full'; this.limit = () => {}; this.sure = false; // sure: they've asked to see it move, so that's that
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: smooth, powerPreference: 'high-performance' }); this.gl.outputColorSpace = THREE.SRGBColorSpace; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFSoftShadowMap; this.gl.debug.checkShaderErrors = import.meta.env.DEV; // asking after each one holds the page up
    new ResizeObserver(() => this.size()).observe(canvas); this.tick = this.tick.bind(this); requestAnimationFrame(this.tick);
  }
  // Gets a street ready, and only then is it drawn. All of it happens a little at a time, or off to the side, so the page never sticks. What
  // doesn't need him is done before he comes. him: { takes, here }, from rider.js. page: what the version's page gives back to its street
  // world: { scene, camera, props(what, take), pool, passes(gl, page), frame(state), size?(w, h), draw?(gl) }
  async show(world, him, page) {
    const { gl } = this, T = him.takes, mark = (what) => performance.mark(`nys ${what}`); gl.toneMapping = world.tone ?? THREE.ACESFilmicToneMapping;
    // build one of each thing he rides now, so the first ramp doesn't cost a stutter when it turns up
    mark('street made'); world.pool = {}; for (const [what, take] of [['cone', T.kickflip], ['ramp', T.indy], ['fifty', T.fifty], ['boardslide', T.boardslide]]) { const o = world.props(what, take); world.scene.add(o); world.pool[what] = [o]; }
    const passes = world.passes(gl, page); for (const [scene, camera, into] of passes) await this.ask(scene, scene, camera, into);
    const laid = this.lay().then(() => Promise.all(coming)).then(() => this.lay()), rider = (this.rider = await him.here); mark('he is here'); world.scene.add(rider.group); await this.ask(rider.group, world.scene, passes[0][1], passes[0][2]); await laid; await this.lay(); mark('surfaces laid'); await this.built(); mark('shaders built');
    // and draw everything there is once, very small, at night in the worst weather, so the first time it rains or gets dark it's all ready
    this.world = world; this.gl.setPixelRatio(1); this.gl.setSize(16, 16, false); world.frame({ dt: 0, far: 0, time: 0, rider: this.rider, x: 0, y: 0, air: STORM, speed: 0, w: 16, h: 16 }); this.gl.toneMappingExposure = 1; this.draw(); for (const [o] of Object.values(world.pool)) o.removeFromParent();
    await this.done(); world.page = page; this.size(); rider.settle(world.scene, world.props, world.pool, world.back); if (!this.held) this.step(0); await this.done(); mark('drawn'); await this.weigh(); mark('weighed'); this.seen = -1; this.up = true;
  }
  // Asks for the shaders that what's in a scene will need, in the light of that scene, a few at a time
  async ask(what, scene, camera, into) {
    const list = new Map(); what.traverse((o) => { for (const m of [o.material ?? []].flat()) list.set(`${m.uuid}${!!o.isInstancedMesh}`, o); }); for (const o of new Set(list.values())) { this.gl.setRenderTarget(into); this.gl.compile(o, camera, scene); this.gl.setRenderTarget(null); await breath(); }
  }
  // every surface, to the graphics card, one at a time
  async lay() { for (const t of surfaces) { if (!t.image) continue; surfaces.delete(t); this.gl.initTexture(t); await breath(); } }
  // Every shader was asked for at once, so they're all being built at once, side by side. (Left until each is first drawn, they're built one
  // after another, and the page sticks for all of it: on a phone that's seconds.) As each is finished, the page finds out about it
  async built() {
    const left = new Set(this.gl.info.programs), end = performance.now() + 12000; while (left.size && performance.now() < end) { for (const p of left) if (p.isReady()) { left.delete(p); p.getUniforms(); p.getAttributes(); await breath(); } if (left.size) await new Promise((go) => setTimeout(go, 8)); }
  }
  size() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h || !this.world || this.held) return;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(3e6 / (w * h))) * this.sharp); this.gl.setSize(w, h, false); // never more than about 3 million dots
    const c = this.world.camera; c.aspect = w / h; this.world.size?.(w, h); c.updateProjectionMatrix(); if (this.rider.place?.scene === this.world.scene) this.rider.place.back = this.world.back ?? 16; if (this.rest || this.still) this.step(0);
  }
  // Something's open over the street: stop drawing it, and give back the memory it was drawn in
  hold(on) { if (on === this.held) return; this.held = on; if (!this.world) return; if (!on) { this.size(); return void this.weigh(); } this.gl.setPixelRatio(1); this.gl.setSize(2, 2, false); this.draw(); }

  // ---- what this machine can manage
  // How long one frame takes it from start to finish, in milliseconds. (How often frames come says less: on battery, browsers hold every page back)
  once() { const c = this.gl.getContext(), t = performance.now(); this.step(0); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - t; }
  cost() { let best = Infinity; for (let i = 0; i < 4 && !(best > 90 && i > 1); i++) { const ms = this.once(); if (i) best = Math.min(best, ms); } return best; }
  async gently() { let best = Infinity; for (let i = 0; i < 3 && !(best > 90 && i > 1); i++) { best = Math.min(best, this.once()); await breath(); } return best; } // the same, letting the page get a word in. It's been drawn once by now
  // full: everything. light: he skates, but the weather's left out and can't be changed. still: a picture
  fits(ms) { return ms > 42 ? 'still' : ms > 22 || navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 ? 'light' : 'full'; }
  // Once it's there to be drawn at its real size: how many dots, and then how much. ?spec=full (or light, or still) says so instead
  async weigh() {
    if (this.held || this.weighed || !this.world) return; this.weighed = true; const asked = new URLSearchParams(location.search).get('spec') ?? (import.meta.env.DEV ? 'full' : null); if (TIERS.includes(asked)) { this.sure = true; return this.limit(asked); }
    let ms = await this.gently(); if (ms > 14) { this.sharp = Math.max(LEAST, Math.min(1, Math.sqrt(12 / ms))); this.size(); ms = await this.gently(); } this.found = this.sharp; this.limit(this.fits(ms)); setTimeout(() => this.again(), 5000);
  }
  // It may only have been busy, with the page and everything else that was opening. So once more, a little later, and only ever for the better
  again() {
    if (this.sure || this.held || this.rest || document.hidden || (this.tier === 'full' && this.sharp === 1)) return; const all = this.cost() / this.sharp ** 2, sharp = Math.max(LEAST, Math.min(1, Math.sqrt(12 / all))), tier = this.fits(all * sharp ** 2), up = TIERS.indexOf(tier) - TIERS.indexOf(this.tier);
    if (up > 0 || (!up && !this.still && sharp > this.sharp + 0.1)) { this.sharp = this.found = sharp; this.size(); if (up) this.limit(tier); }
  }
  crisp(on = true) { this.sharp = on ? 1 : this.found; this.size(); } // a picture's only drawn once, so it can have all its dots
  // If frames keep coming late, draw fewer dots; and if it's still late with as few as we'd want, for some seconds, ask less of it
  pace(sec) {
    this.stuck = sec > 0.2 ? this.stuck + 1 : 0; if (this.stuck && this.stuck < 5) return; // one is a hiccup, or they've been in another tab. Five running is how it is
    this.mean += (sec - this.mean) * 0.05; this.seen += sec; if (this.seen < 1.5) return; this.seen = 0; if (this.mean < 0.0205) { this.late = 0; return; }
    if (this.cost() < 13) return; // quick enough: it's the browser that's holding every page back, and nothing here would help
    if (this.sharp > LEAST) { this.sharp = Math.max(LEAST, this.sharp - 0.15); this.size(); } else if (this.mean > 0.03 && ++this.late > 2 && !this.sure && this.tier !== 'still') { this.late = 0; this.limit(TIERS[TIERS.indexOf(this.tier) - 1]); }
  }

  tick(now) {
    requestAnimationFrame(this.tick); const real = Math.min((now - this.last) / 1000 || 0, 0.25); this.last = now; if (!this.up || this.held || this.rest || this.still || document.hidden) return; this.pace(real); this.step(Math.min(real, 0.05));
  }
  step(dt) {
    const stop = this.paused || this.rest || this.still; this.lean.update(dt); this.air.update(dt); let gone = 0; if (!stop) { gone = this.rider.update(dt); this.far += gone; this.time += dt; }
    const { width: w, height: h } = this.gl.domElement; this.world.frame({ dt: stop ? 0 : dt, real: dt, far: this.far, time: this.time, rider: this.rider, x: this.lean.x, y: this.lean.y, air: this.air, speed: stop ? 0 : this.rider.v, w, h }); this.gl.toneMappingExposure = this.world.light.exposure; this.draw();
  }
  draw() { if (this.world.draw) this.world.draw(this.gl); else this.gl.render(this.world.scene, this.world.camera); }
  picture(trick) { this.rider.pose(trick); this.air.jump(); this.step(0); }

  // Change how it looks without anyone having to watch it happen. A picture of how it was goes over it, the change is made and drawn under
  // that until the machine has caught up, and then what this gives back takes the picture away
  async under(change) {
    const { canvas, air } = this, veil = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height, className: 'veil' }); this.step(0); veil.getContext('2d').drawImage(canvas, 0, 0); canvas.after(veil);
    air.veiled = true; change(); for (let i = 0; i < 3; i++) { this.step(0); await this.done(); }
    return () => { air.veiled = false; this.step(0); return veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {}).then(() => veil.remove()); };
  }
  // when the graphics card has finished everything it's been sent
  done() { const c = this.gl.getContext(), s = c.fenceSync(c.SYNC_GPU_COMMANDS_COMPLETE, 0); c.flush(); return new Promise((ok) => { const look = () => { if (s && c.clientWaitSync(s, 0, 0) === c.TIMEOUT_EXPIRED) return setTimeout(look, 4); c.deleteSync(s); ok(); }; look(); }); }
}
