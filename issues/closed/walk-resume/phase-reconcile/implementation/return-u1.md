# Return U1 — Reconcile core

Worktree: `/home/ivan/.akrogon/worktrees/framework/phase-reconcile-u1` (detached).
Commit: `a0174cdc8` on top of the leaf test commit `bb5e674fb`. No test file touched.

## Mismatch to return to A (one, blocking complete CLI green)

`phase-advance-replays.test.ts` asserts a wrong index for its own fixture. The two new
reconcile-phase CLI tests seed `blueprintState('test-adv-basic', 'a2', 0)` and then assert
`readState().currentPhaseIndex` is **2** (lines 567 and 584), but that fixture's
`test-adv-basic` has four phases — `a1`=0, `a2`=1, `a3`=2, `a4`=3 — so `a2` resolves to
**1**. `2` is the correct index only in the decisions fixture, which carries an extra `ax`
phase; the CLI test was copied from it and the index expectation was not adapted, while the
following `a2 -> a3` expectation was.

Evidence that the product code is right and the assertion is wrong, run on a replica of the
replays fixture (temp root, spawned CLI):

```
advance-phase --from a2 -> exit 1
  "phase a2 is not current: saved phase \"a2\" sits at a different index in the effective blueprint; run .claude/workflow/scripts/reconcile-phase.ts"
reconcile-phase.ts        -> exit 0  "reconcile-phase: realigned phase a2: current_phase_index 0 -> 1"
reconcile-phase.ts (again)-> exit 0  "reconcile-phase: already consistent"
reconcile-phase.ts junk   -> exit 2  "usage: reconcile-phase.ts"
advance-phase --from a2   -> exit 0  "advance-phase: a2 -> a3"   (state: phase a3, index 2)
```

The last line is the same test's own next assertion, so the test already requires index 1.
Repair is one character in two assertions (2 -> 1). I did not edit them: brief section 5
locks the tests and routes any conflict back to A as a mismatch. Everything else in both
files is green.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — added `ReconcilePhaseResult` and
  `reconcileChecked` (D1–D5): resolution and uniqueness refusal before any mutation, one
  deferred frontmatter write of `current_phase_index` (+ fresh `phase_entered_at` when
  absent), fresh-entry veto naming each unfinished record key, gate and tracker remap by
  name, tracker drop when no slot covers it, manual checkpoint arming with the
  pending-checkpoint block folded into the same write. `missingEntryTimeStop` and the
  `resolveGateTransition` mismatch message now name `reconcile-phase.ts` (D6, two sites).
- `.claude/hooks/infrastructure/hook-state.ts` — exports `reconcileChecked` and its type.
- `.claude/workflow/scripts/reconcile-phase.ts` (new) — CLI per D8: any argument exits 2,
  realign prints `reconcile-phase: <changes>` exit 0, noop prints `already consistent` exit 0,
  refusal prints `reconcile-phase: refused: <message>` exit 1.
- `.claude/workflow/scripts/advance-phase.ts` — `decide()` refuses when
  `phases[currentPhaseIndex]?.name !== snapshot.phase`, naming `reconcile-phase` (D6 third
  site), placed after `advanceFromChecked` and before the slot fallbacks; the plain-close
  completion count now requires `opened_at > enteredAt` (D7).

## Tests run

- `check u1-decisions: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-u1-decisions-1792263856881-3999150.log`
  — 69 pass, 0 fail. All 15 new reconcile cases green (realign + entry kept, realigned walk
  closes, gate/tracker remap with `checkpoint_outcomes` byte-identical, absent and duplicated
  name refusals with both files unchanged, fresh entry with pre-entry signals ignored,
  unfinished-record refusal naming the key, manual checkpoint armed then approved,
  `skill_dispatches` unchanged, consistent walk noop, stale-tuple approval naming
  reconcile-phase, shipped local-business-website #240 case).
- `check u1-replays: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-u1-replays-1792263865926-4002952.log`
  — 7 pass, 2 fail. Both failures are only the `toBe(2)` assertions in the mismatch above;
  the CLI exit codes, `usage:`, `already consistent` and `a2 -> a3` assertions before and
  after them are exercised by the same tests and by the replica run.
- `check u1-neighbours: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-u1-neighbours-1792263872962-4010079.log`
  — 70 pass across checkpoint-skip, manual-gate-entry, blueprint-checkpoint-cadence,
  phase-close-obligations, parallel-with-phase-flow, phase-actor. No regressions from the
  `decide()` and `missingEntryTimeStop` changes.
- `check u1-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-u1-typecheck-1792263878109-4013403.log`
- `check u1-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/phase-reconcile/implementation/check-u1-contracts-1792263878743-4014835.log`

## Known limitations

- L1: the CLI's realign summary names the saved phase only when the tuple itself changed
  (index or entry time). A realign that only remaps a gate or tracker prints no phase name.
- L2: the stale-tuple refusal in `decide()` compares against
  `currentPhaseIndex`'s phase only. A state with `phase` set and `current_phase_index: null`
  now refuses with the same reconcile message instead of the old "not current" wording; the
  message still contains "not current".
- L3: the plain-close entry scoping applies to the completion count; the unfinished-record
  refusal still scans every live record, so an open pre-entry record still blocks a close.
  That is the conservative reading of D7 (only the completion count is entry-scoped).
- L4: a gate whose `blueprint` differs from the walk's blueprint is left untouched (only
  same-blueprint gates are remapped or refused).

## Unverified criteria

- Criterion 8 end-to-end: CLI exit 2 / 0 / already consistent / 1 are proven by the replica
  run above, but the two committed CLI tests stay red on the locked index assertion, so the
  automated proof awaits the two-character test repair.
- Criterion 7 for the sensors outside U1's files (`validate-phase-sequence.ts`,
  `validate-progression-tuple.ts`, `posttool-core.ts`) is U2's scope and was not run here;
  the two `hook-state-checkpoint.ts` message sites and the `advance-phase.ts` refusal are
  green in the decisions file.
