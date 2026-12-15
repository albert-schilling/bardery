---
name: canon
description: Update this repo's conventions, CI and tool configs to the latest canon, asking about each conflict.
disable-model-invocation: true
---

# Canon

The canon is the shared set of conventions for all repos. It lives in `topics/`, one file per kind of decision: design topics say what the system looks like, stack topics say how a tool does it. The repo owns its own copy of the conventions and may deviate from the canon. This skill brings new canon content into the repo and asks the user wherever it conflicts with what the repo already has.

Ask one question at a time, with your recommended answer, and wait for the answer.

## 1. Update the canon

Run `npx skills update canon -p -y`. The canon is installed in `.agents/skills/canon/`.

- **Changed:** `git diff -- .agents/skills/canon` shows what changed since the repo last applied the canon. That diff is the work for step 3.
- **Unchanged:** tell the user the repo is up to date and stop.
- **First run** (the canon was not installed before, so there is no diff): the whole canon is new. Compare every rule in the matching topics against the repo.

## 2. Scan the repo

Pick the topics that match the repo. Every repo gets `general` and `github`.

| Found in the repo                                           | Topics             |
| ----------------------------------------------------------- | ------------------ |
| An ADR choosing a modular monolith                          | `modular-monolith` |
| A server and clients sharing an API, in code or an ADR      | `api`              |
| `nx.json`                                                   | `nx-monorepo`      |
| `pnpm-workspace.yaml` or `pnpm-lock.yaml`                   | `pnpm`             |
| `tsconfig.base.json` or `.ts` sources                       | `typescript`       |
| `react` in a `package.json`                                 | `react`            |
| A web app, in code or an ADR                                | `web`              |
| `expo` in a `package.json`                                  | `expo`             |
| `Cargo.toml`                                                | `rust`             |
| `build.gradle.kts` or a Kotlin/Spring ADR                   | `kotlin-spring`    |
| Postgres in `docker-compose.yml`, an ADR or migration       | `postgres`         |

A repo without code yet decides its stack in its ADRs: read them. Tell the user which topics you picked and why, and go on unless they object.

Then read the repo's conventions: `AGENTS.md`, `docs/conventions/`, and the files a changed rule is about (workflows, `dependabot.yml`, `lefthook.yml`, `.oxlintrc.json`, `pnpm-workspace.yaml`, …).

## 3. Update the conventions

Go through each changed rule and finding of the picked topics. Changes to topics the repo did not pick are skipped.

- **New, no conflict:** apply it. Rules go into `docs/conventions/<topic>.md`, word for word unless the repo's setup needs a local adaptation. Rules about config files also change those files.
- **Conflict:** the repo already decided it differently. Show both versions and ask: keep the repo's, adopt the canon's, or merge. Apply the answer.
- **Removed from the canon:** ask whether to remove it from the repo too.

Rules only this repo has go into `docs/conventions/project.md`. `AGENTS.md` follows the shape in `topics/general.md`.

Done when every changed rule has been applied, kept or rejected by the user.

## 4. Suggest skills

Only when the update changed **Recommended skills** below, or on the first run: list the recommended skills missing from `skills-lock.json`, with the install command. Install nothing.

## 5. Suggest a commit

Run the repo's validate command (see `general`), or its nearest equivalent if it has none yet. Write a commit message for the whole change (canon update plus applied conventions) into `commit.md` if the repo uses one, else show it. Ask whether to commit and push.

## Recommended skills

Install with `npx skills add mattpocock/skills --skill <name> -p -y`, then run `/setup-matt-pocock-skills` once.

- From `mattpocock/skills`: `ask-matt`, `claude-handoff`, `code-review`, `codebase-design`, `diagnosing-bugs`, `domain-modeling`, `git-guardrails-claude-code`, `grill-me`, `grill-with-docs`, `grilling`, `handoff`, `implement`, `implement-spec`, `improve-codebase-architecture`, `loop-me`, `pr`, `prototype`, `research`, `retro`, `setup-matt-pocock-skills`, `setup-pre-commit`, `setup-ts-deep-modules`, `tdd`, `to-questionnaire`, `to-spec`, `to-tickets`, `triage`, `wait-what`, `wayfinder`, `wizard`, `writing-for-agents`.
- From `albert-schilling/skills`: `canon`, `canonize`.

## Writing rules

For topic files and the repo's `docs/conventions/`:

- One rule per bullet, at most 3 sentences. Give the reason in one clause, only when it isn't obvious.
- Each rule lives in one topic only. Other topics link to it by name.
- Install steps and how-tos go in Findings or a script, not in Rules.
- A finding states what surprised us and what to do instead.
