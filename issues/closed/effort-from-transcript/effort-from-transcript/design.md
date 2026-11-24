# Design: effort-from-transcript

## Binding decisions, verbatim

### Seed decision (issues/chart/hook-guards/forks/seed-822.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#822, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Effort evidence from the transcript only (issues/chart/hook-guards/forks/effort-evidence.md)

A's picks under full autopilot, 2026-11-22: 1a, 2a, 3a.

- 1a: the hook level can never catch what the transcript missed, and the host says it can differ from what ran; deleting it everywhere removes the false class on every path, not only TaskStop (removing over adding, signpost 4a). Rejected 1b (A's map position), which keeps a false-only input on SubagentStop. Changed after C's trace of `classifyEvidence` and B's rebuttal.
- 2a: four false refusals and no catch on record; the run's own phase is already held twice without the branch, and the launch guard is the spend stop. Signpost 4a: narrow the misfiring guard. Rejected 2b (A's and C's map position; C switched in its rebuttal).
- 3a: the seed's Expected behavior asks for it, and it is the only exit for a false record from a reader fault fixed later; it clears only on a verified re-read. Rejected 3b (A's map position) because it leaves a full rerun as the only exit.
- Binding decisions: TaskStop keeps closing the dispatch; reconcile clears only on `verified`; the launch guard is unchanged. No standing dissent.

#### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md, ../slots/final-shape-C.md)

A's corrections under autopilot, one batch. Supersedes "reconcile also targets open `effort_failures`" in 3a.

- A guarded `mismatch` stores the same deferred progression `unverified` stores today (`skill-completion.ts` `putDeferredProgression`, one condition widened). Reconcile then selects it through its existing deferred-progression targets, and a `verified` re-read clears the failure and applies the progression, so the skipped log check, gates and progression run (B X4, C 4a). No new target class.
- Reconcile re-reads with the same completeness evidence the stop had, so a run that read complete at the stop reads complete at reconcile; a final-reply worker that read complete at its stop does not rebuild as `unverified` (C 4b). How the stop's completeness reaches reconcile is open for the plan.
- The stored `effort_level` on the held stop and on `suspended_stop` (`hook-state-core.ts`, written in `subagentstop-skill.ts`) goes with its readers (`posttool-skill.ts` early stop, `recheck-completion.ts`) (B X6).
- Accepted cost, stated: in a direct-mode walk a true mismatch has no phase to hold (`direct-mode`); after 2a it stops only that dispatch's completion, which reads blocked, and `advance-phase.ts`'s hard-break read does not apply. Walk phases that match a blueprint repairs phase get a phase through mini-blueprint-path's `walk-gates-carry-phase` (B X5).

#### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot, one batch. Supersedes the accepted-cost wording and "how the stop's completeness reaches reconcile is open" above.

- Fact correction (B F1): the effort hard break is skipped by `advance-phase.ts` `triageRefusals`; the phase hold is `pendingRefusals`, which reads `effort_failures` and `deferred_progressions` for the phase. The mismatched phase is still held twice (`effortEligible`, `pendingRefusals`). Accepted cost restated: in a direct-mode walk `pendingRefusals` is never run, so a true mismatch stops only its own dispatch's completion.
- A verified re-read, through reconcile or the `recheck-completion.ts` `replayDeferred` command the advance refusal prints, clears the failure and its hard-break fact, applies the progression, and updates the live `skill_dispatches` record so `completion_outcome` no longer reads `blocked` (C, B T2, T7).
- Reconcile passes the stop's stored last assistant message instead of null, as `replayDeferred` already does from `suspended_stop.last_assistant_message` (B T2, C 4b).
- The mismatch notice says mismatch and names the command that re-reads it, as `GATE_UNRUN` names reconcile today (B T5).
- `observed.hook_effort_level` is deleted from the record type and its writers (`effort-evidence.ts`, `skill-completion.ts`); old records still parse because `readEvidenceRecords` casts (B T6, C).
- Accepted limit: a positional fork with no log (`logPath === null && isPositionalSkill`) gets no deferred entry, so a false mismatch there still needs a rerun (B C3).

## Pitfalls and exclusions

Pitfalls avoided (the fork's, as corrected above): a real mismatch hidden (the transcript check on models, efforts and host versions stays and blocks its own completion); a host ignoring pins (launch guard before spend; each mismatched dispatch fails its own completion); reconcile clearing a real mismatch (clears only on a `verified` re-read); the next reader fault blocking a whole walk (holds one dispatch, reconcile clears it once fixed).

Exclusions: `checkpoint-approval-by-agent` owns #796; Buffalo's existing records are not migrated (signpost 6a); the launch guard `pretool-skill.ts` `evaluateDispatch` and `evaluateHostVersion` is not changed; the positional-fork-without-log limit is accepted.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, interpreted for this leaf: every criterion is mechanical (a status, a record, a state entry, an admission) with one right answer written above. Criterion 1 uses a recording of one real run: a committed projection holding no client page text, re-recorded by its script and never hand-patched. Criteria 1 and 4 are bug fixes and show red on main first. Tests run hooks on temp project roots through the existing harness, never with cwd at the live worktree (learnings/LESSONS.md, 2026-09-12). TaskStop is its own terminal event and fires no SubagentStop (learnings/LESSONS.md, 2026-09-18), so the TaskStop hook keeps `completeDispatch`. No paid call, no live run.

## Leaf architecture

- Owned: `.claude/hooks/infrastructure/effort-guard.ts` (`classifyEvidence`, `EvidenceObserved`), `.claude/hooks/infrastructure/effort-evidence.ts` (`mismatchReason`, record type, `buildForkEvidence` inputs), `.claude/hooks/posttool/posttool-taskstop-skill.ts`, `.claude/hooks/posttool/subagentstop-skill.ts`, `.claude/hooks/posttool/posttool-skill.ts` (early stop), `.claude/hooks/scripts/recheck-completion.ts`, `.claude/hooks/infrastructure/hook-state-core.ts` and `hook-state-tracking.ts` (`holdPendingStop`, `clearEffortFailure`), `.claude/hooks/posttool/skill-completion.ts` (`putDeferredProgression` condition, mismatch notice, `hook_effort_level` literal), `.claude/hooks/scripts/effort-evidence-reconcile.ts` (`rebuildInput`, `applyDeferredProgression`), `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (`effort-failure` branch, `effortFailureRerunMatch` if no other caller remains), and their tests.
- State changed: `effort_failures` no longer blocks other spawns. Consumers: `skill-completion.ts` `effortEligible`, `hook-state-tracking.ts` `setEffortFailure` (writes the `effort-veto` hard break), `advance-phase.ts` `pendingRefusals` (reads `effort_failures` and `deferred_progressions` for the phase; the effort hard break is skipped by `triageRefusals`), `recheck-completion.ts` `stillWaiting`, `.claude/workflow/scripts/select-mockup.ts` (reads and prunes `effort_failures`), `hook-state-checkpoint.ts` sweeps. Open for the plan: every caller of `effortFailureRerunMatch` and `clearMatchingEffortFailures` before deleting either, and whether the hard-break fact and the failure share a dispatch key.
- State changed: a mismatch now has a deferred progression. Consumers: reconcile target selection, `applyDeferredProgression`, `recheck-completion.ts` `replayDeferred`, `takeDeferredProgressionsForRerun`, the sweeps. Open for the plan: where the deferred entry holds the stop's last assistant message for reconcile.
- Old records carrying `hook_effort_level` still parse (`readEvidenceRecords` casts); no migration.
- Dependencies: none. `one-gate-path` names reconcile as unaffected by its change; file overlap only.
