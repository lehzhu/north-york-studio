// Light. From how high the sun is and what the weather's doing, every colour both streets are lit with, worked out in one place.
// There are no painted glows: a lamp is a small bright thing, and what you see round it is the ground and the leaves it falls on.
import * as THREE from 'three';
import { breath } from './bits.js';
import { dice, painted } from './kit.js';

const { smoothstep, clamp } = THREE.MathUtils, FACING = 300; // the way both cameras look, in degrees from north: late sun falls down the street, and in summer it sets at the end of the view
// The sun's height in degrees; the sky overhead, along the horizon, and over the sun; clouds where they're lit, and underneath; the
// sun, its strength, the sky's strength, and how far the camera opens up. At -5 it's the drone film's own sky
const HOURS = [
  [-18, '#070b18', '#18203a', '#1c2340', '#2b2f45', '#171b2c', '#a9c0f0', 0.13, 0.3, 1.15], [-12, '#0b1834', '#20365f', '#2a3c64', '#2c3857', '#18213a', '#a9c0f0', 0.13, 0.42, 1.12], [-7, '#173f74', '#2c5189', '#4a6392', '#3d5480', '#22375e', '#a9c0f0', 0.07, 0.72, 1.08],
  [-5, '#2560a0', '#365f97', '#7b86a6', '#5c74a0', '#314c7c', '#ff7f45', 0, 0.95, 1.05], [-3, '#3268a8', '#5f7fac', '#c09a86', '#8d8fae', '#46598a', '#ff7f45', 0.06, 1.15, 1.02], [-1, '#3b70b0', '#8596b6', '#f0a070', '#d8a698', '#6a6f95', '#ff7338', 0.5, 1.35, 1],
  [1.2, '#3f76b6', '#a2adc4', '#ffad66', '#ffc08f', '#837f9e', '#ff8238', 1.7, 1.45, 0.97], [4, '#3c7cc2', '#b5c4d8', '#ffcd8f', '#ffdcb6', '#9a9fb8', '#ffa75c', 2.8, 1.6, 0.95], [9, '#3680cc', '#c6dbec', '#fbe6c4', '#fff0dc', '#b2bfd0', '#ffd099', 3.4, 1.75, 0.93],
  [20, '#2f7fd6', '#d2e8f5', '#e2edf2', '#ffffff', '#c3d2e2', '#ffeccb', 3.7, 1.9, 0.92], [60, '#2a76d0', '#cfe6f5', '#dcebf4', '#ffffff', '#c6d4e2', '#fff6e6', 3.9, 2, 0.9],
].map((q) => q.map((v) => (typeof v === 'string' ? new THREE.Color(v) : v)));
const SODIUM = new THREE.Color('#ff9a45');
// Every light is there all day, and one that's off is only dark: the shaders pass over it. Taking a light away, or its shadow, would mean
// building every shader again without it, and that stops the page for as long as it takes. It's what used to stick when the weather changed
for (const [chunk, was, now] of [['lights_fragment_begin', 'RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,'], ['lights_pars_begin', 'light.visible = true;', 'light.visible = ( light.color != vec3( 0.0 ) );']]) { if (!THREE.ShaderChunk[chunk].includes(was)) console.warn(`three.js has changed its ${chunk}`); THREE.ShaderChunk[chunk] = THREE.ShaderChunk[chunk].replaceAll(was, now); }

