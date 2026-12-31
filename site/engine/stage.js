// The canvas. Draws the street he's on, as sharply as the machine can keep smooth. It never stands still unless someone
// presses Pause: the loop is the page, so it runs for people who've asked their computer for less motion too, with Pause in reach.
import * as THREE from 'three';

const STORM = { sun: { high: -9, way: 250 }, hour: 22, cloud: 0.6, rain: 1, snow: 1, fog: 0, wet: 1, cover: 0.5, wind: 10, thunder: 0 }; // everything at once

export class Stage {
  constructor(canvas, { rider, lean, air }) {
    this.canvas = canvas; this.rider = rider; this.lean = lean; this.air = air; this.world = null; this.far = 0; this.time = 0; this.paused = false; this.sharp = 1; this.mean = 0.0167; this.seen = 0; this.tried = 0; this.settled = false; this.held = false;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); this.gl.outputColorSpace = THREE.SRGBColorSpace; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    new ResizeObserver(() => this.size()).observe(canvas); this.last = 0; this.tick = this.tick.bind(this); requestAnimationFrame(this.tick);
  }
  // world: { scene, camera, props(what, take), pool, frame(state), size?(w, h), draw?(gl) }
  show(world) {
    this.world = world; world.scene.add(this.rider.group); this.gl.toneMapping = world.tone ?? THREE.ACESFilmicToneMapping; this.seen = -60; this.size();
    // build one of each thing he rides now, so the first ramp doesn't cost a stutter when it turns up
    const T = this.rider.takes; world.pool = {}; for (const [what, take] of [['cone', T.kickflip], ['ramp', T.indy], ['fifty', T.fifty], ['boardslide', T.boardslide]]) { const o = world.props(what, take); world.scene.add(o); world.pool[what] = [o]; }
    // and draw everything there is once, very small, at night in the worst weather, so the first time it rains or gets dark it's all ready
    this.gl.setPixelRatio(1); this.gl.setSize(16, 16, false); world.frame({ dt: 0, far: 0, time: 0, rider: this.rider, x: 0, y: 0, air: STORM, speed: 0, w: 16, h: 16 }); this.gl.toneMappingExposure = 1; this.draw(); for (const [o] of Object.values(world.pool)) o.removeFromParent(); this.size();
    this.rider.settle(world.scene, world.props, world.pool, world.back);
  }
  size() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h || !this.world || this.held) return;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(3e6 / (w * h))) * this.sharp); this.gl.setSize(w, h, false); // never more than about 3 million dots
    const c = this.world.camera; c.aspect = w / h; this.world.size?.(w, h); c.updateProjectionMatrix(); if (this.rider.place?.scene === this.world.scene) this.rider.place.back = this.world.back ?? 16;
  }
  // Something's open over the street: stop drawing it, and give back the memory it was drawn in
  hold(on) { if (on === this.held) return; this.held = on; if (!this.world) return; if (!on) return this.size(); this.gl.setPixelRatio(1); this.gl.setSize(2, 2, false); this.draw(); }
  // If frames keep coming late, draw fewer dots. If that doesn't help, it's the browser holding every page back (they do, on battery):
  // go back to sharp and leave it there.
  pace(sec) {
    if (sec > 0.2) return; this.mean += (sec - this.mean) * 0.05; if (++this.seen < 90 || this.settled) return; this.seen = 0; if (this.mean < 0.0205) return;
    if (this.tried && this.mean > this.tried * 0.93) { this.sharp = 1; this.settled = true; } else if (this.sharp > 0.55) { this.tried = this.mean; this.sharp = Math.max(0.55, this.sharp - 0.15); } else return; this.size();
  }
  tick(now) {
    requestAnimationFrame(this.tick); const real = Math.min((now - this.last) / 1000 || 0, 0.25); this.last = now; if (!this.world || this.held || document.hidden) return; this.pace(real); this.step(Math.min(real, 0.05));
  }
  step(dt) {
    this.lean.update(dt); this.air.update(dt); let gone = 0; if (!this.paused) { gone = this.rider.update(dt); this.far += gone; this.time += dt; }
    const { width: w, height: h } = this.gl.domElement; this.world.frame({ dt: this.paused ? 0 : dt, far: this.far, time: this.time, rider: this.rider, x: this.lean.x, y: this.lean.y, air: this.air, speed: this.paused ? 0 : this.rider.v, w, h }); this.gl.toneMappingExposure = this.world.light.exposure;  this.draw();
  }
  draw() { if (this.world.draw) this.world.draw(this.gl); else this.gl.render(this.world.scene, this.world.camera); }
}
