// node tools/plaza/shops.mjs   Photographs the row of shops in shops.html: public/skate/plaza/shops.webp
// Its lettering comes from Google Fonts by way of @fontsource; the packages are the ones linked at the top of shops.html.
import { chromium } from 'playwright'; import sharp from 'sharp';
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 3456, height: 820 } }); await p.goto(new URL('./shops.html', import.meta.url).href); await p.evaluate(() => document.fonts.ready); await sharp(await p.screenshot()).webp({ quality: 80, effort: 6 }).toFile(new URL('../../public/skate/plaza/shops.webp', import.meta.url).pathname); await b.close(); console.log('shops.webp');
