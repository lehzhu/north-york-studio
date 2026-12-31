// What the game writes down is right for the game, seen from behind at arm's length. This makes it hold up close to, over and over:
//   the board touches what it's meant to: wheels on the ground and square to the ramp, trucks on the ledge, deck on the rail
//   nothing jumps: an arm that crosses a metre in one frame gets a dozen frames to do it in
//   a manual and a grind have a body in them: weight back or down, knees bent, arms out
//   and after all that his legs are worked out again, so his feet never leave the board unless they mean to
// Space is the game's: he's travelling along +z, +x is toward our camera, y is up. Lengths are metres, times are seconds.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), UP = V(0, 1, 0), rad = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, rise = (t, a, b) => ease((t - a) / (b - a)), hump = (t, a, b, c, d) => rise(t, a, b) * (1 - rise(t, c, d));
// the board, measured off its model: axle to middle; middle of a wheel's tread; underside of the hanger where a ledge bites; underside of the deck
const AXLE = 0.2211, TREAD = 0.095, BITE = { x: 0.06, y: 0.0255 }, DECK = 0.091, LOCK = Math.atan(BITE.y / (BITE.x + TREAD));
export const LEDGE = BITE.x * Math.cos(LOCK); // so the front of a ledge stands this far toward the camera from the middle of the board

// ---- blur a track by a different amount at every frame. sigma is in frames
const smoothTurns = (list, sigma) => list.map((_, i) => { const s = sigma(i), n = Math.ceil(s * 3); if (s < 0.2) return list[i].clone(); let x = 0, y = 0, z = 0, w = 0; for (let j = Math.max(0, i - n); j <= Math.min(list.length - 1, i + n); j++) { const q = list[j], g = Math.exp(-((j - i) ** 2) / (2 * s * s)) * (q.dot(list[i]) < 0 ? -1 : 1); x += q.x * g; y += q.y * g; z += q.z * g; w += q.w * g; } return new THREE.Quaternion(x, y, z, w).normalize(); });
const smoothPlaces = (list, sigma) => list.map((_, i) => { const s = sigma(i), n = Math.ceil(s * 3); if (s < 0.2) return list[i].clone(); const o = V(); let k = 0; for (let j = Math.max(0, i - n); j <= Math.min(list.length - 1, i + n); j++) { const g = Math.exp(-((j - i) ** 2) / (2 * s * s)); o.addScaledVector(list[j], g); k += g; } return o.divideScalar(k); });
// wherever a point moves faster than anyone could, blur more: wide enough to spread the jump out
const slack = (points, base, most, wide = 8) => { const jump = points.map((p, i) => (i ? p.distanceTo(points[i - 1]) : 0)), hot = jump.map((d) => (d > most ? Math.min(7, base + (d / most) * 1.6) : 0)); return (i) => { let s = base; for (let j = Math.max(0, i - wide * 2); j <= Math.min(points.length - 1, i + wide * 2); j++) if (hot[j]) s = Math.max(s, base + (hot[j] - base) * Math.exp(-((i - j) ** 2) / (2 * wide * wide))); return s; }; };

// ---- him, as a tree of joints
export function skeleton(rest, parents, matrices) {
  const node = {}, make = (n) => (node[n] ??= Object.assign(new THREE.Object3D(), { name: n })), names = rest.map((r) => r[0]); for (const [n, p, s] of rest) { make(n).position.fromArray(p); node[n].scale.fromArray(s); }
  for (const [n, m] of Object.entries(matrices)) { make(n); new THREE.Matrix4().fromArray(m).decompose(node[n].position, node[n].quaternion, node[n].scale); } for (const [n, p] of Object.entries(parents)) make(p).add(make(n)); return { node, names, root: node.rider };
}

