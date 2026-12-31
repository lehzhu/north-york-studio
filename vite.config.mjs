import { cpSync, existsSync, renameSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

// `vite build --mode preview` makes one self-contained page, to be looked at anywhere: only the homepage, with the bar for
// switching between directions, relative paths, and the music beside it (preview-media/, which isn't in git).
const preview = {
  name: "nys-preview",
  closeBundle() {
    const out = resolve(__dirname, "dist-preview");
    if (existsSync(`${out}/home.html`)) renameSync(`${out}/home.html`, `${out}/index.html`);
    if (existsSync("preview-media")) cpSync("preview-media", out, { recursive: true });
  }
};

export default defineConfig(({ mode }) => ({
  base: mode === "preview" ? "./" : "/",
  plugins: mode === "preview" ? [preview] : [],
  build: {
    target: "es2022",
    cssTarget: ["chrome111", "safari16.4", "firefox114"],
    chunkSizeWarningLimit: 900,
    outDir: mode === "preview" ? "dist-preview" : "dist",
    rollupOptions: {
      input: mode === "preview" ? { home: resolve(__dirname, "home.html") } : {
        main: resolve(__dirname, "index.html"),
        home: resolve(__dirname, "home.html"),
        approach: resolve(__dirname, "approach.html")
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
