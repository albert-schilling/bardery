import type { AccountService } from "./accounts.ts";
import type { HealthService } from "./health.ts";

/** Everything the routers can call, handed to them in the tRPC context. */
export interface Services {
  accounts: AccountService;
  health: HealthService;
}
