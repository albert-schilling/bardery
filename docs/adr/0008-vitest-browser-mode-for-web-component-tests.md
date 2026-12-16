# Vitest Browser Mode for web component tests

Web component tests run in Vitest Browser Mode, in Chromium through Playwright, with `vitest-browser-react`. This replaces Testing Library in jsdom from Q70; the rest of Q70 stands. A real browser runs real layout, events and Web APIs, where jsdom only imitates them, and `expect.element` retries until the page matches, so tests need no manual waiting. It is also the web rule of the shared conventions across our repos. We give up some speed and need a Chromium install wherever web tests run.

## Consequences

- The web app's Vitest config uses the browser provider; `jsdom` and Testing Library leave the web app.
- CI installs Chromium for the web tests.
- Until the migration lands, web component tests still run in jsdom.
