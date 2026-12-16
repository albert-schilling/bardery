# Web

## Rules

- Vite with TanStack Router ([ADR 0006](../adr/0006-tanstack-router-for-the-web-app.md)).
- The web app calls the backend only by relative URLs (`/api/...`). Vite's dev proxy and the production web server forward them, so no build holds a backend address and no CORS setup is needed ([ADR 0007](../adr/0007-same-origin-api-calls-from-the-web-app.md)).
- Component tests run in Vitest Browser Mode (Chromium through Playwright) with `vitest-browser-react`. Assert with `expect.element`, which retries until the page matches ([ADR 0008](../adr/0008-vitest-browser-mode-for-web-component-tests.md)).
- MSW answers network calls in tests. Each feature exports its default handlers, and a test overrides one with `worker.use(...)`.
- Playwright for end-to-end tests, in their own project `apps/<app>-e2e` with `implicitDependencies` on the app and its backend, so `nx affected` runs them when either changes.
- End-to-end tests run against the whole Docker Compose stack, as users get it. Playwright's `webServer` runs `docker compose up --build`, waits until the backend answers through the web server, and stops it with SIGTERM. Locally, it reuses a running stack.
- A deployed build never falls back to a local address. Local defaults go in `.env.development`, not `.env`, which Vite also loads for production builds. A build that lacks a required value fails, or shows an error state, instead of calling localhost.

## Findings

- Vite's `resolve.conditions` replaces Vite's own `defaultClientConditions`. When you add a custom condition, list the defaults too.
- TanStack Router rewrites `routeTree.gen.ts` in its own style on every route change, so the format check fails. Add it to the formatter's ignore list.
- `msw init` writes `mockServiceWorker.js` into a public folder, which Vite copies into every build. Put it in `test-public/` and set `publicDir: mode === "test" ? "test-public" : "public"`, so production builds don't ship it.
- Headless Firefox gets no WebGL2 on CI runners without a GPU. Run WebGL tests in Firefox locally only.
