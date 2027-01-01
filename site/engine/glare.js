// The picture, and the little that light spreads inside a camera. Everything's drawn with its real brightness, then a few hundredths of
// it are let spread, near and far, the way glass and air do it. So a lamp glows because it's bright, and nothing else does.
import * as THREE from 'three';

const flat = new THREE.Camera(), whole = new THREE.PlaneGeometry(2, 2), VERTEX = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', LEVELS = 6;
const pass = (fragment, uniforms, more = {}) => { const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VERTEX, fragmentShader: `varying vec2 at; ${fragment}`, uniforms, ...more }), s = new THREE.Scene(); const q = new THREE.Mesh(whole, m); q.frustumCulled = false; s.add(q); return { m, s }; };

export function glare() {
  const wide = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 }), chain = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false })), step = { value: new THREE.Vector2() }, from = { value: null };
  const down = pass('uniform sampler2D from; uniform vec2 step_; void main() { vec3 c = min(texture2D(from, at).rgb, 60.0) * 4.0; for (int i = 0; i < 4; i++) c += min(texture2D(from, at + step_ * vec2(i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0)).rgb, 60.0); gl_FragColor = vec4(c / 8.0, 1.0); }', { from, step_: step });
  const up = pass('uniform sampler2D from; uniform vec2 step_; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { float s = i < 2 ? 1.0 : -1.0; c += texture2D(from, at + step_ * (i % 2 == 0 ? vec2(s * 2.0, 0.0) : vec2(0.0, s * 2.0))).rgb; c += texture2D(from, at + step_ * vec2(s, i % 2 == 0 ? 1.0 : -1.0)).rgb * 2.0; } gl_FragColor = vec4(c / 12.0, 0.6); }', { from, step_: step }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const last = pass(`uniform sampler2D wide, spread; uniform float much; float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main() { gl_FragColor = vec4(mix(texture2D(wide, at).rgb, texture2D(spread, at).rgb, much), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb += (grain(gl_FragCoord.xy) - 0.5) / 255.0; }`, { wide: { value: wide.texture }, spread: { value: chain[0].texture }, much: { value: 0.05 } }, { toneMapped: true });
  return { wide, spread: chain[0].texture, last: last.m, passes: [[down.s, flat, chain[0]], [up.s, flat, chain[0]]], shown: [last.s, flat, null], // what's drawn, by which camera, and into what: for building their shaders ahead of time
    size(w, h) { if (wide.width === w && wide.height === h) return; wide.setSize(w, h); chain.forEach((c, i) => c.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); },
    draw(gl, scene, camera) {
      const auto = gl.autoClear; gl.setRenderTarget(wide); gl.setClearColor('#000000', 1); gl.render(scene, camera); let src = wide; for (const c of chain) { from.value = src.texture; step.value.set(0.5 / c.width, 0.5 / c.height); gl.setRenderTarget(c); gl.render(down.s, flat); src = c; }
      gl.autoClear = false; for (let i = LEVELS - 2; i >= 0; i--) { from.value = chain[i + 1].texture; step.value.set(0.5 / chain[i + 1].width, 0.5 / chain[i + 1].height); gl.setRenderTarget(chain[i]); gl.render(up.s, flat); } gl.autoClear = auto; gl.setRenderTarget(null);
    },
    show(gl, much) { last.m.uniforms.much.value = much; gl.setRenderTarget(null); gl.render(last.s, flat); },
  };
}
