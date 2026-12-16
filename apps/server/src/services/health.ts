import type { Health } from "@bardery/schemas";

import type { HealthRepository } from "#/repositories/health.ts";

export interface HealthService {
  check(): Promise<Health>;
}

export function createHealthService(deps: {
  repository: HealthRepository;
  version: string;
}): HealthService {
  return {
    async check() {
      const reachable = await deps.repository.isDatabaseReachable();
      return { status: "OK", version: deps.version, database: reachable ? "UP" : "DOWN" };
    },
  };
}
