// The trees along the road. Each is a flat picture of a tree, lit as if it were round: by the sky, the sun, and any street lamp near
// enough to reach it. They're in leaf when Toronto's are. And there's a breath of wind.
import * as THREE from 'three';
import { breath, torontoDate } from './bits.js';
import { TREES } from './files.js';
import { cards, dice, image, painted } from './kit.js';
import { haze, patch } from './light.js';

const today = () => { const t = torontoDate(); return (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); };
export const season = (day = today()) => (day >= 1108 || day < 428 ? 'winter' : day >= 1006 ? 'autumn' : 'summer');
export const grass = () => new THREE.Color(...{ winter: [1.42, 0.98, 1.05], autumn: [1.15, 0.98, 1], summer: [1, 1, 1] }[season()]); // it goes the colour of straw when it's cold

// Four trees with nothing on them, grown a branch at a time: every one heads for the light, forks, and thins as it goes, down to twigs
// a pixel wide. The same size as the leafy ones: 8.4 m wide and 8.6 m tall, side by side. Twigs of the same thickness and colour are drawn in
// one go, because there are thousands. (As a picture they'd be a few hundred KB)
async function bare() { const t = painted(2048, 524, () => {}), x = t.image.getContext('2d'), S = 524 / 8.6, { PI, cos, sin, abs } = Math; x.lineCap = 'round'; for (let k = 0; k < 4; k++) { await breath(); const strokes = {}, r = dice(41 + k * 13), ox = k * 512 + 256, reach = 3.75, tall = 7.6 + r() * 0.7;
  const grow = (a, b, t, wide, left, far) => { const n = left > 4 ? 6 : 4, q = (left > 5 ? 0.3 : 0.1 + left * 0.035) * (0.8 + r() * 0.5); for (let i = 0; i < n; i++) { t += (r() - 0.5) * 0.3 + (PI / 2 - t) * 0.045; const c = a + cos(t) * q, d = b + sin(t) * q; if ((c / reach) ** 2 + (Math.max(0, d - 4.4) / (tall - 4.4)) ** 2 + (Math.max(0, 3.6 - d) / 2) ** 2 > far || abs(c) > 4.1) return; const w = wide * (1 - (i / n) * 0.2), lum = 62 + r() * 26; const key = (w * S > 3 ? Math.round(w * S * 2) * 4 : Math.round(w * S * 8)) * 8 + ((lum - 62) >> 2), p = (strokes[key] ??= { lum, wide: w * S, path: new Path2D() }).path; p.moveTo(ox + a * S, 524 - b * S); p.lineTo(ox + c * S, 524 - d * S); a = c; b = d; if (left > 1 && i && r() < 0.34) grow(a, b, t + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), wide * 0.5, left - 2, far * (0.82 + r() * 0.3)); }
    if (left > 0) { const s = r() < 0.5 ? -1 : 1, w = 0.68 + r() * 0.12; grow(a, b, t + s * (0.1 + r() * 0.22), wide * w, left - 1, far * (0.88 + r() * 0.2)); grow(a, b, t - s * (0.28 + r() * 0.36), wide * (1.32 - w), left - 1, far * (0.8 + r() * 0.26)); } };
  let a = 0, b = -0.15, t = PI / 2 + (r() - 0.5) * 0.07; x.strokeStyle = '#4b423b'; for (let i = 0; i < 9; i++) { const c = a + cos(t) * 0.22, d = b + sin(t) * 0.22; x.lineWidth = (0.27 - i * 0.008) * S; x.beginPath(); x.moveTo(ox + a * S, 524 - b * S); x.lineTo(ox + c * S, 524 - d * S); x.stroke(); a = c; b = d; t += (r() - 0.5) * 0.06; }
  for (const s of [-0.95, -0.55, -0.18, 0.2, 0.58, 0.98]) grow(a, b - abs(s) * 0.3, PI / 2 + s * (0.85 + r() * 0.25), 0.115 - abs(s) * 0.02, 8, 1.02);
  let drawn = 0; for (const q of Object.values(strokes).sort((p, q) => q.wide - p.wide)) { if (++drawn % 24 === 0) { x.getImageData(0, 0, 1, 1); await breath(); } // it's only when it's read back that it's really drawn
     x.strokeStyle = `rgb(${q.lum + 7},${q.lum - 3},${q.lum - 11})`; x.globalAlpha = Math.min(1, 0.35 + q.wide * 0.75); x.lineWidth = Math.max(0.7, q.wide); x.stroke(q.path); } x.globalAlpha = 1; x.getImageData(0, 0, 1, 1); } return t; }

