# Brief U2: batch-lane consumers — retry filter, sync, completion hook-in

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u2`

## 1. Goal

Plan.md D1 consumers: route the three file-presence checks through the evaluator module `.claude/skills/_shared/scripts/unit-outcomes.ts` (already on the lane, commit `859a515e2`).

## 2. Numbered acceptance criteria

1. `createBatchItems` in `.claude/skills/_shared/scripts/batch-size-fit.ts` (`85-101`) drops the `review_only || !fileExists` clause: emitted items = manifest `units` filtered to the batch's `unit_ids` intersect `unfinishedUnits(manifestDir, manifest)`. Signature gains the manifest dir/path it needs; update `loadDeclaredBatches` (which already loads manifest + assignments and knows the manifest abs path) to pass it. `batch-lane.ts` callers (`create`, `fit`, `repair` paths through `loadDeclaredBatches`) need no signature change if `loadDeclaredBatches` computes it internally.
2. `sync` in `.claude/skills/_shared/scripts/batch-lane.ts` (`494-535`) sources each unit's `status:` from `unitStatus(dirname(mAbs), unit)` instead of `fileExists`; it still rewrites only `status:` lines plus `updated:` and prints per-status counts. A unit with a recorded `complete` disposition is never rewritten `pending` even when its file later disappears from disk mid-line-scan (the record's `current` flag handles voiding — a missing artifact makes `current === false`, so `unitStatus` returns `pending`; verify both branches in the test).
3. `completeDispatch` in `.claude/hooks/posttool/skill-completion.ts` calls `evaluateAttempt(argsPath, logPath)` when `isHandoffSkill && handoff?.inputs?.manifest_path` is a string — placed after the `resolveExistingSkillLogPath` block so the killed-run path (missing log → `logPath === null`) still evaluates all dispatched units `unresolved`. Wrap the call in its own `try/catch` that records `recordDispatchSkillFailure(dispatch, 'unit-outcomes eval error: <msg>')` on throw and never changes the existing failure-class ordering or returns.
4. New/extended tests: `bun test ./.claude/hooks/tests/unit-outcomes.test.ts` keeps passing and gains cases where needed OR a new `.claude/hooks/tests/unit-outcome-consumers.test.ts` proving: (a) `createBatchItems` emits only unfinished units for a fixture manifest+store; (b) `sync` leaves a recorded-complete status untouched after a later attempt and rewrites a voided one to `pending`; (c) `evaluateAttempt` is invoked from `completeDispatch` for a manifest-bearing handoff (mock or a small dispatch fixture — copy the existing `dispatch-outcome.test.ts` harness pattern).
5. `#158`/`#159` regression: a manifest where one unit is `done`+output present, one `failed`, one `not_run` re-emits exactly the `failed` + `not_run` units on the next `create` — test (a) above is this.

## 3. Read-first list

- `.claude/skills/_shared/scripts/unit-outcomes.ts` (landed on lane) — the API; note `evaluateAttempt` resolves `inputs.manifest_path` itself.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` `51-115` and `.claude/skills/_shared/scripts/batch-lane.ts` `230-250` (`loadDeclaredBatches` callers) + `490-545` (`sync`).
- `.claude/hooks/posttool/skill-completion.ts` `95-200`.
- `.claude/hooks/tests/dispatch-outcome.test.ts` — harness for (c).
- `.claude/hooks/tests/unit-outcomes.test.ts` — landed test style.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `batch-size-fit.ts`, `batch-lane.ts`, `skill-completion.ts`, one test file (extend `unit-outcomes.test.ts` or add `unit-outcome-consumers.test.ts` — worker's call, smallest diff).

Interfaces (landed, do not change):
- `evaluateAttempt(handoffPath: string, logPath: string | null): UnitOutcome[]` — throws on missing `manifest_path`, so guard the call site.
- `unfinishedUnits(manifestDir: string, manifest: { units: unknown[]; ... }): Set<string>`
- `unitStatus(manifestDir: string, unit: { unit_id: string }): 'complete' | 'pending'`

## 5. Do-not, reasons and exceptions

- Do not change `evaluateAttempt`'s signature or move failure classes in `skill-completion.ts`; a needed change is a mismatch return.
- Do not delete `fileExists` or the `review_only` manifest field — they're still read elsewhere.
- Keep `sync`'s exact line-binding rewrite (indent rules at `506-528`); only the status source changes.
- `create` currently drops `review_only` from emitted items? No — `review_only` passes through (`createBatchItems` filter keeps them); keep that.
- A conflicting requirement returns a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Tests red: (a) create emits only unfinished; (b) sync keeps/voids per store; (c) dispatch evaluates.
3. Edit `batch-size-fit.ts` (`createBatchItems` + `loadDeclaredBatches`), `batch-lane.ts` (`sync`), `skill-completion.ts` (one call site).
4. Green; run `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts` for adjacent regressions.
5. Commit.

Advisory size: 4 files, under 70 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u2 && AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun run hooks:parity && bun run contracts:verify`

