// Separate from vite.config.ts because the React Router plugin doesn't run under Vitest.
import { defaultClientConditions } from "vite";
import { defineProject } from "vitest/config";

export default defineProject({
  // Runs the libs' source (their `@bardery/source` export), with Vite's default conditions.
  resolve: { conditions: ["@bardery/source", ...defaultClientConditions] },
  test: {
    name: "web",
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
  },
});
