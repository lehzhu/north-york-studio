// Pieces of North York that both versions are built from: surfaces painted on the spot, flat pictures, and rows of things that come
// round again once they've gone past.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { breath, dice, pick } from './bits.js';
export { dice, pick };

// Every surface there is, so each can be handed to the graphics card in a moment of its own (stage.js), and the pictures still on their way
export const surfaces = new Set(), coming = [];
export const surface = (t, colour = true) => { if (colour) t.colorSpace = THREE.SRGBColorSpace; surfaces.add(t); return t; };
// Painted on the spot. roller is for the big ones: what's done to them can stop for breath (draw can be async), a strip or a few stains at a time
function sheet(w, h, colour, sharp, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = surface(new THREE.CanvasTexture(c), colour); t.anisotropy = sharp; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return [t, c.getContext('2d', { willReadFrequently: true })]; } // read back at once by speckle, so it's better off not on the graphics card
export function painted(w, h, draw, { repeat = null, colour = true, sharp = 8 } = {}) { const [t, x] = sheet(w, h, colour, sharp, repeat); draw(x, w, h); return t; }
export async function roller(w, h, draw, { repeat = null, colour = true, sharp = 8 } = {}) { const [t, x] = sheet(w, h, colour, sharp, repeat); await breath(); await draw(x, w, h); return t; }
// files: the same picture a few ways, best first, for browsers that can't open the best. Used in more than one place? Ask for that many
export function image(files, many = 1) {
  const list = Array.from({ length: many }, () => new THREE.Texture()); for (const t of list) { t.source = list[0].source; surface(t).anisotropy = 8; }
  coming.push((async () => { for (const src of files) { const i = new Image(); i.src = src; try { await i.decode(); } catch { continue; } list[0].image = i; for (const t of list) t.needsUpdate = true; return; } })()); return many > 1 ? list : list[0];
}

export async function speckle(x, w, h, amount, seed = 1) { let s = Math.imul(seed + 1, 0x9e3779b1) | 1; for (let top = 0; top < h; top += 128) { const d = x.getImageData(0, top, w, Math.min(128, h - top)), p = d.data; let i = 0; while (i < p.length) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; for (let k = 0; k < 32; k += 8, i += 4) { const v = (((s >>> k) & 255) / 255 - 0.5) * amount; p[i] += v; p[i + 1] += v; p[i + 2] += v; } } x.putImageData(d, 0, top); await breath(); } } // four dots to a throw
// something soft and round, everywhere at once, joining up at the edges. Nobody can tell that it's painted a quarter of the size and spread out
export function blotches(x, w, h, n, colours, r0, r1, seed) {
  const r = dice(seed), y = Object.assign(document.createElement('canvas'), { width: w / 4, height: h / 4 }).getContext('2d', { willReadFrequently: true }); y.scale(0.25, 0.25);
  for (let i = 0; i < n; i++) { const a = r() * w, b = r() * h, q = r0 + r() * (r1 - r0), c = pick(r, colours); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (a + dx + q < 0 || a + dx - q > w || b + dy + q < 0 || b + dy - q > h) continue; const g = y.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, q); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); y.fillStyle = g; y.fillRect(a + dx - q, b + dy - q, q * 2, q * 2); } }
  x.drawImage(y.canvas, 0, 0, w, h);
}
export function cracks(x, w, h, n, colour, seed) { const r = dice(seed); x.strokeStyle = colour; for (let i = 0; i < n; i++) { let a = r() * w, b = r() * h, t = r() * 6.28; x.lineWidth = 0.7 + r() * 1.6; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 14 + r() * 20; k++) { t += (r() - 0.5) * 1.1; a += Math.cos(t) * 14; b += Math.sin(t) * 14; x.lineTo(a, b); } x.stroke(); } }

// ---- things standing along the road, coming round again. long: how far apart the same thing is from itself. behind: how far
// back it goes before it's sent round to the front, which has to be out of sight, or you'd see it vanish
export const round = (x, far, long, behind) => ((((x - far + behind) % long) + long) % long) - behind;
// The same solid thing over and over, drawn in one go. parts: [[geometry or a few, material], ...]. spots: { x, y, z, turn, size, long, back }
export function row(parts, spots, { long, back, shadow = true } = {}) {
  const g = new THREE.Group(); g.userData.spots = spots; const all = parts.map(([geo, mat]) => { const m = new THREE.InstancedMesh(Array.isArray(geo) ? mergeGeometries(geo) : geo, mat, spots.length); m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; g.add(m); return m; });
  const at = new THREE.Matrix4(), place = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  g.userData.move = (far) => { spots.forEach((q, i) => { at.compose(place.set(round(q.x, far, q.long ?? long, q.back ?? back), q.y ?? 0, q.z), turn.setFromAxisAngle(up, q.turn ?? 0), q.size ? size.set(...q.size) : size.set(1, 1, 1)); for (const m of all) m.setMatrixAt(i, at); }); for (const m of all) m.instanceMatrix.needsUpdate = true; }; g.userData.move(0); return g;
}

