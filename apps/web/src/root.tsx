import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";

import { AuthProvider, createAuth } from "#/lib/auth.tsx";
import { createApiClient, TRPCProvider } from "#/lib/trpc.ts";

import "#/styles/global.scss";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        {/* No maximum-scale or user-scalable, so readers can always zoom (Q43). */}
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const [queryClient] = useState(() => new QueryClient());
  const [apiClient] = useState(() => createApiClient());
  const [auth] = useState(() => createAuth());

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={apiClient} queryClient={queryClient}>
        <AuthProvider auth={auth}>
          <Outlet />
        </AuthProvider>
      </TRPCProvider>
    </QueryClientProvider>
  );
}
