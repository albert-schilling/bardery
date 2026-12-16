import { fireEvent, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { type Answers, fakeAuth, UnauthorizedError } from "#/lib/test-api.tsx"
import { renderApp } from "#/lib/test-app.tsx"

/** An api where `me` fails until `signIn` is called, as the real one does once the cookie is set. */
function signInLater() {
  let signedIn = false

  const answers: Answers = {
    me: () => {
      if (!signedIn) throw new UnauthorizedError()
      return { id: "a1", email: "parent@example.com" }
    },
    health: () => ({ status: "OK", version: "x" }),
  }
  const signIn = async () => {
    signedIn = true
  }

  return { answers, signIn }
}

async function signIn() {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "parent@example.com" } })
  fireEvent.click(screen.getByRole("button", { name: "Send code" }))
  fireEvent.change(await screen.findByLabelText("Code"), { target: { value: "123456" } })
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }))
}

describe("the sign-in page", () => {
  it("goes back to the page that sent someone here, once signed in", async () => {
    const api = signInLater()
    const router = await renderApp({
      at: "/sign-in?redirect=%2F%3Ffrom%3Dlink",
      answers: api.answers,
      auth: fakeAuth({ signIn: api.signIn }),
    })

    await signIn()

    expect(await screen.findByRole("heading", { name: "Hello, Bardery" })).toBeInTheDocument()
    expect(router.state.location.href).toBe("/?from=link")
  })

  it("goes home when a link names a page on another site", async () => {
    const api = signInLater()
    const router = await renderApp({
      at: "/sign-in?redirect=//evil.example",
      answers: api.answers,
      auth: fakeAuth({ signIn: api.signIn }),
    })

    await signIn()

    expect(await screen.findByRole("heading", { name: "Hello, Bardery" })).toBeInTheDocument()
    expect(router.state.location.href).toBe("/")
  })
})
