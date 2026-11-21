# Plan: repair-gate-exits

Seat A, plan.synthesis, 2026-11-21. Repo framework, worktree `/home/ivan/.akrogon/worktrees/framework/repair-gate-exits`, leaf `issues/open/repair-loop-closure/repair-gate-exits`.

## Grounding

- `grounding.index`: absent in this repo — no grounding doc was configured (reported as a gap, not invented).
- Chart sources of truth: `issues/chart/repair-loop-closure/forks/gate-exits.md` (Q6/Q7 + corrections) and `issues/chart/repair-loop-closure/forks/lock-corrections.md` (data-cause and selector corrections).
- `akrogon status repair-gate-exits`: `env_names: []`, no `Missing:` lines; `readiness.yaml` grants/produces/inputs are empty — no credentials, no paid or live launch in this leaf. Grant count lines: none; nothing in this pass consumes a grant.
- `learnings/LESSONS.md` read. No lesson matches this leaf's work.
- Blocked-by leaves are already on this branch: `repairAcceptedByGateRerun`/`boundGateRepairs` and the gate-close `OPERATOR_DISPOSITION` print exist in `advance-phase.ts`; the shared-cause `failed` rule exists in `targeted/failing-checks.md` and `targeted/rendered-review.md` (line 83/105 respectively); `finished-site-review.md` Step 4 carries the operator disposition lanes (upstream-findings-to-operator criterion 2 tests at `failure-path-close.test.ts` lines 575+).

## Read-first list

