# phase-leave-retention — execution plan (slot A, plan.synthesis)

## Context

`.hook-state.json` grows without bound (#476 measured 10.6 MB): `deleteBlueprintPhaseRecords`
(`hook-state-checkpoint.ts:723`) preserves every leaving dispatch record into append-only
`attempt_records` (`preserveAttemptRecord`, `hook-state-tracking.ts:401`) and nothing ever
deletes attempts or phase residue. Every reader of that history needs it only while its phase
is open or its window has a live retry. Design fork `phase-history.md` Q3=3a locks the rule:
leave deletes, the one-hour TTL prunes unattributed attempts, design-step timing moves before
the phase closes.

Read-first: `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`,
`.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`deleteBlueprintPhaseRecords`,
`advanceFromChecked`, `resolveCheckpointGate`, `enterBlueprintChecked`),
`.claude/hooks/infrastructure/hook-state-tracking.ts` (`preserveAttemptRecord`,
`pruneSkillDispatches`, `blueprintHandoffPhase`, `DECLARED_OUTPUT_WINDOW_TTL_MS`),
`.claude/hooks/infrastructure/hook-state-core.ts` (HookStateData shapes),
`.claude/hooks/infrastructure/residue-triage.ts` (attribution: own `phase`, problem id,
handoff file), `.claude/workflow/scripts/advance-phase.ts` (`decide` leave block ~:923),
`.claude/hooks/posttool/posttool-core.ts` (`checkedProgression` leave block ~:475),
`.claude/workflow/scripts/run-satellite-live-replay.ts` (`runBatchPhase` :820, `runDesignPhase`
:935, `recordStep` :977, `advanceChecked` :465),
`.claude/skills/design-satellite-homepage/scripts/record-design-step.ts`,
`learnings/LESSONS.md`.

## Acceptance criteria and observations

Each criterion names the real boundary, before → after, the product failure it catches, and
the command that observes it. All proof sizes: seconds (bun:test over seeded scratch state;
no model launch, no live replay).

### C1 — leave deletes the leaving phase's history and every outside-slot walk phase's

Boundary: `deleteBlueprintPhaseRecords` inside the progression write, driven through all three
leave call sites. Before: hook state holds dispatch records, attempt records, triage problems,
residue acceptances, hard-break facts, pending findings (`pending_verification_gates` +
singular `pending_verification_gate`), effort failures, and gate runs for the leaving phase P
and for another walk phase Q outside the new slot; items for the new slot N and a non-walk
(`phase: 'unknown'`) problem exist too. After: P and Q items are gone, N items and the unknown
problem remain. Failure caught: unbounded residue growth across closes (the #476 mechanism),
and over-deletion that would strip the phase just entered.

Proof: new cases in `.claude/hooks/tests/phase-advance-decisions.test.ts` driving
`decide` (checked advance), `processProgression` via `hookCompletion` (posttool auto-advance),
and `resolveCheckpointGate` (checkpoint approval) in-process over seeded scratch state —
`bun test --isolate .claude/hooks/tests/phase-advance-decisions.test.ts`. Rerun trigger:
any change to `deleteBlueprintPhaseRecords`, the three call sites, or attribution helpers.

### C2 — `completed` transition keeps final-phase records; walk receipt produced as before

Boundary: same leave block guarded on `advancement.to !== 'completed'`, then
`enterBlueprintChecked` writing the receipt from surviving records. Before: records for the
last phase live in `skill_dispatches`. After: transition to `completed` leaves them; the next
walk's enter writes `walks/.../*.json` naming them, then deletes dispatch records as today.
Failure caught: the receipt losing its dispatch rows (enters with `dispatches: []` →
`buildWalkReceipt` returns null → no receipt file).

Proof: same test file — `decide` on the last phase asserts every seeded class survives,
then `runEnter` on a second blueprint asserts `receiptPath` and the receipt contents.
`bun test --isolate .claude/hooks/tests/phase-advance-decisions.test.ts`.

### C3 — TTL arm deletes unattributed expired attempts; guards keep retry and hard-break cases

Boundary: `pruneSkillDispatches(state, now)` in `hook-state-tracking.ts`, reached through any
pruning write (`claimDispatch`). Before: `attempt_records` only ever grows. After: an attempt
whose `preserved_at + DECLARED_OUTPUT_WINDOW_TTL_MS <= now` is deleted when its handoff file is
missing, unparsable, or not blueprint-mode (no blueprint phase); it is kept while a live
`skill_dispatches` record holds its `dispatch_id` window or a standing `hard_breaks` fact names
its dispatch; it is kept while attributed to a blueprint phase; the `>` horizon boundary keeps
it. Failure caught: the same unbounded map through a second path (denial retirements, TTL
expiry, window-close preservation), and a retry losing predecessor page ownership
(`resolveRetryTransfers`) or a hard break losing its replacement evidence.

Proof: new cases in `.claude/hooks/tests/lifecycle-prune.test.ts` through the file's existing
`pruneAt(now)` tick — `bun test --isolate .claude/hooks/tests/lifecycle-prune.test.ts`.

### C4 — open-phase readers keep their results

Boundary: supersession and hard-break replacement readers inside an open phase. Existing tests
already prove it: `close-attempt-records.test.ts` supersession cases (rewritten in this leaf to
the delete contract, same assertions where they name open-phase reads),
`residue-verdicts.test.ts` (`hardBreakReplaced` parses handoffs and skips unreadable records),
`step-commit-retry-ownership.test.ts` (`resolveRetryTransfers` over live attempts).
No new test; the leaf's only change to these paths is what the sweep deletes at close, and
sweep deletion cannot run while the phase is open (traced: the sweep exists only inside the
progression write that closes the slot). Commands: `bun test --isolate` on those three files.

### C5 — record-design-step logs real elapsed from live or attempt records; caller logs pre-advance

Boundary 1: `record-design-step.ts` CLI. Before: it reads `attempt_records` only, first match
(not latest), never `skill_dispatches` → live dispatch records log `elapsed_ms: null`. After:
live record wins; else the latest attempt for the handoff (max `opened_at`); else null.
Failure caught: design-log rows losing elapsed for every step whose record is still live —
which is every step once U4's pre-advance step runs — plus a replaced attempt masking the
latest timing.

Boundary 2: the homepage caller's pre-advance step. Before: `runDesignPhase` records design
steps after `advanceChecked` (~:1094) inside `runBatchPhase` (~:875). After: an exported
module-scope `recordDesignSteps(emit, paths, networkId, handoffsDir, files)` invoked through
a new optional `beforeAdvance` on `runBatchPhase`, so rows land while the records are still
live. Failure caught: the post-close read returning null elapsed for every design step —
the ordering regression this leaf would otherwise introduce.

Proof: new file `.claude/hooks/tests/record-design-step-timing.test.ts` —
(a) CLI cases: seeded `skill_dispatches` (live) and two `attempt_records` (latest wins) under
a scratch `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`, script run via `Bun.spawnSync`, rows
read from `DESIGN_LOG_PATH`;
(b) seam case: `consumerPaths` + `bootstrapWorkspaceState` scratch walk (`.claude` symlinked),
seeded records for three handoffs (live, attempt-only, a third seeded before advance),
`recordDesignSteps` run over two, assert rows written while `readWorkspacePhase` still reports
`network-homepage-design` and elapsed is non-null; then `advanceChecked` over a seeded
manifest + unit outcomes, assert phase advanced; re-run the step on the third handoff and
assert `elapsed_ms` null. `bun test --isolate .claude/hooks/tests/record-design-step-timing.test.ts`.
Rerun trigger: any change to the replay design lane, `record-design-step.ts`, or leave
deletion semantics.

## Decisions

- D1 `deleteBlueprintPhaseRecords(state, blueprint, phases, nextPhaseName)`: computes
  `keep = slotRetention(phases, nextPhaseName)` internally and the walk set from `phases`;
  deletes dispatch + attempt records by handoff attribution (matching blueprint, blueprint
  mode, `phase ∉ keep`), and `triage_problems`, `hard_breaks`, `effort_failures`,
  `pending_verification_gates`, singular `pending_verification_gate`, `gate_runs` by own
  `phase ∈ walk − keep`; `residue_acceptances` by own `phase` or by deleted `problem_id`.
  Callers replace the per-departed loop with one call: `advance-phase.ts` decide
  (`phaseResolution.phases`, `advancement.to`), `posttool-core.ts` (`progression.phases`),
  `resolveCheckpointGate` (`phaseResolution.phases`). The `completed` guard stays.
- D2 Handoff-read bound: `parseHandoffFile` is already called per record by
  `blueprintHandoffForRecord`/`blueprintHandoffPhase` today — same cost class inside the same
  mutation family. Bound for a large legacy state: one read per `skill_dispatches` record plus
  one per `attempt_records` entry on every leave, and per prune pass at most one read per
  attempt past the TTL horizon; a one-time O(total attempts) scan lands on the first
  post-upgrade mutation. No cache added — the scan is bounded by state size itself.
- D3 Effort failures: deleted with the sweep (design's open question resolved — readers:
  `pendingRefusals` in `advance-phase.ts` reads only the closing phase; `stillWaiting` in
  `recheck-completion.ts` names replays inside the still-open phase; `verification-gate-failure`
  would otherwise block every future spawn of the skill on stale residue). `deferred_progressions`
  has no phase attribution and is excluded by the brief's class list — stays.
- D4 `preserveAttemptRecord` stays for its open-phase callers (retry replacement, denial
  retirement, dispatch TTL expiry in `pruneSkillDispatches`); the leave path stops calling it.
- D5 TTL arm placement: inside `pruneSkillDispatches`, after the dispatch loop (an attempt's
  guard is a *live* record — a same-tick-expired dispatch does not guard). Attribution check:
  `parseHandoffFile(attempt.handoff_path)?.handoff` with `mode === 'blueprint'` and
  `typeof phase === 'string'` → attributed, kept for its own walk's sweep; anything else →
  deletable subject to the two guards (`state.skill_dispatches?.[attempt.dispatch_id]`,
  `hard_breaks` fact with `dispatch === attempt.dispatch_id`).
- D6 record-design-step reads: `skill_dispatches` first (match by handoff path —
  `matches()` extended to dispatch records), then `attempt_records` latest by `opened_at`;
  elapsed `completed_at - opened_at` when both present, else null. Log row and exit codes
  unchanged.
- D7 Pre-advance seam: `runBatchPhase(…, beforeAdvance?: () => void)` invoked immediately
  before `advanceChecked`. `runDesignPhase` moves its post-advance `recordStep` loop into
  that callback; `recordStep` lifts to module scope as `recordDesignSteps(emit, paths,
  networkId, handoffsDir, files)` (the loop over `prep.design_handoffs`, reading each doc for
  site + repair flag — same body, same log destination). The other two `runBatchPhase`
  callers (content-writing :1597, rendered-review :1786) pass nothing — unchanged.
- D8 `phase: 'unknown'` (and any non-walk phase field) is untouched by the sweep — it is not
  a walk phase (design C F2).
- D9 Legacy `enterBlueprintChecked` re-entry deletes dispatch records after writing the
  receipt but sweeps no residue class — out of the leaf's owned surface; recorded as a
  standing limitation (completed-walk residue persists until that walk's handoff files are
  gone, then TTL arm for attempts; residue classes carry no TTL).
- D10 Updated existing assertions ride in the same test commit as the new cases where they
  assert the new contract and fail at base (attempt-preservation expectations in
  `phase-advance-decisions.test.ts`, `phase-advance-replays.test.ts`,
  `close-attempt-records.test.ts` rewrite). Existing tests asserting mid-phase preservation
  (`step-commit-retry-ownership` attempt counts, `slot-dispatch` denied seeding,
  `phase-advance-decisions` refused-close retentions) stay unchanged — reconciliation and
  replacement preserves are untouched.

## File/criterion checklist (waves)

Wave 1 (3 units, disjoint owned paths, no shared test resource):

- W1-U1 — sweep at all leave sites (C1, C2)
  - Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`,
    `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/posttool/posttool-core.ts`,
    `.claude/hooks/tests/phase-advance-decisions.test.ts`,
    `.claude/hooks/tests/phase-advance-replays.test.ts`,
    `.claude/hooks/tests/close-attempt-records.test.ts`.
- W1-U2 — TTL arm (C3)
  - Owns: `.claude/hooks/infrastructure/hook-state-tracking.ts`,
    `.claude/hooks/tests/lifecycle-prune.test.ts`.
- W1-U3 — elapsed reads (C5 boundary 1)
  - Owns: `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts`.

Wave 2 (1 unit):

- W2-U4 — pre-advance seam (C5 boundary 2). Needs W1-U1 (post-advance null proof) and
  W1-U3 (live elapsed) landed for its criterion to observe green.
  - Owns: `.claude/workflow/scripts/run-satellite-live-replay.ts`,
    `.claude/hooks/tests/record-design-step-timing.test.ts` (new, committed in the test
    commit ahead of all product code).

Docs affected: none (behavioral contract change internal to hook state; AREA.md files stay
accurate — recorded in one line per rule).

## Condition → decision → case (red-first)

- C1 keep-condition (new-slot items survive; violation: sweep reaches into `keep`): case =
  C1 tests assert sx/s4 items intact. Red at base shown by violation-simulating temporary
  edit — an extra `deleteBlueprintPhaseRecords(state, blueprint, 'sx')` in decide — run once,
  output recorded, edit discarded.
- C1 delete-condition: red at base naturally — attempt records and residue are never deleted
  today.
- C2 exemption (violation: delete runs on `completed`): red shown by a temporary edit removing
  the `advancement.to !== 'completed'` guard in `advance-phase.ts:923`, run once, reverted.
- C3 delete-condition: red at base naturally (`attempt_records` never pruned). Guards
  (live-window, hard-break, attributed, under-horizon): keep-assertions stand on the new
  predicate; violation cannot be simulated on absent code — traced: the arm exists only inside
  `pruneSkillDispatches` and the delete cases prove the predicate engages.
- C4: no plan decision touches open-phase reads (traced: sweep runs only inside the closing
  write; TTL arm touches only `preserved_at + TTL <= now` unattributed entries). Existing
  guards suffice.
- C5 ordering (violation: step runs post-advance): red at base — `recordDesignSteps` does not
  exist and live-record reads are unsupported, so the seam test cannot even import the step;
  the post-advance contrast case is unreachable at base and goes green only under U1+U3+U4.
- C5 live-read condition: red at base — `record-design-step.ts` ignores `skill_dispatches`;
  the latest-attempt case is also red (base takes first match).

## Verification

```
bun install
akrogon run-check --name c1c2-sweep -- bun test --isolate .claude/hooks/tests/phase-advance-decisions.test.ts
akrogon run-check --name c3-ttl -- bun test --isolate .claude/hooks/tests/lifecycle-prune.test.ts
akrogon run-check --name c5-timing -- bun test --isolate .claude/hooks/tests/record-design-step-timing.test.ts
akrogon run-check --name c4-guards -- bun test --isolate .claude/hooks/tests/step-commit-retry-ownership.test.ts .claude/hooks/tests/residue-verdicts.test.ts .claude/hooks/tests/close-attempt-records.test.ts
bun run hooks:selftest
bun run hooks:typecheck
bun run hooks:verify
```

Red outputs recorded below under "Red evidence" once the criterion tests run.

## Red evidence

Recorded by `akrogon run-check`; logs under `implementation/`:

- `check c5-timing: 1 …check-c5-timing-1793266397477-3435155.log` — 3 fails:
  live record elapsed `Expected: 1234, Received: null` (base ignores
  `skill_dispatches`); latest-attempt `Expected: 600, Received: 100` (base takes
  first match); seam `recordDesignSteps` `Expected: "function", Received: "undefined"`.
- `check c1c2-sweep-confirm: 1 …check-c1c2-sweep-confirm-1793266429084-3437854.log` —
  5 fails: all three leave-path tests red on attempt/residue survival
  (`departing s1 attempt record`, `departing s3 attempt record`), plus the two
  denied-retirement flips (`denied attempt preserved`, `kind preserved`).
  `transition to completed` passed at base.
- `check c3-ttl: 1 …check-c3-ttl-1793266404624-3435822.log` — 6 fails: every
  delete case (missing/unparsable/direct handoff, horizon boundary, wrong
  window/fact) fails since `attempt_records` are never pruned; the guard
  keeps pass trivially at base (arm absent — traced, not violation-shown).
- `check c4-guards: 1 …check-c4-guards-1793266443154-3437953.log` — 4 fails: the
  three rewritten close-attempt-records cases (base signature returns `[]`) and
  the replay flip (`the pass run leaves no attempt record` got `true`).
- `check c4-regress: 0 …check-c4-regress-1793266450887-3440662.log` — the two
  criterion-4 guard files pass at base; supersession and hard-break
  replacement are unaffected by test-side changes.
- `check c2-violation: 1 …check-c2-violation-1793266412590-3436348.log` — the
  temporary edit deleting the `advancement.to !== 'completed'` guard made
  `final phase s4 dispatch record` fail, then the edit was reverted (shown
  red under violation, green at base).
- C1 keep-set and C3 guard violations cannot run on absent code: the new
  predicate does not exist at base, so an added delete line either never
  executes (triage classes) or lands after the delete assertions already
  failed (attempt_records wipe simulation, `check c1-keep-violation`).
  Traced reason recorded; the keep assertions stand on the landed predicate.

## Boundaries and standing limitations

- No reader changes: `walk-receipt.ts`, `residue-triage.ts`, `step-commit.ts`,
  `recheck-completion.ts`, `dispatchOutcome` all keep working; a deleted attempt falls to the
  existing generic refusal/`not-found` paths (D9, resolveSelector "no attempt matches").
- `deferred_progressions`, `retired_signals`, `step_commits`, `checkpoint_outcomes`,
  `termination_records`, windows, lifecycle, slot_dispatches bookkeeping: outside the brief's
  class list, untouched.
- Legacy completed-walk residue has no sweep trigger (D9) — outside-hook cleanup remains
  B-R4 dissent, not adopted.
- Records attributed to a *different* blueprint keep their attribution and wait for that
  walk's sweep (bounded by walks, per design).

## Implementation notes

- 2026-10-29 (check.fix): B's review handed two items to A. F2: three
  `phase-aware-residue.test.ts` cases asserted retained history the close now
  deletes (brief criterion 1) — expectations corrected to assert deletion and
  the completed-walk case re-seeds its legacy residue post-completion
  (`f4a7a8f36`). F3: criterion 5's proof exercised the helper seam but never
  the caller — `runBatchPhase`/`runBatchRecovery`/`runDesignPhase` gained an
  optional `seams` pass-through to the existing `BatchChunkSeams` injection
  point (`3f4cdf6959`), and the new caller-wiring case drives `runDesignPhase`
  over a scratch consumer with stubbed launches, shown red under
  `beforeAdvance?.()` removal (`93c5b3d38`).
