// The lens itself. A fisheye off a skate filmer's camera: turned metal, a rubber focusing ring with ribs to get hold of, black steps
// inside to swallow stray light, and a front glass that bulges out past all of it, with the picture in it. It's a thing in a room, not
// a drawing: two softboxes and a window light it, so as it turns to follow the cursor the light slides over the metal and across the glass.
// Its measurements are in hundredths of the old drawing's box: the picture is 44 across from its middle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { breath } from '../../engine/bits.js';

const GLASS = 44.3, BULGE = 15, FAR = 330, TURN = THREE.MathUtils.degToRad(11); // the glass: its rim, and how far it stands out. How far off you are. How far round it goes
const { clamp, lerp } = THREE.MathUtils;

// The room, as the lens sees it: a big soft light up and to the left, a tall one on the right, a window low down, and the page itself
// all round. It's written once for the glass (which looks things up sharply) and drawn into a little picture for the metal (which doesn't)
const ROOM = `
float lit(vec3 d, vec3 at, vec3 across, vec2 half_, float soft) { vec3 n = normalize(at), u = normalize(across - n * dot(across, n)), v = cross(n, u); float w = dot(d, n); if (w <= 0.0) return 0.0; vec2 p = vec2(dot(d, u), dot(d, v)) / w; vec2 q = smoothstep(half_ + soft, half_ - soft, abs(p)); return q.x * q.y; }
vec3 room(vec3 d, float page) {
  vec3 c = mix(vec3(0.012), vec3(0.5, 0.51, 0.53), page) * (0.35 + 0.65 * smoothstep(-0.2, 0.9, d.z)) + vec3(0.02) * (d.y * 0.5 + 0.5);
  c += vec3(1.0, 0.985, 0.96) * 11.0 * lit(d, vec3(-0.62, 0.74, 0.62), vec3(1.0, 0.25, 0.0), vec2(0.42, 0.26), 0.05);
  c += vec3(0.86, 0.93, 1.0) * 5.0 * lit(d, vec3(1.0, 0.12, 0.42), vec3(0.0, 0.0, 1.0), vec2(0.13, 0.72), 0.05);
  float bars = lit(d, vec3(-0.35, -0.85, 0.5), vec3(1.0, 0.0, 0.0), vec2(0.36, 0.22), 0.02); return c + vec3(1.0, 0.97, 0.9) * 1.6 * bars; }`;

// What the glass shows of it: a window up on the left, in panes, a long thin light down the right, and the white of the page round the rim
const GLINT = `
float pane(vec3 d, vec3 at, vec3 across, vec2 size, vec2 panes, float bar) { vec3 n = normalize(at), u = normalize(across - n * dot(across, n)), v = cross(n, u); float w = dot(d, n); if (w <= 0.0) return 0.0; vec2 p = vec2(dot(d, u), dot(d, v)) / w / size * 0.5 + 0.5; if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return 0.0; vec2 g = abs(fract(p * panes) - 0.5), f = fwidth(p * panes) + 0.012; vec2 q = smoothstep(0.5 - bar + f * 0.5, 0.5 - bar - f, g); return q.x * q.y * (0.55 + 0.45 * p.y); }
vec3 glint(vec3 d, float page) {
  vec3 c = vec3(0.9, 0.96, 1.0) * 8.0 * pane(d, vec3(-0.68, 0.76, 1.0), vec3(1.0, 0.18, 0.0), vec2(0.2, 0.26), vec2(2.0, 3.0), 0.045);
  c += vec3(1.0, 0.97, 0.92) * 5.0 * lit(d, vec3(1.0, -0.1, 0.32), vec3(0.0, 0.0, 1.0), vec2(0.05, 0.85), 0.03);
  return c + mix(vec3(0.05, 0.055, 0.07), vec3(1.0), page) * smoothstep(0.62, -0.1, d.z) * 0.9; }`;

