import { createMemoryHistory, RouterProvider } from "@tanstack/react-router"
import { render } from "@testing-library/react"

import type { Auth } from "#/lib/auth.tsx"
import { type Answers, createMockApi, fakeAuth, withProviders } from "#/lib/test-api.tsx"
import { createAppRouter } from "#/router.tsx"

interface Options {
  /** The page the app opens at; `/` by default. */
  at?: string
  answers?: Answers
  auth?: Auth
}

/** Renders the whole app at `at`, against an api that answers from `answers`. */
export async function renderApp({ at = "/", answers = {}, auth = fakeAuth() }: Options = {}) {
  const api = createMockApi(answers)
  const router = createAppRouter(api, createMemoryHistory({ initialEntries: [at] }))

  // Runs the guards and loaders first, so the test starts on the page they lead to.
  await router.load()
  render(<RouterProvider router={router} />, { wrapper: withProviders(api, auth) })

  return router
}
