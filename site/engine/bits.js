// Small things everything in here uses.
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const pick = (r, list) => list[Math.floor(r() * list.length)];

// A long job stops here and there so the page can answer a tap or draw a frame, then carries on. Only if it's been going for a while
let since = 0;
export const breath = async () => { if (performance.now() - since > 5) await new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); }); since = performance.now(); };

// The date in Toronto, as hours since 1970 would read on a clock there. Asking the browser means it loads every calendar it has, which takes a
// phone a tenth of a second. Its clocks go forward on the second Sunday of March and back on the first of November, at two in the morning
export function torontoDate(now = Date.now()) {
  const y = new Date(now).getUTCFullYear(), sunday = (month, nth) => 1 + ((7 - new Date(Date.UTC(y, month, 1)).getUTCDay()) % 7) + (nth - 1) * 7, summer = now >= Date.UTC(y, 2, sunday(2, 2), 7) && now < Date.UTC(y, 10, sunday(10, 1), 6); return new Date(now - (summer ? 4 : 5) * 36e5); // read it with getUTC...
}
