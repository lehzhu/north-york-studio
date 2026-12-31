// Runs inside the game's page: the skater exactly as the game finishes him (stretched, hands curled, sides tidied), his shoes and
// the board, as one plain glTF. Shoes and trucks are painted into their vertices, so each is a single piece.
import { BONES } from '/src/pose.js';
import { GLTFExporter } from '/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
const real = window.__real, rider = window.__rider, board = window.__board;
const src = await (await fetch('/src/character.js')).text(), THREE = await import(src.match(/"(\/node_modules\/\.vite\/deps\/three\.js\?v=[^"]+)"/)[1]);
const G = THREE.Group, Mesh = THREE.Mesh, Mat = THREE.MeshStandardMaterial, Color = THREE.Color, Buf = THREE.BufferGeometry, M4 = THREE.Matrix4, F32 = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
// one geometry in `root`'s space, coloured by what each piece was made of
function painted(root, keep, colourOf) {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(), out = [];
  root.traverse((m) => { if (!m.isMesh || !keep(m)) return; const mats = [m.material].flat(), g0 = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), T = back.clone().multiply(m.matrixWorld), groups = g0.groups.length && mats.length > 1 ? g0.groups : [{ start: 0, count: g0.attributes.position.count, materialIndex: 0 }];
    for (const { start, count, materialIndex } of groups) { const c = colourOf(mats[materialIndex], m, materialIndex); if (!c) continue; const g = new Buf(); for (const n of ['position', 'normal']) { const a = g0.attributes[n]; g.setAttribute(n, F32(a.array.slice(start * 3, (start + count) * 3), 3)); } g.applyMatrix4(T); const col = new Color(c), a = []; for (let i = 0; i < count; i++) a.push(col.r, col.g, col.b); g.setAttribute('color', F32(a, 3)); out.push(g); } });
  return mergeGeometries(out);
}
const root = new G(); root.name = 'rider';
// ---- body
const body = real.root, info = {}; body.traverse((o) => { if (o.isSkinnedMesh) { info[o.name] = { tris: (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3, verts: o.geometry.attributes.position.count, attrs: Object.keys(o.geometry.attributes), mat: o.material.name, map: o.material.map && [o.material.map.image.width, o.material.map.image.height], normalMap: o.material.normalMap && [o.material.normalMap.image.width, o.material.normalMap.image.height], rough: o.material.roughnessMap && [o.material.roughnessMap.image.width], r: o.material.roughness, m: o.material.metalness }; o.geometry.deleteAttribute('fpGather'); o.material.onBeforeCompile = () => {}; } });
body.removeFromParent(); root.add(body);
// ---- shoes
const shoe = { suede: '#1b1a19', canvas: '#222222', rubber: '#f1ece0', foxing: '#151515', lace: '#eeeae0' };
const nameOf = (m) => { const h = m.color.getHexString(), map = !!m.map; if (map) return m.bumpScale > 1 ? 'suede' : 'canvas'; return h === 'f1ece0' ? 'rubber' : h === '151515' ? 'foxing' : 'lace'; };
real.shoes.forEach((o, i) => { const m = new Mesh(painted(o, () => true, (q) => shoe[nameOf(q)]), new Mat({ vertexColors: true, roughness: 0.85, name: 'shoe' })); m.name = i ? 'shoeR' : 'shoeL'; m.position.copy(o.position); m.quaternion.copy(o.quaternion); root.add(m); });
// ---- board: deck (three pieces), trucks, four wheels
const bd = new G(); bd.name = 'board'; root.add(bd); board.updateMatrixWorld(true); const inv = board.matrixWorld.clone().invert(); let deck = null; board.traverse((o) => { if (o.isMesh && Array.isArray(o.material) && o.material.length === 3) deck = o; });
{ const g0 = deck.geometry.toNonIndexed(), T = inv.clone().multiply(deck.matrixWorld); deck.geometry.groups.forEach(({ start, count }, i) => { const g = new Buf(); for (const n of ['position', 'normal', 'uv']) { const a = g0.attributes[n]; g.setAttribute(n, F32(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize)); } g.applyMatrix4(T); const name = ['grip', 'ply', 'art'][i], m = new Mesh(g, new Mat({ color: ['#161616', '#c99a5e', '#2f6f73'][i], roughness: [0.96, 0.6, 0.5][i], name })); m.name = name; bd.add(m); }); }
const wheels = []; board.traverse((o) => { if (o.userData.tread) wheels.push(o); });
const under = (o, p) => { for (let q = o; q; q = q.parent) if (q === p) return true; return false; };
{ const m = new Mesh(painted(board, (q) => q !== deck && !wheels.some((w) => under(q, w)), (q) => `#${q.color.getHexString()}`), new Mat({ vertexColors: true, metalness: 0.8, roughness: 0.42, name: 'trucks' })); m.name = 'trucks'; bd.add(m); }
wheels.forEach((w, i) => { const m = new Mesh(painted(w, () => true, (q) => (q.map ? '#e6dfcd' : `#${q.color.getHexString()}`)), new Mat({ vertexColors: true, roughness: 0.45, name: 'wheel' })); m.name = `wheel${i}`; new M4().multiplyMatrices(inv, w.matrixWorld).decompose(m.position, m.quaternion, m.scale); bd.add(m); });
root.updateMatrixWorld(true);
const buf = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false, maxTextureSize: 2048 });
let bin = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode(...u.subarray(i, i + 32768));
window.__baked = { b64: btoa(bin), info, rest: BONES.map((n) => { const b = body.getObjectByName(n); return [n, b.position.toArray(), b.scale.toArray()]; }) };