// ---- what every shader can ask for. One set, shared by everything on the page
const v = (value) => ({ value }), vec = () => v(new THREE.Vector3()), col = () => v(new THREE.Color());
export const LAMPS = 6, U = {
  time: v(0), gone: v(0), skyNoise: v(null), skyHigh: col(), skyLow: col(), skyWarm: col(), skyCloud: col(), skyUnder: col(), skyGlow: col(), skySun: vec(), skyWay: v(new THREE.Vector2(0, -1)), skyCover: v(0.5), skyGrey: v(0), skyBurn: v(0), skyDrift: v(new THREE.Vector2()),
  hazeFrom: v(60), hazeTo: v(420), sunTo: vec(), sunLight: col(), skyLight: col(), skyBounce: col(), lampLight: col(), lampAt: v(Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -999, 0, 0))), lit: v(0), wet: v(0), cover: v(0), raining: v(0), snowing: v(0), breeze: v(0),
};
// Declared once in any shader that wants it, however many things are done to it
export const AIR = `
#ifndef AIR
#define AIR
uniform sampler2D skyNoise; uniform vec3 skyHigh, skyLow, skyWarm, skyCloud, skyUnder, skyGlow, skySun, sunTo, sunLight, skyLight, skyBounce, lampLight; uniform vec2 skyWay, skyDrift; uniform vec4 lampAt[${LAMPS}]; uniform float skyCover, skyGrey, skyBurn, time, gone, hazeFrom, hazeTo, lit, wet, cover, raining, snowing, breeze;
  // the colour of the sky in a direction, for the sky itself and for whatever's far enough off to be turning into it
  vec3 skyAt(vec3 d) { vec3 n = normalize(d); float h = max(n.y, 0.0), side = dot(normalize(n.xz + 1e-4), skyWay) * 0.5 + 0.5; vec3 c = mix(mix(skyLow, skyWarm, side * side * side), skyHigh, pow(smoothstep(0.0, 0.75, h), 0.7));
    vec2 p = n.xz / (h + 0.14) * 0.11 + skyDrift; float a = textureLod(skyNoise, p, 0.0).r * 0.62 + textureLod(skyNoise, p * 3.1 + 0.3, 0.0).r * 0.28 + textureLod(skyNoise, p * 8.7, 0.0).r * 0.1, b = textureLod(skyNoise, p + normalize(skySun.xz + 1e-4) * 0.016, 0.0).r;
    float k = smoothstep(skyCover, skyCover + 0.17, a) * smoothstep(0.0, 0.14, h); vec3 q = mix(skyUnder, skyCloud, clamp(0.75 + (a - b) * 2.2, 0.0, 1.0)); c = mix(c, q, k * 0.94);
    c = mix(c, mix(skyUnder, skyCloud, clamp(0.12 + a * 0.62 + (1.0 - h) * 0.16, 0.0, 1.0)), skyGrey); float s = max(dot(n, skySun), 0.0); return c + skyGlow * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.8 + pow(s, 900.0) * 6.0) * skyBurn * (1.0 - skyGrey * 0.94) * (1.0 - k * 0.6); }
  // light from the street lamps on something at p facing n. It falls off the way light does, so there's no edge to it anywhere. Lamps
  // with a minus are ones three.js is already shining on the ground, with shadows; leaves still want to know about them
  vec3 lampsOn(vec3 p, vec3 n, float soft, bool every) { if (lampLight.r < 0.002) return vec3(0.0); float e = 0.0; for (int i = 0; i < ${LAMPS}; i++) { vec4 l = lampAt[i]; float on = every ? abs(l.w) : max(l.w, 0.0); if (on <= 0.0) continue; vec3 to = l.xyz - p; float d2 = dot(to, to); to *= inversesqrt(d2); e += on * pow(clamp(to.y * 1.15 + 0.08, 0.0, 1.0), 0.8) * max(0.0, mix(dot(n, to), 1.0, soft)) / (d2 + 0.6); } return lampLight * e; }
#endif
`;

// Changes a material's shader. Any number of these can be stacked on one. All of them get the above, and vWhere: where in the street
// this is. What one declares for itself goes at '// own'
export function patch(mat, key, f) {
  const before = mat.onBeforeCompile, had = mat.userData.patched ?? ''; mat.userData.patched = `${had}${key}|`; mat.customProgramCacheKey = () => mat.userData.patched;
  mat.onBeforeCompile = (s, gl) => { before.call(mat, s, gl); for (const k in U) s.uniforms[k] = U[k]; if (!s.fragmentShader.includes('#define AIR')) { for (const k of ['vertexShader', 'fragmentShader']) s[k] = s[k].replace('#include <common>', `#include <common>\n${AIR}\nvarying vec3 vWhere;\n// own`); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nw = instanceMatrix * w;\n#endif\nvWhere = (modelMatrix * w).xyz; }'); } f(s); }; return mat;
}
// Haze. With distance a thing turns into the very sky behind it, so by the time it's sent round again there's nothing left to see go
export const haze = (mat, reach = 1) => { mat.fog = false; return patch(mat, `haze${reach}`, (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `{ vec3 way = vWhere - cameraPosition; float f = smoothstep(hazeFrom * ${reach.toFixed(2)}, hazeTo * ${reach.toFixed(2)}, length(way)); if (f > 0.004) gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(way), f); }`); }); };

async function noise() { const N = 256, r = dice(12), h = new Float32Array(N * N); for (let o = 0, s = 4, a = 1; o < 6; o++, s *= 2, a *= 0.55) { await breath(); const g = Float32Array.from({ length: s * s }, r), at = (i, j) => g[(j % s) * s + (i % s)]; for (let y = 0; y < N; y++) for (let q = 0; q < N; q++) { const u = (q / N) * s, w = (y / N) * s, i = u | 0, j = w | 0, p = u - i, t = w - j, k = p * p * (3 - 2 * p), l = t * t * (3 - 2 * t); h[y * N + q] += a * ((at(i, j) * (1 - k) + at(i + 1, j) * k) * (1 - l) + (at(i, j + 1) * (1 - k) + at(i + 1, j + 1) * k) * l); } }
  await breath(); let lo = 9, hi = 0; for (const q of h) { lo = Math.min(lo, q); hi = Math.max(hi, q); } return painted(N, N, (x) => { const d = x.createImageData(N, N); h.forEach((q, i) => { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = ((q - lo) / (hi - lo)) * 255; d.data[i * 4 + 3] = 255; }); x.putImageData(d, 0, 0); }, { colour: false, repeat: [1, 1] }); }

// The sky, the sun and what comes down from the rest of the sky. clear, thick: how far you can see on a good day and in fog
export async function daylight(scene, { clear, thick, shadow = 5.5 }) {
  U.skyNoise.value ??= await noise(); const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 d; ${AIR} void main() { gl_FragColor = vec4(skyAt(d), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` })); dome.renderOrder = 1; dome.frustumCulled = false; scene.add(dome); // drawn after everything solid, so it's only painted where it shows
  const sun = new THREE.DirectionalLight(), all = new THREE.HemisphereLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 60 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target, all);
  const mix = HOURS[0].map((q) => (q.isColor ? q.clone() : q)), grey = new THREE.Color(), dull = (c, k, dark) => { const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; c.lerp(grey.setRGB(l * 0.97, l, l * 1.05), k).multiplyScalar(dark); };
  return { dome, sun, all, lamps: 0, dark: 0, exposure: 1, bright: 1,
    update(air, eye, dt) {
      const high = clamp(air.sun.high, -18, 60); let i = 0; while (i < HOURS.length - 2 && HOURS[i + 1][0] < high) i++; const a = HOURS[i], b = HOURS[i + 1], k = clamp((high - a[0]) / (b[0] - a[0]), 0, 1); mix.forEach((q, n) => { if (q.isColor) q.copy(a[n]).lerp(b[n], k); else mix[n] = a[n] + (b[n] - a[n]) * k; });
      const [, top, low, warm, cloud, under, ray, power, sky, open] = mix, over = smoothstep(air.cloud, 0.5, 1), gloom = (1 - 0.3 * air.rain) * (1 - 0.12 * over), day = smoothstep(high, -4, 8); // over: how much of the sky is shut
      dull(cloud, over * 0.75, gloom * (1 - over * 0.12)); dull(under, over * 0.75, gloom); dull(low, over * 0.6, 1); dull(warm, over * 0.8, 1); dull(top, over * 0.5, 1);
      U.skyHigh.value.copy(top); U.skyLow.value.copy(low); U.skyWarm.value.copy(warm); U.skyCloud.value.copy(cloud); U.skyUnder.value.copy(under); U.skyGlow.value.copy(ray); U.skyGrey.value = over * 0.96; U.skyCover.value = 0.8 - 0.42 * Math.min(1, air.cloud * 1.15); U.skyBurn.value = smoothstep(high, -6, 3) * 0.4 * (1 - air.fog * 0.6);
      const way = (air.sun.way - FACING) * (Math.PI / 180), up = (Math.max(high, -9) * Math.PI) / 180; U.skySun.value.set(Math.sin(way) * Math.cos(up), Math.sin(up), -Math.cos(way) * Math.cos(up)); U.skyWay.value.set(Math.sin(way), -Math.cos(way)); U.skyDrift.value.x += dt * (0.0007 + air.wind * 0.00005);
      // once it's down, the moon: high over his shoulder
      const moon = smoothstep(high, -5, -9); U.sunTo.value.copy(U.skySun.value); if (moon > 0) U.sunTo.value.set(-0.45, 0.8, 0.4); if (U.sunTo.value.y < 0.03) U.sunTo.value.y = 0.03; U.sunTo.value.normalize(); sun.position.copy(U.sunTo.value).multiplyScalar(26); const strong = Math.max(0, power * (1 - 0.97 * over) * (1 - 0.8 * air.fog) - 0.03 - 0.09 * day); sun.color.copy(ray); sun.intensity = strong; sun.shadow.autoUpdate = strong > 0; /* under a shut sky it throws no shadow, so none is worked out */ U.sunLight.value.copy(ray).multiplyScalar(strong / Math.PI);
      const full = sky * (1 + 0.3 * over * day) * gloom; all.color.copy(top).lerp(low, 0.55); { const l = Math.max(all.color.r, all.color.g, all.color.b, 1e-4); all.color.multiplyScalar(1 / l).lerp(grey.set('#ffffff'), 0.25 + 0.35 * over); } all.intensity = full; all.groundColor.set('#a39a8c').multiplyScalar(0.18 + 0.82 * day).lerp(grey.set('#ffffff'), air.cover * 0.4 * (0.2 + 0.8 * day)); U.skyLight.value.copy(all.color).multiplyScalar(full / Math.PI); U.skyBounce.value.copy(all.groundColor).multiplyScalar(full / Math.PI);
      this.dark = 1 - smoothstep(high, -3.5, 1.5 + 5 * over); U.lampLight.value.copy(SODIUM); const late = air.hour < 5.5 || air.hour > 23 ? 0.35 : 1; U.lit.value = (0.02 + 0.42 * (1 - smoothstep(high, -6, 5)) + 0.05 * over) * late;
      const thin = 1 - Math.max(air.fog, 0) ** 0.55; U.hazeFrom.value = thick[0] + (clear[0] - thick[0]) * thin; U.hazeTo.value = thick[1] + (clear[1] - thick[1]) * thin * (1 - 0.15 * over);
      U.wet.value = air.wet; U.cover.value = air.cover; U.raining.value = air.rain; U.snowing.value = air.snow; U.breeze.value = 0.6 + Math.min(1, air.wind / 40) * 0.8; this.exposure = open * (1 + 0.1 * over * day); this.bright = Math.max(low.g, over * cloud.g); dome.position.copy(eye);
    } };
}
