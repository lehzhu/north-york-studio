// What the street is sent as, and in which size. On a phone he's a few hundred dots tall, so a phone gets lighter ones. Which it is
// gets settled in home.html, because that's what sends for them, before any of this has arrived.
import him from '../skater/him.bin?url'; import himPhone from '../skater/him-phone.bin?url'; import tricks from '../skater/tricks.bin?url';
import concrete from '../street/concrete.avif'; import concretePhone from '../street/concrete-phone.avif'; import concretePlain from '../street/concrete-phone.webp';
import inflate from 'three/examples/jsm/libs/fflate.module.js?url'; import trees from '../street/trees.webp'; import treesPhone from '../street/trees-phone.webp';

export const PHONE = 'phone' in document.documentElement.dataset;
export const HIM = PHONE ? himPhone : him, TRICKS = tricks, CONCRETE = [PHONE ? concretePhone : concrete, concretePlain], TREES = [PHONE ? treesPhone : trees];

// Fetch one of the gzipped ones and open it. progress(got, all): in bytes. Phones go through tunnels, so it tries again: after one second, three, and nine
export async function open(url, progress = () => {}) { for (let wait = 1; ; wait *= 3) try { return await once(url, progress); } catch (e) { if (wait > 9) throw e; await new Promise((go) => setTimeout(go, wait * 1000)); } }
async function once(url, progress) {
  if (import.meta.env.MODE === 'preview') url = url.replace(/bin$/, 'json'); // that's looked at in places that won't serve a .bin, so there it travels as text (vite.config.mjs)
  const early = window.nysSent ?? {}, sent = early[url]; early[url] = null; // site/main.js may have sent for it already
  const r = await (sent ?? fetch(url)); if (!r.ok) throw new Error(`${r.status} for ${url}`); let all = +r.headers.get('content-length'), got = 0, body = r.body.pipeThrough(new TransformStream({ transform(part, out) { got += part.length; if (all) progress(Math.min(got, all), all); out.enqueue(part); } }));
  if (import.meta.env.MODE === 'preview') body = new Blob([Uint8Array.from(atob((await new Response(body).json()).gz), (c) => c.charCodeAt(0))]).stream();
  if (typeof DecompressionStream === 'function') return new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const [{ gunzipSync }, bytes] = await Promise.all([import(/* @vite-ignore */ inflate), new Response(body).arrayBuffer()]); return gunzipSync(new Uint8Array(bytes)).buffer; // Safari before 16.4
}
