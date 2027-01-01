import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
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

// What the homepage looks like before any of it has loaded goes into the HTML itself: site/site.css, and its little pictures. So does a list
// of what each of the two versions is made of, by the names the build gave them, so they can all be sent for at once (see home.html)
const first = {
  name: "nys-first",
  transformIndexHtml: { order: "pre", handler(html, { filename }) { return filename.endsWith("home.html") ? html.replace("/* site/site.css */", () => readFileSync(resolve(import.meta.dirname, "site/site.css"), "utf8").replaceAll("url(first/", "url(./site/first/")) : html; } }
};
const files = {
  name: "nys-files",
  transformIndexHtml: { order: "post", handler(html, { filename, bundle }) {
    if (!bundle || !filename.endsWith("home.html")) return html;
    const all = Object.values(bundle), chunk = (id) => all.find((c) => c.type === "chunk" && c.facadeModuleId?.endsWith(id)), needs = (c, seen = new Set()) => { if (!seen.has(c)) { seen.add(c); for (const i of c.imports) needs(bundle[i], seen); } return seen; };
    const asset = (name) => { const a = all.find((q) => q.type === "asset" && q.originalFileNames?.some((n) => n.endsWith(name))); if (!a) throw new Error(`nothing in the build came from ${name}`); return [`/${a.fileName}`, name.endsWith(".bin") ? "fetch" : "image"]; }, here = needs(chunk("site/main.js") ?? chunk("home.html"));
    const list = (chunks) => { const out = [], css = new Set(); for (const c of chunks) if (!here.has(c)) { out.push([`/${c.fileName}`, "script"]); for (const f of c.viteMetadata.importedCss) css.add(f); } return [...[...css].map((f) => [`/${f}`, "style"]), ...out]; };
    const made = Object.fromEntries(["blue-hour", "fisheye"].map((look) => { const page = needs(chunk(`versions/${look}/index.js`)), street = [...needs(chunk("site/engine/index.js")), ...needs(chunk(`versions/${look}/world.js`))].filter((c, i, l) => !page.has(c) && l.indexOf(c) === i), ground = look === "fisheye";
      return [look, { page: list(page), street: list(street), phone: [asset("him-phone.bin"), ...(ground ? [asset("concrete-phone.avif")] : []), [...asset("trees-phone.webp"), "leaves"]], large: [asset("him.bin"), ...(ground ? [asset("concrete.avif")] : []), [...asset("trees.webp"), "leaves"]] }]; }));
    return html.replace("{}/* what the build called them */", JSON.stringify(made));
  } }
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

export default defineConfig(({ mode }) => ({
  base: mode === "preview" ? "./" : "/",
  plugins: mode === "preview" ? [first, plain, preview] : [first, plain, files, worker],
  build: {
    target: "es2022",
    cssTarget: ["chrome111", "safari16.4", "firefox114"],
    chunkSizeWarningLimit: 900,
    modulePreload: { polyfill: false },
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
