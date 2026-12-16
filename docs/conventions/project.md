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

## Not migrated yet

The conventions say where these are going. Until the change lands, follow the code as it is:

- Type checks run plain `tsc` per project, not `tsc --build` over project references: `nx sync` can't keep the references up to date with TypeScript 7 (see [`typescript.md`](typescript.md), Findings). #112 checks again with TypeScript 7.1.
- The web app calls the api by the absolute `VITE_API_URL`, with CORS on the server, not by relative URLs through a proxy (see [`web.md`](web.md), [ADR 0007](../adr/0007-same-origin-api-calls-from-the-web-app.md)).
- Web component tests run in jsdom with Testing Library, not in Vitest Browser Mode (see [`web.md`](web.md), [ADR 0008](../adr/0008-vitest-browser-mode-for-web-component-tests.md)).
- Web tests inject a fake `fetch` into the module under test instead of answering through MSW (see [`web.md`](web.md)).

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
