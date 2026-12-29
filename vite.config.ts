import { defineConfig } from "vite";

export default defineConfig({
  root: "app",
  base: "./",
  publicDir: "public",
  build: {
    outDir: "../app-dist",
    emptyOutDir: true,
    assetsDir: "assets",
  },
  server: {
    port: 4173,
  },
  preview: {
    port: 4173,
  },
});
