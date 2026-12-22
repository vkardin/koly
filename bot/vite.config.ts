import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  // Published next to the site: the schedules and the map's own files are on the same address.
  base: "/koly/tg/",
  clearScreen: false,
  resolve: { alias: { "@web": resolve(__dirname, "../web") } },
  esbuild: { jsx: "automatic", jsxImportSource: "preact" },
  server: { fs: { allow: [".", "../web", "../desktop"] } },
  build: { target: "es2021", assetsInlineLimit: 0, outDir: "dist", emptyOutDir: true },
});
