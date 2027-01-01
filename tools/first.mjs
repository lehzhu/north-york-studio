// node tools/first.mjs   What's there before anything has loaded: each street by day and by night, as he sets off, a couple of dozen dots
// wide. → site/first/*.webp, which go into the HTML itself. Needs the dev server on port 5180 (npm run dev -- --port 5180), playwright and sharp
import { chromium } from 'playwright'; import sharp from 'sharp'; import { writeFileSync } from 'node:fs';
const OUT = new URL('../site/first/', import.meta.url).pathname, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), made = [];
await Promise.all([['blue-hour', 'wide', 1200, 750, 32, 20], ['blue-hour', 'tall', 390, 760, 20, 39], ['fisheye', '', 900, 640, 26, 26]].map(async ([look, shape, width, height, w, h]) => {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }); await p.goto(`http://127.0.0.1:5180/home.html#${look}`); await p.waitForFunction(() => window.app?.stage?.up, null, { timeout: 60000, polling: 200 });
  for (const [name, time] of [['night', 'Night'], ['day', 'Midday']]) {
    await p.evaluate((time) => { document.querySelector('.page').style.visibility = 'hidden'; const { stage: s, air } = app; air.set({ time, sky: 'Clear' }); air.jump(); s.rest = true; s.far = 0; s.time = 0; s.step(0); }, time); await p.waitForTimeout(300); const box = look === 'fisheye' ? await p.evaluate(() => { const { x, y, r } = app.stage.world.at; return { x: innerWidth * x - innerHeight * r, y: innerHeight * (y - r), width: innerHeight * r * 2, height: innerHeight * r * 2 }; }) : { x: 0, y: 0, width, height };
    made.push([`${[look, name, shape].filter(Boolean).join('-')}.webp`, await sharp(await p.screenshot({ clip: box })).resize(w, h, { fit: 'fill' }).webp({ quality: 62, effort: 6 }).toBuffer()]);
  }
}));
await b.close(); for (const [file, bytes] of made) { writeFileSync(OUT + file, bytes); console.log(file, bytes.length, 'bytes'); } // all at the end: the dev server starts the page again when one changes
