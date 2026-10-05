# Brief U2b: script writers — fit + regroup loop

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-size-fit-u2b` (detached at the leaf HEAD + U1's landed commit; run `bun install` if `node_modules` is absent).

## 1. Goal

Make the two script-based assignments writers run the size check and regroup before `batch-lane.ts create` (leaf `batch-size-fit`, plan D5, brief criterion 2). `fit` exists on this branch — read `batch-lane.ts` first.

## 2. Numbered acceptance criteria

1. `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: after `atomicWrite(assignmentsPath, ...)` and before the `Bun.spawnSync(batch-lane create)` block, run `batch-lane.ts fit` as a subprocess the same way `create` is spawned (same cwd/env/pipes — mirror the existing spawn call), passing the create-time values via flags (`--objective`, `--log-dir`, `--phase`, `--id-prefix`, `--round`) so the probe byte-matches what create emits. On `reason=context-over-limit batch=<id>`: split that batch's `unit_ids` at its midpoint (units in one batch share `group` because `chunkBatches` never crosses groups — splitting inside a batch keeps that invariant), rewrite `_batch-assignments.yaml` with renumbered sequential `batch_id`s, re-run `fit`. Repeat until exit 0. On `unit-over-limit`, `handoff-over-limit`, `line-over-page`, or any other exit≠0: print the stderr verbatim and `process.exit(1)` (operator case — matches the existing `create`-failure path).
2. `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`: same loop between the `writeFile(assignmentsPath, ...)` and the `execFileSync(BATCH_LANE, 'create', ...)` call, passing its create args as flags (`rendered-review`, round `1`, `repoRooted(objectivePath)`, `LOG_DIR`, `network-rendered-review`, `test-rendered-satellite-batch`). Note `execFileSync` throws on exit≠0 — run `fit` with `Bun.spawnSync` (or `spawnSync`) so refusals are inspectable, matching script 1's shape.
3. Regroup semantics identical in both: bisect the offending batch's unit_ids, renumber `batch_id` 1..N after the split, rewrite the assignments file, re-check. Loop bound: an unsplittable (singleton) batch exits with `unit-over-limit` before looping forever; also add a hard cap (e.g. 32 iterations) that exits 1 with a `batch-size-fit:` prefixed message if ever hit.
4. One real defect demonstration per script is NOT required (doc-level criterion); instead extend each script's existing test file with one case proving an oversize pool gets split into more batches (and the run still reaches `create` with a fitting assignments file): `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` and `.claude/skills/test-audit-satellite-network/test/` — inspect `run-fixtures.ts`/`verify-rendered-review.test.ts` first and put the case where the fixture harness already drives the script. A unit's inject source must be a real fixture file sized so one batch of 2 overflows but each half fits (spec_path/read keys sized ~140-200KB — verify against `PAGE_USABLE` math: unit context + shared overhead < 280,000). If the existing harness cannot inject a sized file without heavy rework, return that as a limitation with evidence instead of building a new harness.
5. Both scripts' existing tests still pass unchanged (no expectation edits).

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` — built `fit` subcommand, flags, refusal line.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `chunkBatches` (~line 776), manifest/assignments writes (~640-660), create spawn (~670-690).
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — batches construction and `create` call (~95-175).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` + `verify-rendered-review.test.ts` — fixture harnesses.
- `.claude/skills/_shared/scripts/context-pages.ts` — `PAGE_USABLE` for sizing math (read-only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns only: the two scripts and the two named test files (test-file edits need a `Test-Change: <path> <what was added; no existing expectation changed>` trailer on the commit — cite no source, adding a case is allowed). Must land first: U1 (landed). Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `batch-lane.ts`, `batch-size-fit.ts`, any subroutine doc, or anything under `.claude/hooks/` — other units own them; exception: a revised brief from A.
- Do not restructure the scripts beyond the fit loop — no refactors, no helper extraction beyond one small local `regroup`/`fitBatch` function per script if clarity demands.
- Do not change the batch semantics `chunkBatches` establishes (group contiguity, stable order).
- Restated: if `fit`'s refusal format differs from this brief, document reality and flag the doc drift to A in the report rather than inventing a parse.

## 6. Ordered steps

1. Read `batch-lane.ts` fit + both scripts' relevant regions.
2. prepare-briefs.ts loop + test case (criteria 1, 3, 4a, 5).
3. prepare-rendered-review.ts loop + test case (criteria 2, 3, 4b, 5).
4. Run each script's existing test file: `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`, `bun test ./.claude/skills/test-audit-satellite-network/test/<relevant>` — plus the changed-tests command in section 7.

Advisory size: ~4 files, under ~40 turns.

## 7. Commands

Changed-tests command (run inside your worktree):

`AKROGON_BASE=0514c5619831d630aac50d1fbf29fa9ee5f07fe4 bun run hooks:parity && bun run contracts:verify`

Plus per-criterion script test runs listed in step 4 — paste outputs.

## 8. Done-when, evidence and report

Done when: both scripts run fit+regroup before create, new test cases pass, existing tests pass, changed-tests command passes. Commit (`feat(batch-size-fit): <what>`, with `Test-Change:` trailer if an existing test file changed), return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
