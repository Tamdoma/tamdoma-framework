# Brief: root-linter

## What
Add `@biomejs/biome` (exact version 2.x, pinned) as a root `devDependency`, a root `biome.json` with the recommended rule set, the `a11y` group disabled, and `includes` limited to `**/*.ts` under `.claude/hooks`, `.claude/skills`, `.claude/workspaces`, `.claude/workflow`, `.claude/scripts`, `integrations` and `shared`, excluding `node_modules` and test fixture folders only where a fixture is intentionally malformed. Add root script `lint` = `biome lint --error-on-warnings=false .` (errors fail, warnings pass) and append `bun run lint` to `framework:verify:core`. Fix every existing lint error in the covered files so the gate exits 0. Outcome: `bun run lint` exits 0 on main and is part of verify.

## Why
The dropped quality gate was the only lint the repo had. The operator asked for the simplest replacement. Biome is one binary and one config file. Measured 2026-09-13 on the same scopes: about 100 errors in TypeScript code (assignments inside expressions, forEach callbacks returning values, control characters in regexes, declarations inside switch cases), the rest are accessibility rules on templates that are switched off here.

## Operator inputs
None.

## Done-criteria
1. `bun run lint` exits 0 from a clean checkout after `bun install`.
2. `bun run framework:verify:core` exits 0 and its script string ends with `bun run lint`.
3. Root `package.json` lists `@biomejs/biome` at an exact version under `devDependencies`, and no eslint, prettier, jscpd, knip or dependency-cruiser package.
4. `biome.json` enables `recommended`, disables the `a11y` group, and covers only `.ts` files under the seven listed scopes; no rule is set to `off` individually and no file carries a `biome-ignore` comment except where the brief allows a malformed fixture.
5. Reverting one lint fix (for example re-adding an assignment inside an `if` condition) makes `bun run lint` exit non-zero, then the fix is restored.
6. `bun run hooks:verify:core`, `bun run skills:typecheck` and `bun run contracts:verify` still exit 0 after the fixes.
