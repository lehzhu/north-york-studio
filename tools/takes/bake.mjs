// node tools/takes/bake.mjs   The skater as Skate finishes him, his shoes and the board, as one plain model: raw/skater.glb
import { mkdirSync, writeFileSync } from 'node:fs'; import { game, RAW } from './game.mjs';
mkdirSync(RAW, { recursive: true }); const g = await game(); await g.run('./bake.js', () => window.__baked); const r = await g.page.evaluate(() => window.__baked); writeFileSync(`${RAW}skater.glb`, Buffer.from(r.b64, 'base64')); writeFileSync(`${RAW}rest.json`, JSON.stringify(r.rest)); console.log('raw/skater.glb', Math.round(r.b64.length * 0.75 / 1024), 'KB'); await g.close();
