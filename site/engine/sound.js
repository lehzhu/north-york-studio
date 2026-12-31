// The music from the drone film, and nothing else. Off until it's asked for, on every visit.
// (There used to be board noises too, made on the spot out of filtered static. Under a track with next to nothing above 2 kHz they
// were a crackle, about two a second, and the loudest thing on the page. If the board ever needs a sound again, record one.)
export function sound(sources) {
  const music = new Audio(), listeners = new Set(); let on = false, fade = 0, quiet = false; music.loop = true; music.preload = 'none'; for (const [src, type] of sources) { const s = document.createElement('source'); s.src = src; if (type) s.type = type; music.append(s); }
  const swell = (to, ms, then = () => {}) => { cancelAnimationFrame(fade); const from = music.volume, t0 = performance.now(), go = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / ms)); music.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) fade = requestAnimationFrame(go); else then(); }; fade = requestAnimationFrame(go); }, tell = () => listeners.forEach((f) => f(on));
  async function set(want) { if (want === on) return; on = want; tell(); if (!on) return swell(0, 120, () => music.pause()); if (music.paused) music.volume = 0; try { await music.play(); if (on) swell(0.85, 500); } catch { if (on) { on = false; tell(); } } }
  function hush(want) { if (want === quiet) return; quiet = want; if (!on) return; if (quiet) swell(0, 160, () => music.pause()); else music.play().then(() => swell(0.85, 500), () => {}); } // while something else is open, and then as it was
  document.addEventListener('visibilitychange', () => { if (!on || quiet) return; if (document.hidden) music.pause(); else music.play().catch(() => {}); });
  return { get on() { return on; }, toggle: () => set(!on), hush, change: (f) => { listeners.add(f); f(on); return () => listeners.delete(f); } };
}
