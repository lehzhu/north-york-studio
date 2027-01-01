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
  plugins: mode === "preview" ? [first, plain, preview] : [first, plain, whole, packed, worker],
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
