# Architecture

What runs where, and how data flows between the parts. Everything runs on Azure in `swedencentral` ([ADR 0004](adr/0004-azure-for-everything.md)); [`infra/`](../infra/README.md) holds the Terraform. The diagram shows staging, the only environment so far.

```mermaid
flowchart TB
    reader([Reader's browser])
    inbox([Reader's inbox])

    subgraph github [GitHub]
        actions[GitHub Actions]
        ghcr[(GitHub Container Registry)]
    end

    subgraph azure [Azure, swedencentral]
        subgraph aca [Container Apps environment]
            web[web<br/>nginx serving apps/web]
            api[api<br/>apps/server]
            migrations[migrations job<br/>apps/server]
        end
        postgres[(Postgres<br/>Flexible Server)]
        keyvault[Key Vault]
        acs[Communication Services<br/>Email]
        logs[Log Analytics]
        dns[DNS zone bardery.app]
    end

    reader -- "HTML, JS, CSS" --> web
    reader -- "tRPC and auth over HTTPS,<br/>session cookie" --> api
    api -- "SQL, Entra ID token" --> postgres
    api -- "sign-in codes" --> acs
    acs -- "email" --> inbox
    keyvault -. "secrets" .-> api
    migrations -- "schema changes" --> postgres
    aca -. "logs" .-> logs
    acs -. "logs" .-> logs
    actions -- "images" --> ghcr
    ghcr -- "images" --> aca
    actions -- "Terraform, deploys,<br/>runs migrations" --> azure
    dns -. "staging.bardery.app,<br/>api.staging.bardery.app" .-> aca
```

## Parts

| Part                               | What it is                                                                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `web`                              | [`apps/web`](../apps/web): a React single-page app on TanStack Router, built to static files and served by nginx at `staging.bardery.app`.                                                        |
| `api`                              | [`apps/server`](../apps/server): Express with tRPC ([ADR 0003](adr/0003-trpc-instead-of-rest.md)) and Better Auth, at `api.staging.bardery.app`. Layers in [`.oxlintrc.json`](../.oxlintrc.json). |
| `migrations` job                   | The api's image running `migrate.mjs`, started by CI before each deploy.                                                                                                                          |
| Postgres                           | The only stateful backend ([ADR 0002](adr/0002-postgres-is-the-only-stateful-backend.md)). Tables in [`data-model.md`](data-model.md).                                                            |
| Key Vault                          | The api's secrets, set by hand. The api reads them with its managed identity.                                                                                                                     |
| Communication Services Email       | Sends the sign-in codes. Locally, Mailpit catches them instead (`docker-compose.yml`).                                                                                                            |
| Log Analytics                      | Logs of the Container Apps and of email delivery.                                                                                                                                                 |
| DNS zone `bardery.app`             | Managed in `infra/envs/shared`, with the records for both apps.                                                                                                                                   |
| GitHub Actions, Container Registry | CI builds both images, pushes them to GHCR, applies Terraform and deploys ([`deploy.yml`](../.github/workflows/deploy.yml), called by `ci.yml`).                                                  |

## Data flows

- The browser loads the web app from `web`, then calls `api` directly, across origins, with the session cookie.
- Signing in: the browser asks `api` for a code, `api` stores its hash in Postgres and emails the code through Communication Services, and the reader types it from their inbox into the browser.
- `api` connects to Postgres with an Entra ID token of its managed identity, not a password.
- `api` reads its secrets from Key Vault through Container Apps' Key Vault references.
- On a merge to `main`, CI pushes images to GHCR, applies `infra/envs/staging`, runs the `migrations` job and updates both apps to the new images.
- Container Apps and Communication Services send their logs to Log Analytics.
