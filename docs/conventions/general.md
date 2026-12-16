# General

## Docs

- Everything written to files (code, comments, docs, commit messages) is plain, short English.
- Domain terms live in [`GLOSSARY.md`](../../GLOSSARY.md), decisions in [`docs/adr/`](../adr/). Use the glossary's terms in code, tests, commits and PRs, and avoid the words it lists under _Avoid_. A concept with no term yet gets one in the glossary first.
- A schema change updates `docs/data-model.md` and its diagram in the same change.
- A change that adds, removes or rewires a module, an external system or a data flow updates `docs/architecture.md` and its diagram in the same change.
- Decision records (ADRs, grilling records, PRDs, issues) name tools, not versions. `package.json` and the lockfile pin versions. State a minimum only when a decision depends on it.
- Comments give the reason in words. They cite no grilling question numbers (Q38) or chat sessions, since a reader without the session can't use them. If a comment needs a source, name the document.
- Config files stay close to tool defaults and hold only what differs from them. Each deviation gets a one-line comment saying why. Generators often write defaults out: remove them.
- A new or changed convention gets an item in `canonize.md` at the repo root, in the same change. The file is checked in, so candidates survive between sessions until `/canonize` files them.

## Code

- Organize code by feature, each folder holding its code and tests. Shared helpers go in `lib/`. The server is the exception: see [`project.md`](project.md).
- Functional core, imperative shell: domain rules are pure functions with no I/O and no clock. Time comes in as an argument.

## Dependencies

- Dependencies, actions and tools are installed only at versions at least 7 days old, to dodge hijacked releases, which are usually caught within days. Each tool's topic says how it enforces this.

## Issues

- Issues follow [`.github/ISSUE_TEMPLATE/task.md`](../../.github/ISSUE_TEMPLATE/task.md): Goal, Context, Acceptance criteria, Out of scope, How to verify. Context links the decisions the issue rests on. "Depends on #n" names issues that must be merged first.
- Labels:
  - `needs-triage`: nobody has checked the issue yet.
  - `needs-info`: the issue is missing a section or an answer, for example because the Factory stopped on it.
  - `ready-for-agent`: a person has checked the issue is complete and the Factory may take it. Only a person applies it.
  - `ready-for-human`: a person has to do it, for example in a dashboard.
  - `wontfix`: decided against.
  - `friction`: a papercut an agent hit but didn't fix, because it was outside the issue.
  - `pre-existing`: a problem a reviewer found in code the pull request didn't change.

## Pull requests

- One issue per PR, about 300 changed lines at most, not counting lockfiles.
- Every change comes with tests.
- A PR that changes what a client shows has before and after screenshots of each changed screen, taken from the running app: web with Playwright at phone (390px) and desktop (1280px) width, native on iOS and Android. Commit them under `.github/pr-screenshots/`, embed them by that commit's SHA (`https://raw.githubusercontent.com/albert-schilling/bardery/<sha>/.github/pr-screenshots/<file>`), and delete them in the next commit.
- PRs are squash-merged, so screenshots and other in-between commits never reach `main`.
- One command runs locally what CI runs, and CI calls the same command, so they can't drift: `pnpm validate`.

## Findings

- A git worktree inside the repo (a Factory run's, under `.claude/worktrees/`) holds a second copy of every `project.json`, so Nx refuses to start and formatters check every file twice. `.gitignore` lists `.claude/worktrees/`.
- Screenshots on a separate branch get downloaded by every clone, forever. Screenshots in a squash-merged PR's commits don't: GitHub keeps them under `refs/pull/<n>/head`, which plain clones skip, so the SHA links keep working.
