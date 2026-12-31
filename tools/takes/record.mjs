// node tools/takes/record.mjs [name ...]   Performs the takes in Skate and writes down every joint: raw/<name>.json
import { mkdirSync, writeFileSync } from 'node:fs'; import { game, RAW } from './game.mjs'; import { TAKES } from './takes.mjs';
mkdirSync(RAW, { recursive: true }); const only = process.argv.slice(2), g = await game(); await g.run('./stage.js', () => window.__stage); let failed = 0;
for (const t of TAKES) { if (only.length && !only.includes(t.name)) continue; let r, seed = 1, ok = false; for (let n = 0; n < (t.tries ?? 1) && !ok; n++, seed++) { r = await g.page.evaluate((o) => window.__stage.play(o), { ...t, seed, from: 0 }); ok = !r.why && (!t.goal || r.names.join('|').includes(t.goal)); }
  if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', t.name.padEnd(12), `${(r.frames.length / 60).toFixed(1)} s`, r.names.join(', ') || '-', r.why ? `came off: ${r.why}` : ''); writeFileSync(`${RAW}${t.name}.json`, JSON.stringify({ ...t, ...r })); }
await g.close(); process.exitCode = failed ? 1 : 0;
