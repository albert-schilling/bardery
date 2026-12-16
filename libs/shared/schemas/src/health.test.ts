import { describe, expect, it } from "vitest";

import { healthSchema } from "./health.ts";

describe("healthSchema", () => {
  it("accepts an OK status with a version and the database's state", () => {
    for (const database of ["UP", "DOWN"]) {
      const health = { status: "OK", version: "abc123", database };
      expect(healthSchema.parse(health)).toEqual(health);
    }
  });

  it("rejects another status, an empty version and an unknown database state", () => {
    const health = { status: "OK", version: "abc123", database: "UP" };
    expect(healthSchema.safeParse({ ...health, status: "DOWN" }).success).toBe(false);
    expect(healthSchema.safeParse({ ...health, version: "" }).success).toBe(false);
    expect(healthSchema.safeParse({ ...health, database: "slow" }).success).toBe(false);
  });
});
