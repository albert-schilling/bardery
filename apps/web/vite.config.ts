import { reactRouter } from "@react-router/dev/vite";
import { defaultClientConditions, defaultServerConditions, defineConfig } from "vite";

export default defineConfig({
  plugins: [reactRouter()],
  // Runs the libs' source (their `@bardery/source` export). Setting conditions replaces Vite's
  // defaults, so they are listed too. The SSR build renders the SPA's fallback page.
  resolve: { conditions: ["@bardery/source", ...defaultClientConditions] },
  ssr: { resolve: { conditions: ["@bardery/source", ...defaultServerConditions] } },
  css: {
    preprocessorOptions: {
      // Lets components write `@use "styles"` instead of a relative path.
      scss: { loadPaths: [decodeURIComponent(new URL("src", import.meta.url).pathname)] },
    },
  },
});
