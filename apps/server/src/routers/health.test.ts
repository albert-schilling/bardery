import { describe, expect, it } from "vitest";

import { appRouter } from "./index.ts";
import { createHealthService } from "#/services/health.ts";

describe("health", () => {
  it("answers with its status, the running version and the database's state", async () => {
    const health = createHealthService({
      repository: { isDatabaseReachable: async () => true },
      version: "abc123",
    });
    const accounts = { get: () => Promise.reject(new Error("not called")) };
    const caller = appRouter.createCaller({ services: { accounts, health }, session: null });

    expect(await caller.health()).toEqual({ status: "OK", version: "abc123", database: "UP" });
  });
});
