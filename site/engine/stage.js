// The one canvas. Draws whichever direction is up, as sharply as the machine can keep smooth. It never stands still unless someone
// presses Pause: the loop is the page, so it runs for people who've asked their computer for less motion too, with Pause in reach.
import * as THREE from 'three';

export class Stage {
  constructor(canvas, { rider, lean, sound }) {
    this.canvas = canvas; this.rider = rider; this.lean = lean; this.sound = sound; this.world = null; this.far = 0; this.time = 0; this.paused = false; this.sharp = 1; this.mean = 0.0167; this.seen = 0; this.tried = 0; this.settled = false;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.gl.outputColorSpace = THREE.SRGBColorSpace; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    new ResizeObserver(() => this.size()).observe(canvas); this.last = 0; this.tick = this.tick.bind(this); requestAnimationFrame(this.tick);
    rider.on.sound = (e) => sound.hit(e);
  }
  // world: { scene, camera, props(what, take), pool, frame(state), size?(w, h), draw?(gl), leave?() }
  show(world) {
    this.world?.leave?.(); this.world = world; world.scene.add(this.rider.group); this.gl.toneMapping = world.tone ?? THREE.ACESFilmicToneMapping; this.gl.toneMappingExposure = world.exposure ?? 1; this.sharp = 1; this.seen = -60; this.tried = 0; this.settled = false; this.size();
    // build one of each thing he rides now, so the first ramp doesn't cost a stutter when it turns up
    if (!world.pool) { world.pool = {}; const T = this.rider.takes; for (const [what, take] of [['cone', T.kickflip], ['ramp', T.indy], ['fifty', T.fifty], ['boardslide', T.boardslide]]) { const o = world.props(what, take); world.scene.add(o); world.pool[what] = [o]; } this.gl.compile(world.scene, world.camera); for (const [o] of Object.values(world.pool)) o.removeFromParent(); }
    this.rider.settle(world.scene, world.props, world.pool);
  }
  size() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h || !this.world) return;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(3.4e6 / (w * h))) * this.sharp); this.gl.setSize(w, h, false); // never more than about 3.4 million dots
    const c = this.world.camera; c.aspect = w / h; this.world.size?.(w, h); c.updateProjectionMatrix();
  }
  // If frames keep coming late, draw fewer dots. If that doesn't help, it's the browser holding every page back (they do, on battery):
  // go back to sharp and leave it there.
  pace(sec) {
    if (sec > 0.2) return; this.mean += (sec - this.mean) * 0.05; if (++this.seen < 90 || this.settled) return; this.seen = 0; if (this.mean < 0.0205) return;
    if (this.tried && this.mean > this.tried * 0.93) { this.sharp = 1; this.settled = true; } else if (this.sharp > 0.55) { this.tried = this.mean; this.sharp = Math.max(0.55, this.sharp - 0.15); } else return; this.size();
  }
  tick(now) {
    requestAnimationFrame(this.tick); const real = Math.min((now - this.last) / 1000 || 0, 0.25); this.last = now; if (!this.world || document.hidden) return; this.pace(real); this.step(Math.min(real, 0.05));
  }
  step(dt) {
    this.lean.update(dt); let gone = 0; if (!this.paused) { gone = this.rider.update(dt); this.far += gone; this.time += dt; }
    const n = this.rider.now; this.sound.roll(this.paused ? 0 : this.rider.v, this.rider.height > 0.03, n.trick && (n.take.grind ?? []).some(([a, b]) => n.t > a && n.t < b));
    this.world.frame({ dt, gone, far: this.far, time: this.time, rider: this.rider, x: this.lean.x, y: this.lean.y }); if (this.world.draw) this.world.draw(this.gl); else this.gl.render(this.world.scene, this.world.camera);
  }
}
