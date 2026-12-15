# Bardery

Rules only this repo has, and where it deviates from the other convention files.

## Commands

- `pnpm install`: also installs the lefthook git hooks, which format and lint staged files.
- `pnpm validate`: everything CI's `checks` job runs (see [`nx-monorepo.md`](nx-monorepo.md)). The server's tests and the image tests need Docker.
- `pnpm validate:repo`: `format:check` and `lint` over the whole repo.
- `pnpm format` / `pnpm format:check`: oxfmt.
- `pnpm lint`: oxlint, with type-aware rules.
- `pnpm nx show projects`, `pnpm nx run-many -t <target>`: project tasks.

## Deviations

- **The server is organized by layer, not by feature:** routers → services → repositories, providers and domain; jobs → services; repositories → db. Decided in [`docs/grilling/2026-09-24-technical-session.md`](../grilling/2026-09-24-technical-session.md), Backend section, and enforced in `.oxlintrc.json`. Pure domain rules live in `domain/`.
- **The web app imports the server's router type.** tRPC clients infer their types from the server's router ([ADR 0003](../adr/0003-trpc-instead-of-rest.md)), so `apps/web` may `import type` from `@bardery/server`, never runtime code. The server builds those types (`typecheck` depends on `^build`).
- **Better Auth's tables** (`user`, `session`, `account`, `verification`, `rate_limit`) keep the names and text IDs Better Auth gives them. Only Better Auth and the repositories touch them. Every application table follows [`postgres.md`](postgres.md).

## Not migrated yet

The conventions say where these are going. Until the change lands, follow the code as it is:

- Shared packages live in `packages/`, not `libs/`, and only have `scope:` tags. Package rules are `no-restricted-imports` patterns in `.oxlintrc.json`, not the Nx module boundaries rule.
- Type checks run plain `tsc` per project. `tsconfig.base.json` leaves module settings to each project.
- Imports use the `~/` alias (set in `tsconfig.json` and the Vite config), without file extensions.
- The web app runs on React Router.
- `docs/data-model.md` and `docs/architecture.md` don't exist yet.

## Pull requests

- Add the harness log entries to [`docs/harness-log.md`](../harness-log.md) in the PR that caused them, as a commit after the PR is opened, so the entry carries its number. Don't wait for the merge.

## The Factory

The Factory is installed from [`albert-schilling/factory`](https://github.com/albert-schilling/factory) with `npx skills add` and `/factory-setup`, like in any project. Its skills (`factory`, `factory-result`, `factory-pull-request`, `factory-setup`) are in `.agents/skills/` and listed in `skills-lock.json`; the agents in `.claude/agents/factory-*.md` and the Stop hook in `.claude/settings.json` are what `/factory-setup` copies from the Claude Code adapter. Don't change them here: change them in the Factory repository, then run `npx skills update` and `/factory-setup` again.

A person starts a run with `/factory <issue>`. What stays in Bardery is its own configuration, in `.agents/factory.json` (JSON has no comments, so the reasons live here):

- `setup` runs in a run's fresh worktree, which has no `node_modules`.
- `validate` is `pnpm validate`. The Stop hook runs it when a Claude Code turn ends and keeps the turn going while it fails (once more, if the next try fails the same way: then the turn ends and shows the failure, as for `test-image` in a cloud session), so its timeout is 20 minutes: a change that affects every project builds and tests the images.
- `testFiles` also covers test helpers (`test-*.ts`, `test-*.tsx`, `test-*.sh`) and Vitest configs and setup files, because changing them can make a failing test pass. The harness's `factory-config.test.ts` fails if a tracked file named like one of them is missing from the globs.
- `riskTiers`: for each changed path the first rule that matches sets its tier, so the high-tier paths come before the low-tier docs and tests; the change takes its paths' highest tier.

`.agents/project.json` makes `.agents/` a project without targets, and the harness depends on it (`implicitDependencies` in `tools/harness/project.json`), so a change only to `.agents/factory.json` still runs the harness test that checks it.

## Findings

- In a Claude Code cloud session, npm is reachable, but through an egress gateway that re-signs TLS with its own CA. The host trusts it (`NODE_EXTRA_CA_CERTS` points at the bundle); a Docker build doesn't, so its `npm install` fails with `SELF_SIGNED_CERT_IN_CHAIN`. The server's `test-image.sh` passes `NODE_EXTRA_CA_CERTS` to the build as the optional `extra-ca` secret, which the Dockerfile's install steps use; CI sets no such variable and builds as before. Docker's daemon may not be running in a fresh session: start `dockerd`. Image pulls from Docker Hub can hit its anonymous rate limit there; pull the image from `mirror.gcr.io` and tag it with the Docker Hub name.
