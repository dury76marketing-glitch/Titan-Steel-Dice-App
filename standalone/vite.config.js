import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// Vendor-independent static build of the same game source. No Base44 plugin or SDK.
export default defineConfig({
  root: here("."),
  base: "/",
  publicDir: here("../public"),
  plugins: [react()],
  resolve: { dedupe: ["react", "react-dom"] },
  css: { postcss: { plugins: [] } },
  server: { fs: { allow: [here("..")] } },
  build: { outDir: here("./dist"), emptyOutDir: true },
});