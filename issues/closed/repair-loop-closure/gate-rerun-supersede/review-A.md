# Review A: gate-rerun-supersede (check.review)

Base: 63828a52f3 · Reviewed head: d1475ea17a (4 commits incl. test commit f5e4146c81) · Verdict: **nits**

## Scope reviewed

Full diff `63828a52f3..HEAD`: `advance-phase.ts` (+94/-23), `batch-lane.ts` (+5/-3), `hook-state-tracking.ts` (+3/-1), `satellite-trial-ledger.ts` (export), 5 test files. Read: plan.md incl. Implementation notes, brief.md, design.md, implementation/report.md + worker reports, live code around every touched function.

## Verdict detail

All five done-criteria have tests shown red at plan.synthesis (recorded in plan.md with check-log paths) and green on HEAD (`check-lane-tests` 157 tests, `check-lane-reg` 252, `check-lane-typecheck`, `akrogon verify` receipt green). Proof commands match plan.md; no planned test skipped or re-run stale.

Judgments:

1. `repairAcceptedByGateRerun` ordering is correct: `liveHit` first (clean rerun of the repair worker still supersedes generically), gate-rerun path second, attempt scan third; non-repair records take zero new paths.
2. Frozen-basename rule, null-handoff fail-closed (entry, candidate, origin), origin via `envelope.gate_handoff_id`, same skill/scope/route vs origin, `candidateClear`, bound `repairs: []` — all present and match design.
3. The `postClose.every` window vs the sketch's `.some` is correct for the committed C3c/C3d battery: `.some` advances the close while a different producer's success or an unresolvable record sits in the window. Recorded in plan.md Implementation notes. Repair siblings are excluded so multi-batch rounds don't self-poison — reasonable, inherited, not independently tested (worker-declared limitation, fine).
4. `triageRefusals`' `replaced` set calls `recordSuperseded`, so superseded repair records' leftovers go stale automatically (C1 proves: leftover seeded, `residue_acceptances` empty). Hard-break path verified by C3f: gate loop excuses the record via supersession, triage still refuses with `hard-break` in the message.
5. `boundGateRepairs` is verbatim extraction; `checkGateRule`'s refusal text and tried-list unchanged.
6. `finalizeDispatch`: conditional stamp matches criterion 4; the single production caller (`skill-completion.ts:824`) always passes an outcome.
7. Frozen copy: `<gateid>.<basename>` in `dirname(rAbs)` (the UNBOUND-validated receipt dir), `copyFileSync` of post-validation bytes, both `manifestRel` sites repointed, `batchesAbs` untouched, source never rewritten. Refusal order preserved (MISMATCH → UNBOUND → copy → LOG_*).
8. Doc check: `parallel.md` Batch Scripts + Repair Lane text stays true — `<repairs>` remains "the gate run's bound receipt" the caller passes; `manifest_path` of emitted handoffs is documented nowhere the diff makes stale. No `AREA.md` touched.
9. Grant/count audit: 3 worker runs, no paid-session commands, no credentials; consistent with check logs and state.

## Nits

N1 — `batch-lane.ts`: the `copyFileSync` runs before the gate-log checks (`GATE_LOG_MISSING`/`GATE_LOG_HALTED`), so a refused call leaves a stray `<gateid>.<basename>` file in the receipt dir. Deferred: inert (no reader scans non-`repairs.json` basenames; the design's placement after UNBOUND is deliberate — MISMATCH/UNBOUND run before it) and moving it would only change litter timing. Promotion evidence: a scenario where a stray frozen copy causes a wrong read — none found; `gateReceiptDirs` consumers read `repairs.json` only.

N2 — `hook-state-tracking.ts`: a caller passing `outcome === undefined` against an already-stamped record now keeps the first stamp where the old code restamped. Deferred: the one production caller always passes an outcome, test callers with `undefined` create fresh records (no stamp yet), so no behavior difference is reachable today; the new semantics (don't restamp when nothing changed) are the consistent direction. Promotion evidence: a real caller invoking `finalizeDispatch` without an outcome on a completed record.

No Fixes. No operator actions. No lesson lines applied or found.
