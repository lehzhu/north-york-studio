// Toronto, right now. Where the sun is over North York this minute, and what Environment Canada says it's like out (see
// src/weather.js). Or whatever someone's saved from the menu. When the real weather changes it comes over slowly; what's saved is
// just there, and the page does the fading (stage.js).
const LAT = 43.7615, LON = -79.4111, RAD = Math.PI / 180, MINUTE = 6e4, DAY = 864e5;

// how high the sun is, and which way (clockwise from north), in degrees
export function sunAt(ms) {
  const d = ms / DAY - 10957.5, g = (357.529 + 0.98560028 * d) * RAD, L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = (23.439 - 3.6e-7 * d) * RAD, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const H = ((18.697374558 + 24.06570982441908 * d) * 15 + LON) * RAD - ra, s = Math.sin(LAT * RAD), c = Math.cos(LAT * RAD);
  return { high: Math.asin(s * Math.sin(dec) + c * Math.cos(dec) * Math.cos(H)) / RAD, way: (Math.atan2(-Math.sin(H), Math.tan(dec) * c - s * Math.cos(H)) / RAD + 360) % 360 };
}
// noon by the sun, on the day it is in Toronto; and when, going out from there, it's this high
const noon = (ms) => { const start = Math.floor((ms + LON * 240e3) / DAY) * DAY - LON * 240e3; let best = start, top = -90; for (let t = start; t < start + DAY; t += 4 * MINUTE) { const { high } = sunAt(t); if (high > top) { top = high; best = t; } } return best; };
const when = (ms, high, step) => { let t = noon(ms); for (let i = 0; i < 720 && sunAt(t).high > high; i++) t += step * MINUTE; return t; };

export const TIMES = { Morning: (ms) => when(ms, 7, -1), Midday: noon, Sunset: (ms) => when(ms, 1.2, 1), Dusk: (ms) => when(ms, -5, 1), Night: (ms) => when(ms, -17, 1) };
export const SKIES = {
  Clear: { cloud: 0.12 }, Cloudy: { cloud: 1, fog: 0.05 }, Rain: { cloud: 1, rain: 0.7, wet: 1, fog: 0.12 }, Snow: { cloud: 1, snow: 0.7, cover: 1, fog: 0.15 }, Fog: { cloud: 1, fog: 1 },
};
const CALM = { cloud: 0.15, rain: 0, snow: 0, fog: 0, wet: 0, cover: 0, wind: 10, thunder: 0 };
const SECONDS = { cloud: 1.6, rain: 1.4, snow: 1.6, fog: 1.6, wet: 2.4, cover: 3, wind: 3, thunder: 1 }; // how long each takes to come over

export function toronto(url) {
  const air = { ...CALM, sun: sunAt(Date.now()), hour: 12, live: true, time: null, sky: null, words: '', temp: null, night: false }, listeners = new Set(); let real = CALM, off = 0, asked = 0, first = true, goal = 0, set = 0;
  const aim = (now) => { if (!air.time) return 0; if (now - set > MINUTE) { set = now; goal = TIMES[air.time](now); } return goal - now; };
  const tell = () => { for (const f of listeners) f(air); }, want = () => ({ ...(air.sky ? { ...CALM, wind: real.wind, ...SKIES[air.sky] } : real), ...(air.plain && { rain: 0, snow: 0, wet: 0 }) }); // plain: for a machine with enough to do already
  async function ask() {
    if (Date.now() - asked < 9.5 * MINUTE) return; asked = Date.now();
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); const now = await r.json(); real = { ...CALM, ...now, thunder: now.thunder ? 1 : 0, fog: Math.max(now.fog, now.rain * 0.18, now.snow * 0.22) }; air.words = now.words; air.temp = now.temp; } catch { asked = Date.now() - 8 * MINUTE; } // no answer: a fair day, and try again before long
    if (first) { first = false; if (!air.sky) Object.assign(air, real); } tell();
  }
  air.ready = Promise.race([ask(), new Promise((r) => setTimeout(r, 1500))]); setInterval(() => { if (!document.hidden) ask(); }, MINUTE); document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
  air.change = (f) => { listeners.add(f); f(air); };
  air.set = ({ time = null, sky = null } = {}) => { Object.assign(air, { time, sky, live: !time && !sky }); set = 0; tell(); };
  air.update = (dt) => {
    const now = Date.now(), to = aim(now), gap = to - off; off = Math.abs(gap) < 2e4 ? to : off + gap * (1 - Math.exp(-dt * 1.7)); air.sun = sunAt(now + off); air.hour = (((now + off) / 36e5 + LON / 15) % 24 + 24) % 24;
    const w = want(); for (const k in SECONDS) air[k] += (w[k] - air[k]) * (1 - Math.exp((-dt * 2.2) / SECONDS[k])); const night = air.sun.high < -1.5; if (night !== air.night) { air.night = night; tell(); }
  };
  air.jump = () => { set = 0; off = aim(Date.now()); air.update(0); Object.assign(air, Object.fromEntries(Object.keys(SECONDS).map((k) => [k, want()[k]]))); }; // straight there
  air.update(0); return air;
}
