import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { UnauthorizedError } from "#/lib/test-api.tsx"
import { renderApp } from "#/lib/test-app.tsx"

const health = () => ({ status: "OK", version: "x" })

describe("the signed-in guard", () => {
  it("shows its pages to a signed-in Account", async () => {
    await renderApp({ answers: { me: () => ({ id: "a1", email: "parent@example.com" }), health } })

    expect(await screen.findByRole("heading", { name: "Hello, Bardery" })).toBeInTheDocument()
  })

  it("sends someone signed out to the sign-in page, to come back after", async () => {
    const router = await renderApp({
      answers: {
        me: () => {
          throw new UnauthorizedError()
        },
      },
    })

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe("/sign-in")
    expect(router.state.location.search).toEqual({ redirect: "/" })
  })

  it("says so, and shows nothing else, when the server fails", async () => {
    await renderApp({
      answers: {
        me: () => {
          throw new Error("down")
        },
      },
    })

    expect(await screen.findByRole("alert")).toHaveTextContent("The server didn't answer.")
    expect(screen.queryByRole("heading", { name: "Hello, Bardery" })).not.toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "Sign in" })).not.toBeInTheDocument()
  })
})
