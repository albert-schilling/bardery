import { healthSchema } from "@bardery/schemas";

import { publicProcedure } from "./trpc.ts";

export const health = publicProcedure
  .output(healthSchema)
  .query(({ ctx }) => ctx.services.health.check());
