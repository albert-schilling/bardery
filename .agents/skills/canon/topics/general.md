# General

Applies to every repo.

## AGENTS.md

`AGENTS.md` is short and points to the rest. `CLAUDE.md` is a symlink to it. Sections, in this order:

1. **Responses:** "Keep responses short: the answer, the key facts and what you need from the user."
2. **Implementing:**
   - Before implementing, search the web for the current versions and docs of the libraries involved.
   - Keep the suggested commit message up to date in `commit.md` at the repo root (git-excluded, no Co-Authored-By line). The user reviews and commits.
3. **Conventions:** one line per file in `docs/conventions/`: "Read `<file>` before you ..." The trigger names the work the file is for, for example "before you write code or config" or "before you open a PR".
4. **Always, in the same change:** the docs that must move with the code (see **Docs** below).
5. **Agent skills:** issue tracker, triage labels and domain docs, as `/setup-matt-pocock-skills` writes them.

## Docs

- Everything written to files (code, comments, docs, commit messages) is plain, short English.
- Domain terms live in `GLOSSARY.md`, decisions in `docs/adr/`. Use the glossary's terms in code, tests, commits and PRs, and avoid the words it lists under _Avoid_. A concept with no term yet gets one in the glossary first.
- A schema change updates `docs/data-model.md` and its diagram in the same change.
- A change that adds, removes or rewires a module, an external system or a data flow updates `docs/architecture.md` and its diagram in the same change.
- Decision records (ADRs, PRDs, issues) name tools, not versions. `package.json` and the lockfiles pin versions. State a minimum only when a decision depends on it.
- Comments give the reason in words. They cite no grilling question numbers or chat sessions. If a comment needs a source, name the document.
- Config files stay close to tool defaults and hold only what differs from them. Each deviation gets a one-line comment saying why. Generators often write defaults out: remove them.
- A new or changed convention gets an item in `canonize.md` at the repo root, in the same change. The file is checked in, so candidates survive between sessions until `/canonize` files them.

## Code

- Organize code by feature, each folder holding its code and tests. Shared helpers go in `lib/`.
- Functional core, imperative shell: domain rules are pure functions with no I/O and no clock. Time comes in as an argument.

## Dependencies

- Dependencies, actions and tools are installed only at versions at least 7 days old, to dodge hijacked releases, which are usually caught within days. Each tool's topic says how it enforces this.

## Issues

- Issues follow `.github/ISSUE_TEMPLATE/task.md`: Goal, Context, Acceptance criteria, Out of scope, How to verify. Context links the decisions the issue rests on. "Depends on #n" names issues that must be merged first.
- Labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Only a person applies `ready-for-agent`.

## Pull requests

- One issue per PR, about 300 changed lines at most, not counting lockfiles.
- Every change comes with tests.
- A PR that changes what a client shows has before and after screenshots of each changed screen, taken from the running app: web with Playwright at phone (390px) and desktop (1280px) width, native on iOS and Android. Commit them under `.github/pr-screenshots/`, embed them by that commit's SHA (`https://raw.githubusercontent.com/<owner>/<repo>/<sha>/.github/pr-screenshots/<file>`), and delete them in the next commit.
- PRs are squash-merged, so screenshots and other in-between commits never reach `main`.
- One command runs locally what CI runs, and CI calls the same command, so they can't drift.

## Findings

- A git worktree inside the repo (for example under `.claude/worktrees/`) holds a second copy of every `project.json`, so Nx refuses to start and formatters check every file twice. `.gitignore` lists `.claude/worktrees/`.

- Screenshots on a separate branch get downloaded by every clone, forever. Screenshots in a squash-merged PR's commits don't: GitHub keeps them under `refs/pull/<n>/head`, which plain clones skip, so the SHA links keep working.

