// Sound: the music from the drone film, and the board. Off until asked for (browsers insist), then remembered.
const KEY = 'nys-sound', store = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v) => { try { localStorage.setItem(KEY, v); } catch { /* private window */ } } };

export function sound(sources) {
  const music = new Audio(); music.loop = true; music.preload = 'none'; for (const [src, type] of sources) { const s = document.createElement('source'); s.src = src; if (type) s.type = type; music.append(s); }
  const listeners = new Set(); let on = false, board = null, fade = 0;
  const swell = (to, ms) => { cancelAnimationFrame(fade); const from = music.volume, t0 = performance.now(), go = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / ms)); music.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) fade = requestAnimationFrame(go); else if (!to) music.pause(); }; fade = requestAnimationFrame(go); };
  async function set(want) {
    if (want === on) return; on = want; store.set(on ? 'on' : 'off'); listeners.forEach((f) => f(on));
    if (on) { board ??= wheels(); board.ctx.resume(); if (music.paused) music.volume = 0; try { await music.play(); swell(0.85, 1400); } catch { if (on) { on = false; listeners.forEach((f) => f(on)); } } } else { swell(0, 500); board?.hush(); }
  }
  // someone who had it on last time gets it back with their first click or key
  if (store.get() === 'on') { const again = (e) => { removeEventListener('pointerup', again); removeEventListener('keydown', again); if (!e.target.closest?.('[data-sound]')) set(true); }; addEventListener('pointerup', again); addEventListener('keydown', again); }
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) { music.pause(); board?.hush(); } else music.play().catch(() => {}); });
  return { get on() { return on; }, toggle: () => set(!on), change: (f) => { listeners.add(f); f(on); return () => listeners.delete(f); }, hit: (e) => on && board?.hit(e), roll: (v, air, grind) => on && board?.roll(v, air, grind), music };
}

// Every board noise is filtered noise and a falling thump, made on the spot
function wheels() {
  const ctx = new AudioContext(), out = ctx.createGain(); out.gain.value = 0.42; out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  const buffer = (sec, brown) => { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = brown ? l * 3.5 : w; } return b; }, white = buffer(2), low = buffer(4, true);
  const filter = (type, f, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const steady = (buf, ...chain) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = true; s.start(); g.gain.value = 0; chain.reduce((a, b) => (a.connect(b), b), s).connect(g).connect(out); return g; };
  const band = filter('bandpass', 420), rolling = steady(low, band), grit = steady(white, filter('highpass', 3000)), metal = steady(white, filter('bandpass', 2600, 7));
  const noise = (f, q, len, v, at = 0) => { const t = ctx.currentTime + at, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = white; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(filter('bandpass', f, q)).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02); };
  const thump = (f, v, len, at = 0) => { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.45, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); };
  const HITS = { pop: () => { noise(3100, 0.8, 0.05, 0.9); thump(180, 0.7, 0.09); }, flick: () => noise(5200, 0.6, 0.07, 0.25), catch: () => { noise(1500, 1.4, 0.05, 0.3); thump(150, 0.25, 0.06); }, land: (how = 0.4) => { thump(95, 0.4 + how * 0.7, 0.18); noise(1800, 0.7, 0.07, 0.35 + how * 0.4); }, slap: (how = 0.3) => { thump(170, how * 0.6, 0.05); noise(2300, 1.2, 0.04, how * 0.6); }, grind: () => { noise(3000, 4, 0.09, 0.6); thump(220, 0.4, 0.08); } };
  return { ctx, hit: ([, name, how]) => HITS[name]?.(typeof how === 'number' ? how : undefined), hush: () => { for (const g of [rolling, grit, metal]) g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); },
    roll(v, air, grind) { const t = ctx.currentTime, on = air || grind ? 0 : Math.min(v / 6, 1); rolling.gain.setTargetAtTime(on * 0.6, t, 0.05); grit.gain.setTargetAtTime(on * 0.03, t, 0.05); metal.gain.setTargetAtTime(grind ? 0.35 : 0, t, 0.03); band.frequency.setTargetAtTime(180 + v * 80, t, 0.05); } };
}
