// Opens North York Skate (its dev server has to be running) with its own loop stopped, ready to be stepped by hand
import { readFileSync } from 'node:fs'; import { chromium } from 'playwright';
export const RAW = new URL('./raw/', import.meta.url).pathname;
export async function game() {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 320, height: 180 } }); page.on('pageerror', (e) => console.error(e.message));
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (f.name === 'frame' ? 0 : raf(f)); });
  await page.goto(`${process.env.SKATE_URL ?? 'http://127.0.0.1:5179'}/?solo&park=northyork&sky=day&sm=256`); await page.waitForFunction(() => window.__real, null, { timeout: 60000 });
  await page.evaluate(() => { window.__pause = true; window.__toggleCam(); for (let i = 0; i < 60; i++) { window.__step(1 / 240); window.__sync(1 / 60); } });
  return { page, close: () => browser.close(), run: async (file, ready) => { await page.addScriptTag({ type: 'module', content: readFileSync(new URL(file, import.meta.url), 'utf8') }); await page.waitForFunction(ready, null, { timeout: 60000 }); } };
}
