# Implementation report: browser-jsconfig

Mode: delegated, one unit (brief-1.md), one wave of one worker (U1). Worker worktree removed after landing.

Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
Committed head (lane `browser-jsconfig`): `34338b540` (cherry-pick of worker commit `aaff2772305d0f0416d61c13514158ff0662407d`)
Brief: `implementation/brief-1.md`

## Changed files and reasons

- `.claude/browser-core/jsconfig.json` — one comma added after `"moduleResolution": "node"` (line 5). Fixes the invalid JSON (plan D1, AC1). Diff vs base shows only this comma.
- `.claude/browser-core/tests/unit/jsconfig.test.mjs` (new) — parses the real `../../jsconfig.json` with `readFileSync` + `JSON.parse`; asserts `compilerOptions` is an object with `moduleResolution === "node"` (plan D2, AC2). Stdlib only, follows `adapter.test.mjs` precedent.

No other files changed. `git diff --stat` base→head touches only these two files. No docs affected (plan statement stands).

## Commands run with results

Worker (in `issues/worktrees/browser-jsconfig-u1`, since removed):

- Red: `node --test tests/unit/jsconfig.test.mjs` on the broken file → exit 1, `SyntaxError: Expected ',' or '}' after property value in JSON at position 108 (line 6 column 5)`. Fail-first proven against the real old file (D3, AC2).
- Green: same command after fix → `✔ jsconfig.json is valid JSON with expected compilerOptions`, 1 pass 0 fail.
- `bun -e 1` in `.claude/browser-core` → exit 0, empty output (AC3).
- `bun run browser-core:test` → 188 tests, 186 pass, 0 fail, 2 skipped; jsconfig test listed (AC3).
- Section-7 changed tests: `hooks:parity` 17 pass 0 fail; `contracts:verify` → `contracts: ok` (AC4). Warnings are pre-existing malformed `outputs_written` entries in `test-audit-backlink-portfolio`, untouched by this leaf.

B on the lane after cherry-pick (`34338b540`):

- `cd .claude/browser-core && bun -e 1` → exit 0, empty output; contains neither `Expected` nor `jsconfig.json` (AC3).
- `node --test tests/unit/jsconfig.test.mjs` → 1 pass 0 fail (AC2).
- `bun run browser-core:test` → 188 tests, 186 pass, 0 fail, 2 skipped; `✔ jsconfig.json is valid JSON with expected compilerOptions` listed (AC3).
- `bun run hooks:parity` → 17 pass 0 fail; `bun run contracts:verify` → `contracts: ok` with the same pre-existing warnings (AC4).

## Known limitations

- The test guards JSON validity plus `moduleResolution`, not semantic correctness of other compiler options (plan's open limitation; `tsc -p jsconfig.json` surface is out of scope).
- `bun install` (root) and `npm ci` (browser-core) were needed in fresh worktrees before tests; both touched only gitignored `node_modules` plus `bun.lock`, which was restored uncommitted in the lane and left uncommitted in the removed worker worktree.

## Unverified criteria

None. AC1–AC4 verified with the outputs above.