1. `.claude/workflow/orchestrator/parallel.md` — `### Repair Lane` (steps 1–4 and the direct-lane paragraph), `### Selected-page rewrite` (steps 1–5).
2. `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule` (the two `lists N repair unit(s)` returns).
3. `.claude/hooks/tests/failure-path-close.test.ts` — `seedGate`, `seedRecord`, `writeEnvelope`, `runDecide`, the rerun-with-findings case.
4. `.claude/hooks/tests/batch-lane-fixtures.test.ts` — `createScratchRepo`, `runRepair`, `writeFixture`, `envRef`/`rootRef`, `firstItems`.
5. `.claude/skills/_shared/scripts/batch-lane.ts` — `repair` (lines ~430–630), `validatePartition` (unique membership + output_path collision).
6. `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — Step 4 operator disposition lanes.
7. `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` — Domain Notes: structured `repair` bound to one `repair.path`; objective-only form otherwise.
8. `.claude/skills/dev-assemble-batch/SKILL.md` — `batch.repairs` map (`failing_checks`, `rendered_review`, `site_annotations`).
9. `.claude/skills/_shared/scripts/gate-repairs.ts` — `mapFindings` producer handling.

## Decisions

- **D1. Exits paragraph.** One new paragraph appended inside `### Repair Lane` in `parallel.md`, after step 4's producer-dispatch paragraph (before the direct-lane paragraph). Lead token `Exits by cause.`. Content: a repairs list is never accepted at close; then per-cause exits — page file → the repair batch; shared project file → unit reports `failed` (naming file, line when shown else import and missing behavior), parent dispatches `dev-build-astro` `apply-change` in the objective-only form covering the shared source plus the named workaround reversions (locating any line the worker could not read), rebuild, gate rerun, and the clean rerun supersedes the failed record; upstream producer → the operator disposition and its lane in `finished-site-review.md` Step 4; data cause → operator first establishes which input is wrong (bad writer value → that page's writer correction and review from the start; bad value only in extraction output → parent passes the worker's data file to the operator, who resolves its extraction manifest row and rewrites and syncs that extraction id — no selector exists for a failed assembly template id), then finalize, approved save, build and the gate rerun; proven checker mismatch → `/seed-issue`, the framework fix and a rerun, sanction only as an explicit operator decision scoped to the cited artifact and removed after the fix.
- **D2. Mixed-kind sentence.** One sentence next to Repair Lane step 4: for a unit carrying both `failing_checks` and `rendered_review`, producerless rows join the declared `dev-assemble-batch` group first; the parent derives the filtered envelope without that unit's `rendered_review` entries the same way step 4 derives per producer, dispatches it, rebuilds and reruns, and dispatches `rendered_review` only if the rerun still reports it.
- **D3. Refusal suffix.** Both `lists N repair unit(s)` returns in `checkGateRule` append `; exits by cause: Repair Lane, .claude/workflow/orchestrator/parallel.md`. Outcome unchanged: same refusal, same exit.
- **D4. Criterion-2 boundary test.** New test in `batch-lane-fixtures.test.ts`: a JSON envelope `repairs.dev-assemble-batch.json` (one contested template unit's producerless `failing_checks` entry + one unrelated `rendered_review` `dev-assemble-batch` entry) stages through real `batch-lane.ts repair` with exit 0 and keeps the producerless row as `repair.kind: failing_checks`. Contrast: the same boundary on the unfiltered envelope (contested unit carrying both kinds, same `path`) refuses `unit_ids in more than one batch` — the partition failure D2 exists to avoid.
- **D5. Criterion-3 test.** New case in `failure-path-close.test.ts`: a review close whose latest gate lists one repair refuses, and `outcome.message` keeps `did not accept` and `1 repair unit(s)` and ends with the pointer naming Repair Lane / `parallel.md`. The retired-scope sibling returns share the suffix via the same string.
- **D6. Criterion-1 reading.** Doc paragraph: its observable result is what the stuck session reads — reviewed on the diff against `forks/gate-exits.md` and `forks/lock-corrections.md` (the criterion's own proof). Functional checks kept: every path/step the paragraph names resolves (`finished-site-review.md` Step 4 exists; `parallel.md` Selected-page rewrite steps 1–5 exist; `targeted/apply-change.md` documents the objective-only form; sanctions register at `test-verify/SKILL.md` Step 3 + `_shared/schemas/sanctions.md`). What stays unproven mechanically: prose adequacy, which is the reviewing seat's read. This is not new proof machinery.
- **D7. Waves.** Three units, one wave (disjoint owned paths, no shared test resource, no dependency). Each unit commits its test first, then product changes.

## Condition checks on decisions

- D3 condition "keeps its current text": the test asserts the kept `did not accept`/`N repair unit(s)` strings plus the suffix; a suffix placed before the count or changing the sentence fails it. Condition "outcome unchanged": same test asserts `status: 'refused'` — a suffix that accidentally accepts is caught.
- D3 condition "gate rule's outcome is unchanged": no behavior branches on message text; both returns are the only sites producing this refusal (grep-verified, `advance-phase.ts:833,838`). Existing callers match with `toContain` (`phase-advance-replays.test.ts:2427`, `foundation-split-acceptance.test.ts:473`) so the append stays green.
- D4 condition "without a partition refusal": the contrast run exercises the refusal path the filtered envelope must not hit; a temporary break making `repair` drop producerless entries fails the kept-row assertion (red recorded below).
- D2 condition "renders review only if the rerun still reports it": parent sequencing instruction; cannot be mechanically observed at the batch-lane boundary — the criterion assigns its proof to the boundary staging test, recorded above.

## Interfaces needed

- `decide()` from `.claude/workflow/scripts/advance-phase` (already imported by `failure-path-close.test.ts`) returns `{ status: 'refused', message }`.
- `bun .claude/skills/_shared/scripts/batch-lane.ts repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> <gate-handoff>` — spawned real CLI.
- `parseRepairsEnvelope` accepts `.json` envelopes (`.endsWith('.json')`); entries pass `producer`, `spec_path`, `producer_output_dir` through verbatim.

## Waves

### Wave 1

- **U1 — Exits paragraph (D1, D2).** Owns `.claude/workflow/orchestrator/parallel.md`. Proves criteria 1 (review-read diff) and the doc half of criterion 2.
- **U2 — Refusal suffix (D3).** Owns `.claude/workflow/scripts/advance-phase.ts` and the new case in `.claude/hooks/tests/failure-path-close.test.ts`. Proves criterion 3.
- **U3 — Boundary test (D4).** Owns `.claude/hooks/tests/batch-lane-fixtures.test.ts` (new test + one-line header scope note). Proves the mechanical half of criterion 2.

No agent or human doc affected beyond `parallel.md` itself.

## Per-criterion proof

1. **Criterion 1 (exits paragraph).** Proof: reviewing seat reads the diff against `forks/gate-exits.md` and `forks/lock-corrections.md` (locked in the criterion). Plan-side function checks: the paths/steps the paragraph names exist today (checked in this pass); the paragraph is appended inside `### Repair Lane`. No mechanical test; size seconds; rerun trigger: any edit to the paragraph.
2. **Criterion 2 (mixed-kind staging).** Proof: `bun test --timeout=30000 ./.claude/hooks/tests/batch-lane-fixtures.test.ts` — new test stages the derived envelope through `batch-lane.ts repair`, exit 0, producerless `failing_checks` unit kept. Catches: a partition/collision refusal (the real failure a stuck `repair` dispatch hits) and loss of the producerless row. Size seconds. Rerun trigger: any change to `batch-lane.ts` repair/grouping or the sentence in `parallel.md`.
3. **Criterion 3 (refusal pointer).** Proof: `bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts` — new case asserts refused close keeps `did not accept ... N repair unit(s)` and ends with the pointer. Catches: a suffix dropped, reordered, or breaking the kept text; also catches the acceptance changing (status still `refused`). Size seconds. Rerun trigger: any edit to `checkGateRule`.

Whole-run verification after product changes: `bun run hooks:verify` and `bun run hooks:typecheck` (design "Verification").

## Test records

- T3 (criterion 3, `failure-path-close.test.ts` new case `gate: a repairs refusal keeps the repair-unit text and ends with the Repair Lane pointer`): red on unproducted main — `bun test --timeout=30000 ./.claude/hooks/tests/failure-path-close.test.ts`, 30 pass / 1 fail; the new case fails only on the pointer (`Expected to contain: "Repair Lane"`, received `gate review did not accept: .../repairs.json lists 1 repair unit(s)`); the kept-text and `refused` assertions hold. `check plan-t3-refusal: 1`.
- T2 (criterion 2, `batch-lane-fixtures.test.ts` new case `dev-assemble-batch repair stages the filtered envelope and keeps the producerless row`): the staged-envelope boundary already exists; the criterion locks the parent's derivation (D2). Green baseline — `bun test --timeout=30000 ./.claude/hooks/tests/batch-lane-fixtures.test.ts`, 21 pass / 0 fail. `check plan-t2-boundary: 0`.
- T2 contrast (the product failure the test's exit-0 assertion catches): `batch-lane.ts repair` run on the unfiltered envelope (contested unit carrying both `failing_checks` and `rendered_review`, same `path`, plus the unrelated review entry) refuses `batch-lane: unit_ids in more than one batch: services-drain-cleaning`, exit 1 — the partition refusal D2's filtered envelope avoids. Contrast was a scratch-repo ad-hoc run, discarded.
- T2 temporary break (the kept-row condition): `batch-lane.ts` `repair` patched to drop producerless entries (`entry.producer !== 'operator' && entry.producer !== undefined`) — the new test fails `one batch, two repair units: ["about"]`; break reverted, test green (1 pass) and `git diff` clean. Discard output: `(fail) dev-assemble-batch repair stages the filtered envelope and keeps the producerless row`.
