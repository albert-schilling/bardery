import { fireEvent, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { type Answers, fakeAuth } from "#/lib/test-api.tsx"
import { renderApp } from "#/lib/test-app.tsx"

const me = () => ({ id: "a1", email: "parent@example.com" })

function renderHome(answers: Answers, auth = fakeAuth()) {
  return renderApp({ answers: { me, ...answers }, auth })
}

describe("Home", () => {
  it("greets Bardery in a heading", async () => {
    await renderHome({ health: () => ({ status: "OK", version: "x" }) })

    expect(screen.getByRole("heading", { level: 1, name: "Hello, Bardery" })).toBeInTheDocument()
  })

  it("says who is signed in", async () => {
    await renderHome({ health: () => ({ status: "OK", version: "x" }) })

    expect(await screen.findByText("Signed in as parent@example.com")).toBeInTheDocument()
  })

  it("signs out and goes to the sign-in page", async () => {
    const signOut = vi.fn(async () => {})
    await renderHome({ health: () => ({ status: "OK", version: "x" }) }, fakeAuth({ signOut }))

    fireEvent.click(await screen.findByRole("button", { name: "Sign out" }))

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument()
    expect(signOut).toHaveBeenCalledOnce()
  })

  it("stays and says so when signing out fails", async () => {
    const signOut = async () => {
      throw new Error("Something went wrong. Try again.")
    }
    await renderHome({ health: () => ({ status: "OK", version: "x" }) }, fakeAuth({ signOut }))

    fireEvent.click(await screen.findByRole("button", { name: "Sign out" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong. Try again.")
    expect(screen.queryByRole("heading", { name: "Sign in" })).not.toBeInTheDocument()
  })

  it("shows the server's health answer", async () => {
    await renderHome({ health: () => ({ status: "OK", version: "abc123" }) })

    expect(await screen.findByText("Server is OK, version abc123")).toBeInTheDocument()
  })

  it("says so when the server doesn't answer", async () => {
    await renderHome({
      health: () => {
        throw new Error("down")
      },
    })

    expect(await screen.findByText("The server didn't answer.")).toHaveAttribute("role", "status")
  })
})
