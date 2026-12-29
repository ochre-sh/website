import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { documentationFiles } from "./scripts/llms.mjs";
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
      name: "ochre-documentation-files",
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const path = req.url?.split("?")[0];
          if (!path || !["/llms.txt", "/llm.txt", "/llms-full.txt"].includes(path)) return next();
          try {
            const { ALL_DOCS } = await server.ssrLoadModule("/src/docs/registry.ts");
            const { aboutMeta } = await server.ssrLoadModule("/src/pages/AboutPage.tsx");
            const files = documentationFiles(ALL_DOCS, release.version, aboutMeta.description, "https://ochrelang.org");
            res.setHeader("Content-Type", "text/plain; charset=utf-8");
            res.end(files[path.slice(1)]);
          } catch (error) {
            next(error);
          }
        });
      },
    },
    {
      name: "ochre-release-metadata",
      transformIndexHtml: (html) => html.replaceAll("__OCHRE_RELEASE_VERSION__", release.version),
    },
  ],
  build: {
    target: "esnext",
  },
}));
