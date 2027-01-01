// node tools/street/build.mjs   The ground and the trees, in the sizes they're sent in: site/street/. Needs sharp (see README)
import sharp from 'sharp'; import { statSync } from 'node:fs';
const HERE = new URL('./', import.meta.url).pathname, OUT = new URL('../../site/street/', import.meta.url).pathname, done = (name) => console.log(name, (statSync(OUT + name).size / 1024).toFixed(0), 'KB');
for (const [name, size, kind, quality] of [['concrete.avif', 1024, 'avif', 43], ['concrete-phone.avif', 512, 'avif', 48], ['concrete-phone.webp', 512, 'webp', 60]]) { await sharp(`${HERE}concrete.webp`).resize(size, size)[kind]({ quality, effort: 6 }).toFile(OUT + name); done(name); } // the .webp is for browsers that can't open an .avif
await sharp(`${OUT}trees.webp`).resize(1024).webp({ quality: 72, alphaQuality: 85, effort: 6 }).toFile(`${OUT}trees-phone.webp`); done('trees-phone.webp');
