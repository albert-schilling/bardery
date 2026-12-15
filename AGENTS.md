# Bardery

An interactive storytelling app: AI writes and illustrates a Story, and the reader decides how it continues. It is also a public reference for a production-ready, AI-powered full-stack app on Azure. See [`README.md`](README.md).

## Responses

Keep responses short: the answer, the key facts and what you need from the user.

## Implementing

- Before implementing, search the web for the current versions and docs of the libraries involved.
- Outside a Factory run, keep the suggested commit message up to date in `commit.md` at the repo root (git-excluded, no Co-Authored-By line). The user reviews and commits. A Factory run commits and opens its pull request itself.

## Where decisions live

Read the relevant source before you design anything; decisions are already made there.

- [`GLOSSARY.md`](GLOSSARY.md): the glossary.
- [`docs/adr/`](docs/adr/): architecture decisions.
- [`docs/grilling/`](docs/grilling/): the product (Q1–Q33), technical (Q34–Q93) and Factory (Q94–Q132) decisions, numbered. Issues cite them as Q numbers.
- [`docs/prd/walking-skeleton.md`](docs/prd/walking-skeleton.md): the current deliverable and the order of its slices.
- [`docs/design/`](docs/design/): the UI prototype.
- [`infra/README.md`](infra/README.md): Terraform layout and one-time setup.

## Conventions

`pnpm validate` runs what CI runs. A Stop hook runs it at the end of every Claude Code turn and keeps the turn going while it fails; when the next try fails the same way, the turn ends and shows the failure.

- Read [`docs/conventions/general.md`](docs/conventions/general.md) before you write anything: docs, code layout, dependencies, issues and pull requests.
- Read [`docs/conventions/project.md`](docs/conventions/project.md) before you write code or run a command: Bardery's commands, its deviations from the other files, what isn't migrated yet, and the Factory.
- Read [`docs/conventions/typescript.md`](docs/conventions/typescript.md) before you write TypeScript or change its tooling config.
- Read [`docs/conventions/react.md`](docs/conventions/react.md) before you write a React component or change what a client shows.
- Read [`docs/conventions/web.md`](docs/conventions/web.md) before you change the web app or how it is built.
- Read [`docs/conventions/expo.md`](docs/conventions/expo.md) before you work on the native app.
- Read [`docs/conventions/api.md`](docs/conventions/api.md) before you change what the server and clients exchange.
- Read [`docs/conventions/postgres.md`](docs/conventions/postgres.md) before you change the database schema or its tests.
- Read [`docs/conventions/nx-monorepo.md`](docs/conventions/nx-monorepo.md) before you add a project, a target or change `pnpm validate`.
- Read [`docs/conventions/pnpm.md`](docs/conventions/pnpm.md) before you add or update a dependency.
- Read [`docs/conventions/github.md`](docs/conventions/github.md) before you change a workflow, an action or Dependabot.

## Always, in the same change

- A schema change updates `docs/data-model.md` and its diagram.
- A change that adds, removes or rewires a module, an external system or a data flow updates `docs/architecture.md` and its diagram.
- A new domain term goes into [`GLOSSARY.md`](GLOSSARY.md) first.
- A changed decision gets a new ADR in [`docs/adr/`](docs/adr/).
