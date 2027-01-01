// Slab towers, after the real ones: concrete frames, balconies in shadow, blank end walls, a box of machinery on the roof. By day the
// glass has the sky in it. As it gets dark people come home, one window at a time.
import * as THREE from 'three';
import { breath } from './bits.js';
import { blotches, dice, pick, roller, row, speckle, surface } from './kit.js';
import { haze, patch } from './light.js';

const WALLS = ['#cfc8bb', '#b9b1a6', '#d8d3ca', '#c4b39c'], GLASS = ['#54708f', '#3d5876', '#7f9cb8', '#2e4057', '#a9c2d6'], CURTAINS = ['rgba(235,230,220,.75)', 'rgba(214,200,176,.7)', 'rgba(150,160,176,.6)'];
// One bay is 32 px wide, one storey 26 px tall. Painted twice: as it looks, and only its windows (red: bare glass. green: curtains)
async function front(kind, seed, wall) {
  const cols = kind === 'point' ? 9 : 16, rows = kind === 'point' ? 32 : 20, W = cols * 32, H = rows * 26 + 30, r = dice(seed), m = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); m.canvas.width = W; m.canvas.height = H; m.fillStyle = '#000'; m.fillRect(0, 0, W, H);
  const map = await roller(W, H, async (x) => {
    x.fillStyle = wall; x.fillRect(0, 0, W, H); blotches(x, W, H, 40, ['rgba(60,56,52,.10)', 'rgba(255,255,255,.10)'], 30, 160, seed);
    const pane = (a, b, w, h) => { const c = pick(r, GLASS), g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, c); g.addColorStop(1, 'rgba(20,26,34,.92)'); x.fillStyle = c; x.fillRect(a, b, w, h); x.fillStyle = g; x.globalAlpha = 0.5; x.fillRect(a, b, w, h); x.globalAlpha = 1; m.fillStyle = '#f00'; m.fillRect(a, b, w, h); if (r() < 0.45) { const q = w * (0.25 + r() * 0.6), left = r() < 0.5 ? a : a + w - q; x.fillStyle = pick(r, CURTAINS); x.fillRect(left, b + 1, q, h - 2); m.fillStyle = '#0f0'; m.fillRect(left, b + 1, q, h - 2); } x.fillStyle = 'rgba(230,232,236,.55)'; x.fillRect(a + w / 2 - 0.7, b, 1.4, h); m.fillStyle = '#000'; m.fillRect(a + w / 2 - 0.7, b, 1.4, h); };
    const over = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); m.fillStyle = '#000'; m.fillRect(a, b, w, h); };
    for (let j = 0; j < rows; j++) { if (j % 5 === 4) await breath(); const y = 26 + j * 26; for (let i = 0; i < cols; i++) { const a = i * 32, deep = kind === 'point' ? [1, 2, 4, 6, 7].includes(i) : i % 4 !== 3;
      if (kind === 'long') { if (i % 5 === 2) { x.fillStyle = '#3b3634'; x.fillRect(a + 2, y, 28, 26); pane(a + 5, y + 2, 22, 14); over('rgb(52,45,42)', a + 1, y + 16, 30, 9); } else pane(a + 10, y + 5, 12, 14); continue; }
      if (deep) { x.fillStyle = 'rgba(40,42,48,.92)'; x.fillRect(a, y, 32, 20); pane(a + 3, y + 5, 26, 13); x.fillStyle = 'rgba(12,14,20,.5)'; x.fillRect(a, y, 32, 5); over(r() < 0.12 ? pick(r, ['#8b6f5a', '#6f7f92', '#a39a8c']) : wall, a, y + 17, 32, 9); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(a, y + 17, 32, 1.5); } else if (kind !== 'point') pane(a + 9, y + 5, 14, 13); } }
    if (kind === 'point') { x.fillStyle = 'rgba(40,40,44,.35)'; for (const a of [0, 3, 5, 8]) x.fillRect(a * 32, 26, 3, H); } x.fillStyle = wall; x.fillRect(0, 0, W, 26); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 24, W, 3); await speckle(x, W, H, 14, seed);
  });
  const panes = surface(new THREE.CanvasTexture(m.canvas), false); panes.anisotropy = 4; return { map, panes, cols, H };
}
// who's in, what colour their lamp is, how bright, and whether they've drawn the curtains
const windows = (mat, { panes, cols, H }) => patch(mat, 'windows', (s) => {
  s.uniforms.panes = { value: panes }; s.vertexShader = s.vertexShader.replace('// own', '// own\nflat varying float whose;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwhose = float(gl_InstanceID) * 7.13;');
  s.fragmentShader = s.fragmentShader.replace('// own', `// own\nflat varying float whose; uniform sampler2D panes; float draw(vec3 k) { return fract(sin(dot(k, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`).replace('#include <opaque_fragment>', `vec4 pane = texture2D(panes, vMapUv); if (pane.r + pane.g > 0.02) {
      float down = (1.0 - vMapUv.y) * ${H.toFixed(1)} - 26.0; vec2 cell = vec2(floor(vMapUv.x * ${cols.toFixed(1)}), floor(down / 26.0)); vec3 home = vec3(floor(cell.x * 0.5 + mod(cell.y, 2.0) * 0.5), cell.y, whose), room = vec3(cell, whose + 3.0);
      float in_ = step(draw(home), lit * 1.25) * step(draw(room), 0.82), kind = draw(home + 5.0); vec3 lamp = kind < 0.62 ? vec3(1.0, 0.6, 0.27) : kind < 0.9 ? vec3(1.0, 0.8, 0.55) : vec3(0.68, 0.82, 1.0); float high = 0.35 + 1.25 * pow(draw(room + 9.0), 2.0), ceiling = 0.55 + 0.6 * (1.0 - fract(down / 26.0));
      vec3 face = inverseTransformDirection(normal, viewMatrix), way = reflect(normalize(vWhere - cameraPosition), face); float edge = 0.1 + 0.6 * pow(1.0 - abs(dot(normalize(vWhere - cameraPosition), face)), 3.0);
      outgoingLight = mix(outgoingLight, mix(skyLow, skyHigh, clamp(way.y * 1.4, 0.0, 1.0)) + skyGlow * pow(max(dot(way, skySun), 0.0), 160.0) * 5.0 * skyBurn * (1.0 - skyGrey), pane.r * edge * (1.0 - in_ * 0.7)); outgoingLight += lamp * high * ceiling * in_ * (pane.r * 0.85 + pane.g * vec3(1.0, 0.86, 0.7) * 0.6); }\n#include <opaque_fragment>`);
});
export async function towers() {
  const fronts = []; for (const [i, k] of ['slab', 'point', 'long', 'slab', 'point'].entries()) { fronts.push([k, await front(k, 31 + i * 7, WALLS[i % WALLS.length])]); await breath(); }
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); box.clearGroups(); [0, 1, 2].forEach((k) => box.addGroup(k * 12, 12, k)); // ends, top and bottom, fronts
  const ends = []; for (const [i, w] of WALLS.entries()) ends.push(await roller(128, 512, async (x) => { x.fillStyle = w; x.fillRect(0, 0, 128, 512); blotches(x, 128, 512, 16, ['rgba(60,50,40,.14)', 'rgba(255,255,255,.1)'], 20, 90, i + 60); x.fillStyle = 'rgba(0,0,0,.12)'; for (let j = 0; j < 20; j++) x.fillRect(0, j * 26, 128, 1.5); x.fillStyle = 'rgba(40,40,46,.6)'; for (let j = 1; j < 19; j++) x.fillRect(58, j * 26 + 6, 12, 12); await speckle(x, 128, 512, 12, i); }));
  // list: { which: 0-4, storeys, x, y, z, turn, long, back }. Each stands for a slab block and the lift housing on its roof. reach: how much further than usual you can see them
  return { make(list, reach = 1) { const plain = (map) => haze(new THREE.MeshLambertMaterial({ map }), reach), flat = haze(new THREE.MeshLambertMaterial({ color: '#8f8a84' }), reach), g = new THREE.Group(), rows = fronts.flatMap(([kind, f], k) => { const mine = list.filter((q) => q.which === k); if (!mine.length) return []; const glass = windows(new THREE.MeshLambertMaterial({ map: f.map }), f), mats = [plain(ends[k % ends.length]), flat, haze(glass, reach)], { width, height } = f.map.image; const sized = mine.map((q) => { const tall = q.storeys * 2.9, wide = tall * (width / height); return { ...q, tall, wide, size: [wide, tall, kind === 'point' ? wide * 0.8 : 17] }; }); return [row([[box, mats]], sized, { shadow: false }), row([[box, mats[0]]], sized.map((q) => ({ ...q, y: (q.y ?? 0) + q.tall, size: [q.wide * 0.3, 4.5, 9] })), { shadow: false })]; }); g.add(...rows); g.userData.rows = rows; g.userData.move = (far) => rows.forEach((w) => w.userData.move(far)); return g; } };
}
