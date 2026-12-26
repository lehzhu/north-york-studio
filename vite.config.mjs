import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        home: resolve(__dirname, "home.html"),
        approach: resolve(__dirname, "approach.html")
      }
    }
  },
  publicDir: "public",
  server: {
    // The Worker serves the video from R2, so borrow the live copy in local dev.
    proxy: {
      "/media": { target: "https://northyorkstudio.com", changeOrigin: true }
    }
  }
});
