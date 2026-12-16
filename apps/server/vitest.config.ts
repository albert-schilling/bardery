import { defaultServerConditions } from "vite";
import { defineProject } from "vitest/config";

export default defineProject({
  // Runs the libs' source (their `@bardery/source` export), with Vite's default conditions. Tests in
  // Node resolve as Vite's SSR does.
  ssr: { resolve: { conditions: ["@bardery/source", ...defaultServerConditions] } },
  test: {
    name: "server",
    environment: "node",
    // Starts one Postgres for the whole run, which the integration tests share.
    globalSetup: ["src/db/test-database.global.ts"],
  },
});