export function polish(raw, take, him) {
  const { node, names, root } = him, dt = 1 / 60, F = raw.frames.map((f) => f.slice()), n = F.length, T = (i) => i * dt, pace = take.pace ?? 1; for (const f of F) f[2] *= pace;
  const ramp = take.ramp && { a: take.ramp[0] * pace, L: take.ramp[1] * pace, H: take.ramp[2] }, rail = take.rails?.[0] && { a: take.rails[0].a[2] * pace, b: take.rails[0].b[2] * pace, y: take.rails[0].a[1] }, slope = (z, r = ramp) => (r && z > r.a && z < r.a + r.L ? ((z - r.a) / r.L) * r.H : 0);
  const place = (o) => o.getWorldPosition(V()), turn = (o) => o.getWorldQuaternion(Q()), bone = (b) => 17 + names.indexOf(b) * 4, LEGS = [['Left', 'shoeL', 105], ['Right', 'shoeR', 112]];
  const put = (f) => { root.position.fromArray(f, 0); root.quaternion.fromArray(f, 3); node.board.position.fromArray(f, 7); node.board.quaternion.fromArray(f, 10); node.Hips.position.fromArray(f, 14); for (const b of names) node[b].quaternion.fromArray(f, bone(b)); for (const [, s, k] of LEGS) { node[s].position.fromArray(f, k); node[s].quaternion.fromArray(f, k + 3); } root.updateMatrixWorld(true); };

  // ---- as recorded
  const air = raw.info.map((q) => q[1] > 0), grind = raw.info.map((q) => q[2] > 0), P = F.map((f) => { put(f); const p = { root: place(root), rootQ: turn(root), board: place(node.board), boardQ: turn(node.board), hips: place(node.Hips), hipsQ: turn(node.Hips), hand: {}, leg: {} };
    for (const [side, s] of LEGS) { const shoe = place(node[s]), shoeQ = turn(node[s]), ankle = place(node[`${side}Foot`]), hip = place(node[`${side}UpLeg`]), knee = place(node[`${side}Leg`]); p.leg[side] = { shoe, shoeQ, hip, knee, ankle, inShoe: ankle.clone().sub(shoe).applyQuaternion(shoeQ.clone().invert()) }; } for (const side of ['Left', 'Right']) p.hand[side] = place(node[`${side}Hand`]); return p; });
  const first = (l) => l.indexOf(true), off = first(air), land = off < 0 ? -1 : air.lastIndexOf(true) + 1;

  // ---- the board. Heights of its two axles, front and rear (either way round), are all that contact is about
  const ends = (p) => { const f = V(0, 0, 1).applyQuaternion(p.boardQ).y * AXLE; return [p.board.y + f, p.board.y - f]; };
  const want = P.map((p) => ends(p)), tilt = new Array(n).fill(0), z = (i, s) => P[i].board.z + s * AXLE * V(0, 0, 1).applyQuaternion(P[i].boardQ).z;
  if (take.name === 'manual') { // the front comes up off the back wheels, which never leave the ground, and wavers
    P.forEach((_, i) => { const t = T(i), lift = hump(t, 0.36, 0.66, 1.86, 2.1), a = (12.5 + 1.5 * Math.sin((t - 0.6) * 7.4) + 0.6 * Math.sin((t - 0.6) * 13)) * lift * rad; want[i] = [2 * AXLE * Math.sin(a), 0]; });
  } else if (ramp) {
    const was = { a: take.ramp[0], L: take.ramp[1], H: take.ramp[2] }, gap = P.map((p, i) => want[i].map((y, k) => y - slope(z(i, k ? -1 : 1) + p.board.z * (1 / pace - 1), was)));
    // square to the slope he's on, keeping only the lift of the pop; and when he comes down, the wheels arrive at the ground, not some way above it
    let top = off; for (let i = off; i < land; i++) if (P[i].root.y > P[top].root.y) top = i; const high = Math.max(0, Math.min(...want[land]));
    P.forEach((_, i) => { if (i < off) want[i] = want[i].map((_, k) => slope(z(i, k ? -1 : 1)) + Math.max(0, gap[i][k] - 0.012)); else if (i < land) { const k = 1 - clamp((i - off) / 6), d = want[off - 1]; const lead = ends(P[off - 1]).map((y, s) => d[s] - y); want[i] = want[i].map((y, s) => y + lead[s] * k - high * rise(i, top, land)); } else { const low = Math.min(...want[i]); want[i] = want[i].map((y) => (y - low) * (1 - rise(i, land + 8, land + 20))); } });
  } else if (rail) {
    const on = first(grind), done = grind.lastIndexOf(true) + 1, slide = take.goal === 'boardslide';
    P.forEach((_, i) => {
      if (slide) { const k = hump(i, on - 6, on + 3, done, done + 8), mid = (want[i][0] + want[i][1]) / 2, to = Math.max(rail.y - DECK, mid - (0.32 - (rail.y - DECK))), calm = 1 - 0.55 * hump(i, on - 10, on - 2, done, done + 8); want[i] = want[i].map((y) => mid + (y - mid) * calm + (to - mid) * k); return; }
      tilt[i] = LOCK * hump(i, on + 2, on + 12, done - 7, done + 3); const top = rail.y - TREAD * Math.sin(tilt[i]); // inside wheels on top of the ledge, outside wheels over the edge
      want[i] = want[i].map((y, k) => { const at = z(i, k ? -1 : 1), over = at > rail.a && at < rail.b; if (i < on - 14 || i >= done) return y; return over ? (i > on + 9 ? top : Math.max(y, top)) : y; }); });
    if (!slide) { const d = want[done - 1].map((y, k) => y - ends(P[done - 1])[k]); for (let i = done; i < Math.min(n, done + 10); i++) want[i] = want[i].map((y, k) => y + d[k] * (1 - rise(i, done - 1, done + 9))); }
  } else P.forEach((_, i) => { if (!air[i]) want[i] = want[i].map((y) => Math.max(0, y)); });
  const B = P.map((p, i) => { const [f, r] = want[i], ahead = V(0, 0, 1).applyQuaternion(p.boardQ), flat = V(ahead.x, 0, ahead.z).normalize(), up = Math.asin(clamp((f - r) / (2 * AXLE), -0.98, 0.98)) - Math.asin(clamp(ahead.y, -1, 1)), q = p.boardQ.clone(); if (Math.abs(up) > 1e-5) q.premultiply(Q().setFromAxisAngle(flat.clone().cross(UP), up)); if (tilt[i]) q.premultiply(Q().setFromAxisAngle(V(0, 0, 1), -tilt[i])); return { p: V(p.board.x, (f + r) / 2, p.board.z), q }; });

  // ---- everything standing on it goes where it goes
  const N = P.map((p, i) => { const turnBy = B[i].q.clone().multiply(p.boardQ.clone().invert()), carry = (v) => v.clone().sub(p.board).applyQuaternion(turnBy).add(B[i].p), leg = {}; for (const [side] of LEGS) { const l = p.leg[side]; leg[side] = { shoe: carry(l.shoe), shoeQ: turnBy.clone().multiply(l.shoeQ) }; } return { hips: p.hips.clone().add(B[i].p).sub(p.board), hipsQ: p.hipsQ.clone(), leg }; });

  // ---- weight: what the body does about it. low: hips down; back: hips toward the tail; in: hips toward the ledge; arms: both up, degrees; lean: chest toward the nose
  const style = P.map((_, i) => { const t = T(i); if (take.name === 'manual') { const m = hump(t, 0.28, 0.66, 1.84, 2.16), s = Math.sin((t - 0.55) * 7.4); return { low: 0.1 * m, back: (0.125 + 0.018 * s) * m, in: 0.015 * m, arms: [(26 + 9 * s) * m, (30 - 9 * s) * m], lean: 7 * m, foot: m }; }
    if (rail) { const on = first(grind) * dt, end = (grind.lastIndexOf(true) + 1) * dt, g = hump(t, on - 0.05, on + 0.16, end - 0.1, end + 0.16), s = Math.sin((t - on) * 8.2); return { low: (take.goal === 'boardslide' ? 0.075 : 0.105) * g, back: 0, in: (take.goal === 'boardslide' ? 0 : 0.035) * g, arms: [(16 + 5 * s) * g, (20 - 5 * s) * g], lean: 4 * g, foot: 0 }; } return { low: 0, back: 0, in: 0, arms: [0, 0], lean: 0, foot: 0 }; });
  N.forEach((o, i) => { const s = style[i]; o.hips.add(V(-s.in, -s.low, -s.back)); if (s.foot) { const back = V(0, 0, -1).applyQuaternion(B[i].q), up = UP.clone().applyQuaternion(B[i].q); o.leg.Left.shoe.addScaledVector(back, 0.05 * s.foot).addScaledVector(up, 0.012 * s.foot); o.leg.Left.shoeQ.premultiply(Q().setFromAxisAngle(V(1, 0, 0).applyQuaternion(B[i].q), 9 * rad * s.foot)); } });

  // ---- and nothing jumps
  const still = (l) => l.map((p, i) => p.clone().sub(P[i].root)), hipS = slack(still(P.map((p) => p.hips)), 1.6, 0.05); { const h = smoothPlaces(N.map((o, i) => o.hips.clone().sub(P[i].root)), hipS), q = smoothTurns(N.map((o) => o.hipsQ), () => 2.2); N.forEach((o, i) => { o.hips = h[i].add(P[i].root); o.hipsQ = q[i]; }); }
  for (const [side] of LEGS) { // a foot that's on the board moves with the board, however fast; one in the air moves like a foot
    const free = N.map((o, i) => o.leg[side].shoe.clone().sub(P[i].root)), s = slack(free, 0.7, 0.085, 4), p = smoothPlaces(free, s), q = smoothTurns(N.map((o) => o.leg[side].shoeQ), (i) => s(i) * 1.2);
    const on = N.map((o, i) => o.leg[side].shoe.clone().sub(B[i].p).applyQuaternion(B[i].q.clone().invert())), onQ = N.map((o, i) => B[i].q.clone().invert().multiply(o.leg[side].shoeQ)), stood = on.map((v) => (v.y > 0.1 && v.y < 0.165 && Math.abs(v.x) < 0.13 && Math.abs(v.z) < 0.42 ? 1 : 0)), grip = stood.map((_, i) => { let a = 0, b = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) { const g = Math.exp(-((j - i) ** 2) / 4.5); a += stood[j] * g; b += g; } return a / b; }), r = smoothPlaces(on, () => 1.1), rQ = smoothTurns(onQ, () => 1.3);
    N.forEach((o, i) => { const k = ease(grip[i]), a = p[i].add(P[i].root), b = r[i].applyQuaternion(B[i].q).add(B[i].p), at = a.lerp(b, k), turnTo = q[i].slerp(B[i].q.clone().multiply(rQ[i]), k), inside = at.clone().sub(B[i].p).applyQuaternion(B[i].q.clone().invert()), up = UP.clone().applyQuaternion(B[i].q); if (up.y > 0.25 && inside.y < 0.115 && inside.y > -0.1 && Math.abs(inside.x) < 0.12 && Math.abs(inside.z) < 0.4 && take.name !== 'push1') at.addScaledVector(up, 0.115 - inside.y); o.leg[side].shoe = at; o.leg[side].shoeQ = turnTo; });
  }
  const locals = {}; for (const b of names) locals[b] = F.map((f) => new THREE.Quaternion().fromArray(f, bone(b))); for (const b of ['Spine', 'Spine01', 'Spine02', 'neck', 'Head']) locals[b] = smoothTurns(locals[b], () => 2.6);
  for (const side of ['Left', 'Right']) { const s = slack(still(P.map((p) => p.hand[side])), 2.4, 0.075); for (const b of ['Shoulder', 'Arm', 'ForeArm', 'Hand']) locals[side + b] = smoothTurns(locals[side + b], s); }

  // ---- a grab. The game's hand lands wherever it can reach; these are where they're meant to be. Which hand, and where on the board
  // his wrist goes: indy, back hand to the toe side between his feet; melon, front hand behind him to the heel side; nosegrab, the nose
  const GRABS = { indy: ['Left', V(0.17, 0.2, -0.07)], melon: ['Right', V(-0.165, 0.2, 0.05)], nosegrab: ['Right', V(0.03, 0.27, 0.4)] }, grab = GRABS[take.name] && { side: GRABS[take.name][0], spot: GRABS[take.name][1], a: off + 9, b: land - 7 };

  // ---- limbs that have to end somewhere: bend the middle joint the way it was bending
  const frame = (along, side) => { const e = along.clone().normalize(), s = side.clone().addScaledVector(e, -side.dot(e)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, s, e.clone().cross(s))); };
  const aim = (upper, lower, tip, to, from, bendOf, hinge) => { const A = place(node[upper]), l1 = from.a.distanceTo(from.b), l2 = from.b.distanceTo(from.c), d = clamp(A.distanceTo(to), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998), dir = to.clone().sub(A).normalize(), pole = bendOf.clone().addScaledVector(dir, -bendOf.dot(dir)).normalize(), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), mid = A.clone().addScaledVector(dir, x).addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - x * x))), end = A.clone().addScaledVector(dir, d);
    if (hinge) { for (const [o, along, h] of [[node[upper], mid.clone().sub(A), hinge[0]], [node[lower], end.clone().sub(mid), hinge[1]]]) { o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert().multiply(frame(along, pole)).multiply(h)); o.updateMatrixWorld(true); } return; } // a leg: it can't twist about its own length, so it's turned the way it is when he's standing
    const swing = (name, a0, b0, a1, b1, side0) => { const o = node[name], was = turn(o), q = frame(b1.clone().sub(a1), pole).multiply(frame(b0.clone().sub(a0), side0).invert()).multiply(was); o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert().multiply(q)); o.updateMatrixWorld(true); };
    const a0 = place(node[upper]), b0 = place(node[lower]), c0 = place(node[tip]), line = c0.clone().sub(a0).normalize(), side0 = b0.clone().sub(a0).addScaledVector(line, -b0.clone().sub(a0).dot(line)).normalize(); swing(upper, a0, b0, A, mid, side0); const b2 = place(node[lower]), c2 = place(node[tip]); swing(lower, b2, c2, mid, end, pole); };
  const hinges = {}; put(F[0]); for (const [side] of LEGS) { const l = P[0].leg[side], d = l.ankle.clone().sub(l.hip).normalize(), k = l.knee.clone().sub(l.hip), out = k.addScaledVector(d, -k.dot(d)).normalize(); hinges[side] = [frame(l.knee.clone().sub(l.hip), out).invert().multiply(turn(node[`${side}UpLeg`])), frame(l.ankle.clone().sub(l.knee), out).invert().multiply(turn(node[`${side}Leg`]))]; }
  const bends = {}, headUp = P.map((_, i) => { put(F[i]); return turn(node.neck); }); for (const [side] of LEGS) {
    const way = P.map((p) => { const l = p.leg[side], d = l.ankle.clone().sub(l.hip).normalize(), k = l.knee.clone().sub(l.hip); return k.addScaledVector(d, -k.dot(d)).normalize(); }), doubt = P.map((p) => { const l = p.leg[side]; return l.inShoe.distanceTo(P[0].leg[side].inShoe) > 0.035 || l.hip.distanceTo(l.ankle) < 0.34; }), bad = doubt.map((_, i) => doubt.slice(Math.max(0, i - 3), i + 4).some(Boolean));
    for (let i = 0; i < n; i++) { if (!bad[i]) continue; let j = i; while (j < n && bad[j]) j++; const a = way[Math.max(0, i - 1)], b = way[Math.min(n - 1, j)]; for (let k = i; k < j; k++) way[k] = a.clone().lerp(b, (k - i + 1) / (j - i + 1)).normalize(); i = j; } bends[side] = smoothPlaces(way, () => 4); }
  // An ankle is always in the same place in its shoe. In the game a tucked leg can come adrift from it, so measure that standing up
  const sizes = {}, inShoe = {}, socket = {}; for (const [side] of LEGS) { const l = P[0].leg[side]; sizes[side] = { a: l.hip, b: l.knee, c: l.ankle }; inShoe[side] = l.inShoe; socket[side] = l.hip.clone().sub(P[0].hips).applyQuaternion(P[0].hipsQ.clone().invert()); } const ankleOf = (o, side) => inShoe[side].clone().applyQuaternion(o.leg[side].shoeQ).add(o.leg[side].shoe);
  { // and knees only fold so far: when he tucks tighter than that, his hips ride higher
    const need = N.map((o) => Math.max(0, ...LEGS.map(([side]) => { const h = socket[side].clone().applyQuaternion(o.hipsQ).add(o.hips), a = ankleOf(o, side), across = V(h.x - a.x, 0, h.z - a.z).length(); return Math.sqrt(Math.max(0, 0.27 ** 2 - across * across)) - (h.y - a.y); }))), wide = need.map((_, i) => Math.max(...need.slice(Math.max(0, i - 5), i + 6))), soft = smoothPlaces(wide.map((y) => V(0, y, 0)), () => 3.5); N.forEach((o, i) => o.hips.add(soft[i])); }

  return F.map((f, i) => {
    const o = N[i], g = f.slice(), rq = P[i].rootQ.clone().invert(), local = (v) => v.clone().sub(P[i].root).applyQuaternion(rq); for (const b of names) node[b].quaternion.copy(locals[b][i]); root.position.copy(P[i].root); root.quaternion.copy(P[i].rootQ); root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(node.Hips.parent.matrixWorld).invert(); node.Hips.position.copy(o.hips.clone().applyMatrix4(inv)); node.Hips.quaternion.copy(turn(node.Hips.parent).invert().multiply(o.hipsQ)); root.updateMatrixWorld(true);
    // can he reach? If a leg would have to stretch, the hips come down
    let drop = 0; for (const [side] of LEGS) { const ankle = ankleOf(o, side), hip = place(node[`${side}UpLeg`]), most = (sizes[side].a.distanceTo(sizes[side].b) + sizes[side].b.distanceTo(sizes[side].c)) * 0.995, over = V(hip.x - ankle.x, 0, hip.z - ankle.z).length(), tall = Math.sqrt(Math.max(0, most * most - over * over)); drop = Math.max(drop, hip.y - ankle.y - tall); } if (drop > 0) { node.Hips.position.copy(o.hips.clone().add(V(0, -drop, 0)).applyMatrix4(inv)); root.updateMatrixWorld(true); }
    const s = style[i], lift = (name, deg) => { if (!deg) return; const q = node[name]; q.quaternion.premultiply(q.parent.getWorldQuaternion(Q()).invert().multiply(Q().setFromAxisAngle(V(1, 0, 0), deg * rad)).multiply(q.parent.getWorldQuaternion(Q()))); q.updateMatrixWorld(true); }; lift('Spine02', s.lean * 0.5); lift('Spine01', s.lean * 0.5); lift('neck', -s.lean * 0.4); lift('LeftArm', s.arms[0]); lift('RightArm', -s.arms[1]);
    if (grab) { const { side, spot, a, b } = grab, w = rise(i, a - 9, a + 9) * (1 - rise(i, b - 6, b + 9)); if (w > 0) {
      const now = place(node[`${side}Hand`]), to = now.clone().lerp(spot.clone().applyQuaternion(B[i].q).add(B[i].p), w), len = place(node[`${side}Arm`]).distanceTo(place(node[`${side}ForeArm`])) + place(node[`${side}ForeArm`]).distanceTo(now); let bent = 0;
      // out of reach? Then he folds down to it, from the bottom of his back up, and keeps his head up
      for (let k = 0; k < 40 && bent < 62; k++) { const sh = place(node[`${side}Arm`]); if (sh.distanceTo(to) < len * 0.94) break; for (const j of ['Spine02', 'Spine01', 'Spine']) { const o = node[j], at = place(o), u = place(node[`${side}Arm`]).sub(at).normalize(), v = to.clone().sub(at).normalize(), axis = u.clone().cross(v); if (axis.length() < 1e-4) continue; const w0 = o.parent.getWorldQuaternion(Q()), step = Q().setFromAxisAngle(axis.normalize(), 0.7 * rad); o.quaternion.premultiply(w0.clone().invert().multiply(step).multiply(w0)); o.updateMatrixWorld(true); bent += 0.7; } }
      if (bent) { const o = node.neck, w0 = o.parent.getWorldQuaternion(Q()), was = headUp[i], now2 = turn(o), back = Q().slerpQuaternions(now2, was, 0.7); o.quaternion.copy(w0.invert().multiply(back)); o.updateMatrixWorld(true); }
      const sh = place(node[`${side}Arm`]), el = place(node[`${side}ForeArm`]), tip = place(node[`${side}Hand`]); aim(`${side}Arm`, `${side}ForeArm`, `${side}Hand`, to, { a: sh, b: el, c: tip }, el.clone().sub(sh)); } }
    for (const [side, , k] of LEGS) { const l = o.leg[side], ankle = ankleOf(o, side); aim(`${side}UpLeg`, `${side}Leg`, `${side}Foot`, ankle, sizes[side], bends[side][i], hinges[side]); local(l.shoe).toArray(g, k); rq.clone().multiply(l.shoeQ).toArray(g, k + 3); }
    local(B[i].p).toArray(g, 7); rq.clone().multiply(B[i].q).toArray(g, 10); node.Hips.position.toArray(g, 14); for (const b of names) node[b].quaternion.toArray(g, bone(b)); return g;
  });
}
