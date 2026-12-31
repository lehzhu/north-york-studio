import { ITEMS } from "../site/content.js";
import { frames, opens } from "./frames.js";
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

// The song goes into R2 through here, once. R2 checks what it's given against this, so it's this very file or nothing
const SONG = "b60036c282a8e7d9359509366746102f5b7d4979a9775e4027b36ca864b21182";

async function takeSong(request, env) {
  try {
    await env.nys_media.put("music.mp3", request.body, { sha256: SONG, httpMetadata: { contentType: "audio/mpeg" } });
    return new Response("Got it", { status: 201 });
  } catch {
    return new Response("Not that one", { status: 400 });
  }
}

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

// Each project's site is asked at most every five minutes whether it can open inside the homepage
const ask = (url, init) => fetch(url, { ...init, cf: { cacheTtl: 300, cacheEverything: true } });

export default {
  async fetch(request, env) {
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
      return Response.json(await frames(ask), { headers: { "cache-control": "public, max-age=300" } });
    }

    // /curl is the homepage with Curl open in it. If it can't open there, you go to its own site
    const item = isHome && ITEMS.find((q) => pathname === `/${q.id}` || pathname === `/${q.id}/`);
    if (item) {
      if (pathname.endsWith("/")) return Response.redirect(`${url.origin}/${item.id}`, 301);
      return (await opens(item, ask)) ? env.ASSETS.fetch(assetRequest(request, url, "/home")) : Response.redirect(item.href, 302);
    }

    if (isHome && request.method === "PUT" && pathname === "/media/music.mp3") {
      return takeSong(request, env);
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

    return env.ASSETS.fetch(request);
  }
};
