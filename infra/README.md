# Infrastructure

Terraform (`azurerm`) for everything on Azure, in `swedencentral` (ADR 0004).

| Folder          | What it manages                                                                                                                                                                                                                                                                                                                                                                  | State file        |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `bootstrap/`    | A script, not Terraform: resource group `bardery-tfstate` with the storage account that holds all Terraform state                                                                                                                                                                                                                                                                | —                 |
| `envs/shared/`  | Resource group `bardery-shared`: the `bardery.app` DNS zone and its records                                                                                                                                                                                                                                                                                                      | `shared.tfstate`  |
| `envs/staging/` | Resource group `bardery-staging`: the Container Apps environment, the Log Analytics workspace, the `web` app serving `apps/web` at `staging.bardery.app`, the `api` app serving `apps/server` at `api.staging.bardery.app`, their DNS records in the shared zone, the database with its `migrations` job (`database.tf`), and the Key Vault for the api's secrets (`sign-in.tf`) | `staging.tfstate` |
| `envs/prod/`    | Prod (not yet written)                                                                                                                                                                                                                                                                                                                                                           | `prod.tfstate`    |
| `scripts/`      | Scripts CI runs against Azure: `run-migrations.sh` starts the staging migrations job and waits for it                                                                                                                                                                                                                                                                            | —                 |

The state storage lives in its own resource group, outside Terraform, so no Terraform root can delete the state it runs on. It allows Entra ID access only (no account keys), keeps blob versions and soft-deleted blobs for 30 days, and has a delete lock.

## Prerequisites

