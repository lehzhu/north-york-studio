import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import { defineConfig } from "vite";
import { ITEMS } from "./site/content.js";
import { frames, opens } from "./src/frames.js";
import { toronto } from "./src/weather.js";

// The homepage is built by script. Without it (a search engine, a link preview, a blocked bundle) you still get the whole list:
// it's written into the HTML here, from the same content.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const plain = {
  name: "nys-plain",
  transformIndexHtml(html, { filename }) {
    if (!filename.endsWith("home.html")) return html;
    return html.replace("</main>", `</main>
    <noscript>
      <style>html, body { height: auto; overflow: auto; } #site { display: none; } .plain { max-width: 42rem; margin: 0 auto; padding: 2rem 1.25rem; color: #dfe8fb; font: 1.0625rem/1.55 system-ui, sans-serif; } .plain li { margin: .5rem 0; } .plain a { color: #ffb367; }</style>
      <div class="plain">
        <h1>North York Studio</h1>
        <ul>${ITEMS.map((q) => `
          <li><a href="${esc(q.href)}">${esc(q.word)}</a></li>`).join("")}
        </ul>
      </div>
    </noscript>`);
  }
};

// The homepage is one file, as far as the names: what there is to see before any of it has loaded (site/site.css) goes in its head, and the
// page's own code, styles and lettering at the end of its body. So it takes one trip, not two
const first = {
  name: "nys-first",
  transformIndexHtml: { order: "pre", handler(html, { filename }) { return filename.endsWith("home.html") ? html.replace("/* site/site.css */", () => readFileSync(resolve(import.meta.dirname, "site/site.css"), "utf8").replaceAll("url(first/", "url(./site/first/")) : html; } }
};
const whole = {
  name: "nys-whole",
  writeBundle(_, bundle) { // once everything's been written, because until then the code's still got gaps in it
    const out = resolve(import.meta.dirname, "dist"), html = readFileSync(`${out}/home.html`, "utf8"), all = Object.values(bundle), page = all.find((c) => c.type === "chunk" && c.isEntry && c.facadeModuleId?.endsWith("home.html")), chunk = (id) => all.find((c) => c.type === "chunk" && c.facadeModuleId?.endsWith(id)), needs = (c, seen = new Set()) => { if (!seen.has(c)) { seen.add(c); for (const i of c.imports) needs(bundle[i], seen); } return [...seen]; };
    const shares = all.filter((c) => c.type === "chunk" && c !== page && c.imports.includes(page.fileName)); if (page.imports.length || shares.length) throw new Error(`the homepage's own code has to stand alone, to be written into the HTML, but it shares a file with ${[...page.imports, ...shares.map((c) => c.fileName)]}`);
    // what each street's made of, for site/main.js
    const asset = (name) => { const a = all.find((q) => q.type === "asset" && q.originalFileNames?.some((n) => n.endsWith(name))); if (!a) throw new Error(`nothing in the build came from ${name}`); return `/${a.fileName}`; }, engine = needs(chunk("site/engine/index.js"));
    const files = JSON.stringify(Object.fromEntries(["blue-hour", "fisheye"].map((look) => { const ground = (name) => (look === "fisheye" ? [asset(name)] : []); return [look, { code: [...new Set([...engine, ...needs(chunk(`versions/${look}/world.js`))])].map((c) => `/${c.fileName}`), phone: [asset("him-phone.bin"), ...ground("concrete-phone.avif")], large: [asset("him.bin"), ...ground("concrete.avif")] }]; })));
    const styles = [...page.viteMetadata.importedCss].map((f) => bundle[f].source).join(""), code = page.code.replace(/(["'`])%nys-files%\1/, () => files).replace(/import\((["'`])\.\//g, 'import($1/assets/'); if (/<\/(script|style)/i.test(code + styles)) throw new Error("that would end the script early");
    for (const f of [page.fileName, ...page.viteMetadata.importedCss]) rmSync(`${out}/${f}`);
    writeFileSync(`${out}/home.html`, html.replace(/\s*<script type="module"[^>]*src="[^"]*"[^>]*><\/script>|\s*<link rel="(?:stylesheet|modulepreload)"[^>]*>/g, "").replace("</body>", () => `  <style>${styles}</style>\n    <script type="module">${code}</script>\n  </body>`));
  }
};
// three.js, from its source, without what isn't used here: headsets, glass and oil and velvet, a dozen kinds of material, pictures of the whole
// sky. The build it comes as can't be taken apart. Only for the real build: in dev it's whole
const SHADERS = /three\/src\/renderers\/shaders\//, GONE = new RegExp(`/(${["ShaderLib/(backgroundCube|background|cube|equirect|linedashed|meshmatcap|meshnormal|meshphong|meshtoon|shadow|sprite|distanceRGBA|vsm)", "ShaderChunk/(transmission_(pars_)?fragment|iridescence_(pars_)?fragment|clearcoat_\\w+|emissivemap_\\w+|displacementmap_\\w+|gradientmap_\\w+|lightmap_\\w+|specularmap_pars_fragment|alphahash_\\w+|alphamap_\\w+|aomap_\\w+|batching_\\w+|clipping_planes_\\w+|logdepthbuf_\\w+|morph\\w+|lights_(phong|toon)_\\w+|envmap_(fragment|pars_fragment|pars_vertex|vertex))"].join("|")})\\.glsl\\.js$`);
const STUBS = {
  "renderers/webxr/WebXRManager.js": "class WebXRManager { enabled = false; isPresenting = false; cameraAutoUpdate = false; addEventListener() {} removeEventListener() {} setAnimationLoop() {} dispose() {} getEnvironmentBlendMode() {} } export { WebXRManager };",
  "renderers/webgl/WebGLUniformsGroups.js": "function WebGLUniformsGroups() { return { bind() {}, update() {}, dispose() {} }; } export { WebGLUniformsGroups };",
  "renderers/webgl/WebGLMorphtargets.js": "function WebGLMorphtargets() { return { update() {} }; } export { WebGLMorphtargets };",
  "renderers/webgl/WebGLCubeMaps.js": "function WebGLCubeMaps() { return { get: (t) => t, dispose() {} }; } export { WebGLCubeMaps };",
};
// Every piece of shader that's left out has to come to nothing here anyway. This says what it would have come to, given what this site does use
const IN_USE = new Set("USE_ENVMAP ENVMAP_TYPE_CUBE_UV STANDARD USE_MAP USE_UV USE_BUMPMAP USE_ROUGHNESSMAP USE_INSTANCING USE_INSTANCING_COLOR USE_SKINNING USE_COLOR DOUBLE_SIDED FLIP_SIDED USE_SHADOWMAP USE_ALPHATEST ALPHA_TO_COVERAGE USE_SIZEATTENUATION OPAQUE TONE_MAPPING".split(" "));
const amounts = (text) => {
  const on = [true], left = [], is = (q) => new Function(`return !!(${q.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => IN_USE.has(n)).replace(/\b[A-Z]\w+/g, "0")})`)();
  for (const line of text.replace(/\/\*[^]*?\*\/|\/\/.*$/gm, "").split("\n")) { const q = line.trim(), [, word, rest] = q.match(/^#(ifdef|ifndef|if|elif|else|endif)\b\s*(.*)$/) ?? []; if (!word) { if (q && on.every(Boolean)) left.push(q); } else if (word === "endif") on.pop(); else if (word === "else") on.push(!on.pop()); else if (word === "elif") on.push(!on.pop() && is(rest)); else on.push(word === "if" ? is(rest) : IN_USE.has(rest) === (word === "ifdef")); } return left;
};
const trimmed = {
  name: "nys-trimmed", apply: "build", enforce: "pre",
  config: () => ({ resolve: { alias: [{ find: /^three$/, replacement: resolve(import.meta.dirname, "node_modules/three/src/Three.js") }] } }),
  load(id) { const stub = Object.keys(STUBS).find((f) => id.endsWith(`three/src/${f}`)); if (stub) return STUBS[stub]; if (!SHADERS.test(id) || !GONE.test(id)) return null; if (id.includes("ShaderLib")) return 'export const vertex = "", fragment = "";';
    const left = /envmap|phong|toon|gradient/.test(id) ? [] : amounts(readFileSync(id, "utf8").match(/`([^]*)`/)[1]); if (left.length) throw new Error(`three.js needs ${id.split("/").pop()} after all: ${left[0]}`); return 'export default "";'; }, // (those four are for materials that aren't here, or don't reflect)
  transform(code, id) { if (!SHADERS.test(id) || !id.endsWith(".glsl.js") || GONE.test(id)) return null; return code.replace(/\/\* glsl \*\/\s*`([^]*?)`/g, (_, text) => `\`${text.replace(/\/\*[^]*?\*\//g, "").replace(/[ \t]*\/\/.*$/gm, "").replace(/^[ \t]+|[ \t]+$/gm, "").replace(/\n{2,}/g, "\n")}\``); } // no comments and no margins, as in the build it comes as
};
// Packed as small as they'll go, once, here. Left to itself Cloudflare packs them as they're asked for, in a hurry, and they come out a
// quarter bigger. The Worker sends these instead (src/index.js)
const packed = {
  name: "nys-packed",
  closeBundle() {
    const dir = resolve(import.meta.dirname, "dist/assets"); if (!existsSync(dir)) return;
    for (const f of readdirSync(dir)) if (/\.(js|css)$/.test(f)) { const all = readFileSync(`${dir}/${f}`); writeFileSync(`${dir}/${f}.br`, brotliCompressSync(all, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: all.length } })); }
  }
};

// In local dev there's no Worker, so the dev server answers for it
const worker = {
  name: "nys-worker",
  configureServer(server) {
    server.middlewares.use("/weather.json", (request, response) => {
      toronto().then((now) => [200, now], (error) => [503, { error: error.message }]).then(([code, body]) => { response.writeHead(code, { "content-type": "application/json" }); response.end(JSON.stringify(body)); });
    });
    server.middlewares.use("/frames.json", (request, response) => {
      frames().then((ids) => { response.writeHead(200, { "content-type": "application/json" }); response.end(JSON.stringify(ids)); });
    });
    server.middlewares.use(async (request, response, next) => {
      const item = ITEMS.find((q) => request.url.split("?")[0] === `/${q.id}`);
      if (item && !(await opens(item))) { response.writeHead(302, { location: item.href }); return response.end(); }
      if (item) request.url = "/home.html";
      next();
    });
  }
};

// `vite build --mode preview` makes one self-contained page, to be looked at anywhere: only the homepage, with relative paths, and
// the music beside it (preview-media/, which isn't in git).
const preview = {
  name: "nys-preview",
  transformIndexHtml(html) {
    return html
      .replace("<title>North York Studio</title>", `<title>North York Studio homepage</title>
    <meta name="claude:search" content="A studio homepage with a skateboarder who never stops: he does the same trick over and over, in Toronto's real weather and daylight, while cones, rails and ramps keep arriving like a platform game. Point at a project and he changes trick; click it and it opens. There are two versions and each visit gets the other one: a street with a plaza sign listing the projects, and a round fisheye lens on white, or on black in dark mode, with the list wrapped round it. Reload to swap.">`)
      .replace(/\n\s*<link rel="canonical"[^>]*>|\n\s*<meta property="og:[^>]*>|\n\s*<meta name="twitter:[^>]*>/g, "");
  },
  closeBundle() {
    const out = resolve(import.meta.dirname, "dist-preview");
    if (existsSync(`${out}/home.html`)) renameSync(`${out}/home.html`, `${out}/index.html`);
    for (const other of ["downloads", "install.sh", "poster.jpg", "share.jpg"]) rmSync(`${out}/${other}`, { recursive: true, force: true }); // Terry's, the archived page's, and one for link previews
    if (existsSync("preview-media")) cpSync("preview-media", out, { recursive: true });
    for (const f of readdirSync(`${out}/assets`).filter((f) => f.endsWith(".bin"))) { // not every host will serve a .bin, and every host serves .json
      writeFileSync(`${out}/assets/${f.replace(/bin$/, "json")}`, JSON.stringify({ gz: readFileSync(`${out}/assets/${f}`).toString("base64") }));
      rmSync(`${out}/assets/${f}`);
    }
  }
};

export default defineConfig(({ mode, command }) => ({
  base: mode === "preview" ? "./" : "/",
  plugins: mode === "preview" ? [first, plain, preview] : [first, plain, trimmed, whole, packed, worker],
  define: { __NYS_FILES__: command === "build" && mode !== "preview" ? '"%nys-files%"' : "null" },
  build: {
    target: "es2022",
    cssTarget: ["chrome111", "safari16.4", "firefox114"],
    chunkSizeWarningLimit: 900,
    modulePreload: false, // site/main.js sends for things itself, and in an order of its own
    outDir: mode === "preview" ? "dist-preview" : "dist",
    rollupOptions: {
      input: mode === "preview" ? { home: resolve(import.meta.dirname, "home.html") } : {
        main: resolve(import.meta.dirname, "index.html"),
        home: resolve(import.meta.dirname, "home.html"),
        approach: resolve(import.meta.dirname, "approach.html")
      }
    }
  },
  publicDir: "public",
  server: {
    // The Worker serves the film and its music from R2, so borrow the live copies in local dev.
    proxy: {
      "/media": { target: "https://northyorkstudio.com", changeOrigin: true }
    }
  }
}));
