# Design: deferral-unit-supersede

## Binding decisions, verbatim

Copied from the chart `issues/chart/walk-exits/`. A's picks and corrections are A's under the operator's Full autopilot words (2026-12-03), never operator words.

### Signposts (forks/signposts.md, Taken, with the picked options verbatim)

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words. 1a 2a 3a 4a 5a 6a 7a.

- 4a (recommended) Judge from current durable state, so the stuck state cannot form: a later dispatch that covers the same units supersedes the old deferral, a stopped worker is not judged from its frozen stop snapshot, an unreadable path fails as a path error. Hand-editing state files is never the exit, and no new override command is added. Steers: #1003, #1005, #1010.
- 3a (recommended) Keep one implementation where the job and the input shape are the same, and make both callers use it. Keep them apart only where the input shape truly differs (satellite copy-evidence.json vs website markdown). Steers: #1002, #1005, #1007 and every leaf that touches a shared library.
- 2a (recommended) Truth and the client printed inside its ranked list are hard rules. Variety yields: a smaller identity pool, or a repeated window, is accepted. A withdrawn dilutor with no replacement drops out through the existing repair lane and the page ships with one link fewer. Steers: #1003, #1006, #1008.
- 1a (recommended) Fix the earliest producer so it stops emitting what the page may not say. Add a downstream check only as a deterministic floor over evidence verify already records (#1007). Never add a new model veto layer or a growing list of prompt clauses. Steers: #1004, #1006, #1007, #1008, #1009.

### Exits fork (forks/exits.md, Taken)


A's picks under Full autopilot, 2026-12-03. Not operator words. The round was written in the door terminal and answered by A.

Q1 · 1a. advance-phase does not list a deferred progression once every unit of its handoff is proven complete and current by a later clear dispatch of the same skill. This is one predicate, the replacement arm of `unitsProvenComplete` (`.claude/workflow/scripts/advance-phase.ts:639-666`), used by both `unitsProvenComplete` and the deferred loop (`:980-991`). The entry stays as history and is pruned by the existing rewind and entry sweeps. An entry with no handoff, no units or any unproven unit keeps blocking. Reason: signposts 4a and 3a. One existing proof rule judges from durable unit outcomes and covers rewrites split over several batches. Rejected: 1b's eager second decider (two places decide one thing, with an unverified event order), widening the equal-path retire (misses split reruns), `recordSupersededByRerun` (no unit check), and re-judging the shell snapshot or TaskStop (a shell may still write). C's effort_failures extension is recorded, not taken: no report shows an effort failure stuck after a covering rewrite.

Correction 2026-12-03 (A, after the final-shape check, slots/exits-final-check-B.md and exits-final-check-C.md). It replaces the parts of the picks above that it names.

- Q1 adds one sweep. Phase advance's `deleteBlueprintPhaseRecords` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:1088-1159`) deletes the closing phase's `deferred_progressions`, as it already does for `effort_failures` (`:1137-1142`) and as `rewindChecked` does (`:1676-1683`). Without it, a skipped entry outlives its dispatch record and blocks the same phase in the next walk (C, check 1). "Stays as history" now means: until the phase advances.

Exclusions: withdrawn dilutors (leaf withdrawn-dilutor-drop) and provider paths (leaf provider-path-resolve). C's effort_failures extension is recorded in the chart, not taken.

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md.

Interpretation: criterion 1 is a bug fix and shows its test red on the base. Every criterion is proven at the real boundary, a run of `advance-phase.ts` over a temporary hook state and unit-outcomes manifest built with the existing hook test fixtures, with no new machinery. Criterion 3's negative cases are the consequential edge cases written at charting. No test is added beyond the criteria.

## Leaf architecture

Owned surfaces: `.claude/workflow/scripts/advance-phase.ts` (the replacement arm of `unitsProvenComplete`, extracted as one predicate that `unitsProvenComplete` calls, and the deferred loop in `pendingRefusals`), `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`deleteBlueprintPhaseRecords` deletes the closing phase's `deferred_progressions`, beside its `effort_failures` sweep), and their tests under `.claude/hooks/tests` and `.claude/workflow`.

Changed state and its consumers:
- A deferral excused at read time stays in hook state until phase advance. Its readers are `recheck-completion.ts` (`replayDeferred`, `stillWaiting`) and `effort-evidence-reconcile.ts`. Both are run on request and gate nothing after the phase advances. Unchanged.
- Phase advance now deletes deferrals. `rewindChecked` and blueprint entry already prune them. Open for the plan: how a deferral's phase is resolved when its handoff file is gone. Today's `handoffPhase` returns null and the loop skips it. Keep that.
- A later dispatch means one whose `opened_at` is greater than the deferral's own `opened_at` (`.claude/hooks/infrastructure/hook-state-core.ts:404`). No key match to a `PhaseRecord` is needed. A legacy entry without `opened_at` keeps blocking. (A,B)
- `pendingRefusals` (`advance-phase.ts:961`) keeps its exported three-argument signature. It builds the records it needs itself, or takes them as an optional fourth argument. Its test callers stay unchanged: `residue-disposition-branches.test.ts`, `retirement-signals.test.ts`, `unit-outcome-spine.test.ts`, `stop-excluded-worker.test.ts` and `residue-verdicts.test.ts` under `.claude/hooks/tests`. (A,B,C)
- The sweep runs wherever `deleteBlueprintPhaseRecords` runs (`advance-phase.ts:1244`, `hook-state-checkpoint.ts:650`, `posttool-core.ts:504`), as the `effort_failures` sweep does. On the final phase, `advance-phase.ts:1242-1244` keeps records for the walk receipt, and blueprint entry sweeps them. Open for the plan: confirm that the two hook callers cannot advance a phase that holds an unproven deferral. If they can, the sweep is limited to the `advance-phase.ts` caller. (A,B,C)

Exclusions: `takeDeferredProgressionsForRerun` (equal-path retire) stays as it is. TaskStop handling, the frozen shell snapshot in `recheck-completion.ts`, and `effort_failures` excusal are not changed.
