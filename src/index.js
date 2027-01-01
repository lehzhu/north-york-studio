import { ITEMS } from "../site/content.js";
import { frames } from "./frames.js";
import { toronto } from "./weather.js";

const CANONICAL_HOST = "northyorkstudio.com";

const TERRY_HOSTS = new Set([
  "terry.northyorkstudio.com"
]);

const HOME_HOSTS = new Set([
  "northyorkstudio.com",
  "www.northyorkstudio.com"
]);

// Kept in R2 because they're too big, or not ours, to keep in the repo: the homepage's song, and the archived drone film.
const MEDIA = new Map([
  ["/media/music.mp3", { key: "music.mp3", type: "audio/mpeg" }],
  ["/media/video1.mp4", { key: "video1.mp4", type: "video/mp4" }]
]);

function assetRequest(request, url, path) {
  const assetUrl = new URL(url);
  assetUrl.pathname = path;
  assetUrl.search = "";
  // Keep the original headers so conditional requests can return 304.
  return new Request(assetUrl.toString(), request);
}

function contentRange(range, size) {
  const start = range.suffix !== undefined ? Math.max(0, size - range.suffix) : range.offset ?? 0;
  const length = range.suffix !== undefined ? size - start : range.length ?? size - start;
  const end = Math.min(start + length, size) - 1;
  return { start, end, length: end - start + 1 };
}

async function serveMedia(request, env, { key, type }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  }

  const headers = new Headers({
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=86400"
  });

  if (request.method === "HEAD") {
    const head = await env.nys_media.head(key);
    if (!head) return new Response(null, { status: 404 });
    head.writeHttpMetadata(headers);
    headers.set("etag", head.httpEtag);
    headers.set("content-length", String(head.size));
    if (!headers.has("content-type")) headers.set("content-type", type);
    return new Response(null, { headers });
  }

  const wantsRange = request.headers.has("range");
  let object;
  try {
    object = await env.nys_media.get(key, {
      onlyIf: request.headers,
      range: wantsRange ? request.headers : undefined
    });
  } catch (error) {
    // R2 throws when the requested range starts past the end of the file.
    if (wantsRange) return new Response("Range not satisfiable", { status: 416 });
    throw error;
  }
  if (!object) return new Response("Not found", { status: 404 });

  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  if (!headers.has("content-type")) headers.set("content-type", type);
  headers.set("cache-control", "public, max-age=86400");

  // A failed precondition returns metadata without a body.
  if (!object.body) return new Response(null, { status: 304, headers });

  if (wantsRange && object.range) {
    const { start, end, length } = contentRange(object.range, object.size);
    headers.set("content-range", `bytes ${start}-${end}/${object.size}`);
    headers.set("content-length", String(length));
    return new Response(object.body, { status: 206, headers });
  }

  headers.set("content-length", String(object.size));
  return new Response(object.body, { headers });
}

// Asked for by the homepage every ten minutes. Cloudflare keeps Environment Canada's answers for five, so however many people are
// looking, it's only asked now and then
async function serveWeather() {
  try {
    const now = await toronto((url, init) => fetch(url, { ...init, cf: { cacheTtl: 300, cacheEverything: true } }));
    return Response.json(now, { headers: { "cache-control": "public, max-age=300" } });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}

// Which projects can open inside the homepage. They're asked at most every five minutes, and what's kept is the answer, never their
// pages: Cloudflare goes on giving a page its old headers until the page itself changes, and it's the headers that say
async function whichOpen(context) {
  const cache = globalThis.caches?.default, key = new Request(`https://${CANONICAL_HOST}/frames.json`), kept = await cache?.match(key);
  if (kept) return kept.json();
  const ids = await frames((url, init) => fetch(url, { ...init, cache: "no-store" }));
  if (cache) context.waitUntil(cache.put(key, Response.json(ids, { headers: { "cache-control": "public, max-age=300" } })));
  return ids;
}

// The build puts a fingerprint in the name of everything under /assets/, so a file there never changes, and nobody has to ask for it twice.
// Code and styles are there packed as well (.br, see vite.config.mjs), a fifth smaller than Cloudflare packs them in passing
const PACKED = { js: "text/javascript", css: "text/css" };
async function serveBuilt(request, env, url) {
  const type = PACKED[url.pathname.split(".").pop()], takes = request.cf?.clientAcceptEncoding ?? request.headers.get("accept-encoding") ?? "";
  const packed = type && /\bbr\b/.test(takes) ? await env.ASSETS.fetch(assetRequest(request, url, `${url.pathname}.br`)) : null, ready = packed && (packed.ok || packed.status === 304);
  const asset = ready ? packed : await env.ASSETS.fetch(request);
  if (!asset.ok && asset.status !== 304) return asset;
  const headers = new Headers(asset.headers);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  if (ready) {
    headers.set("content-type", type);
    headers.set("content-encoding", "br");
    headers.set("vary", "accept-encoding");
  }
  return new Response(asset.body, { status: asset.status, headers, ...(ready && { encodeBody: "manual" }) });
}

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();
    const pathname = url.pathname;
    const isHome = HOME_HOSTS.has(hostname);
    const isTerry = TERRY_HOSTS.has(hostname);

    if ((isHome && hostname !== CANONICAL_HOST) || ((isHome || isTerry) && url.protocol === "http:")) {
      url.protocol = "https:";
      if (isHome) url.hostname = CANONICAL_HOST;
      return Response.redirect(url.toString(), 301);
    }

    if (isHome && pathname === "/weather.json") {
      return serveWeather();
    }

    if (isHome && pathname === "/frames.json") {
      return Response.json(await whichOpen(context), { headers: { "cache-control": "public, max-age=60" } });
    }

    // /curl is the homepage with Curl open in it. If it can't open there, you go to its own site
    const item = isHome && ITEMS.find((q) => pathname === `/${q.id}` || pathname === `/${q.id}/`);
    if (item) {
      if (pathname.endsWith("/")) return Response.redirect(`${url.origin}/${item.id}`, 301);
      return (await whichOpen(context)).includes(item.id) ? env.ASSETS.fetch(assetRequest(request, url, "/home")) : Response.redirect(item.href, 302);
    }

    const media = MEDIA.get(pathname);
    if (media) {
      return serveMedia(request, env, media);
    }

    if (pathname === "/" || pathname === "/index.html") {
      if (isHome) {
        return env.ASSETS.fetch(assetRequest(request, url, "/home"));
      }

      if (isTerry || hostname.endsWith(".workers.dev")) {
        return env.ASSETS.fetch(assetRequest(request, url, "/"));
      }
    }

    return pathname.startsWith("/assets/") ? serveBuilt(request, env, url) : env.ASSETS.fetch(request);
  }
};
