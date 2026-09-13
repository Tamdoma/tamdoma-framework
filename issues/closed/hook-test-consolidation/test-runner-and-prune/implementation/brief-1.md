# Brief 1: infra — bunfig, resetHookState, fixtures tsconfig, two fixture tests

## 1. Goal

Land the runner infrastructure (plan D1, D5, D7-partial) so later batches can convert files: root `bunfig.toml` test preload, `harness/index.ts` with `resetHookState()`, `tsconfig.hooks-tests-fixtures.json`, and convert the two fixture-helper test files to `bun:test` so `hooks:typecheck:state-fixtures` migrates atomically.

## 2. Acceptance criteria

1. `bunfig.toml` exists at repo root with exactly `[test]` + `preload = ["./.claude/hooks/tests/harness/spec-sandbox-preload.ts"]`.
2. `.claude/hooks/tests/harness/index.ts` exports `resetHookState(): void` calling `invalidateCache()` then `resetState()` imported from `../../infrastructure/hook-state-core`.
3. `tsconfig.hooks-tests-fixtures.json` exists; `hooks:typecheck:state-fixtures` = `tsc --noEmit -p tsconfig.hooks-tests-fixtures.json` and exits 0.
4. `test-state-fixtures.ts` → `state-fixtures.test.ts` and `test-temp-project-root.ts` → `temp-project-root.test.ts`, converted to `bun:test`, passing under `bun test --isolate <file>` from repo root.
5. `bun run hooks:parity` and `bun run contracts:verify` still exit 0 (old runner untouched).

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (registered checkout)
- `package.json` (`hooks:typecheck:state-fixtures` current flags), `tsconfig.hooks.json`
- `.claude/hooks/tests/harness/{spec-sandbox-preload,state-fixtures,temp-project-root,test-harness,asserts}.ts`
- `.claude/hooks/infrastructure/hook-state-core.ts` lines 600–630
- `.claude/hooks/tests/{test-state-fixtures,test-temp-project-root}.ts`
- Skill `ponytail.md`

## 4. Change list and needed interfaces

- New `bunfig.toml` (root).
- New `.claude/hooks/tests/harness/index.ts`: `import { invalidateCache, resetState } from '../../infrastructure/hook-state-core'; export function resetHookState(): void { invalidateCache(); resetState(); }` — verify the import path resolves (hook-state-core.ts is at `.claude/hooks/infrastructure/hook-state-core.ts`).
- New `tsconfig.hooks-tests-fixtures.json`: carry the current script's flags — `strict`, `target ES2022`, `module commonjs`, `moduleResolution node`, `esModuleInterop`, `skipLibCheck`, `types: ["bun"]`, `noEmit` — with `include` = `[".claude/hooks/tests/harness/state-fixtures.ts", ".claude/hooks/tests/harness/temp-project-root.ts", ".claude/hooks/tests/state-fixtures.test.ts", ".claude/hooks/tests/temp-project-root.test.ts"]`.
- `package.json`: `hooks:typecheck:state-fixtures` → `tsc --noEmit -p tsconfig.hooks-tests-fixtures.json`. No other script changes.
- Convert the two test files: `import { test, expect } from 'bun:test'`; map asserts (`assertEqual(a,b,msg)` → `expect(a,msg).toBe(b)`, `assert`/`assertTrue` → `toBe(true)`, `assertFalse` → `toBe(false)`, `assertNull`/`assertNotNull` → `toBeNull()`/`not.toBeNull()`, `assertContains` → `toContain`, `assertDeepEqual` → `toEqual`); delete `finish()` and any `process.exit`; audit module-scope code interleaved between `test()` calls (harness ran bodies immediately; bun collects first — move such code into `beforeEach`/`beforeAll` or the test body).

## 5. Do-not, reasons and exceptions

- Do not touch `harness/test-harness.ts`, `harness/asserts.ts`, or any other test file — later batches own them; deleting early breaks the old runner mid-flight.
- Do not change `hooks:selftest`, `hooks:parity`, or any other script — brief-6 owns the script graph; only `hooks:typecheck:state-fixtures` moves here because its file list must migrate atomically with the renames.
- Do not add `resetHookState` calls anywhere — consumers land in brief-4.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B.

## 6. Ordered steps

1. Write `bunfig.toml`; verify with a throwaway probe: create `.claude/hooks/tests/_probe.test.ts` asserting `process.env.TAMDOMA_TEST_SPEC_ROOT` is set, run `bun test --isolate .claude/hooks/tests/_probe.test.ts` from repo root, delete the probe. (Criterion 1.)
2. Write `harness/index.ts` (criterion 2).
3. `git mv` the two test files to `*.test.ts` names and convert them (criterion 4); run each with `bun test --isolate <file>` from repo root — red first is not applicable (rename+convert, not a bug fix); green evidence required.
4. Write `tsconfig.hooks-tests-fixtures.json`, update the script, run `bun run hooks:typecheck:state-fixtures` (criterion 3).
5. Run the section-7 command (criterion 5).

Advisory size: ~6 files, under 25 turns.

## 7. Commands

`AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria 1–5 with pasted outputs. Fill in below and return the report.

Changed files and reasons:
- bunfig.toml (new): [test] preload = ["./.claude/hooks/tests/harness/spec-sandbox-preload.ts"] per criterion 1.
- .claude/hooks/tests/harness/index.ts (new): exports resetHookState() calling invalidateCache() then resetState() from ../../infrastructure/hook-state-core per criterion 2.
- tsconfig.hooks-tests-fixtures.json (new): carries the old script's flags (strict, ES2022, commonjs, node resolution, esModuleInterop, skipLibCheck, types bun, noEmit) with include = the two harness helpers + two renamed test files per criterion 3.
- package.json: hooks:typecheck:state-fixtures -> tsc --noEmit -p tsconfig.hooks-tests-fixtures.json; no other script touched.
- .claude/hooks/tests/test-state-fixtures.ts -> state-fixtures.test.ts (git mv): bun:test conversion; asserts mapped to expect; shebang and finish() removed; no interleaved module-scope code existed.
- .claude/hooks/tests/test-temp-project-root.ts -> temp-project-root.test.ts (git mv): same conversion; added ! to six process.env reads because bun:test expect() infers T=undefined from string|undefined (matches existing ! usage in the file).
Tests run:
- bun test --isolate ./.claude/hooks/tests/_probe.test.ts (throwaway, deleted): 1 pass, TAMDOMA_TEST_SPEC_ROOT set by preload.
- bun test --isolate ./.claude/hooks/tests/state-fixtures.test.ts ./.claude/hooks/tests/temp-project-root.test.ts: 12 pass, 0 fail, 30 expect() calls.
- bun run hooks:typecheck:state-fixtures: exit 0.
- AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity: 34 passed, 0 failed, exit 0.
- bun run contracts:verify: contracts: ok, exit 0 (pre-existing malformed outputs_written warnings only).
Known limitations: node_modules was absent in this worktree; ran bun install to get tsc. Read-first listed a ponytail.md skill; no such file exists in the repo or ~/.claude.
Unverified criteria: none