- [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli-linux): `curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash`
- [Terraform](https://developer.hashicorp.com/terraform/install) 1.16 (CI pins the same minor)
- An Owner role on the subscription.

## One-time setup

1. Sign in and pick the subscription:

   ```sh
   az login
   export ARM_SUBSCRIPTION_ID=$(az account show --query id -o tsv)
   ```

2. Create the state storage:

   ```sh
   infra/bootstrap/bootstrap.sh
   ```

   If the name `barderytfstate` is taken, pass another name as the first argument and change `storage_account_name` in every `versions.tf`.

3. Create the DNS zone:

   ```sh
   cd infra/envs/shared
   terraform init
   terraform apply -var staging_exists=false
   terraform output name_servers
   ```

   `staging_exists=false` skips the roles on the `bardery-staging` resource group, because `envs/staging` creates that group and needs this zone first, so it doesn't exist yet. Without it the apply fails on those roles. You apply `envs/shared` again, without the flag, after staging exists (_CI/CD_ below).

   If `init` fails with a 403, the role assignment from step 2 hasn't applied yet. Wait a few minutes and retry.

4. **Delegate the domain.** At united-domains, open _bardery.app → Nameserver_, choose your own nameservers, and enter the four from the output. They look like `ns1-0X.azure-dns.com.`; enter them without the trailing dot. Delegation can take up to 48 hours to spread, usually much less. Check it with:

   ```sh
   curl -s 'https://dns.google/resolve?name=bardery.app&type=NS'
   ```

   Deleting the zone would give it new nameservers and break this delegation, so the zone has `prevent_destroy`.

5. **Email forwarding** (Q93). Switching to your own nameservers deactivates united-domains' email service and locks its forwarding settings ("Bereich gesperrt"). Reactivate the email service for the domain, then create the forwardings for `hello@`, `privacy@` and `security@` and confirm each one from the email it sends to the target inbox. The MX, SPF and DMARC records united-domains asks for are already in `envs/shared/main.tf`.

## CI/CD (GitHub Actions)

`.github/workflows/ci.yml` runs the checks on pull requests and pushes to `main`. It calls `terraform-plan.yml` on pull requests, which posts the plan as a PR comment, and `deploy.yml` on merge to `main`, which applies `envs/staging` and deploys both apps. It signs in to Azure through OIDC, so no Azure secret is stored. Two Entra applications in `envs/shared` keep pull requests away from write access: `bardery-github-actions` (credentials for `main` and the `staging` GitHub environment) applies and deploys, and `bardery-github-actions-plan` (credential for pull requests, read-only roles) only plans, since a pull request can change the workflow that runs it. CI never applies `envs/shared`.

One-time setup, after the first `envs/staging` apply (the role assignment on `bardery-staging` needs that resource group to exist). A fresh install applies `envs/shared` once before staging, as in the setup above: that first apply creates the identity too, so pass `-var staging_exists=false` to it (step 3), and apply again as below once staging exists:

1. Apply the identity. Your `az login` needs permission to create Entra applications (Application Developer or higher):

   ```sh
   cd infra/envs/shared
   terraform init -upgrade   # adds the azuread provider to the lock file
   terraform apply
   terraform output github_actions
   ```

2. Add the four values as repository _variables_ (they aren't secrets): _Settings → Secrets and variables → Actions → Variables_: `AZURE_CLIENT_ID`, `AZURE_PLAN_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`.
3. Create the GitHub environment `staging`: _Settings → Environments_. The deploy job runs in it, which is the `environment:staging` federated credential's subject. Under _Deployment branches and tags_, select _Selected branches and tags_ and allow only `main`, so a pull request can't use the write identity. In the same environment, add the variable `API_URL` = `https://api.staging.bardery.app`: the deploy compiles it into the web app as `VITE_API_URL`, and fails if it is missing.
4. Turn on secret scanning with push protection: _Settings → Advanced Security → Secret protection_, enable _Secret protection_ and _Push protection_.

The write identity's roles: Contributor on `bardery-staging`, DNS Zone Contributor on the `bardery.app` zone and Storage Blob Data Contributor on the state account. The plan identity has only Reader on `bardery-shared`, `bardery-staging` and the state account, Storage Blob Data Reader on the state account, a custom role that only lists Container App secrets in `bardery-staging` (the azurerm provider needs it to refresh the app, so keep Container App secrets as Key Vault references, not values), and the Graph role; plans run with `-lock=false` because it can't write the state lock. The write identity also has these additions, read-only and only so a `shared` apply can refresh its resources: Reader on `bardery-shared` and on the state account, and the Microsoft Graph `Application.Read.All` role (applying it needs admin consent, so your account needs Privileged Role Administrator or Global Administrator).

## Review decisions (#25)

- **Apply (CI).** The deploy plans fresh, stops if the plan destroys or replaces anything, then applies that saved plan. It can't apply the plan from the pull request: that one came from the read-only identity, without the state lock, against a state that may have moved since. After a stop, read the plan and apply by hand.
- **Repeated values stay.** Backend blocks can't use variables, so the state account name stays in each `versions.tf` (a prod root copies the block and changes `key`). The repository's OIDC subject IDs and the state account ID live once each, in `locals` in `envs/shared/github.tf`.
- **`staging_exists` stays.** A root can't hold a role on a resource group another root hasn't created yet, and a data source would make every plan read it. It is a one-time switch for the first apply. Prod adds a `prod_exists` the same way.
- **Two identities stay.** The write identity trusts `main` and the `staging` environment only, the plan identity trusts `pull_request` and is read-only, because a pull request can change the workflow that runs it. Prod adds a `prod` environment credential and a Contributor role on its group to the write identity, never to the plan identity.
- **The secrets-lister role stays.** The azurerm provider lists Container App secrets on every refresh, which Reader doesn't allow. Scoped to staging, and prod needs another assignment of the same role. This is why Container App secrets are Key Vault references.
- **The Graph role stays.** `Application.Read.All` lets a `shared` plan refresh the Entra objects. CI never applies `shared`, so only the plan runs there, and the write identity has it only to match.
- **Lock files.** Each lock file should hold hashes for every platform in use. `terraform init` records only the current one, so after adding or upgrading a provider run, in each root: `terraform providers lock -platform=linux_amd64 -platform=linux_arm64 -platform=darwin_arm64 -platform=darwin_amd64 -platform=windows_amd64`. CI only needs `linux_amd64`, and Terraform accepts the registry's own checksums there, so a missing hash breaks developers, not CI.

## Staging

Q69 hosts `apps/web` on Static Web Apps, but its only EU region, `westeurope`, doesn't accept new customers. Until #22 moves it back, the `web` Container App serves it with nginx (`apps/web/Dockerfile`), from the public image `ghcr.io/albert-schilling/bardery-web` (GHCR, Q38).

1. **Push the first image**, because the Container App needs one to start. Log in to GHCR with the GitHub CLI's token, which needs the `write:packages` scope. From the repository root:

   ```sh
   gh auth refresh -s write:packages
   gh auth token | docker login ghcr.io -u albert-schilling --password-stdin
   VITE_API_URL=https://api.staging.bardery.app pnpm nx build web
   docker build --platform linux/amd64 -t ghcr.io/albert-schilling/bardery-web:latest apps/web
   docker push ghcr.io/albert-schilling/bardery-web:latest
   ```

   If the push says `denied`, the token lacks the scope (rerun the refresh) or you aren't logged in (check with `grep ghcr.io ~/.docker/config.json`). Without the GitHub CLI, use a personal access token (classic) with `write:packages` instead; GHCR rejects fine-grained tokens. From #4 on, CI pushes the image with the workflow's own `GITHUB_TOKEN` (`permissions: packages: write`), so this login is needed only for hand deploys.

   Then make the package public, so Container Apps pulls it without credentials: on GitHub, open _Packages → bardery-web → Package settings → Change visibility_. Also grant the workflow push access to the package, since CI's `GITHUB_TOKEN` can't push to a package pushed with a personal token otherwise: in the same settings, under _Manage Actions access_, add `albert-schilling/bardery` with the _Write_ role.

2. **Create the environment**, once `envs/shared` is applied and the domain is delegated:

   ```sh
   cd infra/envs/staging
   terraform init
   terraform apply
   ```

   The custom domain waits until Container Apps sees the `asuid.staging` TXT record. It only registers the hostname: until a certificate is bound, `https://staging.bardery.app` fails with a connection reset.

3. **Bind a free managed certificate**, once, after the apply. This creates the certificate and binds it to the hostname, and takes a few minutes:

   ```sh
   az containerapp hostname bind --hostname staging.bardery.app -n web -g bardery-staging \
     --environment bardery-staging --validation-method CNAME
   ```

   Azure renews the certificate on its own. Terraform ignores the binding, so `terraform plan` stays clean.

4. **Deploy by hand** (CI does it since #4). Each deploy pushes an image tagged with the commit and points the app at it:

   ```sh
   VITE_API_URL=https://api.staging.bardery.app pnpm nx build web
   TAG=ghcr.io/albert-schilling/bardery-web:$(git rev-parse --short HEAD)
   docker build --platform linux/amd64 -t "$TAG" apps/web
   docker push "$TAG"
   az containerapp update -n web -g bardery-staging --image "$TAG"
   ```

   Terraform ignores the image, so a deploy doesn't show up as drift. Since #4, CI does all of this on every merge to `main`; hand deploys are only for emergencies.

5. **Check it**: `https://staging.bardery.app` shows the page with a valid certificate, `https://staging.bardery.app/any/path` still serves it, and `terraform plan` shows no changes.

`pnpm nx test-image web` builds the image and checks that deep links serve the app and missing assets return 404. CI runs it too.

## Staging api

The `api` Container App runs `apps/server` from the public image `ghcr.io/albert-schilling/bardery-server` at `https://api.staging.bardery.app`, with one replica (see _Cold starts_) and startup, liveness and readiness probes on `/health`. Logs go to the `bardery-staging` Log Analytics workspace.

**Who owns the image tag: CI.** Terraform sets only the first image (`:latest`) and ignores later changes (`ignore_changes` on the image), like the `web` app. On every merge to `main`, CI builds the image once, tags it with the commit SHA, pushes it to GHCR, attaches build provenance, points the app at it with `az containerapp update` and then checks that `/health` reports the merged commit SHA. So a deploy never shows up in `terraform plan`, and Terraform never rolls a deploy back. CI builds and pushes the image before the apply, because the first apply creates the app, which needs an image to start; it also pushes `latest` for that.

One-time setup, after the first CI push of the image:

0. Register the Log Analytics namespace once on the subscription (CI's identity can't, as it only has Contributor on `bardery-staging`): `az provider register --namespace Microsoft.OperationalInsights --wait`. Without it the first apply fails with `MissingSubscriptionRegistration`.
1. Make the package public, so Container Apps pulls it without credentials: _Packages → bardery-server → Package settings → Change visibility_. Under _Manage Actions access_, add `albert-schilling/bardery` with the _Write_ role if the package was not created by CI. The first merge pushes the image but its apply may fail until the package is public.
2. Apply `envs/staging` (CI does it on merge). The custom domain waits for the `asuid.api.staging` TXT record.
3. Bind the managed certificate once; Azure renews it afterwards:

   ```sh
   az containerapp hostname bind --hostname api.staging.bardery.app -n api -g bardery-staging \
     --environment bardery-staging --validation-method CNAME
   ```

4. Check it: `curl https://api.staging.bardery.app/health` returns the deployed commit SHA as `version`, and `terraform plan` shows no changes.

## Cold starts

`web` and `api` each keep one replica running (`min_replicas = 1`). With zero, a visit after about five quiet minutes waited for two cold starts in a row: Azure pulled and started `web` to serve the page, then the page's first request did the same for `api`, which also opened its first database connection.

**Cost.** Container Apps bills a replica at the minimum count at a reduced _idle_ rate while it serves no requests, uses less than 0.01 vCPU and receives less than 1,000 bytes/s ([billing](https://learn.microsoft.com/en-us/azure/container-apps/billing)). At the Sweden Central rates in the [Azure research](../docs/research/2026-09-24-azure-all-in.md) ($0.000003 per vCPU-second idle, $0.000024 active, $0.000003 per GiB-second), the two replicas (0.25 vCPU and 0.5 GiB each) cost:

| 30 days, both apps | vCPU-seconds | GiB-seconds |
| ------------------ | ------------ | ----------- |
| Allocated          | 1,296,000    | 2,592,000   |
| Monthly free grant | −180,000     | −360,000    |
| Billable           | 1,116,000    | 2,232,000   |

- **Idle**, staging's usual state: 1,116,000 × $0.000003 + 2,232,000 × $0.000003 ≈ **$10 a month**.
- **Active** all month, the upper bound: 1,116,000 × $0.000024 + 2,232,000 × $0.000003 ≈ $33 a month.

Whether health probes keep a replica from counting as idle isn't documented. After a few days, compare the Container Apps line in Cost Management with these numbers. Setting `min_replicas` back to 0 brings the cost back to about zero, and the cold starts with it.

## Staging database

`database.tf` holds Postgres Flexible Server `bardery-staging-plc`: B1ms, the Postgres major version that `docker-compose.yml` runs, 7-day backups, pgvector allow-listed, TLS required, and the database `bardery`. Its firewall admits Azure services only (the `0.0.0.0` rule), because Container Apps on the consumption plan have no fixed outbound address.

**No password.** Password sign-in is off. The user-assigned identity `bardery-staging-api` is the server's Entra administrator, and the `api` app and the `migrations` job run as it, signing in with Entra tokens (`apps/server/src/db/client.ts`). So there is no secret for Key Vault, and CI's Contributor role can apply all of it, as it needs no role assignment. The job shares the api's identity because it runs the same image.

**Migrations.** The `migrations` Container Apps job runs `node dist/migrate.mjs` from the api image. On every merge, after the apply, CI points the job at the commit's image, starts it and waits for it to succeed before it deploys either app; a failed run stops the deploy and staging keeps serving the previous release. Its logs are in the `bardery-staging` Log Analytics workspace, table `ContainerAppConsoleLogs_CL`, where `ContainerJobName_s` is `migrations`. The smoke test then checks that the `health` procedure reports the database as `up`.

One-time setup, before merging the change that adds the database:

1. Register the namespaces, which CI's identity can't: `az provider register --namespace Microsoft.DBforPostgreSQL --wait`, and the same for `Microsoft.ManagedIdentity`.
2. Apply `envs/shared` (`terraform apply` there), so the plan identity's custom role can also list the job's secrets. Without it, pull request plans of `envs/staging` fail with a 403 once the job exists.
3. Entra sign-in to the server needs Azure Database for PostgreSQL's own service principal in the tenant (see the azurerm provider's note on `active_directory_auth_enabled`). If the first apply fails to set the Entra administrator for that reason, turn on Microsoft Entra authentication once for the server in the Azure portal (_Security → Authentication_), which creates it, and rerun the deploy.

**Poland Central, for now.** The server should sit in Sweden Central with everything else (ADR 0004), but Sweden Central had no Postgres capacity for this subscription: every create failed with `RegionalAllocationFailed`, for B1ms and B2s in all three zones, also after the subscription moved from Free Trial to Pay-As-You-Go. A support request for region access (_Service and subscription limits (quotas) → Azure Database for PostgreSQL Flexible Server → Region access_) is open. Until it is granted, the server runs in Poland Central, still in the EU, and the api in Sweden Central reaches it a few milliseconds further away. To move it back once the request is granted:

1. If staging holds data worth keeping, dump it first: `pg_dump` from the Poland server, sign in as `bardery-staging-api` with an Entra token.
2. Set `location` back to `azurerm_resource_group.staging.location` and the name back to `bardery-staging` (or a new one, if Azure still reserves it), and remove the comment above the server.
3. The plan replaces the server, so CI's deploy stops at its destroy check. Apply it by hand (`terraform apply` in `envs/staging`), then restore the dump if there was one, and re-run the deploy so the migrations run.

## Staging email

The server sends email through Azure Communication Services from `noreply@mail.bardery.app`.

**What lives where.** `envs/shared` holds the Email Communication Service `bardery` and its custom domain `mail.bardery.app` (data location Europe, user-engagement tracking off), plus the domain's DNS records in the shared zone: the verification TXT, the SPF record (both at `mail`), the two DKIM CNAMEs, and an MX record at `mail` pointing at united-domains' servers, like the apex. The sending domain needs the MX because bounces go back to it, and mail providers refuse or defer mail from a domain that can't receive any: without it, GMX refused the first staging emails (550) and Posteo kept deferring them. A receiver that also checks whether `noreply@mail.bardery.app` exists needs `mail.bardery.app` set up in united-domains' email settings too, for example by forwarding `noreply@` to an inbox. A sender domain is verified once, so prod will link to the same domain. `envs/staging` holds the Communication Service `bardery-staging` and its association with that domain. The api reaches it with its managed identity, so there is no connection string. `mail.bardery.app` has its own DMARC record (`_dmarc.mail`, `p=quarantine`), like the apex: the apex's should cover the subdomain, but Posteo reported `dmarc=none` without it. The mail passes DKIM and SPF with `mail.bardery.app`, which aligns with the From address.

One-time setup, in this order:

1. Register the namespace the email resources need, before the first apply. It is not in the provider's registration list: the pull-request plan runs as a read-only identity, which can't register anything and would fail on a namespace that isn't registered yet.

   ```sh
   az provider register --namespace Microsoft.Communication --wait
   ```

2. Apply `envs/shared` by hand. It creates the domain, the sender username `noreply` (Azure rejects an address whose username the domain doesn't list, with `InvalidSenderUserName`) and the DNS records from the domain's `verification_records`. The record names are known only after the apply, so check them in the DNS zone afterwards: Azure names the domain record with the full domain (`mail.bardery.app`) and the DKIM records relative to it, and `envs/shared/main.tf` puts them all below `mail`. A DKIM record belongs at `selector1-azurecomm-prod-net._domainkey.mail`, not at `selector1-azurecomm-prod-net._domainkey`.
3. Ask Azure to verify the domain. Terraform creates the records but can't trigger the check, so run this once, then wait a few minutes until the domain shows `Verified` for both Domain and SPF and DKIM and DKIM2:

   ```sh
   az communication email domain initiate-verification --domain-name mail.bardery.app \
     --email-service-name bardery -g bardery-shared --verification-type Domain
   az communication email domain initiate-verification --domain-name mail.bardery.app \
     --email-service-name bardery -g bardery-shared --verification-type SPF
   az communication email domain initiate-verification --domain-name mail.bardery.app \
     --email-service-name bardery -g bardery-shared --verification-type DKIM
   az communication email domain initiate-verification --domain-name mail.bardery.app \
     --email-service-name bardery -g bardery-shared --verification-type DKIM2
   ```

   The domain must be verified before `envs/staging` links to it: the association fails otherwise.

4. Apply `envs/staging` (CI does it on merge). The namespace is registered on the subscription from step 1, so CI's identity needs no right to register it.
5. Let the api's identity send. CI's Contributor role can't create role assignments, so assign it by hand, once. Run this from the repository root, or replace the `--scope` value with the `communication_service_id` that the staging apply printed:

   ```sh
   az role assignment create --assignee-object-id "$(az identity show -n bardery-staging-api -g bardery-staging --query principalId -o tsv)" \
     --assignee-principal-type ServicePrincipal --role "Communication and Email Service Owner" \
     --scope "$(terraform -chdir=infra/envs/staging output -raw communication_service_id)"
   ```

6. Send a test email from the running api. The CLI exists only in an `api` image built from the change that added it or later, so run this after the deploy that followed that merge (an older image fails with `Cannot find module '/app/dist/admin.mjs'`). The CLI runs inside the `api` container, so it never needs network access to the database:

   ```sh
   az containerapp exec -n api -g bardery-staging --command "node dist/admin.mjs email send-test you@example.com"
   ```

   The api scales to zero: if the exec says there is no running replica, call `https://api.staging.bardery.app/health` first. In the received message's headers, SPF, DKIM and DMARC all show `pass`.

Locally, `docker compose up --detach` starts Mailpit; `pnpm admin email send-test you@example.com` sends there, and the mail shows up at http://localhost:8025.

**Did the mail arrive?** The CLI's "Test email accepted" means Azure took the message and handed it on for delivery. It does not say the message reached the inbox, was filtered as spam or bounced. That is in the delivery-status logs, which `envs/staging/email.tf` sends to the `bardery-staging` Log Analytics workspace. In the portal, open the workspace's _Logs_ and run each query on its own, a few minutes after a send. The editor runs the query under the cursor, so keep a blank line between them:

```kusto
ACSEmailSendMailOperational
| where TimeGenerated > ago(1h)
| order by TimeGenerated desc
```

```kusto
ACSEmailStatusUpdateOperational
| where TimeGenerated > ago(1h)
| order by TimeGenerated desc
```

The first table has the send requests, the second one row per recipient with its `DeliveryStatus` (for example Delivered, Failed, Bounced, FilteredSpam or Quarantined). The `CorrelationId` column holds the message ID in both tables, so it links a send to its result. The logs record only from the apply that created them, so a send from before then is not in them. A hard-bounced address is suppressed for 24 hours, and repeat bounces extend that to 14 days, so retesting it right away can look like a send that silently went nowhere.

## Staging sign-in

The api signs Accounts in with an email code (Better Auth). Its session cookie is scoped to `staging.bardery.app`, which covers the web app and the api, and its name includes that domain, so prod's cookie on `bardery.app` never stands in for it.

**Secrets in Key Vault.** `sign-in.tf` holds the Key Vault `bardery-staging`, with Azure-role access. The `api` app reads two secrets from it by reference, as its managed identity: `auth-secret`, which signs the session cookie (`AUTH_SECRET`), and `sign-up-allowlist`, the comma-separated emails that may create an Account until invite codes replace the list (`SIGN_UP_ALLOWLIST`). Their values are set by hand, so they are in neither the Terraform state nor a plan, both of which pull requests can read. An email that already has an Account signs in whether or not it is on the list.

One-time setup, before merging the change that adds the vault (a revision whose secrets can't be read fails to start):

1. Register the namespace, which CI's identity can't: `az provider register --namespace Microsoft.KeyVault --wait`.
2. Create the vault from that change's branch, and keep its ID:

   ```sh
   terraform -chdir=infra/envs/staging apply -target=azurerm_key_vault.staging
   vault=$(az keyvault show -n bardery-staging --query id -o tsv)
   ```

3. Let yourself write secrets, and the api's identity read them. CI's Contributor role can't create role assignments, so this is by hand too:

   ```sh
   az role assignment create --assignee "$(az ad signed-in-user show --query id -o tsv)" \
     --role "Key Vault Secrets Officer" --scope "$vault"
   az role assignment create --assignee-object-id "$(az identity show -n bardery-staging-api -g bardery-staging --query principalId -o tsv)" \
     --assignee-principal-type ServicePrincipal --role "Key Vault Secrets User" --scope "$vault"
   ```

4. Set both secrets. A new secret signs everyone out.

   ```sh
   az keyvault secret set --vault-name bardery-staging --name auth-secret --value "$(openssl rand -base64 48)" --output none
   az keyvault secret set --vault-name bardery-staging --name sign-up-allowlist --value you@example.com --output none
   ```

5. Merge; CI applies the rest. Check it: open `https://staging.bardery.app`, sign in with the code that arrives by email, reload (still signed in), and sign out.

To change a secret later, set it again and restart the api, which reads secrets when a revision starts: `az containerapp revision restart -n api -g bardery-staging --revision "$(az containerapp show -n api -g bardery-staging --query properties.latestRevisionName -o tsv)"`.
