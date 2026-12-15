import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      "apps/*/vitest.config.ts",
      "libs/shared/*/vitest.config.ts",
      "tools/*/vitest.config.ts",
    ],
  },
});
