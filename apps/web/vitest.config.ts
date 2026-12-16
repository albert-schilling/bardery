// Separate from vite.config.ts, so test runs don't regenerate the route tree or need the React plugin.
import { defaultClientConditions } from "vite"
import { defineProject } from "vitest/config"

export default defineProject({
  // Runs the libs' source (their `@bardery/source` export), with Vite's default conditions.
  resolve: { conditions: ["@bardery/source", ...defaultClientConditions] },
  test: {
    name: "web",
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
  },
})
