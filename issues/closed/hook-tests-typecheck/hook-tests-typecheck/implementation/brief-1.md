# Sub-brief U1 — tsconfig + script wiring

## 1. Goal

Land plan decisions D1–D3: `tsconfig.hooks.json` adopts the skills option set and compiles every `.ts` under `.claude/hooks/` except the five fixture data trees; the two dead tsconfigs and the `hooks:typecheck:state-fixtures` script are deleted.

## 2. Acceptance criteria

1. `tsconfig.hooks.json` reads exactly: `extends ./tsconfig.base.json`; compilerOptions `lib: ["ES2023","DOM","DOM.Iterable"]`, `module: "ESNext"`, `moduleResolution: "bundler"`, `allowImportingTsExtensions: true`, `allowJs: true`, `types: ["bun"]`, `forceConsistentCasingInFileNames: true`, `resolveJsonModule: true`, `paths.fontkitten` kept as `["./node_modules/fontkitten/dist/index.d.ts"]`. `include` unchanged (`.claude/hooks/**/*.ts`, `.claude/workflow/**/*.ts`, `.claude/skills/dev-render-satellite/scripts/ambient.d.ts`). `exclude` is `node_modules` plus these six lines, each written separately (no brace globs):
   - `.claude/hooks/tests/fixtures/browser-policy/**`
   - `.claude/hooks/tests/fixtures/composition-spine/stage11-site/**`
   - `.claude/hooks/tests/fixtures/internal-gate-function/recordings/**`
   - `.claude/hooks/tests/fixtures/reader-consistency/project/**`
   - `.claude/hooks/tests/fixtures/schema-spine/fixture-site/**`
   - `.claude/hooks/tests/fixtures/schema-spine/recordings/**`
2. `tsconfig.tests.json` and `tsconfig.hooks-tests-fixtures.json` are deleted.
3. `package.json` no longer contains `hooks:typecheck:state-fixtures` anywhere: the script line is deleted and the name is removed from `framework:verify:cheap` and `hooks:verify:core` member lists. `hooks:typecheck` itself stays `tsc --noEmit -p tsconfig.hooks.json`.
4. `.claude/hooks/tests/hooks-verify-chain.test.ts`: remove `hooks:typecheck:state-fixtures` from the expected `hooks:verify:core` member list (around line 50). Nothing else in the file changes.
5. `.claude/hooks/tests/run-with-root-state-guard.test.ts`: delete the test `'hooks core includes the focused strict fixture-helper check'` (around line 82, the `hasMember(script('hooks:verify:core'), 'hooks:typecheck:state-fixtures')` expectation). Nothing else changes.
6. `.claude/hooks/AREA.md`: update the Commands line for `bun run hooks:typecheck` to state it typechecks hooks including `tests/` under `tsconfig.hooks.json` (one line).

## 3. Read-first list

`tsconfig.hooks.json`, `tsconfig.skills.json` (the options to mirror), `package.json` scripts block, `.claude/hooks/tests/hooks-verify-chain.test.ts`, `.claude/hooks/tests/run-with-root-state-guard.test.ts`, `.claude/hooks/AREA.md`, `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `tsconfig.hooks.json`, `tsconfig.tests.json` (delete), `tsconfig.hooks-tests-fixtures.json` (delete), `package.json`, `.claude/hooks/tests/hooks-verify-chain.test.ts`, `.claude/hooks/tests/run-with-root-state-guard.test.ts`, `.claude/hooks/AREA.md`. No prerequisite units; this is wave 1. No shared test resource. Worktree creation commit: filled by A at spawn.

## 5. Do-not

- Do not fix or edit any file with a type error reported by the new program; other units own the repair set. Exception: none.
- Do not add, remove, or alter any test expectation except the two named edits above; a wrong planned test is a mismatch returned to A, not a fix.
- Do not run `git stash` (shared stash across worktrees); to set work aside, commit a WIP commit then `git reset --soft <creation commit>` and make one final commit before returning.
- Do not run `akrogon verify`, `akrogon phase`, or any framework:verify script; those are A's. Do not run `bun run hooks:typecheck` as evidence — run the targeted command in section 7.
- Restated: scope is exactly the seven owned paths; everything else is a mismatch.

## 6. Ordered steps

1. Edit `tsconfig.hooks.json` per criterion 1.
2. Delete the two tsconfig files; edit `package.json` per criterion 3.
3. Edit the two test files per criteria 4–5.
4. Edit `.claude/hooks/AREA.md` per criterion 6.
5. Run `bun install --frozen-lockfile --backend=copyfile`, then the section-7 commands.
6. Commit as one commit; the message must end with `Test-Change:` trailers for BOTH changed test files (path rule `src/test-files.ts` covers `.test.ts` files), e.g. `Test-Change: .claude/hooks/tests/hooks-verify-chain.test.ts deleted member pin for retired hooks:typecheck:state-fixtures per brief criterion 4 (design restatement)` and a matching line for run-with-root-state-guard.test.ts.

Advisory size: 7 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name u1-selftest-pins -- bun test --isolate ./.claude/hooks/tests/hooks-verify-chain.test.ts ./.claude/hooks/tests/run-with-root-state-guard.test.ts`
- `akrogon run-check --name u1-listfiles -- npx tsc -p tsconfig.hooks.json --listFilesOnly`

The selftest must exit 0. The listFiles run succeeds if it prints the file list; `tsc` itself may still exit non-zero on compile errors other units own — the evidence is the list showing `.claude/hooks/tests/` files present and `tests/fixtures/browser-policy`, `composition-spine/stage11-site`, `internal-gate-function/recordings`, `reader-consistency/project`, `schema-spine/fixture-site`, `schema-spine/recordings` absent. Paste a short excerpt (counts + a few lines) into the report.

## 8. Done-when, evidence and report

All six criteria hold; both section-7 commands ran through run-check with their `check <label>: <exit> <path>` lines cited; one commit on the worktree HEAD carries both `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
