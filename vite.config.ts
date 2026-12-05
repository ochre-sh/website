import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import release from "./src/docs/release.json";

export default defineConfig({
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
});