export async function trees(reach = 1, sway = 1) { // sway: more where they're further off, so you can just see it
  const now = season(), off = now === 'winter', { mat, make } = cards(off ? await bare() : image(TREES), { alphaTest: 0.48, tone: true, blend: off });
  patch(mat, `leaves${now}${sway}`, (s) => {
    s.vertexShader = s.vertexShader.replace('// own', '// own\nvarying vec2 vCard; varying vec3 vSide, vFace;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vCard = uv; vSide = normalize((instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vFace = normalize((instanceMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz); { float own = float(gl_InstanceID) * 2.399; transformed.x += breeze * uv.y * uv.y * ${(0.0034 * sway).toFixed(5)} * (sin(time * 0.71 + own) + 0.45 * sin(time * 1.63 + own * 1.7)); } // a few centimetres, at the very top`);
    s.fragmentShader = s.fragmentShader.replace('// own', `// own\nvarying vec2 vCard; varying vec3 vSide, vFace;`)
      .replace('#include <map_fragment>', `vec2 leaf = vMapUv + breeze * smoothstep(0.25, 0.6, vCard.y) * ${(0.00045 * Math.min(sway, 2.4)).toFixed(6)} * vec2(sin(time * 1.9 + vCard.y * 37.0 + vCard.x * 19.0), cos(time * 1.4 + vCard.x * 31.0)); vec4 seen = texture2D(map, leaf); if (seen.a < ${off ? '0.02' : '0.3'}) discard; diffuseColor *= seen;`)
      .replace('#include <opaque_fragment>', `{ vec2 q = (vCard - vec2(0.5, 0.58)) * vec2(2.05, 2.3); float bulge = sqrt(max(0.06, 1.0 - dot(q, q))); vec3 n = normalize(vSide * q.x + vec3(0.0, 1.0, 0.0) * (q.y + 0.12) + vFace * bulge), eye = normalize(vWhere - cameraPosition);
        float up = n.y * 0.5 + 0.5, facing = dot(n, sunTo), inside = ${off ? '1.0' : '0.72 + 0.5 * smoothstep(0.05, 0.3, seen.g)'}; vec3 light = mix(skyBounce, skyLight, smoothstep(0.05, 0.95, up)) * (0.62 + 0.38 * up) + sunLight * pow(max(0.0, facing * 0.74 + 0.26), 1.25) * inside ${off ? '' : '+ sunLight * vec3(1.0, 1.05, 0.35) * pow(max(0.0, dot(eye, sunTo)), 5.0) * 0.55'} + lampsOn(vWhere, n, ${off ? '0.55' : '0.22'}, true);
        vec3 own = diffuseColor.rgb${now === 'autumn' ? ' * mix(vec3(1.9, 0.95, 0.35), vec3(1.5, 0.55, 0.3), fract(vWhere.z * 0.37))' : ''}; float above = cover > 0.01 ? texture2D(map, leaf + vec2(0.0, 0.0045)).a : 1.0, capped = cover * clamp((1.0 - above) * 0.95 + smoothstep(0.15, 0.85, n.y) * ${off ? '0.22' : '0.55'} * smoothstep(0.08, 0.2, seen.g), 0.0, 1.0); own = mix(own, vec3(0.86, 0.9, 0.96), capped); outgoingLight = own * light * 1.55; }\n#include <opaque_fragment>`); });
  haze(mat, reach); return { mat, make, bare: off };
}
