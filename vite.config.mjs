import { cpSync, existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import { GAMES, ME, PROJECTS } from "./site/content.js";

// The homepage is built by script. Without it (a search engine, a link preview, a blocked bundle) you still get the whole list:
// it's written into the HTML here, from the same content.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const group = (title, list) => `<h2>${title}</h2>
        <ul>${list.map((q) => `
          <li><a href="${esc(q.go[1])}">${esc(q.name)}</a>: ${esc(q.say)}${(q.more ?? []).map(([text, href]) => ` <a href="${esc(href)}">${esc(text)}</a>`).join("")}</li>`).join("")}
        </ul>`;
const plain = {
  name: "nys-plain",
  transformIndexHtml(html, { filename }) {
    if (!filename.endsWith("home.html")) return html;
    return html.replace("</main>", `</main>
    <noscript>
      <style>html, body { height: auto; overflow: auto; } #site { display: none; } .plain { max-width: 42rem; margin: 0 auto; padding: 2rem 1.25rem; color: #dfe8fb; font: 1.0625rem/1.55 system-ui, sans-serif; } .plain li { margin: .5rem 0; } .plain a { color: #ffb367; }</style>
      <div class="plain">
        <h1>North York Studio</h1>
        ${group("Games", GAMES)}
        ${group("Projects", PROJECTS)}
        ${group("Leon Zhu", ME)}
      </div>
    </noscript>`);
  }
};

// `vite build --mode preview` makes one self-contained page, to be looked at anywhere: only the homepage, with the bar for
// switching between directions, relative paths, and the music beside it (preview-media/, which isn't in git).
const preview = {
  name: "nys-preview",
  transformIndexHtml(html) {
    return html
      .replace("<title>North York Studio</title>", `<title>North York Studio directions</title>
    <meta name="claude:search" content="Four working versions of a studio homepage to compare: a skateboarder rides through an endless city while you pick projects from a list, and each pick makes him do a different trick. Blue hour is a night street with film credits, Plaza a strip mall with a pylon sign, Deck wall a skate shop in flat print colours, Fisheye a round lens on white. A bar at the top, or keys 1 to 4, switches between them.">`)
      .replace(/\n\s*<link rel="canonical"[^>]*>|\n\s*<meta property="og:[^>]*>|\n\s*<meta name="twitter:[^>]*>/g, "");
  },
  closeBundle() {
    const out = resolve(import.meta.dirname, "dist-preview");
    if (existsSync(`${out}/home.html`)) renameSync(`${out}/home.html`, `${out}/index.html`);
    for (const other of ["downloads", "install.sh", "poster.jpg"]) rmSync(`${out}/${other}`, { recursive: true, force: true }); // Terry's, and the archived page's
    if (existsSync("preview-media")) cpSync("preview-media", out, { recursive: true });
    const rider = readFileSync(`${out}/skate/rider.glb`); // not every host will serve a .glb, and every host serves .json
    writeFileSync(`${out}/skate/rider.json`, JSON.stringify({ size: rider.length, glb: rider.toString("base64") }));
    rmSync(`${out}/skate/rider.glb`);
  }
};

export default defineConfig(({ mode }) => ({
  base: mode === "preview" ? "./" : "/",
  plugins: mode === "preview" ? [plain, preview] : [plain],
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