// a shape turned on a lathe. Points are [distance from the middle, how far forward]; where two meet at a corner, it stays a corner
const turned = (points, n = 180) => mergeGeometries(points.slice(1).map((q, i) => { const p = points[i], g = new THREE.LatheGeometry([new THREE.Vector2(p[0], p[1]), new THREE.Vector2(q[0], q[1])], n); g.rotateX(Math.PI / 2); return g; }));
// the rubber: ribs all the way round, a little rounded over at the front
function ribbed(inner, low, high, from, to, ribs) {
  const pos = [], at = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z], quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), T = (Math.PI * 2) / ribs, cut = [[0, low], [0.13, low], [0.23, high], [0.9, high], [1, low]];
  for (let i = 0; i < ribs; i++) for (let k = 0; k < cut.length - 1; k++) { const a = (i + cut[k][0]) * T, b = (i + cut[k + 1][0]) * T, r = cut[k][1], s = cut[k + 1][1], e = 0.55; quad(at(r, a, from), at(s, b, from), at(s, b, to - e), at(r, a, to - e)); quad(at(r, a, to - e), at(s, b, to - e), at(s - e, b, to), at(r - e, a, to)); quad(at(r - e, a, to), at(s - e, b, to), at(inner, b, to), at(inner, a, to)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

export async function lens(film) {
  const scene = new THREE.Scene(), camera = new THREE.Camera(), whole = new THREE.Group(), focus = new THREE.Group(), page = { value: 1 }; scene.add(whole); whole.add(focus); camera.position.z = FAR;
  // ---- metal and rubber. Two finishes: black for the white page, silver for the black one
  const both = { side: THREE.DoubleSide }, metal = new THREE.MeshStandardMaterial({ roughness: 0.36, metalness: 1, ...both }), edge = new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 1, ...both }), rubber = new THREE.MeshStandardMaterial({ roughness: 0.74, metalness: 0, ...both }), inside = new THREE.MeshStandardMaterial({ color: '#0a0a0b', roughness: 0.62, metalness: 0.1, ...both }), red = new THREE.MeshStandardMaterial({ color: '#d8130c', roughness: 0.28, metalness: 0, emissive: '#5c0300' });
  const add = (g, m, to = whole) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; to.add(q); return q; };
  await breath(); add(turned([[44.2, -3.4], [44.9, -3.4], [44.9, -2.5], [45.7, -2.5], [45.7, -1.6], [46.5, -1.6], [46.5, -0.6], [47.1, -0.6]]), inside); // the steps
  add(turned([[47.1, -0.6], [47.1, 0.5]]), inside); add(turned([[47.1, 0.5], [47.5, 0.9]]), edge); add(turned([[47.5, 0.9], [48.3, 0.9]]), metal); add(turned([[48.3, 0.9], [49.2, 0.1]]), edge); add(turned([[49.2, 0.1], [49.6, -4.6], [50.1, -5]]), metal); // the front ring, with bright cut edges
  await breath(); add(turned([[50.1, -5], [50.1, -7.2]]), inside); await breath(); add(ribbed(51.4, 53.2, 53.9, -22, -5.6, 156), rubber, focus); add(turned([[50.1, -5.6], [51.4, -5.6]]), rubber, focus);
  await breath(); add(turned([[53.2, -22], [53.2, -23.4]]), edge); add(turned([[53.2, -23.4], [51.8, -24.6], [51.8, -36], [47, -40], [47, -52]]), metal); // the barrel, going back to the camera
  const dot = add(new THREE.SphereGeometry(1.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.55).translate(51.75, 0, -5.6), red, focus); dot.renderOrder = 1;

  // ---- the front glass. The picture's in it, bent the way it always was; and over that, what any piece of coated glass shows: the
  // lights in the room, tinted by the coatings, and fainter coloured ghosts of them off the pieces of glass further in
  await breath(); const R = (GLASS * GLASS + BULGE * BULGE) / (2 * BULGE), cap = Math.asin(GLASS / R), dome = new THREE.SphereGeometry(R, 96, 40, 0, Math.PI * 2, 0, cap).rotateX(Math.PI / 2).translate(0, 0, BULGE - R - 3);
  const glass = add(dome, new THREE.ShaderMaterial({ uniforms: { picture: { value: film.wide.texture }, spread: { value: film.spread }, much: { value: 0.04 }, halfway: { value: 1 }, page, lean: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec3 at, n, w; void main() { at = position; n = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D picture, spread; uniform float halfway, much, page; uniform vec2 lean; varying vec3 at, n, w; ${ROOM} ${GLINT}
      vec3 seen(vec2 p) { float r = length(p); vec2 u = p / max(r, 1e-4); vec3 c; for (int i = 0; i < 3; i++) { float q = r * (1.0 + (float(i) - 1.0) * 0.005 * r * r), s = tan(min(q, 0.999) * halfway) / tan(halfway); vec2 t = 0.5 + 0.5 * u * s; c[i] = mix(texture2D(picture, t)[i], texture2D(spread, t)[i], much); } return c; }
      // one of the pieces further in: the big light again, smaller, in one colour, and it moves the other way
      vec3 ghost(vec2 p, vec2 off, float size, vec3 tint) { vec2 q = (p - off) / size; float r = length(q); if (r > 1.0) return vec3(0.0); vec3 m = normalize(vec3(q * 0.72, sqrt(max(0.0, 1.0 - dot(q * 0.72, q * 0.72))))); return tint * min(3.0, dot(room(reflect(vec3(0.0, 0.0, -1.0), m), 0.0), vec3(0.33))) * smoothstep(1.0, 0.86, r); }
      void main() {
        vec2 p = at.xy / ${GLASS.toFixed(1)}; float r = length(p); vec3 eye = normalize(w - cameraPosition), m = normalize(n), c = seen(p) * (1.0 - smoothstep(0.78, 1.0, r) * 0.94);
        float face = clamp(-dot(eye, m), 0.0, 1.0), fresnel = 0.022 + 0.978 * pow(1.0 - face, 5.0); vec3 coat = mix(vec3(0.62, 0.42, 1.0), vec3(0.35, 1.0, 0.62), smoothstep(0.55, 0.98, face)); // violet at the edges, green toward the middle
        c += glint(reflect(eye, m), page) * fresnel * mix(coat, vec3(1.0), 0.45) * 1.25; vec2 k = lean;
        c += ghost(p, vec2(0.52, -0.5) - k * 1.1, 0.3, vec3(0.016, 0.007, 0.024)) + ghost(p, vec2(-0.6, 0.42) + k * 1.3, 0.2, vec3(0.008, 0.02, 0.014)) + ghost(p, vec2(0.68, -0.64) - k * 1.7, 0.1, vec3(0.03, 0.018, 0.006));
        gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }));

  // ---- what it stands on: the page, with its shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { off: { value: new THREE.Vector2() }, dark: { value: 0.3 } }, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, -46.0, 1.0); }', fragmentShader: 'uniform vec2 off; uniform float dark; varying vec2 p; void main() { float d = length(p - off); gl_FragColor = vec4(0.0, 0.0, 0.02, dark * pow(1.0 - smoothstep(38.0, 86.0, d), 1.7)); }' })); shadow.frustumCulled = false; shadow.renderOrder = -1; scene.add(shadow);

  // ---- the room, blurred, for the metal
  let made = null, maker = null; const rooms = {}, room = new THREE.Scene(), walls = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { page: { value: 1 } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float page; varying vec3 d; ${ROOM} void main() { gl_FragColor = vec4(room(normalize(d), page), 1.0); }` }); room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), walls));
  const furnish = (gl, dark) => { if (made === dark) return; made = dark; page.value = walls.uniforms.page.value = dark ? 0.12 : 1; const auto = gl.toneMapping; gl.toneMapping = THREE.NoToneMapping; maker ??= new THREE.PMREMGenerator(gl); scene.environment = (rooms[dark] ??= maker.fromScene(room, 0.012)).texture; /* one for each page, kept */ gl.toneMapping = auto;
    metal.color.set(dark ? '#c9ccd0' : '#17181b'); edge.color.set(dark ? '#f4f5f6' : '#7d8188'); rubber.color.set(dark ? '#8f9296' : '#0b0b0c'); rubber.roughness = dark ? 0.5 : 0.74; rubber.metalness = dark ? 0.7 : 0; shadow.material.uniforms.dark.value = dark ? 0 : 0.34; };

  // The metal's shader has to know what it reflects, so that's drawn first, and three.js makes three shaders of its own to do it. Here they're asked
  // for ahead of time, like all the others. (It keeps the last of them to itself. If a new version moves it, this only goes back to taking longer)
  const prepare = async (stage) => { const { gl } = stage, was = new Set(gl.info.programs), into = film.wide; maker ??= new THREE.PMREMGenerator(gl); await stage.ask(room, room, camera, into); const box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false })); await stage.ask(box, room, camera, into); if (maker._setSize && maker._allocateTargets) { maker._setSize(256); maker._allocateTargets().dispose(); const blur = new THREE.Mesh(maker._lodPlanes?.[0], maker._blurMaterial); if (maker._blurMaterial) await stage.ask(blur, room, camera, into); } return stage.built(gl.info.programs.filter((p) => !was.has(p))); };

  return { scene, camera, glass: glass.material.uniforms, furnish, prepare,
    // where its middle is on the canvas and how big a hundredth is, in dots. The canvas: w by h
    place(x, y, unit, w, h) { const P = camera.projectionMatrix.elements, near = 100, far = 700; P.fill(0); P[0] = (2 * unit * FAR) / w; P[5] = (2 * unit * FAR) / h; P[8] = 1 - (2 * x) / w; P[9] = 1 - (2 * y) / h; P[10] = -(far + near) / (far - near); P[14] = (-2 * far * near) / (far - near); P[11] = -1; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); },
    // which way it's facing (-1 to 1 across and down), how far the focusing ring has been turned, and how far the whole thing has rolled
    face(across, down, ring, roll) { const x = clamp(across, -1, 1), y = clamp(down, -1, 1); whole.rotation.set(y * TURN, x * TURN, -roll, 'YXZ'); focus.rotation.z = -ring; glass.material.uniforms.lean.value.set(x * 0.1, -y * 0.1); shadow.material.uniforms.off.value.set(lerp(6, -4, x * 0.5 + 0.5), lerp(-14, -4, y * 0.5 + 0.5)); return { x: x * TURN, y: y * TURN, far: FAR }; },
  };
}
