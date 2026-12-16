import { health } from "./health.ts";
import { me } from "./me.ts";
import { router } from "./trpc.ts";

export const appRouter = router({ health, me });

export type AppRouter = typeof appRouter;
