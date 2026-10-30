# Review A — phase-leave-retention (initial)

Base: `ff57722f3be05ed151c1a18a588079aba23ac9cd` (AKROGON_BASE). Reviewed head: `c3a99a6054`.

Judged against plan.md D1–D10, brief done-criteria 1–5, design exclusions, report.md.

## Diff inspection (product)

- `deleteBlueprintPhaseRecords(state, blueprint, phases, nextPhaseName)` — matches D1:
  `keep = slotRetention(phases, nextPhaseName)` via `computePhaseSlots`, `walk` from `phases`;
  dispatch + attempt records deleted by handoff attribution gated on
  `sameBlueprintIdentity` (different-blueprint records untouched); residue classes deleted by
  own `phase ∈ walk − keep`; `residue_acceptances` by phase or by post-sweep problem
  absence; singular `pending_verification_gate` covered. Return contract (deleted
  `skill_dispatches` keys) unchanged.
- Call sites — `advance-phase.ts:922`, `posttool-core.ts:474`,
  `resolveCheckpointGate` (:463) each pass the full `phases` and `advancement.to`; the
  `completed` guard is intact at all three sites.
- TTL arm — inside `pruneSkillDispatches` after the dispatch loop (D5): horizon
  `preserved_at + TTL <= now`, attribution via widened `blueprintHandoffPhase`, guards on
  live `skill_dispatches[dispatch_id]` and `hard_breaks` facts naming the dispatch; empty
  map deleted. A same-tick-expired dispatch correctly does not guard (loop deletes it first).
- `record-design-step.ts` — live `skill_dispatches` match first, else latest attempt by
  `opened_at` (reduce, not first-match); log row shape, evidence precondition and exit
  codes unchanged. `matches()` reuse keeps normalization identical to before.
- `run-satellite-live-replay.ts` — `beforeAdvance?: () => void` invoked immediately before
  `advanceChecked` (D7); `recordStep` body lifted verbatim into module-scope
  `recordDesignStep` shared by the closure and exported `recordDesignSteps`; only the
  design wave passes `beforeAdvance` over `prep.design_handoffs`; the other two
  `runBatchPhase` callers unchanged; plan/display-copy record points untouched;
  `dispatchOutcome` untouched.
- Design exclusions held: `enterBlueprintChecked` still deletes dispatch records only
  (D9 recorded as limitation); `deferred_progressions` untouched; `preserveAttemptRecord`
  still serves its open-phase callers; no cold archive, no caps, no `.env` access.

## Diff inspection (tests)

- C1: three `leave:` cases drive each real boundary (`decide`, `processProgression` via
  `hookCompletion`, `resolveCheckpointGate` via `runApprove`) over scratch state; every
  swept class asserted gone for departing + two outside-slot phases, present for the new
  slot and for `phase: 'unknown'` residue; orphan-acceptance problem-id path covered.
- C2: `completed` keeps every seeded class; `runEnter` writes the receipt naming the final
  dispatch and deletes dispatch records as before.
- C3: eight cases — missing/unparsable/direct handoff deleted, blueprint-attributed kept,
  both sides of the horizon, live-window and hard-break guards with their negatives.
- C4: pre-existing supersession/retry/residue-verdict suites unchanged and green.
- C5: CLI live/latest-attempt cases at the spawn boundary; seam case over a real scratch
  walk proves rows land while `readWorkspacePhase` still reports the design phase and a
  post-advance rerun logs `elapsed_ms: null` — the ordering contract itself.
- All rewritten assertions assert the new contract (delete not preserve); none mock the
  unit under test.

## Verification evidence

- `check final-criteria: 0` — 145/145 on the reviewed head (decisions,
  close-attempt-records, lifecycle-prune, record-design-step-timing).
- `check final-replays: 0` — 87/87 on the reviewed head (phase-advance-replays,
  step-commit-retry-ownership, residue-verdicts, satellite-live-replay-batch-phase).
- `akrogon verify` — green on `c3a99a6054` (receipt printed
  `verify leaf c3a99a6054…: green`); `checks` satisfied on the reviewed head.
- Red-first evidence recorded in plan.md with kept run-check logs; post-correction green
  runs (`check u1-verify2`, `check u4-verify`, `final-*`) all on the reviewed head's inputs.

## Docs

No `AREA.md` changed in this diff. `docs/`, `CLAUDE.md`, `README.md` and all three
`AREA.md` files contain no mention of `attempt_records`, `preserveAttemptRecord`,
`deleteBlueprintPhaseRecords`, the prune pass or the TTL — no documented behavior changed.

## Findings

None. No Fix, no Nit carried to a lesson alone.

## Verdict

`ready`
