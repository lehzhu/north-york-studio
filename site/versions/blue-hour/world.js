// Blue hour: the drone film from down on the street. The towers, the lights along the horizon and the sky are cut from the film
// itself; the road, the lamps and everything near enough to move past quickly are built here.
import * as THREE from 'three';
import { belt, blotches, cards, cone, contact, cracks, dice, glow, glowMap, image, painted, pick, round, speckle, TREE, treeSize, wedge, ledge } from '../../engine/kit.js';

const SODIUM = '#ff8a2e', LAMPS = 17, KERB = 0.13;

export async function blueHour(base) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 1400), r = dice(11), night = `${base}night/`, { towers } = await fetch(`${night}towers.json`).then((q) => q.json());
  scene.fog = new THREE.Fog('#1f3761', 60, 420);

  // ---- sky: the film's own gradient, dithered so it doesn't band
  const skyMap = image(`${night}sky.png`), sky = new THREE.Mesh(new THREE.PlaneGeometry(1500, 420), new THREE.MeshBasicMaterial({ map: skyMap, fog: false, toneMapped: false, dithering: true, depthWrite: false })); sky.position.set(0, 204, -900); sky.renderOrder = -10; scene.add(sky);
  const horizon = image(`${night}horizon.webp`, { repeat: true }); horizon.repeat.set(3, 1); const strip = new THREE.Mesh(new THREE.PlaneGeometry(1500, 66), new THREE.MeshBasicMaterial({ map: horizon, fog: false, toneMapped: false, transparent: true, depthWrite: false })); strip.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = smoothstep(1.0, 0.72, vMapUv.y);'); }; strip.position.set(0, 20, -880); strip.renderOrder = -9; scene.add(strip);

  // ---- towers: [which, how far along, how far off, storeys tall, mirrored]
  const far = [['major', 0, -460, 33], ['crown', 96, -520, 22, 1], ['point', 176, -470, 27], ['pair', 286, -500, 29], ['ridge', 420, -480, 24, 1], ['blank', 492, -450, 17], ['major', 580, -520, 34, 1], ['point', 676, -460, 25, 1], ['crown', 770, -500, 23], ['ridge', 868, -510, 25]], near = [['slab', 36, -290, 20], ['long', 214, -262, 13], ['slab', 396, -300, 21, 1]];
  const map = image(`${night}towers.webp`), tower = ([name, x, z, floors, flip]) => { const t = towers[name], [u, v, w, h] = t.at, tall = floors * 2.95; return { x, z, y: -2, h: tall, w: tall * t.aspect, frame: [u, 1 - v - h, w, h], flip }; };
  const twice = (list, long) => [...list, ...list.map((q) => ({ ...q, x: q.x + long }))]; // once round is as wide as most windows see, so there are two of each
  const back = cards(map, { fog: false }).make(twice(far.map((t) => ({ ...tower(t), tint: '#a9b8d8' })), 960), 1920, 380), front = cards(map, { fog: false }).make(twice(near.map((t) => ({ ...tower(t), tint: '#d3d8e8' })), 560), 1120, 230); scene.add(back, front);

  // haze between them and the trees
  const haze = painted(4, 128, (x) => { const g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(40,66,116,.8)'); g.addColorStop(0.4, 'rgba(38,68,122,.32)'); g.addColorStop(1, 'rgba(36,66,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); }), mist = new THREE.Mesh(new THREE.PlaneGeometry(900, 62), new THREE.MeshBasicMaterial({ map: haze, transparent: true, depthWrite: false, fog: false, toneMapped: false })); mist.position.set(0, 27, -240); scene.add(mist);

  // ---- trees: a dark bank under the towers, then nearer ones
  const leaves = image(`${base}trees-soft.webp`), wood = cards(leaves, { alphaTest: 0.45 }), bank = [], street = [];
  for (let i = 0; i < 84; i++) { const s = 1.05 + r() * 1.05; bank.push({ x: i * 3.95 + r() * 3, y: -2.2 - r() * 1.6, z: -84 - r() * 60, ...treeSize(s), frame: TREE(Math.floor(r() * 4)), flip: r() < 0.5, tint: r() < 0.16 ? '#4b4428' : pick(r, ['#1a2a30', '#15242d', '#1f3036']) }); }
  for (const at of [4, 13, 30, 58, 66, 79, 108, 131, 139, 150]) { const s = 0.72 + r() * 0.5; street.push({ x: at + r() * 3, y: -0.35, z: -19 - r() * 20, ...treeSize(s), frame: TREE(Math.floor(r() * 4)), flip: r() < 0.5, tint: pick(r, ['#2a3833', '#24332f', '#3f4027']) }); }
  const hedge = wood.make(bank, 334, 120), trees = wood.make(street, 168, 48); scene.add(hedge, trees);

  // ---- little lights among them
  const lights = [], halo = glowMap(), P = 230, pos = new Float32Array(P * 3), col = new Float32Array(P * 3), c = new THREE.Color(); for (let i = 0; i < P; i++) { lights.push([r() * 340, 0.4 + r() * r() * 9, -46 - r() * 92]); c.set(r() < 0.62 ? '#ff9d4a' : r() < 0.7 ? '#fff1cf' : '#cfe2ff').multiplyScalar(0.45 + r() * 0.9).toArray(col, i * 3); }
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: halo, size: 3.4, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false })); dots.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dots.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); dots.frustumCulled = false; scene.add(dots);

  // ---- something on its way in to Pearson
  const plane = new THREE.Group(), white = glow(halo, '#ffffff', 5), red = glow(halo, '#ff4a4a', 7); white.position.x = 3; plane.add(white, red); scene.add(plane);

  // ---- ground
  const road = painted(1024, 1024, (x, w, h) => { x.fillStyle = '#5b5c5f'; x.fillRect(0, 0, w, h); blotches(x, w, h, 70, ['rgba(40,41,44,.35)', 'rgba(120,120,124,.22)', 'rgba(70,70,74,.3)'], 40, 210, 3); speckle(x, w, h, 62, 4); x.fillStyle = 'rgba(46,46,50,.45)'; x.fillRect(560, 210, 300, 190); x.strokeStyle = 'rgba(24,24,26,.6)'; x.lineWidth = 3; x.strokeRect(560, 210, 300, 190); cracks(x, w, h, 9, 'rgba(22,22,24,.8)', 9); }, { repeat: [30, 3] });
  const wet = painted(512, 512, (x, w, h) => { x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, w, h); blotches(x, w, h, 26, ['rgba(70,70,70,.55)', 'rgba(110,110,110,.5)'], 40, 150, 21); speckle(x, w, h, 40, 5); }, { repeat: [30, 3], colour: false });
  const lay = (w, d, z, y, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(20, y, z - d / 2); m.receiveShadow = true; scene.add(m); return m; };
  lay(180, 18, 16.7, 0, new THREE.MeshStandardMaterial({ map: road, roughnessMap: wet, roughness: 0.78, bumpMap: road, bumpScale: 0.6 }));
  const paint = painted(512, 64, (x) => { x.fillStyle = 'rgba(222,220,208,.92)'; x.fillRect(0, 12, 210, 40); x.globalCompositeOperation = 'destination-out'; scuffs(x, r, 512, 64); }, { repeat: [20, 1] }), line = lay(180, 0.14, 1.72, 0.004, new THREE.MeshStandardMaterial({ map: paint, transparent: true, roughness: 0.7, depthWrite: false })); line.renderOrder = 1;
  const slabs = painted(512, 512, (x, w, h) => { x.fillStyle = '#8f8d89'; x.fillRect(0, 0, w, h); blotches(x, w, h, 24, ['rgba(70,68,66,.3)', 'rgba(170,168,162,.25)'], 30, 140, 31); speckle(x, w, h, 40, 6); x.fillStyle = 'rgba(30,29,28,.85)'; x.fillRect(0, 0, 6, h); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(6, 0, 3, h); }, { repeat: [120, 1] });
  lay(180, 2.1, -1.5, KERB, new THREE.MeshStandardMaterial({ map: slabs, roughness: 0.9 }));
  const kerbMap = slabs.clone(); kerbMap.repeat.set(60, 0.12); const kerb = new THREE.Mesh(new THREE.BoxGeometry(180, KERB, 0.2), new THREE.MeshStandardMaterial({ map: kerbMap, color: '#c9c6bf', roughness: 0.9 })); kerb.position.set(20, KERB / 2, -1.4); kerb.receiveShadow = true; scene.add(kerb);
  const lawn = painted(512, 512, (x, w, h) => { x.fillStyle = '#33452c'; x.fillRect(0, 0, w, h); blotches(x, w, h, 40, ['rgba(20,32,20,.5)', 'rgba(80,92,50,.3)'], 20, 120, 41); speckle(x, w, h, 70, 8); }, { repeat: [50, 40] }); lay(460, 420, -3.6, KERB - 0.02, new THREE.MeshLambertMaterial({ map: lawn }));

  // ---- a fence along the lawn: pickets passing is most of what tells you how fast he's going
  const rail = painted(256, 256, (x) => { x.fillStyle = '#10151d'; x.fillRect(0, 18, 256, 9); x.fillRect(0, 222, 256, 9); for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 12, 0, 6, 256); }, { repeat: [90, 1] }), fence = new THREE.Mesh(new THREE.PlaneGeometry(180, 1.15), new THREE.MeshLambertMaterial({ map: rail, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide })); fence.position.set(20, KERB + 0.6, -7.6); scene.add(fence);

  // ---- street lamps. Three real lights follow the three nearest lamps
  const poles = belt(LAMPS * 9, LAMPS * 3), steel = new THREE.MeshStandardMaterial({ color: '#39424d', roughness: 0.75, metalness: 0.1 }), shaft = new THREE.CylinderGeometry(0.05, 0.085, 8.4, 10).translate(0, 4.2, 0), arm = new THREE.CylinderGeometry(0.045, 0.05, 3, 8).rotateX(Math.PI / 2 - 0.12).translate(0, 8.5, 1.45), head = new THREE.BoxGeometry(0.26, 0.13, 0.7).translate(0, 8.66, 3.05);
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.add(new THREE.Mesh(shaft, steel), new THREE.Mesh(arm, steel), new THREE.Mesh(head, steel)); g.position.set(0, KERB, -3.95); scene.add(poles.add(g, i * LAMPS)); }
  const spots = [0, 1, 2].map(() => { const l = new THREE.SpotLight(SODIUM, 520, 26, 0.92, 0.9, 1.75); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 2; l.shadow.camera.far = 13; l.shadow.bias = -0.0008; l.shadow.radius = 5; scene.add(l, l.target); return l; });
  // others further off across the lawn, seen whole, with the light they throw
  const yard = belt(150, 60), pool = painted(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,150,64,.75)'); g.addColorStop(0.4, 'rgba(255,140,54,.28)'); g.addColorStop(1, 'rgba(255,130,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  for (const [x, z, s] of [[8, -34, 1], [52, -46, 0.95], [88, -30, 1], [124, -50, 0.9]]) { const g = new THREE.Group(), p = new THREE.Mesh(shaft, steel), l = glow(halo, SODIUM, 7, 0.95), hot = glow(halo, '#ffe3b8', 1.5, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ map: pool, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.5, fog: false })); p.scale.y = 0.72; l.position.y = hot.position.y = 6.1; q.rotation.x = -Math.PI / 2; q.position.y = 0.06; g.add(p, l, hot, q); g.position.set(0, 0, z); g.scale.setScalar(s); scene.add(yard.add(g, x)); }

  // ---- what's left of the daylight
  scene.add(new THREE.HemisphereLight('#6a94e6', '#1b2233', 0.95)); const key = new THREE.DirectionalLight('#a9c4fb', 1.5), rim = new THREE.DirectionalLight('#ffb478', 1.5); key.position.set(-3, 1.3, 8); rim.position.set(7, 2.2, -7); scene.add(key, rim); // low, so they catch him and not the road
  const shade = contact(0.75); scene.add(shade);

  // ---- things he rides
  const concrete = new THREE.MeshStandardMaterial({ map: slabs.clone(), color: '#d6d2ca', roughness: 0.85 }); concrete.map.repeat.set(1, 0.3); const bar = new THREE.MeshStandardMaterial({ color: '#b9c0c9', roughness: 0.35, metalness: 0.8 }), ply = new THREE.MeshStandardMaterial({ color: '#c79a62', roughness: 0.7 });
  const props = (name, take) => { const g = new THREE.Group(), solid = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    if (!take.ramp && !take.rail) return cone();
    if (take.ramp) g.add(wedge(take.ramp, 1.3, ply));
    else { const { from, to, y } = take.rail, L = to - from; if (name === 'fifty') { for (const [w, h, d, up, to, mat] of ledge(L, y)) solid(new THREE.BoxGeometry(w, h, d).translate(L / 2, up, to), mat ? bar : concrete); } else { solid(new THREE.CylinderGeometry(0.028, 0.028, L, 12).rotateZ(Math.PI / 2).translate(L / 2, y - 0.028, 0), bar); for (const x of [0.35, L / 2, L - 0.35]) { solid(new THREE.CylinderGeometry(0.022, 0.022, y, 10).translate(x, y / 2, 0), bar); solid(new THREE.BoxGeometry(0.16, 0.012, 0.4).translate(x, 0.006, 0), bar); } } }
    return g; };

  const view = { x: 0, y: 1.12, z: 7.6, dots: 130 }; let rise = 0;
  return {
    scene, camera, page: null, exposure: 1.02, props, tee: '#f3f1ea',
    size(w, h) { // he keeps to the left, low down; on a tall screen he has the top of it to himself. Shifting the lens keeps the towers upright
      const wide = w / h, f = (deg) => Math.tan(THREE.MathUtils.degToRad(deg / 2)); let up; view.follow = wide > 1.15 ? 0.2 : 0.42; if (wide > 1.15) { camera.fov = 30; view.z = 7.6; view.x = f(30) * wide * view.z * 0.5; up = 0.17; } else { camera.fov = 44; view.z = 8.6; view.x = 0.3; up = -0.25; } camera.setViewOffset(w, h, 0, -h * up, w, h);
      // how far back along the street each thing is still in the picture, wherever the mouse is. It goes round to the front just after that, never before
      const spread = Math.tan(Math.atan(f(camera.fov) * wide) + 0.05) * 1.02, behind = (z, half) => (view.z - z) * spread + 0.7 - view.x + half + 1; for (const m of [back, front, hedge, trees]) for (const q of m.userData.list) q.back = behind(q.z, q.w / 2); for (const q of poles.list) q.back = behind(-3.95, 0.3); for (const q of yard.list) q.back = behind(q.object.position.z, 10.5); this.back = Math.max(16, behind(0.7, 3.2)); view.dots = behind(-138, 2);
    },
    frame({ dt, far: d, time, rider, x, y }) {
      road.offset.x = d / 6; wet.offset.x = d / 6; paint.offset.x = d / 9; slabs.offset.x = d / 1.5; kerbMap.offset.x = d / 3; rail.offset.x = d / 2; lawn.offset.x = d / 9.2; strip.material.map.offset.x = d / 9000; skyMap.offset.x = 0;
      for (const m of [back, front, hedge, trees]) m.userData.move(d); poles.move(d); yard.move(d); lights.forEach(([a, b, z], i) => { pos[i * 3] = round(a, d, 340, view.dots); pos[i * 3 + 1] = b; pos[i * 3 + 2] = z; }); dots.geometry.attributes.position.needsUpdate = true;
      const near = Math.round((d + 2.5) / LAMPS); spots.forEach((l, i) => { const at = near + i - 1; l.position.set(at * LAMPS - d, 8.55, -0.9); l.target.position.set(at * LAMPS - d, 0, 0.5); });
      { const t = (time * 0.0085 + 0.42) % 1, b = time % 1.3; plane.position.set(330 - t * 620, 232 - t * 26, -800); white.material.opacity = b < 0.07 || (b > 0.16 && b < 0.22) ? 1 : 0.28; red.material.opacity = b > 0.65 && b < 0.8 ? 1 : 0; }
      shade.userData.under(rider.height); rise += (rider.height * view.follow - rise) * (1 - Math.exp(-dt * 5));
      // the camera drifts toward the cursor, so the street leans away from it, near things most
      camera.position.set(view.x + x * 0.55, view.y - y * 0.22 + rise, view.z); camera.rotation.set(y * -0.02 + rise * 0.01, -x * 0.045, 0); camera.updateMatrixWorld();
      this.page?.lean(x, y);
    },
  };
}
function scuffs(x, r, w, h) { for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.6})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } }
