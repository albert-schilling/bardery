# Web

## Rules

- Vite with TanStack Router ([ADR 0006](../adr/0006-tanstack-router-for-the-web-app.md)).
- Playwright for end-to-end tests, in the app's `e2e/` folder. `nx e2e` starts the dev server first and waits until Vite reports it ready.
- A deployed build never falls back to a local address. Local defaults go in `.env.development`, not `.env`, which Vite also loads for production builds. A build that lacks a required value fails, or shows an error state, instead of calling localhost.

## Findings

- Vite's `resolve.conditions` replaces Vite's own `defaultClientConditions`. When you add a custom condition, list the defaults too.
- Headless Firefox gets no WebGL2 on CI runners without a GPU. Run WebGL tests in Firefox locally only.
