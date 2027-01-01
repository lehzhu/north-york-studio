// Reads one of his files: a .glb with only what tools/takes/build.mjs puts in one. three.js comes with a reader for every .glb there is, and
// it's a great deal to send for, for one skater. What this gives back is the same, to within a rounding.
import * as THREE from 'three';
import { breath } from './bits.js';
import { unpack } from './meshopt.js';

const ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const NAMES = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', COLOR_0: 'color', JOINTS_0: 'skinIndex', WEIGHTS_0: 'skinWeight' }, MOVES = { translation: 'position', rotation: 'quaternion', scale: 'scale' };

export async function glb(buffer) {
  const long = new DataView(buffer).getUint32(12, true), g = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, long))), all = new Uint8Array(buffer, 28 + long), kept = {}, once = (key, make) => (kept[key] ??= make());
  const part = (v) => all.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), packing = (i) => g.bufferViews[i].extensions?.EXT_meshopt_compression, view = (i) => once(`view${i}`, () => { const p = packing(i); return p ? unpack(part(p), p) : part(g.bufferViews[i]); });
  const list = (i) => { const a = g.accessors[i], T = ARRAY[a.componentType]; return new T(view(a.bufferView).buffer, a.byteOffset ?? 0, a.count * WIDE[a.type]); }; // one that's tightly packed: indices, and everything about a take
  const attribute = (i) => once(`attribute${i}`, () => { const a = g.accessors[i], T = ARRAY[a.componentType], step = packing(a.bufferView).byteStride / T.BYTES_PER_ELEMENT, n = WIDE[a.type]; if (step === n) return new THREE.BufferAttribute(list(i), n, a.normalized); return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new T(view(a.bufferView).buffer, a.byteOffset ?? 0, a.count * step), step), n, 0, a.normalized); });

  const picture = async (i) => { const q = g.images[i], t = new THREE.Texture(await bitmap(new Blob([view(q.bufferView)], { type: q.mimeType }))); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }, pictures = await Promise.all((g.textures ?? []).map((t) => picture(t.extensions?.EXT_texture_webp?.source ?? t.source)));
  const material = (i, painted) => once(`material${i}${painted}`, () => { const q = g.materials[i], p = q.pbrMetallicRoughness, [r, gr, b] = p.baseColorFactor ?? [1, 1, 1]; return Object.assign(new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(r, gr, b), roughness: p.roughnessFactor ?? 1, metalness: p.metallicFactor ?? 1, map: pictures[p.baseColorTexture?.index] ?? null, side: q.doubleSided ? THREE.DoubleSide : THREE.FrontSide, vertexColors: painted }), { name: q.name }); });
  const shape = (p) => once(`shape${JSON.stringify([p.indices, Object.entries(p.attributes).sort()])}`, () => { const s = new THREE.BufferGeometry(); for (const [k, i] of Object.entries(p.attributes)) s.setAttribute(NAMES[k], attribute(i)); s.setIndex(new THREE.BufferAttribute(list(p.indices), 1)); return s; });

  for (let i = 0; i < g.bufferViews.length; i++) { view(i); await breath(); } for (const m of g.meshes ?? []) { shape(m.primitives[0]); await breath(); } // a piece at a time
  const joints = new Set(g.skins?.flatMap((s) => s.joints)), nodes = g.nodes.map((n, i) => { const p = g.meshes?.[n.mesh]?.primitives[0], o = p ? new (n.skin === undefined ? THREE.Mesh : THREE.SkinnedMesh)(shape(p), material(p.material, 'COLOR_0' in p.attributes)) : joints.has(i) ? new THREE.Bone() : new THREE.Object3D(); o.name = n.name ?? ''; if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o; });
  const scene = new THREE.Group(); scene.name = g.scenes[g.scene ?? 0].name ?? ''; g.nodes.forEach((n, i) => { for (const k of n.children ?? []) nodes[i].add(nodes[k]); }); for (const i of g.scenes[g.scene ?? 0].nodes) scene.add(nodes[i]);
  g.nodes.forEach((n, i) => { if (n.skin === undefined) return; const s = g.skins[n.skin], m = list(s.inverseBindMatrices); nodes[i].normalizeSkinWeights(); nodes[i].bind(new THREE.Skeleton(s.joints.map((j) => nodes[j]), s.joints.map((_, k) => new THREE.Matrix4().fromArray(m, k * 16))), new THREE.Matrix4()); });
  const values = (i) => { const v = list(i); if (!g.accessors[i].normalized) return v; const f = new Float32Array(v.length); for (let k = 0; k < f.length; k++) f[k] = v[k] / 32767; return f; }, animations = []; for (const a of g.animations ?? []) { await breath(); animations.push(new THREE.AnimationClip(a.name, undefined, a.channels.map(({ sampler, target }) => { const s = a.samplers[sampler], turns = target.path === 'rotation'; return new (turns ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(`${g.nodes[target.node].name}.${MOVES[target.path]}`, list(s.input), values(s.output)); }))); }
  return { scene, animations };
}
// Opened off to the side, where that can be done without changing its colours: not in Safari before 17
async function bitmap(blob) {
  const old = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) && +(navigator.userAgent.match(/Version\/(\d+)/)?.[1] ?? 99) < 17; if (!old) return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const i = new Image(), url = URL.createObjectURL(blob); i.src = url; await i.decode(); URL.revokeObjectURL(url); return i;
}
