# Brief 2 — single-input renames + folds into existing owners

## 1. Goal

Rename/fold 12 input files to their owner names per plan D2. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/remaining-module-tests`. Paths relative to `.claude/hooks/tests/`.

## 2. Acceptance criteria

1. Renames (git mv equivalent — content unchanged except import-path fixes if needed):
   - `batch-prep-enforcement.test.ts` → `validate-parallel-execution.test.ts` (verify it exercises `validate-parallel-execution` first; if it exercises a different module, name after that module instead and note it)
   - `context-embed-top-level-subroutine.test.ts` → `context-embed.test.ts`
   - `declared-output-window.test.ts` → `declared-output.test.ts`
   - `deliverable-verification-lifecycle.test.ts` → `deliverable-verification.test.ts`
   - `engine-v2-smoke.test.ts` → `engine.test.ts`
   - `git-signal-queue.test.ts` → `git-signals.test.ts`
   - `handoff-extraction.test.ts` → `handoff.test.ts`
   - `handoff-fixtures.test.ts` → `validate-handoff-fixtures.test.ts`
   - `manifest-enforcement-batch.test.ts` → `manifest-enforcement.test.ts`
2. Folds into existing owner files (append cases, dedupe imports):
   - `library-injection-regressions.test.ts` → `library-injection.test.ts`
   - `phase-sequence-done-log.test.ts` → `phase-actor.test.ts` (verify import target; if it exercises a different module, use that module's name and note it)
3. Every assertion preserved; input filenames gone; each owner passes `bun test`.
4. Same hygiene rules as brief-1: bun:test, `cwd` on spawns, explicit timeouts on spawn-heavy files, `resetHookState()` where applicable, no deleted-harness imports, no `process.exit`, no checkout-cwd hook spawns.

## 3. Read-first list

- `issues/open/hook-test-consolidation/remaining-module-tests/plan.md` (D2, D5, D6)
- The 12 input files + the 2 existing owner files
- `.claude/hooks/tests/harness/index.ts`, `harness/run-hook.ts`
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Same as brief-1 section 4.

## 5. Do-not

Same as brief-1 section 5: no source changes, no dropped assertions, no sibling files, no banned patterns; mismatch → return evidence.

## 6. Ordered steps

For each mapping: verify the exercised module from imports/spawn targets → rename or fold → `bun test` green → next. Advisory: ~14 files, under 56 turns.

## 7. Commands

`AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775` then `bun run hooks:parity && bun run contracts:verify` at the end. Per-file: `bun test .claude/hooks/tests/<owner>.test.ts`.

## 8. Done-when, evidence and report

All 12 inputs folded/renamed, owners green, mapping recorded.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
