import { describe, expect, it } from "vitest";

import { createHealthService } from "~/services/health";

describe("the health service", () => {
  it.each([
    [true, "UP"],
    [false, "DOWN"],
  ])("with the database reachable %s, reports it %s", async (reachable, database) => {
    const service = createHealthService({
      repository: { isDatabaseReachable: async () => reachable },
      version: "abc123",
    });

    expect(await service.check()).toEqual({ status: "OK", version: "abc123", database });
  });
});
