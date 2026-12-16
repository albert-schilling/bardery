# TypeScript

Types sent between server and clients follow [`api.md`](api.md).

## Rules

- Strict mode, plus `exactOptionalPropertyTypes`. No `any`.
- No type assertions to get past `exactOptionalPropertyTypes`: map `undefined` to the type's own empty value instead (`signal: init?.signal ?? null`).
- TS libs are never built. Their `package.json` exports point at `src`. Type checks run `tsc --build` over project references, which `nx sync` keeps up to date.
- `tsconfig.base.json` uses bundler module resolution, since bundlers run app and lib code. TS that Node runs without bundling (scripts) gets its own tsconfig with `module: nodenext`.
- oxlint for all TypeScript, with type-aware rules. Warnings fail through `options.denyWarnings` in `.oxlintrc.json`, locally, in the pre-commit hook and in CI alike. Unused disable comments are errors.
- oxfmt formats all files it supports, including CSS, SCSS and TOML. Stylelint only lints styles.
- Vitest for unit tests.
- Pre-commit hook with Lefthook on staged files only: oxfmt, then oxlint with `--fix` (in sequence, so oxlint sees formatted files), plus the formatters of other languages. Fixed files are re-staged. Remaining lint warnings block the commit.

## Imports

- Each TS package maps `#/*` to its own `src/*` in the `imports` field of its `package.json`. A `#/` path always resolves inside the package of the importing file, also when an app bundles a lib's source. No tsconfig `paths`, no bundler aliases.
- Import from the same folder with `./`, from anywhere else in the package with `#/`. Never `../` (`import/no-relative-parent-imports`).
- Always write the file extension: `#/tree/use-tree.ts`, `./tree-view.tsx`. TypeScript, Node and Vite don't add it for `#/` paths. Renaming `.ts` to `.tsx` means updating the imports (`import/extensions: always`).
- Lib packages export `src` under a custom condition (`@bardery/source`). Every bundler that runs lib code lists that condition (see [`web.md`](web.md) and [`expo.md`](expo.md)).

## File names

- All TypeScript files are kebab-case, React components included (`sign-in-form.tsx`, next to `sign-in-form.scss` and its BEM block `sign-in-form`). One rule with no exceptions, and no case-only renames on case-insensitive file systems.
- Route files keep their router's own names (`index.tsx`, `__root.tsx`, `$id.tsx`).

## Code names

- Module-level constants that are fixed data (lookup tables, limits) are CONSTANT_CASE (`MAX_TOUCHES`). Everything else is camelCase, functions and components included.
- Functions are declarations, not arrow functions assigned to constants (`func-style: declaration`).

## Comments

- Document functions, types and module-level constants with TSDoc (`/** ... */`) above them, so editors show it on hover. Plain `//` comments only inside function bodies and in config files.

## Findings

- With TypeScript 7, `nx sync` can't keep project references up to date: its TypeScript generator (`@nx/js:typescript-sync`) needs TypeScript's JS API, and TypeScript 7 has none.
- A nested `.oxlintrc.json` replaces the root one instead of merging with it. Even with `extends` it loses the root's path-based `overrides`, so per-folder rules go in the root config with paths from the repo root.
- In oxlint, a rule set in a later override replaces the same rule from an earlier one. Repeat the shared patterns in each override.
- oxlint's regexes (for example `no-restricted-imports` `regex` patterns) have no lookahead: a pattern with `(?!…)` silently matches nothing. Use `group` patterns with `!` negation instead.
- `npx skills` checks the hashes of installed skills, so formatting them breaks updates. Formatters skip `.agents/` (oxfmt: `ignorePatterns`).
- `import/extensions: always` also flags package imports such as `react`. Set `ignorePackages: true`, so only our own files need an extension.
- oxfmt is beta. If it causes trouble, switch to Prettier, whose output is nearly identical.
