# Data model

The tables in [`apps/server/src/db/schema.ts`](../apps/server/src/db/schema.ts). Postgres is the only stateful backend ([ADR 0002](adr/0002-postgres-is-the-only-stateful-backend.md)). Application tables arrive with the features that need them.

```mermaid
erDiagram
    user ||--o{ session : "signs in with"
    user ||--o{ account : "has"

    user {
        text id PK
        text name
        text email UK
        boolean email_verified
        text image
        timestamptz created_at
        timestamptz updated_at
    }
    session {
        text id PK
        text token UK
        text user_id FK
        timestamptz expires_at
        text ip_address
        text user_agent
        timestamptz created_at
        timestamptz updated_at
    }
    account {
        text id PK
        text account_id
        text provider_id
        text user_id FK
        text access_token
        text refresh_token
        text id_token
        timestamptz access_token_expires_at
        timestamptz refresh_token_expires_at
        text scope
        text password
        timestamptz created_at
        timestamptz updated_at
    }
    verification {
        text id PK
        text identifier
        text value
        timestamptz expires_at
        timestamptz created_at
        timestamptz updated_at
    }
    rate_limit {
        text id PK
        text key UK
        integer count
        bigint last_request
    }
    sign_in_code_requests {
        text email PK
        timestamptz window_started_at
        integer count
    }
```

## Better Auth's tables

Better Auth owns `user`, `session`, `account`, `verification` and `rate_limit`. It names them, makes their IDs and writes their rows; the schema only mirrors what it expects. Apart from Better Auth, only the repositories touch them.

| Table          | What a row is                                                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`         | An Account, in Better Auth's name ([`GLOSSARY.md`](../GLOSSARY.md)).                                                                                        |
| `session`      | A signed-in session. Its token is in the session cookie. Deleted with its `user`.                                                                           |
| `account`      | A sign-in method of a `user`, not an Account. Email codes need no row, but Better Auth expects the table. Deleted with its `user`.                          |
| `verification` | A sign-in code, hashed, with its expiry and failed attempts. `identifier` names the email it was sent to.                                                   |
| `rate_limit`   | Requests per IP address and path, so every replica of the api counts together. `last_request` is in milliseconds since the epoch, as Better Auth writes it. |

## Bardery's tables

| Table                   | What a row is                                                                                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sign_in_code_requests` | The sign-in codes requested for one email address in the current hour. Better Auth counts per IP address only, so this stops many addresses sending codes to one email. |
