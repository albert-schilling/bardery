# Same-origin API calls from the web app

The web app calls the api only by relative URLs (`/api/...`). In development Vite's proxy forwards them to the server, in production the web app's nginx does. This replaces the absolute `VITE_API_URL` the build compiles in today and the per-environment CORS setup decided in the technical grilling session (CORS). No build then holds a backend address, the same image runs in every environment, and the browser never makes a cross-origin call, so there is nothing to allow. It is also the web rule of the shared conventions across our repos. We give up serving the web app from a static host without a proxy, and the api subdomain stops being the web app's entry point.

## Consequences

- nginx forwards `/api/` to the api app; the Vite dev server proxies the same path to the local server.
- `VITE_API_URL`, the `API_URL` environment variable and the server's `CORS_ORIGINS` go away.
- Until the migration lands, the web app still calls the api by its absolute URL.