// ---- many flat pictures from one atlas, each its own size and tint, drawn in one go
export function cards(map, { tone = false, fog = true, alphaTest = 0.4, unlit = true, blend = false } = {}) {
  const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); const M = unlit ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial, mat = new M({ map, alphaTest: blend ? 0 : alphaTest, transparent: blend, depthWrite: !blend, toneMapped: tone, fog, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 frame;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = frame.xy + uv * frame.zw;'); };
  if (!blend) mat.alphaToCoverage = true;
  return { mat, make(list, long, behind) { // list: { x, y, z, w, h, frame: [u, v, w, h], tint, flip }
    const mesh = new THREE.InstancedMesh(g.clone(), mat, list.length), F = new Float32Array(list.length * 4), m = new THREE.Matrix4(), c = new THREE.Color(), order = [...list].sort((a, b) => a.z - b.z); order.forEach((q, i) => { const [u, v, w, h] = q.frame; F.set(q.flip ? [u + w, v, -w, h] : [u, v, w, h], i * 4); mesh.setColorAt(i, c.set(q.tint ?? '#ffffff')); }); mesh.geometry.setAttribute('frame', new THREE.InstancedBufferAttribute(F, 4)); mesh.frustumCulled = false;
    mesh.userData.list = order; const size = new THREE.Vector3(); // eye: turn to face it, or from along the street a card is only a sliver
    mesh.userData.move = (far, eye) => { order.forEach((q, i) => { const x = round(q.x, far, long, q.back ?? behind); if (eye) m.makeRotationY(Math.atan2(eye.x - x, eye.z - q.z)); else m.identity(); m.scale(size.set(q.w, q.h, 1)).setPosition(x, q.y ?? 0, q.z); mesh.setMatrixAt(i, m); }); mesh.instanceMatrix.needsUpdate = true; }; mesh.userData.move(0); return mesh; } };
}
export const TREE = (i) => [i / 4, 0, 1 / 4, 1]; // the four trees in trees-*.webp; each picture is 8.4 m wide and 8.6 m tall
export const treeSize = (s) => ({ w: 8.4 * s, h: 8.6 * s });

// the dark right under the board that lamps and suns miss
export function contact(strength = 0.6) {
  const map = painted(128, 64, (x) => { x.scale(1, 0.5); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.42})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.6), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.006; m.renderOrder = 2;
  m.userData.under = (h, floor = 0, much = 1) => { m.position.y = floor + 0.006; m.material.opacity = Math.max(0, 1 - (h - floor) / 0.75) ** 1.6 * much; m.scale.setScalar(1 + (h - floor) * 0.7); }; return m;
}
// ---- things to skate, to the size the takes were recorded with. They stand at x = 0 and stretch forward; his line is z = 0
export function wedge({ long, high }, wide, mat) {
  const w = wide / 2, L = long, h = high, g = new THREE.BufferGeometry(), q = [[0, 0, w], [L, 0, w], [L, h, w], [0, 0, -w], [L, 0, -w], [L, h, -w]], tri = [[0, 1, 2], [3, 5, 4], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2]], uv = [[0, 0], [L, 0], [L, h]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap((t) => t.flatMap((i) => q[i])), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tri.flatMap((t, k) => t.flatMap((i) => (k < 2 ? uv[i % 3] : [q[i][0] + q[i][1], q[i][2]]))), 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
// a traffic cone to flip over: low enough to clear, bright enough to see coming
export function cone({ body = '#ff6a1f', band = '#f4f1ea', foot = '#23262b' } = {}) {
  const g = new THREE.Group(), add = (geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55 })); m.castShadow = m.receiveShadow = true; g.add(m); };
  add(new THREE.BoxGeometry(0.3, 0.025, 0.3).translate(0, 0.0125, 0), foot); add(new THREE.CylinderGeometry(0.022, 0.108, 0.33, 28).translate(0, 0.19, 0), body); add(new THREE.CylinderGeometry(0.0525, 0.0785, 0.1, 28).translate(0, 0.2, 0), band); return g;
}
// a ledge to grind: boxes as [long, tall, deep, middle's height, middle's depth, steel?]. y is its top. Its face stands 59 mm out
// from the middle of the board, against the inside of his outer wheels, which is where tools/takes/polish.mjs has him lock on
export const ledge = (L, y, face = 0.059, deep = 0.46) => [[L - 0.004, y - 0.004, deep - 0.004, (y - 0.004) / 2, face - deep / 2 - 0.002, 0], [L, 0.045, 0.045, y - 0.0225, face - 0.0225, 1]];
