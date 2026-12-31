// Fisheye: how skate videos have always been shot. Someone rolls alongside with a camera held at knee height and a lens that sees
// nearly everything. The picture is drawn wide, then bent into the circle such a lens throws.
import * as THREE from 'three';
import { blotches, cards, cone, contact, dice, image, painted, pick, row, speckle, TREE, treeSize, wedge, ledge } from '../../engine/kit.js';
import { skyDome, towers } from '../../engine/city.js';

const HALF = 61; // degrees from the middle of the picture to its edge
// The lens sees nearly to the end of the street he's come from, and right to the end when the mouse is over on the right. So nothing
// goes back to the front of the queue until it has turned into the sky: HAZE is where that starts and finishes, in metres
const HAZE = [60, 420], GONE = 424;

export async function fisheye(base) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(HALF * 2, 1, 0.05, 1200), r = dice(8), sunAt = [-0.5, 0.78, 0.62];
  const sky = skyDome({ top: '#2f7fd6', low: '#d5ebf7', under: '#c3d2e2', cover: 0.5, sun: [0.5, 0.62, -0.7], burn: 0.35, seed: 12 }); scene.add(sky); scene.fog = new THREE.Fog('#c9deee', 60, 420);
  const sun = new THREE.DirectionalLight('#fff1da', 3.5); sun.position.set(...sunAt).multiplyScalar(14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 40 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun, new THREE.HemisphereLight('#cfe4fb', '#a39a8c', 1.9));

  // ---- ground: big concrete slabs underfoot, a kerb, the road, grass across it
  const stone = image(`${base}concrete.webp`); stone.wrapS = stone.wrapT = THREE.RepeatWrapping; const pour = new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 0.45, roughness: 0.95, color: '#ffffff' }); stone.repeat.set(60, 4); const gone = { value: 0 };
  pour.onBeforeCompile = (s) => { s.uniforms.gone = gone; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 spot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nspot = (modelMatrix * vec4(position, 1.0)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 spot; uniform float gone;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 g = vec2(spot.x + gone, spot.y + 0.62) / 1.9, f = abs(fract(g) - 0.5), id = floor(g); float w = fwidth(g.x) + 0.004, v = fwidth(g.y) + 0.004, cut = max(smoothstep(0.5 - w - 0.004, 0.5 - 0.002, f.x), smoothstep(0.5 - v - 0.004, 0.5 - 0.002, f.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.19, 0.175), 0.5) * 2.35; diffuseColor.rgb *= (0.93 + 0.13 * fract(sin(dot(id, vec2(12.99, 78.2))) * 43758.5)) * (1.0 - 0.6 * cut); }`); };
  const lay = (d, z, y, mat, w = 260) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z - d / 2); m.receiveShadow = true; scene.add(m); return m; }; lay(14, 11.2, 0, pour);
  const tar = painted(512, 512, (x, w, h) => { x.fillStyle = '#6b6c6f'; x.fillRect(0, 0, w, h); blotches(x, w, h, 40, ['rgba(50,50,54,.3)', 'rgba(130,130,134,.22)'], 30, 140, 3); speckle(x, w, h, 50, 4); }, { repeat: [60, 2] }), kerb = new THREE.Mesh(new THREE.BoxGeometry(260, 0.15, 0.24), new THREE.MeshStandardMaterial({ map: stone, color: '#e8e4dc', roughness: 0.9 })); kerb.position.set(0, -0.075, -2.86); kerb.receiveShadow = true; scene.add(kerb);
  lay(9, -2.98, -0.15, new THREE.MeshStandardMaterial({ map: tar, roughness: 0.95 })); const yellow = painted(256, 16, (x) => { x.fillStyle = '#f2b705'; x.fillRect(0, 0, 150, 16); }, { repeat: [44, 1] }); lay(0.14, -7.3, -0.144, new THREE.MeshStandardMaterial({ map: yellow, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }));
  const lawn = painted(512, 512, (x, w, h) => { x.fillStyle = '#6f8f3e'; x.fillRect(0, 0, w, h); blotches(x, w, h, 50, ['rgba(60,90,30,.35)', 'rgba(170,180,90,.25)'], 20, 110, 41); speckle(x, w, h, 60, 8); }, { repeat: [85, 40] }); lay(300, -12, -0.1, new THREE.MeshLambertMaterial({ map: lawn }), 1000);

  // ---- towers near enough to lean over you, a skyline, trees, lamps, and what you find on a pavement
  const more = dice(88), block = towers('day'), city = [[0, 0, -58, 21, 0.12], [1, 58, -74, 33, -0.2], [2, 112, -60, 14, 0], [3, 186, -66, 23, -0.1], [4, 236, -84, 31, 0.3], [2, 300, -78, 15, 0.15], [3, 360, -64, 19, -0.12], [4, 422, -80, 29, 0.24], [2, 474, -62, 16, 0.05], [0, 540, -70, 24, 0.14], [1, 598, -82, 32, -0.26], [2, 662, -74, 13, -0.1]].map(([which, x, z, storeys, turn]) => ({ which, x, y: -0.2, z, storeys, turn, long: 720, back: GONE + 40 }));
  for (let i = 0; i < 14; i++) { const q = i < 11 ? r : more; city.push({ which: i % 5, storeys: 14 + Math.floor(q() * 18), turn: q() * 0.8 - 0.4, z: -190 - q() * 90, x: i * 65 + q() * 20, y: -1, long: 910, back: 455 }); }
  const towns = block.make(city); scene.add(towns); for (const m of block.materials) sky.userData.haze(m, ...HAZE);
  const wood = cards(image(`${base}trees-sun.webp`), { alphaTest: 0.5, tone: true }), list = []; for (let i = 0; i < 87; i++) { const q = i < 26 ? r : more, s = 0.9 + q() * 0.7; list.push({ x: i * 6.2 + q() * 4, y: -0.3, z: -17 - q() * 26, ...treeSize(s), frame: TREE(Math.floor(q() * 4)), flip: false, tint: pick(q, ['#ffffff', '#f3ffe0', '#e8f2d8']) }); } sky.userData.haze(wood.mat, ...HAZE); const trees = wood.make(list, 87 * 6.2, GONE + 6); scene.add(trees);
  const paint = (color, roughness = 0.5, metalness = 0) => sky.userData.haze(new THREE.MeshStandardMaterial({ color, roughness, metalness }), ...HAZE), every = (step, from = 0, long = 441) => Array.from({ length: long / step }, (_, i) => from + i * step), ride = { long: 441, back: GONE }, box = (w, h, d, x, y, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), tube = (a, b, h, n, y) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0);
  const street = [
    row([[[tube(0.055, 0.085, 7.6, 12, 3.8), new THREE.CylinderGeometry(0.035, 0.04, 2.4, 8).rotateX(Math.PI / 2 + 0.12).translate(0, 7.7, -1.1), box(0.24, 0.1, 0.6, 0, 7.86, -2.3)], paint('#8d9499', 0.55, 0.5)]], every(9).map((x) => ({ x, z: -2.45 })), ride), // lamps
    row([[[tube(0.12, 0.14, 0.62, 16, 0.31), new THREE.SphereGeometry(0.13, 16, 10).translate(0, 0.64, 0), new THREE.CylinderGeometry(0.06, 0.06, 0.42, 10).rotateX(Math.PI / 2).translate(0, 0.42, 0), tube(0.18, 0.18, 0.05, 16, 0.03)], paint('#f0b418')]], every(63, 4).map((x) => ({ x, z: -2.2 })), ride), // hydrants
    row([[box(0.62, 1.15, 0.6, 0, 0.62), paint('#2d3a45')], [box(0.66, 0.1, 0.64, 0, 1.22), paint('#4b9f63')]], every(63, 25).map((x) => ({ x, z: -2.1 })), ride), // bins
    row([[[-0.17, 0, 0.17].map((z) => box(1.8, 0.045, 0.14, 0, 0.45, z)), paint('#a8703f')], [[-0.7, 0.7].map((x) => box(0.07, 0.44, 0.46, x, 0.22)), paint('#23282c', 0.7)]], every(63, 44).map((x) => ({ x, z: -2 })), ride), // benches
  ]; scene.add(...street);
  const shade = contact(0.5); scene.add(shade);

  const cast = image(`${base}concrete.webp`); cast.wrapS = cast.wrapT = THREE.RepeatWrapping; cast.repeat.set(0.9, 0.16); const slab = new THREE.MeshStandardMaterial({ map: cast, color: '#fffaf0', roughness: 0.85 }), bar = new THREE.MeshStandardMaterial({ color: '#d9362b', roughness: 0.4, metalness: 0.2 }), ply = new THREE.MeshStandardMaterial({ color: '#d9ac72', roughness: 0.7 });
  const props = (name, take) => { const g = new THREE.Group(), put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); }; if (take.ramp) g.add(wedge(take.ramp, 1.2, ply)); else if (!take.rail) return cone(); else { const { from, to, y } = take.rail, L = to - from; if (name === 'fifty') { for (const [w, h, d, up, to, mat] of ledge(L, y)) put(new THREE.BoxGeometry(w, h, d).translate(L / 2, up, to), mat ? bar : slab); } else { put(new THREE.CylinderGeometry(0.028, 0.028, L, 14).rotateZ(Math.PI / 2).translate(L / 2, y - 0.028, 0), bar); for (const x of [0.35, L / 2, L - 0.35]) put(new THREE.CylinderGeometry(0.022, 0.022, y, 10).translate(x, y / 2, 0), bar); } } return g; };

  // ---- the lens
  const wide = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 }), lens = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { picture: { value: wide.texture }, middle: { value: new THREE.Vector2() }, radius: { value: 1 }, half: { value: THREE.MathUtils.degToRad(HALF) } }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D picture; uniform vec2 middle; uniform float radius, half_; void main() { vec2 p = (gl_FragCoord.xy - middle) / radius; float r = length(p), edge = 1.0 - smoothstep(1.0 - 1.5 / radius, 1.0, r); if (edge <= 0.0) discard; vec2 n = p / max(r, 1e-4); vec3 c; for (int i = 0; i < 3; i++) { float q = r * (1.0 + (float(i) - 1.0) * 0.007 * r * r), s = tan(min(q, 0.999) * half_) / tan(half_); c[i] = texture2D(picture, 0.5 + 0.5 * n * s)[i]; } c *= 1.0 - smoothstep(0.8, 1.0, r) * 0.92; gl_FragColor = vec4(c, edge);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`.replaceAll('half_', 'halfway'), transparent: true }); lens.uniforms.halfway = lens.uniforms.half; delete lens.uniforms.half;
  const plate = new THREE.Scene(), one = new THREE.Camera(); plate.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens));

  let rise = 0; const eye = new THREE.Vector3(), look = new THREE.Vector3(), dots = new THREE.Vector2(), hand = (t) => Math.sin(t) * 0.5 + Math.sin(t * 2.17 + 1.3) * 0.3 + Math.sin(t * 4.73 + 0.7) * 0.2;
  return {
    scene, camera, exposure: 0.92, props, tee: '#e23a24', page: null, back: 120, at: { x: 0.27, y: 0.5, r: 0.45 },
    size(w, h) { this.at = w / h > 1.15 ? { x: 0.268, y: 0.5, r: Math.min(0.445, (0.3 * w) / h) } : { x: 0.5, y: 0.235, r: 0.215 }; camera.aspect = 1; },
    frame({ dt, far: d, time, rider, x, y }) {
      gone.value = d; stone.offset.x = (d / 260) * 60; tar.offset.x = d / 4.33; yellow.offset.x = d / 5.9; lawn.offset.x = d / 11.7; towns.userData.move(d); for (const q of street) q.userData.move(d); sky.userData.drift(time * 0.0009);
      const h = rider.height; shade.userData.under(h); rise += (h - rise) * (1 - Math.exp(-dt * 7));
      // he's filmed from a board rolling just ahead. The cursor swings the camera round him
      eye.set(0.5 + x * 0.6 + hand(time * 0.9) * 0.025, 0.4 + rise * 0.34 - y * 0.18 + hand(time * 1.3 + 4) * 0.018, 1.28); look.set(-0.06 + x * 0.1, 0.74 + rise * 0.6 - y * 0.05, 0);
      camera.position.copy(eye); camera.up.set(Math.sin(hand(time * 0.7) * 0.02), 1, 0); camera.lookAt(look); camera.rotateZ(-0.05 - x * 0.03);
      sky.position.copy(eye); trees.userData.move(d, eye);
    },
    draw(gl) { gl.getDrawingBufferSize(dots); const R = this.at.r * dots.y, s = Math.min(1700, Math.round(R * 2 * 1.35)); if (wide.width !== s) wide.setSize(s, s); lens.uniforms.radius.value = R; lens.uniforms.middle.value.set(this.at.x * dots.x, (1 - this.at.y) * dots.y); gl.setRenderTarget(wide); gl.render(scene, camera); gl.setRenderTarget(null); gl.setClearColor(this.page?.paper ?? '#ffffff', 1); gl.render(plate, one); },
  };
}
