import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useRouter } from "@tanstack/react-router"

import { SignInForm } from "#/components/sign-in-form/sign-in-form.tsx"

export const Route = createFileRoute("/sign-in")({
  validateSearch: (search): { redirect?: string | undefined } => {
    const { redirect } = search
    // Only a path within the web app, so a link can't send someone elsewhere once signed in.
    // A leading `//` or `/\` would name another host. The router keeps keys left out, so an unsafe
    // value is replaced, not dropped.
    const safe = typeof redirect === "string" && /^\/(?![/\\])/.test(redirect)
    return { redirect: safe ? redirect : undefined }
  },
  head: () => ({ meta: [{ title: "Sign in · Bardery" }] }),
  component: SignIn,
})

function SignIn() {
  const { redirect = "/" } = Route.useSearch()
  const queryClient = useQueryClient()
  const router = useRouter()

  function goBack() {
    // Answers cached while signed out, such as `me` failing, would hold the new Account back.
    queryClient.clear()
    router.history.replace(redirect)
  }

  return (
    <main>
      <SignInForm onSignedIn={goBack} />
    </main>
  )
}
