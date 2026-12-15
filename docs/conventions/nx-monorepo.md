# Nx monorepo

## Rules

- Apps live in `apps/`, libs in `libs/`, repo scripts in `tools/`. Apps import from libs only. Libs never import from apps.
- Every TS project gets a `type:` tag (`app`, `lib` or `tool`) and a `scope:` tag (`shared` or one per client, for example `web`, `mobile`). Clients may use `shared`, never each other. The Nx module boundaries rule in `.oxlintrc.json` enforces it.
- Nx settings (name, tags, extra targets) go in each project's `project.json`, never in the `nx` field of `package.json`. Source lives in the project's `src/`.
- No Nx Cloud. CI keeps the Nx cache with GitHub's cache (`NX_CACHE_DIRECTORY: .nx/cache`).
- `pnpm validate` is the command that runs locally what CI runs. Repo-wide checks (format, root lint) are `pnpm validate:repo`. `validate` runs them, then lint, typecheck, test, build, `test-image` and `check-migrations` of the affected projects. Lint warnings already fail everywhere through `denyWarnings` in `.oxlintrc.json`, so there is no `ci` configuration.

## CI

- The shared setup action restores the Nx cache, installs pnpm and Node from `.node-version` and runs `pnpm install --frozen-lockfile`. Its cache key includes the job name, so parallel jobs don't overwrite each other. The `checks` job runs `nrwl/nx-set-shas` itself, since the deploy job lacks the `actions: read` it needs.

## Findings

- Nx minor and major updates ship code migrations that only `nx migrate` runs. Update them with `nx migrate <version>` (old enough, see [`general.md`](general.md)), `nx migrate --run-migrations`, then delete `migrations.json`. Dependabot only takes Nx patches.
- A package script whose name is an Nx command (`migrate`, `release`, `graph`, …) can't be run as `pnpm nx <name> <project>`: Nx runs its own command. Name targets so they don't shadow one.
- Nx counts a file towards no project unless it lies under a project's folder, so a change only to such a file triggers no affected target. Make the folder a project without targets and add it to `implicitDependencies` where a check depends on it.
- `nx affected` in CI needs the full git history (`fetch-depth: 0`) and `nrwl/nx-set-shas` to find the last green commit on main. That action needs `actions: read`.
- `nx` and `lefthook` need no install script: Nx's only updates the Nx Cloud client, lefthook's only runs `lefthook install`, which the `prepare` script already does.
