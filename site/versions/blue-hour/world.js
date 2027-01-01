// Blue hour: the drone film from down on the street, a plaza's sign beside it. It's named for the light in the film, and that's the
// light it has for half an hour or so after sunset; the rest of the time it has Toronto's.
import * as THREE from 'three';
import { breath } from '../../engine/bits.js';
import { blotches, cone, contact, cracks, dice, painted, pick, round, roller, row, speckle, TREE, treeSize, wedge, ledge } from '../../engine/kit.js';
import { towers } from '../../engine/city.js';
import { falling } from '../../engine/falling.js';
import { glare } from '../../engine/glare.js';
import { ground, mirror } from '../../engine/ground.js';
import { daylight, haze, LAMPS, U } from '../../engine/light.js';
import { grass, trees } from '../../engine/trees.js';

const SODIUM = '#ff9a45', EVERY = 17, KERB = 0.13, FAR = 2.2; // a lamp every 17 m. FAR: this camera's looking across the city, so it sees further than a lens at knee height

export async function blueHour() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 1400), r = dice(11), light = await daylight(scene, { clear: [90, 560], thick: [5, 60], shadow: 7 }), twice = (list, long) => [...list, ...list.map((q) => ({ ...q, x: q.x + long }))]; // once round is as wide as most windows see, so there are two of each

  // ---- towers: [which, how far along, how far off, storeys tall, turned]
  const far = [[1, 0, -460, 33, 0.3], [0, 96, -520, 22, -0.2], [4, 176, -470, 27, 0.2], [2, 286, -500, 17, -0.1], [3, 420, -480, 24, 0.35], [0, 492, -450, 17, 0.12], [1, 580, -520, 34, -0.3], [4, 676, -460, 25, 0.1], [3, 770, -500, 23, -0.25], [2, 868, -510, 19, 0.2]], near = [[0, 36, -290, 20, 0.16], [2, 214, -262, 13, -0.12], [3, 396, -300, 21, 0.2]], stand = (long) => ([which, x, z, storeys, turn]) => ({ which, x, y: -3, z, storeys, turn, long: long * 2, back: long });
  const city = (await towers()).make([...twice(far.map(stand(960)), 960), ...twice(near.map(stand(560)), 560)], FAR); scene.add(city);

  // ---- trees: a bank of them under the towers, then nearer ones
  const wood = await trees(FAR, 1.3), bank = [], street = []; for (let i = 0; i < 84; i++) { const s = 1.05 + r() * 1.05; bank.push({ x: i * 3.95 + r() * 3, y: -2.2 - r() * 1.6, z: -84 - r() * 60, ...treeSize(s), frame: TREE(Math.floor(r() * 4)), flip: r() < 0.5, tint: pick(r, ['#ffffff', '#e9efe2', '#dfe8dc']) }); }
  for (const at of [4, 13, 30, 58, 66, 79, 108, 131, 139, 150]) { const s = 0.72 + r() * 0.5; street.push({ x: at + r() * 3, y: -0.35, z: -19 - r() * 20, ...treeSize(s), frame: TREE(Math.floor(r() * 4)), flip: r() < 0.5, tint: pick(r, ['#ffffff', '#eef3e4']) }); }
  const hedge = wood.make(bank, 334, 120), grove = wood.make(street, 168, 48); scene.add(hedge, grove);

  // ---- porch lights and headlights among them: points, no bigger than they'd be
  const lights = [], P = 170, pos = new Float32Array(P * 3), col = new Float32Array(P * 3), c = new THREE.Color(); for (let i = 0; i < P; i++) { lights.push([r() * 340, 0.4 + r() * r() * 7, -50 - r() * 88]); c.set(r() < 0.6 ? '#ff9d4a' : r() < 0.7 ? '#ffe9c4' : '#cfe2ff').multiplyScalar(1.5 + r() * r() * 9).toArray(col, i * 3); }
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, depthWrite: false, fog: false })); dots.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dots.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); dots.frustumCulled = false; scene.add(dots);

  // ---- something on its way in to Pearson
  const plane = new THREE.Group(), bead = (color, x) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 6), new THREE.MeshBasicMaterial({ color, fog: false })); m.position.x = x; plane.add(m); return m; }, white = bead('#ffffff', 3), red = bead('#ff2a2a', 0); scene.add(plane);

  // ---- ground
  const road = await roller(1024, 1024, async (x, w, h) => { x.fillStyle = '#5b5c5f'; x.fillRect(0, 0, w, h); blotches(x, w, h, 70, ['rgba(40,41,44,.35)', 'rgba(120,120,124,.22)', 'rgba(70,70,74,.3)'], 40, 210, 3); await speckle(x, w, h, 62, 4); x.fillStyle = 'rgba(46,46,50,.45)'; x.fillRect(560, 210, 300, 190); x.strokeStyle = 'rgba(24,24,26,.6)'; x.lineWidth = 3; x.strokeRect(560, 210, 300, 190); cracks(x, w, h, 9, 'rgba(22,22,24,.8)', 9); }, { repeat: [30, 3] });
  const wet = await roller(512, 512, async (x, w, h) => { x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, w, h); blotches(x, w, h, 26, ['rgba(70,70,70,.55)', 'rgba(110,110,110,.5)'], 40, 150, 21); await speckle(x, w, h, 40, 5); }, { repeat: [30, 3], colour: false });
  const under = [], lay = (w, d, z, y, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(20, y, z - d / 2); m.receiveShadow = true; scene.add(m); under.push(m); return m; };
  lay(180, 18, 16.7, 0, ground(new THREE.MeshStandardMaterial({ map: road, roughnessMap: wet, roughness: 0.85, bumpMap: road, bumpScale: 0.6 }), { hold: 0.5, shine: 1 }));
  const paint = painted(512, 64, (x) => { x.fillStyle = 'rgba(222,220,208,.92)'; x.fillRect(0, 12, 210, 40); x.globalCompositeOperation = 'destination-out'; scuffs(x, r, 512, 64); }, { repeat: [20, 1] }), line = lay(180, 0.14, 1.72, 0.004, ground(new THREE.MeshStandardMaterial({ map: paint, transparent: true, roughness: 0.7, depthWrite: false }), { hold: 0.5, shine: 0.6 })); line.renderOrder = 1;
  const slabs = await roller(512, 512, async (x, w, h) => { x.fillStyle = '#8f8d89'; x.fillRect(0, 0, w, h); blotches(x, w, h, 24, ['rgba(70,68,66,.3)', 'rgba(170,168,162,.25)'], 30, 140, 31); await speckle(x, w, h, 40, 6); x.fillStyle = 'rgba(30,29,28,.85)'; x.fillRect(0, 0, 6, h); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(6, 0, 3, h); }, { repeat: [120, 1] });
  lay(180, 2.1, -1.5, KERB, ground(new THREE.MeshStandardMaterial({ map: slabs, roughness: 0.9 }), { hold: 0.85, shine: 0.7 }));
  const kerbMap = slabs.clone(); kerbMap.repeat.set(60, 0.12); const kerb = new THREE.Mesh(new THREE.BoxGeometry(180, KERB, 0.2), ground(new THREE.MeshStandardMaterial({ map: kerbMap, color: '#c9c6bf', roughness: 0.9 }), { hold: 0.3 })); kerb.position.set(20, KERB / 2, -1.4); kerb.receiveShadow = true; scene.add(kerb);
  const lawn = await roller(512, 512, async (x, w, h) => { x.fillStyle = '#5d7440'; x.fillRect(0, 0, w, h); blotches(x, w, h, 40, ['rgba(50,74,30,.4)', 'rgba(150,150,86,.28)'], 20, 120, 41); await speckle(x, w, h, 60, 8); }, { repeat: [50, 40] }); lay(460, 420, -3.6, KERB - 0.02, haze(ground(new THREE.MeshLambertMaterial({ map: lawn, color: grass() })), FAR));

  // ---- a fence along the lawn: pickets passing is most of what tells you how fast he's going
  const rail = painted(256, 256, (x) => { x.fillStyle = '#10151d'; x.fillRect(0, 18, 256, 9); x.fillRect(0, 222, 256, 9); for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 12, 0, 6, 256); }, { repeat: [90, 1] }), fence = new THREE.Mesh(new THREE.PlaneGeometry(180, 1.15), haze(new THREE.MeshLambertMaterial({ map: rail, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), FAR)); fence.position.set(20, KERB + 0.6, -7.6); scene.add(fence);

  // ---- street lamps. The three nearest really shine, with shadows. Others further off across the lawn light the grass and the trees
  await breath(); const steel = haze(new THREE.MeshStandardMaterial({ color: '#4a535e', roughness: 0.7, metalness: 0.2 }), FAR), bulb = haze(new THREE.MeshBasicMaterial({ color: '#000' }), FAR * 0.5), shaft = (h) => new THREE.CylinderGeometry(0.05, 0.085, h, 10).translate(0, h / 2, 0);
  const poles = row([[[shaft(8.4), new THREE.CylinderGeometry(0.045, 0.05, 3, 8).rotateX(Math.PI / 2 - 0.12).translate(0, 8.5, 1.45), new THREE.BoxGeometry(0.26, 0.13, 0.7).translate(0, 8.66, 3.05)], steel], [new THREE.BoxGeometry(0.2, 0.02, 0.5).translate(0, 8.585, 3.1), bulb]], Array.from({ length: 9 }, (_, i) => ({ x: i * EVERY, y: KERB, z: -3.95 })), { long: EVERY * 9, back: EVERY * 3 }); scene.add(poles);
  const spots = [0, 1, 2].map(() => { const l = new THREE.SpotLight(SODIUM, 0, 26, 0.92, 0.9, 1.9); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 2; l.shadow.camera.far = 13; l.shadow.bias = -0.0008; l.shadow.radius = 5; scene.add(l, l.target); return l; });
  const yard = [[8, -34, 1], [52, -46, 0.95], [88, -30, 1], [124, -50, 0.9]].map(([x, z, s]) => ({ x, y: 0, z, size: [1, s, 1], tall: s * 6.05, long: 150, back: 60 })), lamps = row([[[shaft(6.1), new THREE.BoxGeometry(0.09, 0.07, 0.95).translate(0, 6.12, 0.42), new THREE.BoxGeometry(0.26, 0.09, 0.5).translate(0, 6.12, 0.98)], steel], [new THREE.BoxGeometry(0.2, 0.02, 0.36).translate(0, 6.07, 1), bulb]], yard, {}); scene.add(lamps);

  await breath(); const shade = contact(0.75); scene.add(shade);
  const glowing = new THREE.DirectionalLight('#ffe6bd', 0); glowing.position.set(7, 2.4, 5); scene.add(glowing, glowing.target); // the sign, which is a wall of lit plastic ten feet from him
  const weather = falling({ lo: [-12, 0, -16], hi: [16, 9, 6.6], drops: 2600, flakes: 3600 }), puddles = mirror(), film = glare(); scene.add(weather.group);

  // ---- things he rides
  const concrete = new THREE.MeshStandardMaterial({ map: slabs.clone(), color: '#d6d2ca', roughness: 0.85 }); concrete.map.repeat.set(1, 0.3); const bar = new THREE.MeshStandardMaterial({ color: '#b9c0c9', roughness: 0.35, metalness: 0.8 }), ply = new THREE.MeshStandardMaterial({ color: '#c79a62', roughness: 0.7 });
  const props = (name, take) => { const g = new THREE.Group(), solid = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    if (!take.ramp && !take.rail) return cone();
    if (take.ramp) g.add(wedge(take.ramp, 1.3, ply));
    else { const { from, to, y } = take.rail, L = to - from; if (name === 'fifty') { for (const [w, h, d, up, to, mat] of ledge(L, y)) solid(new THREE.BoxGeometry(w, h, d).translate(L / 2, up, to), mat ? bar : concrete); } else { solid(new THREE.CylinderGeometry(0.028, 0.028, L, 12).rotateZ(Math.PI / 2).translate(L / 2, y - 0.028, 0), bar); for (const x of [0.35, L / 2, L - 0.35]) { solid(new THREE.CylinderGeometry(0.022, 0.022, y, 10).translate(x, y / 2, 0), bar); solid(new THREE.BoxGeometry(0.16, 0.012, 0.4).translate(x, 0.006, 0), bar); } } }
    return g; };

  const view = { x: 0, y: 1.12, z: 7.6, dots: 130, sway: 1, follow: 0.2 }; let rise = 0;
  return {
    scene, camera, light, page: null, props, tee: '#f3f1ea', passes: () => [[scene, camera, film.wide], ...film.passes, film.shown],
    // He keeps to the left, with the sign beside him. In a window too narrow for that, he has the top of it and the sign goes underneath
    size(w, h) {
      const wide = w / h, f = (deg) => Math.tan(THREE.MathUtils.degToRad(deg / 2)), beside = wide > 1.35; let up; view.follow = beside ? 0.2 : 0; view.sway = beside ? THREE.MathUtils.lerp(0.4, 1, THREE.MathUtils.smoothstep(wide, 1.35, 1.8)) : 0.5; if (beside) { camera.fov = 30; view.z = 7.6; view.x = f(30) * wide * view.z * 0.5; up = 0.12; } else { camera.fov = 44; view.z = 9.5; view.x = 0.25; up = -0.235; } camera.setViewOffset(w, h, 0, -h * up, w, h);
      // Everything he needs, in CSS pixels: himself, his board, whatever he's on, and a run up to it, with the mouse wherever it's worst
      const at = (mx, my, x, y, z) => { this.aim(mx, my, 0); const q = new THREE.Vector3(x, y, z).project(camera); return [(q.x * 0.5 + 0.5) * w, (0.5 - q.y * 0.5) * h]; }; this.page?.fit(beside ? { left: at(-1, 0, THREE.MathUtils.lerp(1.2, 1.38, THREE.MathUtils.smoothstep(wide, 1.35, 1.8)), 0.5, 0.7)[0], top: 0 } : { left: 0, top: at(0, -1, 0, 0, 0.8)[1] }, w, h);
      // how far back along the street each thing is still in the picture, wherever the mouse is. It goes round to the front just after that, never before
      const spread = Math.tan(Math.atan(f(camera.fov) * wide) + 0.05) * 1.02, behind = (z, half) => (view.z - z) * spread + 0.7 - view.x + half + 1; for (const m of [hedge, grove]) for (const q of m.userData.list) q.back = behind(q.z, q.w / 2); for (const g of city.userData.rows) for (const q of g.userData.spots) q.back = behind(q.z - 20, q.wide / 2 + 12); for (const q of poles.userData.spots) q.back = behind(-3.95, 0.3) + 34; /* and its shadow, which in winter is longer than it is */ for (const q of yard) q.back = behind(q.z, 30); /* and the light it throws */ this.back = Math.max(16, behind(0.7, 3.2)); view.dots = behind(-138, 2); glowing.position.set(...(beside ? [7, 2.4, 5] : [0.6, 0.9, 6]));
    },
    // the camera drifts toward the cursor, so the street leans away from it, near things most. Only half as far up, or his board
    // would go off the bottom when you reach for the switches
    aim(x, y, rise) { const k = view.sway, v = y < 0 ? y * 0.5 : y; camera.position.set(view.x + x * 0.55 * k, view.y - v * 0.22 * k + rise, view.z); camera.rotation.set(v * -0.02 * k + rise * 0.01, -x * 0.045 * k, 0); camera.updateMatrixWorld(); },
    frame({ dt, far: d, time, rider, x, y, air, speed, w, h }) {
      U.gone.value = d; U.time.value = time; road.offset.x = d / 6; wet.offset.x = d / 6; paint.offset.x = d / 9; slabs.offset.x = d / 1.5; kerbMap.offset.x = d / 3; rail.offset.x = d / 2; lawn.offset.x = d / 9.2;
      for (const m of [city, hedge, grove, poles, lamps]) m.userData.move(d); lights.forEach(([a, b, z], i) => { pos[i * 3] = round(a, d, 340, view.dots); pos[i * 3 + 1] = b; pos[i * 3 + 2] = z; }); dots.geometry.attributes.position.needsUpdate = true;
      light.update(air, camera.position, dt); const on = (i) => Math.min(1, Math.max(0, light.dark * 2.4 - (((i * 7) % 5) + 5) % 5 * 0.28)), near = Math.round((d + 2.5) / EVERY); U.lampLight.value.multiplyScalar(34); bulb.color.set(SODIUM).multiplyScalar(light.dark * 34); dots.material.opacity = light.dark * (1 - air.fog); dots.visible = dots.material.opacity > 0.01;
      spots.forEach((l, i) => { const at = near + i - 1, k = on(at); l.intensity = k * 430; l.shadow.autoUpdate = k > 0; l.position.set(at * EVERY - d, 8.55, -0.9); l.target.position.set(at * EVERY - d, 0, 0.5); U.lampAt.value[i].set(at * EVERY - d, 8.55, -0.9, -k); });
      yard.map((q) => ({ q, x: round(q.x, d, q.long, q.back) })).sort((a, b) => Math.abs(a.x - 4) - Math.abs(b.x - 4)).slice(0, LAMPS - 3).forEach(({ q, x: at }, i) => U.lampAt.value[i + 3].set(at, q.tall, q.z + 1, light.dark * 1.15));
      { const t = (time * 0.0085 + 0.42) % 1, b = time % 1.3; plane.position.set(330 - t * 620, 232 - t * 26, -800); plane.visible = air.cloud < 0.7 && air.fog < 0.3; white.material.color.setScalar((b < 0.07 || (b > 0.16 && b < 0.22) ? 90 : 7) * (0.15 + 0.85 * light.dark)); red.material.color.setRGB(b > 0.65 && b < 0.8 ? 40 * (0.15 + 0.85 * light.dark) : 0, 0, 0); }
      glowing.intensity = light.dark * 0.95; weather.update(air, dt, speed, w, h);
      shade.userData.under(rider.height, 0, 1 - light.dark * 0.3); rise += (rider.height * view.follow - rise) * (1 - Math.exp(-dt * 5));
this.aim(x, y, rise); this.page?.lean(x, y); this.page?.light?.(light, air);
    },
    draw(gl) { const { width: w, height: h } = gl.domElement; film.size(w, h); puddles.draw(gl, scene, camera, U.wet.value, w, h, [...under, kerb, shade, weather.group]); film.draw(gl, scene, camera); film.show(gl, 0.035 + 0.05 * Math.max(U.raining.value, U.snowing.value) + 0.1 * (1 - Math.min(1, U.hazeTo.value / 560))); },
  };
}
function scuffs(x, r, w, h) { for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.6})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } }
