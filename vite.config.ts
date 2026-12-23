import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import release from "./src/docs/release.json";

export default defineConfig(({ mode, command }) => ({
  resolve: {
    alias: mode === "alpha8" && command === "serve" ? [{
      find: /^\.\.?\/wasm\/ochre_wasm$/,
      replacement: fileURLToPath(new URL("./.alpha8/wasm/ochre_wasm.js", import.meta.url)),
    }] : [],
  },
  plugins: [
    react(),
    {
      name: "ochre-release-metadata",
      transformIndexHtml: (html) => html.replaceAll("__OCHRE_RELEASE_VERSION__", release.version),
    },
  ],
  build: {
    target: "esnext",
  },
}));
