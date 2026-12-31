// node tools/share.mjs   Takes the picture people see when they share the link: Blue hour, halfway through a kickflip. → public/share.jpg
// Needs the dev server on port 5180 (npm run dev -- --port 5180), playwright and sharp
import { chromium } from 'playwright'; import sharp from 'sharp';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await p.goto('http://127.0.0.1:5180/home.html?board=classic#blue-hour'); await p.waitForFunction(() => window.app?.stage?.world?.page, null, { timeout: 60000 }); await p.evaluate(() => document.fonts.ready);
await p.evaluate(() => { document.querySelector('.switches').remove(); const s = app.stage, r = app.rider, { render } = s.gl; s.tick = () => {}; s.gl.render = () => {}; for (let i = 0; i < 4000 && !(r.count >= 7 && r.now.name === 'kickflip' && r.now.t > 0.93); i++) s.step(1 / 60); s.gl.render = render; s.step(1 / 600); }); await p.waitForTimeout(400);
const { size } = await sharp(await p.screenshot()).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(new URL('../public/share.jpg', import.meta.url).pathname); console.log('share.jpg', (size / 1024).toFixed(0), 'KB'); await b.close();
