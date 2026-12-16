# pnpm

Applies to repos with a `pnpm-workspace.yaml` or `pnpm-lock.yaml`.

## Rules

- pnpm workspace. Versions shared by several projects live once in the `catalog` of `pnpm-workspace.yaml`. Projects reference them as `"catalog:"`.
- Node and pnpm versions are pinned in `.node-version` and the `packageManager` field of `package.json`.
- `minimumReleaseAge: 10080` enforces the minimum release age. For an urgent security fix, add that exact version to `minimumReleaseAgeExclude` and remove it again later.
- No dependency runs install scripts by default. Each one is listed in `allowBuilds` in `pnpm-workspace.yaml`, as `false` unless it needs its script, with a comment why.

## Findings

- Node 25 and newer ship without corepack, so `corepack enable` fails. A Dockerfile installs pnpm with `npm install -g` at the version in `packageManager`.
