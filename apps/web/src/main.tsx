import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { AuthProvider, createAuth } from "#/lib/auth.tsx"
import { createApiClient, TRPCProvider } from "#/lib/trpc.ts"
import { createAppRouter } from "#/router.tsx"

import "#/styles/global.scss"

const queryClient = new QueryClient()
const apiClient = createApiClient()
const router = createAppRouter({ apiClient, queryClient })

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={apiClient} queryClient={queryClient}>
        <AuthProvider auth={createAuth()}>
          <RouterProvider router={router} />
        </AuthProvider>
      </TRPCProvider>
    </QueryClientProvider>
  </StrictMode>,
)
