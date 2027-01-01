// Opens what meshoptimizer packed, as far as his files need: numbers that change little from one to the next, triangles, and three ways of
// writing a direction or a turn in fewer bytes. It's cut down from the reference decoder in meshoptimizer, by Jasper St. Pierre
// (github.com/zeux/meshoptimizer, MIT licence, copyright 2016-2026 Arseny Kapoulkine). The usual one is WebAssembly, and ten times the size.
const unzig = (v) => (v >>> 1) ^ -(v & 1), BITS = [0, 2, 4, 8];

// count things of stride bytes each, out of packed
function numbers(out, count, stride, packed) {
  if (packed[0] !== 0xa0) throw new Error('not packed the way this opens'); const most = Math.min((0x2000 / stride) & ~15, 256), deltas = new Uint8Array(most * stride), last = packed.slice(packed.length - stride); let at = 1;
  for (let base = 0; base < count; base += most) {
    const n = Math.min(count - base, most), groups = (n + 15) >>> 4; deltas.fill(0);
    for (let b = 0; b < stride; b++) { const head = at; at += (groups + 3) >>> 2;
      for (let g = 0; g < groups; g++) { const bits = BITS[(packed[head + (g >>> 2)] >>> ((g & 3) << 1)) & 3], to = b * n + (g << 4); if (!bits) continue; if (bits === 8) { deltas.set(packed.subarray(at, at + 16), to); at += 16; continue; }
        const from = at, all = (1 << bits) - 1, each = 8 / bits; at += bits * 2; for (let m = 0; m < 16; m++) { const d = (packed[from + ((m / each) | 0)] >>> (8 - bits - (m % each) * bits)) & all; deltas[to + m] = d === all ? packed[at++] : d; } } }
    for (let i = 0; i < n; i++) for (let b = 0; b < stride; b++) out[(base + i) * stride + b] = last[b] = last[b] + unzig(deltas[b * n + i]);
  }
}
function triangles(out, count, packed) {
  if (packed[0] !== 0xe1) throw new Error('not packed the way this opens'); const tris = count / 3, aux = packed.length - 16, edge = new Uint32Array(32), seen = new Uint32Array(16); let code = 1, data = 1 + tris, next = 0, last = 0, e = 0, s = 0, o = 0;
  const number = () => { let n = 0; for (let i = 0; ; i += 7) { const b = packed[data++]; n |= (b & 127) << i; if (b < 128) return (last += unzig(n)); } }, was = (n) => seen[(s - 1 - n) & 15], saw = (v) => { seen[s] = v; s = (s + 1) & 15; }, join = (...v) => { for (const q of v) { edge[e] = q; e = (e + 1) & 31; } };
  for (let i = 0; i < tris; i++) { const c0 = packed[code++], hi = c0 >>> 4, lo = c0 & 15; let a, b, c;
    if (hi < 15) { a = edge[(e - 1 - hi * 2) & 31]; b = edge[(e - 2 - hi * 2) & 31]; if (lo && lo < 13) c = was(lo); else { c = !lo ? next++ : lo === 13 ? --last : lo === 14 ? ++last : number(); saw(c); } join(b, c, c, a); }
    else { const q = lo < 14 ? packed[aux + lo] : packed[data++], y = q >>> 4, z = q & 15; if (lo >= 14 && !q) next = 0; a = lo < 15 ? next++ : number(); const own = (k) => (!k ? next++ : k === 15 && lo >= 14 ? number() : was(k - 1)); b = own(y); c = own(z); saw(a); if (!y || (y === 15 && lo >= 14)) saw(b); if (!z || (z === 15 && lo >= 14)) saw(c); join(a, b, b, c, c, a); }
    out[o++] = a; out[o++] = b; out[o++] = c; }
}
const FILTERS = {
  OCTAHEDRAL(bytes) { const d = new Int8Array(bytes.buffer); for (let i = 0; i < d.length; i += 4) { let x = d[i] / d[i + 2], y = d[i + 1] / d[i + 2]; const z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0); x -= x >= 0 ? t : -t; y -= y >= 0 ? t : -t; const h = 127 / Math.sqrt(x * x + y * y + z * z); d[i] = Math.round(x * h); d[i + 1] = Math.round(y * h); d[i + 2] = Math.round(z * h); } },
  QUATERNION(bytes) { const d = new Int16Array(bytes.buffer); for (let i = 0; i < d.length; i += 4) { const q = d[i + 3], most = q & 3, k = Math.SQRT1_2 / (q | 3), x = d[i] * k, y = d[i + 1] * k, z = d[i + 2] * k, w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); d[i + ((most + 1) & 3)] = Math.round(x * 32767); d[i + ((most + 2) & 3)] = Math.round(y * 32767); d[i + ((most + 3) & 3)] = Math.round(z * 32767); d[i + most] = Math.round(w * 32767); } },
  EXPONENTIAL(bytes) { const v = new Int32Array(bytes.buffer), d = new Float32Array(bytes.buffer); for (let i = 0; i < v.length; i++) { const q = v[i]; d[i] = 2 ** (q >> 24) * ((q << 8) >> 8); } },
};
export function unpack(packed, { count, byteStride: stride, mode, filter }) { const out = new Uint8Array(count * stride); if (mode === 'TRIANGLES') triangles(stride === 2 ? new Uint16Array(out.buffer) : new Uint32Array(out.buffer), count, packed); else numbers(out, count, stride, packed); FILTERS[filter]?.(out); return out; }
