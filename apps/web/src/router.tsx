import type { QueryClient } from "@tanstack/react-query"
import { createRouter, type RouterHistory } from "@tanstack/react-router"
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query"

import type { ApiClient } from "#/lib/trpc.ts"
import { routeTree } from "#/routeTree.gen.ts"

/** The router of the web app, given the clients its routes load data with. */
export function createAppRouter(
  { apiClient, queryClient }: { apiClient: ApiClient; queryClient: QueryClient },
  history?: RouterHistory,
) {
  return createRouter({
    routeTree,
    context: {
      queryClient,
      trpc: createTRPCOptionsProxy({ client: apiClient, queryClient }),
    },
    // Scrolls to the top on a new page, and back to where the reader was on going back.
    scrollRestoration: true,
    // Tests start at a page of their choice; the app uses the browser's history.
    ...(history === undefined ? {} : { history }),
  })
}

// Types `Link`, `useNavigate` and `redirect` with the app's own routes.
declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
