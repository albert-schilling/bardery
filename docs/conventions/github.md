# GitHub

CI workflows and Dependabot.

## CI

- Runs on every pull request and every push to main. A new push to a PR cancels its older run; runs on main always finish, so each can deploy (`concurrency` in `ci.yml`).
- `permissions` are set per workflow, read-only by default.
- Each job has a `timeout-minutes` of a few times its longest recent run, with a comment giving the run time and what can make it slower.
- Actions are pinned to commit SHAs with a `# vX.Y.Z` comment.
- Jobs share one composite setup action in `.github/actions/setup`.
- The `checks` job runs `pnpm validate`.
- End-to-end tests run in their own job, installing browsers only when a web project is affected. On failure, the report is uploaded as an artifact.
- Deploys never overlap (a `concurrency` group without cancelling), and a deploy whose commit is no longer the head of main skips itself, so an environment never goes back to older code.
- Values that differ per environment, such as the api's URL, live in the GitHub environment's variables (`vars.*`), not in the workflow.

## Dependabot

- Weekly updates for `github-actions`, `npm` and every other ecosystem in the repo: here `docker`, `docker-compose` and `terraform`.
- `cooldown: default-days: 7` enforces the minimum release age. Security updates ignore the cooldown.
- Minor and patch updates are grouped per ecosystem. Majors get their own PR.
- `github-actions` covers `/` and `/.github/actions/*`: composite actions need their own folder entry.
- Ignore what another tool updates: Nx minors and majors (`nx migrate`, see [`nx-monorepo.md`](nx-monorepo.md)), Expo-managed packages (`expo install`, see [`expo.md`](expo.md)).

## Findings

- An invalid workflow starts no jobs and shows only a failed run with nothing in it. Before pushing a workflow change, check that it parses with a YAML parser, then look at the CI run.
- Dependabot keeps SHA pins and updates the `# vX.Y.Z` comment next to them.
