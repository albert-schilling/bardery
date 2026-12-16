import { createFileRoute, redirect } from "@tanstack/react-router"
import { TRPCClientError } from "@trpc/client"

/** Shows its pages to a signed-in Account only, and sends anyone else to the sign-in page. */
export const Route = createFileRoute("/_signed-in")({
  beforeLoad: async ({ context: { queryClient, trpc }, location }) => {
    try {
      // Someone signed out gets the same answer on every try, so there's nothing to retry.
      // A cached answer is enough: signing in and out clears the cache.
      await queryClient.query({
        ...trpc.me.queryOptions(undefined, { retry: false }),
        staleTime: "static",
      })
    } catch (error) {
      if (error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED") {
        // Back to this page after signing in. Home is where signing in goes anyway, so it isn't named.
        const back = location.href === "/" ? {} : { redirect: location.href }
        throw redirect({ to: "/sign-in", search: back, replace: true })
      }
      throw error
    }
  },
  errorComponent: ServerDown,
})

function ServerDown() {
  return <p role="alert">The server didn't answer. Reload the page to try again.</p>
}
