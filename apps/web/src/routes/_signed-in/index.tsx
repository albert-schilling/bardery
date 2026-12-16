import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { Greeting } from "#/components/greeting/greeting.tsx"
import { ServerHealth } from "#/components/server-health/server-health.tsx"
import { SignOut } from "#/components/sign-out/sign-out.tsx"
import { useTRPC } from "#/lib/trpc.ts"

export const Route = createFileRoute("/_signed-in/")({ component: Home })

function Home() {
  const trpc = useTRPC()
  // Loaded by the signed-in guard before this page shows.
  const { data: me } = useSuspenseQuery(trpc.me.queryOptions())

  return (
    <main>
      <Greeting name="Bardery" large />
      <SignOut email={me.email} />
      <ServerHealth />
    </main>
  )
}
