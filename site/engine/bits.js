// Small things that don't need three.js, so the page can have them before it arrives.
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const pick = (r, list) => list[Math.floor(r() * list.length)];

// A long job stops here and there so the page can answer a tap or draw a frame, then carries on. Only if it's been going for a while
let since = 0;
export const breath = async () => { if (performance.now() - since > 10) await new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); }); since = performance.now(); };
