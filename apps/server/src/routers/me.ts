import { accountSchema } from "@bardery/schemas";

import { protectedProcedure } from "./trpc.ts";

export const me = protectedProcedure
  .output(accountSchema)
  .query(({ ctx }) => ctx.services.accounts.get(ctx.session.accountId));
