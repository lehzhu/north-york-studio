// The parallax from the drone homepage, kept as it was: the picture leans away from the cursor and catches up slowly.
// Mouse on a computer; on a phone, drag, or tilt it if it lets us.
export function parallax() {
  const p = { x: 0, y: 0, tx: 0, ty: 0, mode: 'mouse' }, unit = (v) => Math.max(-1, Math.min(1, v));
  addEventListener('mousemove', (e) => { p.mode = 'mouse'; p.tx = (e.clientX / innerWidth - 0.5) * 2; p.ty = (e.clientY / innerHeight - 0.5) * 2; });
  document.documentElement.addEventListener('mouseleave', () => { if (p.mode === 'mouse') p.tx = p.ty = 0; });

  let sx = 0, sy = 0, bx = 0, by = 0;
  addEventListener('touchstart', (e) => { if (p.mode === 'gyro') return; p.mode = 'touch'; const t = e.touches[0]; sx = t.clientX; sy = t.clientY; bx = p.tx; by = p.ty; }, { passive: true });
  addEventListener('touchmove', (e) => { if (p.mode !== 'touch') return; const t = e.touches[0]; p.tx = unit(bx + ((t.clientX - sx) / innerWidth) * 3); p.ty = unit(by + ((t.clientY - sy) / innerHeight) * 3); }, { passive: true });

  const tilt = (e) => { if (e.gamma === null || e.beta === null) return; p.tx = unit(-e.gamma / 10); p.ty = unit(-(e.beta - 45) / 10); p.mode = 'gyro'; };
  const ask = () => { // iPhones only answer a tap
    if (!matchMedia('(pointer: coarse)').matches || typeof DeviceOrientationEvent === 'undefined') return;
    const listen = () => addEventListener('deviceorientation', tilt);
    if (typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then((s) => s === 'granted' && listen()).catch(() => {}); else listen();
  };
  addEventListener('click', ask, { once: true });

  // 0.05 of the way each frame at 60 a second, as before, at any frame rate
  p.update = (dt) => { const k = 1 - 0.95 ** (dt * 60); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; };
  return p;
}
