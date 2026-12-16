import { tanstackRouter } from "@tanstack/router-plugin/vite"
import react from "@vitejs/plugin-react"
import { defaultClientConditions, defineConfig } from "vite"

export default defineConfig({
  plugins: [
    // Generates src/routeTree.gen.ts from src/routes/, with the options in tsr.config.json, which the
    // `tsr` CLI reads too. It must come before the React plugin.
    tanstackRouter(),
    react(),
  ],
  // Runs the libs' source (their `@bardery/source` export). Setting conditions replaces Vite's
  // defaults, so they are listed too.
  resolve: { conditions: ["@bardery/source", ...defaultClientConditions] },
  css: {
    preprocessorOptions: {
      // Lets components write `@use "styles"` instead of a relative path.
      scss: { loadPaths: [decodeURIComponent(new URL("src", import.meta.url).pathname)] },
    },
  },
})