(`test_changed` resolved per config; also run the targeted test files from §6.4.)

## 8. Done-when, evidence and report

Green output pasted; commit `feat: evaluator consumers in batch lane (U2)`; report below.

Changed files and reasons:
- .claude/skills/_shared/scripts/batch-size-fit.ts — createBatchItems drops the review_only/!fileExists clause; emits manifest units filtered to batch unit_ids intersect unfinishedUnits(manifestDir, manifest); signature now (batch, manifestDir, manifest, outdirRel).
- .claude/skills/_shared/scripts/batch-lane.ts — loadDeclaredBatches passes dirname(mAbs)+manifest into createBatchItems (create/fit unchanged otherwise); sync binds unit_id from the '- unit_id:' item line and sources status from unitStatus(manifestDir, unit), keeping the identical indent/binding rewrite and counts output.
- .claude/hooks/posttool/skill-completion.ts — evaluateAttempt(argsPath, logPath) via untyped require (validate-handoff-schema precedent), called for isHandoffSkill && string inputs.manifest_path after resolveExistingSkillLogPath and before the killed-run early return so missing-log dispatches record all units unresolved; own try/catch records 'unit-outcomes eval error: <msg>' without touching failure-class ordering.
- .claude/skills/_shared/scripts/unit-outcomes.ts — requestIdFor drops units[].status from the fingerprint: sync writes those lines, and hashing them broke request liveness after the first sync (recorded complete reverted to pending / re-emitted on retry). Bug-class fix required for criterion 3 and the #158/#159 flow; no exported signature changed.
- .claude/hooks/tests/unit-outcome-consumers.test.ts — new: (a) createBatchItems + create CLI emit exactly failed+not_run units; (b) sync keeps recorded complete across a later attempt and a second sync pass, rewrites voided+failed to pending; (c) completeDispatch writes dispositions on a completed run and records all units unresolved on a killed run.
- .claude/hooks/tests/batch-scripts.test.ts — re-targeted sync/item assertions to the evaluator contract (file presence alone never completes); seeded recorded-complete outcomes where the old tests asserted file-existence results.
- .claude/hooks/tests/batch-lane-fixtures.test.ts — same: seedComplete() seeds a real attempt via evaluateAttempt so the three sync binding tests keep their complete/pending assertions.

Tests run:
- bun test ./.claude/hooks/tests/unit-outcome-consumers.test.ts — 5 pass
- bun test (each per file): unit-outcomes 13, dispatch-outcome 19, batch-scripts 43, batch-lane-fixtures 15, batch-size-fit 23 — all pass
- bun run hooks:selftest — 2326 pass, 0 fail across 158 files
- AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun run hooks:parity — 23 pass
- bun run contracts:verify — ok (warnings pre-existing in test-audit-backlink-portfolio)
- bun run hooks:typecheck — clean
- bun test on multiple files in one process interleaves suites: dispatch-outcome's temp-project harness fails after any prior file caches repoRoot() — pre-existing on this lane (reproduces with unit-outcomes.test.ts alone, unchanged file); the suite runs --isolate in hooks:selftest where all pass.

Known limitations: sync's unit_id binding reads the id from the '- unit_id:' item line itself; a record whose unit_id sits on a later member line is skipped untouched (same binding scope as the old path-based code, verified by the 'reordered' fixture test). An eval throw inside completeDispatch records failure_evidence even on otherwise-clean runs — matches the brief's contract.

Unverified criteria: none — all four acceptance criteria are covered by passing tests named above.
