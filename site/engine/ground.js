// Ground that the weather happens to. Rain darkens it and puts the street in it, snow settles where nobody's been, lamps light it.
import * as THREE from 'three';
import { patch } from './light.js';

const M = { mirror: { value: null }, mirrorAt: { value: new THREE.Matrix4() }, mirrored: { value: 0 } };
// hold: how well snow lies on it (grass 1, a road with traffic on it much less). shine: how much of the street a wet one shows
export const ground = (mat, { hold = 1, shine = 0 } = {}) => patch(mat, `ground${hold}${shine}`, (s) => { Object.assign(s.uniforms, M); const std = s.fragmentShader.includes('#include <roughnessmap_fragment>');
  s.fragmentShader = s.fragmentShader.replace('// own', `// own\nuniform sampler2D mirror; uniform mat4 mirrorAt; uniform float mirrored; float snowy, pool;
      // rings where drops land: every square of the grid gets one, somewhere in it, at its own moment
      vec2 rings(vec2 p) { vec2 o = vec2(0.0); for (int i = 0; i < 2; i++) { vec2 q = p * (i == 0 ? 4.3 : 7.1) + float(i) * 3.7, c = floor(q); vec3 r = fract(sin(vec3(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(419.2, 371.9)))) * 43758.5453); float t = fract(time * (0.9 + r.z * 0.5) + r.z), d = length(q - c - 0.25 - r.xy * 0.5), w = sin((d - t * 0.42) * 46.0) * smoothstep(0.09, 0.0, abs(d - t * 0.42)) * (1.0 - t); o += normalize(q - c - 0.25 - r.xy * 0.5 + 1e-4) * w; } return o; }`)
    .replace('#include <map_fragment>', `#include <map_fragment>\nsnowy = pool = 0.0; if (wet + cover > 0.01) { vec2 g = vec2(vWhere.x + gone, vWhere.z); float a = texture2D(skyNoise, g * 0.047).r, b = texture2D(skyNoise, g * 0.31).r, lie = 1.04 - cover * ${hold.toFixed(2)} * 1.2; snowy = smoothstep(lie, lie + 0.22, a * 0.55 + b * 0.45) * step(0.01, cover); pool = smoothstep(0.5, 0.64, a * 0.7 + b * 0.3) * wet; diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, mix(0.55, 0.34, pool), wet), vec3(0.8, 0.85, 0.92) * (0.93 + 0.1 * b), snowy); }`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampsOn(vWhere, vec3(0.0, 1.0, 0.0), 0.0, false) * diffuseColor.rgb;`);
  if (std) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, max(0.32, roughnessFactor * 0.5), wet), 0.92, snowy);`);
  if (shine) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `if (mirrored > 0.0) { vec2 g = vec2(vWhere.x + gone, vWhere.z), o = rings(g) * raining * (0.35 + pool); vec4 m = mirrorAt * vec4(vWhere, 1.0); vec2 at = m.xy / m.w; float rough = mix(0.03, 0.006, pool); vec3 sum = vec3(0.0); float grain = texture2D(skyNoise, g * 1.9).r - 0.5; for (int i = 0; i < 7; i++) { float k = (float(i) - 3.0) / 3.0; sum += texture2D(mirror, at + o * 0.012 + vec2(grain * 0.25, k + grain) * rough).rgb; }
      float slope = 1.0 - max(0.0, normalize(cameraPosition - vWhere).y); outgoingLight += sum / 7.0 * (0.03 + 0.97 * pow(slope, 5.0)) * wet * (1.0 - snowy) * mix(0.5, 1.15, pool) * ${shine.toFixed(2)}; }\n#include <opaque_fragment>`); });

// The street upside down, seen from under the road, for whatever's wet to show. Only drawn while something is
export function mirror() {
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), flip = new THREE.Matrix4().makeScale(1, -1, 1); M.mirror.value = rt.texture; eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
  return { draw(gl, scene, camera, wet, w, h, hide) {
    M.mirrored.value = wet > 0.02 ? 1 : 0; if (!M.mirrored.value) return; const s = Math.max(0.35, Math.min(0.5, 700 / w)); if (rt.width !== Math.round(w * s) || rt.height !== Math.round(h * s)) rt.setSize(Math.round(w * s), Math.round(h * s));
    camera.updateMatrixWorld(); eye.matrixWorld.multiplyMatrices(flip, camera.matrixWorld).multiply(flip); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); eye.projectionMatrix.copy(flip).multiply(camera.projectionMatrix).multiply(flip); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); M.mirrorAt.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    const was = hide.map((o) => o.visible), auto = gl.shadowMap.autoUpdate; hide.forEach((o) => { o.visible = false; }); gl.shadowMap.autoUpdate = false; M.mirrored.value = 0; gl.setRenderTarget(rt); gl.render(scene, eye); gl.setRenderTarget(null); hide.forEach((o, i) => { o.visible = was[i]; }); gl.shadowMap.autoUpdate = auto; M.mirrored.value = 1;
  } };
}
