import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createTRPCClient, httpLink, routerType } from "@trpc/client"
import type { ReactNode } from "react"

import type { AppRouter } from "@bardery/server/router"

import { type Auth, AuthProvider } from "./auth.tsx"
import { TRPCProvider } from "./trpc.ts"

/** An Auth whose calls all succeed; a test replaces the ones it checks. */
export function fakeAuth(overrides: Partial<Auth> = {}): Auth {
  return {
    sendCode: async () => {},
    signIn: async () => {},
    signOut: async () => {},
    ...overrides,
  }
}

/** Answers by procedure name, such as `{ me: () => account }`. */
export type Answers = Record<string, () => unknown>

/**
 * A tRPC client whose procedures answer from `answers`, and a query client that doesn't retry. An
 * answer that throws `UnauthorizedError` fails as for an anonymous call.
 */
export function createMockApi(answers: Answers) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  // A real client over a fake network: every call answers from `answers` as the server would.
  const apiClient = createTRPCClient({
    router: routerType<AppRouter>(),
    links: [
      httpLink({
        url: "http://api.test/trpc",
        fetch: async (input) => {
          const path = new URL(input instanceof Request ? input.url : input).pathname.replace(
            "/trpc/",
            "",
          )
          const answer = answers[path]
          // A procedure the test didn't provide is a mistake in the test, not a server error.
          if (answer === undefined) {
            return Response.json({ error: `no answer for "${path}"` }, { status: 404 })
          }
          try {
            return Response.json({ result: { data: await answer() } })
          } catch (error) {
            if (error instanceof UnauthorizedError) {
              return Response.json(
                {
                  error: { message: "UNAUTHORIZED", code: -32001, data: { code: "UNAUTHORIZED" } },
                },
                { status: 401 },
              )
            }
            return Response.json(
              { error: { message: "failed", code: -32603, data: {} } },
              { status: 500 },
            )
          }
        },
      }),
    ],
  })

  return { apiClient, queryClient }
}

/** Wraps a component in the query, tRPC and auth providers, with the clients of `api`. */
export function withProviders(
  { apiClient, queryClient }: ReturnType<typeof createMockApi>,
  auth: Auth = fakeAuth(),
) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <TRPCProvider trpcClient={apiClient} queryClient={queryClient}>
          <AuthProvider auth={auth}>{children}</AuthProvider>
        </TRPCProvider>
      </QueryClientProvider>
    )
  }
}

/** Wraps a component in the providers, with an api that answers from `answers`. */
export function withMockApi(answers: Answers, auth: Auth = fakeAuth()) {
  return withProviders(createMockApi(answers), auth)
}

/** Thrown by an answer to make the procedure fail as it does for an anonymous call. */
export class UnauthorizedError extends Error {}
