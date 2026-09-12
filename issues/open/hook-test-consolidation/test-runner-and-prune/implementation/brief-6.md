# Brief 6: wiring — harness deletion, script graph, docs sweep, checksums

## 1. Goal

Finish the cutover (plan D1, D7, D8, D10): delete the dead harness files, rewire `hooks:selftest` and the script graph, sweep docs references, regenerate `checksums.json` last.

## 2. Acceptance criteria

1. `harness/test-harness.ts` and `harness/asserts.ts` deleted; zero imports of them remain under `.claude/hooks/tests/`.
2. `hooks:selftest` = `bun test --isolate .claude/hooks/tests` and exits 0.
3. `hooks:test-git`, `test:handoff-fixtures`, `hooks:analytics-contracts` deleted from `package.json`; `bun run test:handoff-fixtures` dropped from `hooks:verify:core`; `bun .claude/hooks/tests/test-workspace-paths.ts` dropped from `framework:verify:core`. No script lists an individual hook test file except `hooks:parity`.
4. `.claude/hooks/AREA.md` states the rule: one test file per source module named `<module>.test.ts`, bun:test only, never spawn the real hooks against the checkout cwd; the `&&`-chain and `--preload` lines are gone; file stays ≤40 lines with exactly Commands / Key files / Non-obvious patterns / See also sections.
5. Docs sweep: `.claude/docs/validation.md` rows 50–52 updated (`test:handoff-fixtures` → `hooks:selftest`, sandbox-wiring row rewritten for the bunfig preload, `test-handoff-schema-subroutine-contracts.ts` → new name); `.claude/hooks/README.md` `test-hook-syntax.ts` references → `hook-syntax.test.ts` with `bun test` invocation; `.claude/docs/framework-overview.md` lines ~253 and ~542 updated; `.claude/hooks/infrastructure/enforcement/normalize.ts` comment line 112 → new name; `.claude/workflow/orchestrator/parallel.md` lines ~531/559 `bun .claude/hooks/tests/test-*.ts` invocations → `bun test` equivalents; `.claude/extensions/fixture-extension-proof/extension.md` line 8 → new name.
6. `.claude/hooks/checksums.json` regenerated via `.claude/hooks/scripts/generate-checksums.ts` as the last step.
7. `bun run hooks:verify` exits 0 (typecheck, fixtures typecheck, selftest, parity, library scans, image-prop wiring).
8. `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (registered checkout), D7/D8/D10
- `package.json` script graph; `.claude/hooks/scripts/generate-checksums.ts`
- `.claude/hooks/AREA.md` (current), `.claude/docs/validation.md` rows 48–56, `.claude/hooks/README.md`, `.claude/docs/framework-overview.md` lines 250–260 + 540–545
- `learnings/history/2026-09-12-checksums-after-rebase.md`
- Skill `ponytail.md`

## 4. Change list and needed interfaces

- `git rm .claude/hooks/tests/harness/test-harness.ts .claude/hooks/tests/harness/asserts.ts` — only after grep confirms zero importers.
- `package.json`: `hooks:selftest` → `bun test --isolate .claude/hooks/tests`; delete `hooks:test-git`, `test:handoff-fixtures`, `hooks:analytics-contracts`; `hooks:verify:core` loses ` && bun run test:handoff-fixtures`; `framework:verify:core` loses ` && bun .claude/hooks/tests/test-workspace-paths.ts`.
- Docs edits per criterion 5 — update references to renamed files and the new runner; do not rewrite unrelated prose.
- `bun .claude/hooks/scripts/generate-checksums.ts` (verify the script's actual invocation from its header comment) after all other changes.

## 5. Do-not, reasons and exceptions

- Do not regenerate checksums before the last edit — rebase/edit ordering invalidates them (lesson).
- Do not touch `issues/` in the worktree — artifacts live in the registered checkout only.
- Do not delete `scan-*.ts` or `_concurrent-writer-helper.ts` — out of scope, not test files.
- Do not weaken a failing test to make `hooks:selftest` green — a red file returns a mismatch with evidence; exception is a revised brief from B.
- `hooks:verify` runs `hooks:selftest` inside it — if a converted file fails only in the full run (cross-file interaction), that is a real defect to fix, not to skip.

## 6. Ordered steps

1. Grep for remaining `harness/test-harness`/`harness/asserts` importers; `git rm` the two files.
2. Rewire `package.json` per criterion 3.
3. Run `bun run hooks:selftest` — expect green; repair conversion defects surfaced only in the full run.
4. Docs sweep per criterion 5; rewrite AREA.md per criterion 4.
5. Regenerate `checksums.json`.
6. Run `bun run hooks:verify` and the section-7 command.

Advisory size: ~10 files, under 40 turns.

## 7. Commands

`AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria 1–8 with pasted outputs, including the full `hooks:selftest` and `hooks:verify` tails. Fill in below and return the report.

Changed files and reasons: `package.json` (hooks:selftest → `bun test --isolate ./.claude/hooks/tests`; deleted hooks:test-git, test:handoff-fixtures, hooks:analytics-contracts; dropped test:handoff-fixtures from hooks:verify:core and test-workspace-paths.ts from framework:verify:core); `git rm` `.claude/hooks/tests/harness/test-harness.ts` + `asserts.ts` (zero importers); `.claude/hooks/AREA.md` (rewritten, 32 lines, bun:test rule + bunfig preload); `.claude/docs/validation.md` (rows 50–53 + line 56 renamed-file refs, sandbox-wiring row rewritten for bunfig preload); `.claude/hooks/README.md` (5 test-hook-syntax refs → hook-syntax.test.ts + `bun test`); `.claude/docs/framework-overview.md` (lines ~253, ~542); `.claude/workflow/orchestrator/parallel.md` (lines ~531/559 → `bun test` invocations); `.claude/hooks/infrastructure/enforcement/normalize.ts` (comment line 112); `.claude/extensions/fixture-extension-proof/extension.md` (line 8); `.claude/hooks/checksums.json` (regenerated last).
Tests run: `bun run hooks:selftest` → 1430 pass, 0 fail, 107 files, exit 0; `bun run hooks:verify` → exit 0 with the issues/.scripts repair applied (see limitation); `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` → 34 pass, 0 fail, exit 0; `bun run contracts:verify` → `contracts: ok`, exit 0.
Known limitations: `bun run hooks:verify` fails at `hooks:typecheck` on a PRE-EXISTING main defect: `issues/.scripts/lifecycle/run-status-boundaries.ts:204` passes `{ maxAliases: 0 }` to js-yaml `load()`, which `@types/js-yaml` rejects (js-yaml 4.x never implemented the option — dead code). Confirmed failing on the clean base via stash. The one-line fix (drop the option) was applied and verified green, then REVERTED because the akrogon lifecycle forbids `issues/` changes on a leaf branch (`requireCodeOnly`). The fix must land on main separately; until it does, `hooks:verify` is red on main and on this leaf for reasons outside leaf scope. `bun test` must run from the repo root or the bunfig preload silently does not apply (documented in AREA.md). contracts:verify emits pre-existing warnings about malformed outputs_written in test-audit-backlink-portfolio subroutines; they are warnings, not failures.
Unverified criteria: criterion 7 (`hooks:verify` exit 0) verified green WITH the one-line issues/.scripts repair, red without it — blocked by the lifecycle boundary, not by leaf code.
