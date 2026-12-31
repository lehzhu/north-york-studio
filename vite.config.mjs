import { cpSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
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
    const rider = readFileSync(`${out}/skate/rider.glb`); // not every host will serve a .glb, and every host serves .json
    writeFileSync(`${out}/skate/rider.json`, JSON.stringify({ size: rider.length, glb: rider.toString("base64") }));
    rmSync(`${out}/skate/rider.glb`);
  }
};

export default defineConfig(({ mode }) => ({
  base: mode === "preview" ? "./" : "/",
  plugins: mode === "preview" ? [plain, preview] : [plain, worker],
  build: {
    target: "es2022",
    cssTarget: ["chrome111", "safari16.4", "firefox114"],
    chunkSizeWarningLimit: 900,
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
