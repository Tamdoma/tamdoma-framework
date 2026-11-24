# Effort evidence from the transcript only (#822)

## Question

1. Which effort evidence does a fork record? (1a) The fork's own transcript only: `hookEffortLevel`, `hookOk` and the `hook-effort-mismatch` reason are deleted from every caller (TaskStop, SubagentStop, the early stop in `posttool-skill.ts`, `recheck-completion.ts`, reconcile). (1b) Only TaskStop stops passing the payload's level.
2. What does a mismatch stop? (2a) Its own dispatch: the `effort-failure` branch of `enforcement/rules/verification-gate-failure.ts` is deleted, and the mismatched run still cannot close its phase (`skill-completion.ts` `effortEligible`, plus the `effort-veto` hard break at `advance-phase.ts`). (2b) Every later pinned spawn until the same skill reruns (today).
3. Can a false record be cleared without a rerun? (3a) `effort-evidence-reconcile.ts` also targets open `effort_failures`, re-reads each from its stored `transcript_path` with the current classifier, appends a superseding record and clears the failure when it reads `verified`. (3b) No: rerun the skill.

### Carries

- Lock: seed-822.md `## Taken` ("Fix this in the framework, not only on this site."). The seed's Expected behavior: a fork whose transcript shows the pinned model and effort on every entry is not recorded as a mismatch, and a false record can be cleared without rerunning the whole skill.
- Signposts 4a (narrow or delete a misfiring hook first), 5a, 6a.
- slots/forks-merged.md K3, K4, K5; slots/forks-rebuttal-B.md, forks-rebuttal-C.md.

## Findings

Research: better-than-training · `.claude/hooks/infrastructure/effort-guard.ts` `classifyEvidence` (A check, 2026-11-22) · `effortsOk` already requires every assistant entry at the pinned effort, so `hookOk` can only turn a transcript-verified run into a mismatch; it adds no catch (C, B) · made 1a the recommendation.

Research: better-than-training · Claude Code hooks reference `code.claude.com/docs/en/hooks.md` "Common input fields", "PostToolUse input", read 2026-11-22 via claude-code-guide (B, C) · `effort.level` is the level when the hook runs, in the caller for PostToolUse, and "a level you changed can show here before it starts"; the TaskStop payload names its target only by `task_id` · the payload level is not fork evidence on any path.

Research: better-than-training · Buffalo `.spec/workspaces/website/orchestrator/effort-evidence.jsonl`, 565 records, read 2026-11-22 (A, confirmed by B, C) · zero true mismatches; the TaskStop record 8e7cf6e0 has 172/172 entries at the pin and `hook_effort_level: high`; the one `model-mismatch` is a `<synthetic>` entry (#688, fixed 38d6fe1131) · the block has four recorded false refusals (#104, #324, #688, #822; closed leaves `inline-effort-block`, `effort-failure-reruns`, `synthetic-turn-evidence`) and no recorded catch; made 2a the recommendation.

- The `effort-veto` hard-break problem is read only at phase close in `advance-phase.ts`; `verification-gate-failure.ts` filters triage problems to `kind === 'checker'`, so the `effort-failure` branch is the only cross-spawn block (B, C traced).
- The launch guard `pretool-skill.ts` `evaluateDispatch` and `evaluateHostVersion` stays the stop before spend (B, C).
- Reconcile today targets only pending inline completions and deferred progressions and feeds the stored hook level back in (`rebuildInput`) (B, C). The hard break is "never acceptable", so residue acceptance cannot clear a false record (B).
- The TaskStop hook must keep calling `completeDispatch`, or the stopped dispatch leaks to TTL (A, B, C).

Pitfalls avoided:
- A real mismatch hidden: the transcript check (models, efforts, host versions) stays and still fails the run's own phase.
- A host that ignores pins keeps spending: the launch guard stays before spend; after spend, each mismatched dispatch fails its own phase. The deleted branch admitted a same-skill rerun on the same host anyway (B).
- Reconcile clearing a real mismatch: it clears only on a `verified` re-read of the stored transcript by the current classifier.
- The next evidence-reading fault blocking a whole walk (transcript format "changes between versions", `sessions.md`): with 2a it holds one phase, and 3a clears it once the reader is fixed.

```text
2b today                          2a
mismatch on dispatch X            mismatch on dispatch X
  -> every pinned spawn refused     -> X's phase cannot close
  -> rerun X to clear               -> other skills keep running
                                    -> reconcile clears X if a fixed
                                       reader reads it verified
```

## Taken

A's picks under full autopilot, 2026-11-22: 1a, 2a, 3a.

- 1a: the hook level can never catch what the transcript missed, and the host says it can differ from what ran; deleting it everywhere removes the false class on every path, not only TaskStop (removing over adding, signpost 4a). Rejected 1b (A's map position), which keeps a false-only input on SubagentStop. Changed after C's trace of `classifyEvidence` and B's rebuttal.
- 2a: four false refusals and no catch on record; the run's own phase is already held twice without the branch, and the launch guard is the spend stop. Signpost 4a: narrow the misfiring guard. Rejected 2b (A's and C's map position; C switched in its rebuttal).
- 3a: the seed's Expected behavior asks for it, and it is the only exit for a false record from a reader fault fixed later; it clears only on a verified re-read. Rejected 3b (A's map position) because it leaves a full rerun as the only exit.
- Binding decisions: TaskStop keeps closing the dispatch; reconcile clears only on `verified`; the launch guard is unchanged. No standing dissent.

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md, ../slots/final-shape-C.md)

A's corrections under autopilot, one batch. Supersedes "reconcile also targets open `effort_failures`" in 3a.

- A guarded `mismatch` stores the same deferred progression `unverified` stores today (`skill-completion.ts` `putDeferredProgression`, one condition widened). Reconcile then selects it through its existing deferred-progression targets, and a `verified` re-read clears the failure and applies the progression, so the skipped log check, gates and progression run (B X4, C 4a). No new target class.
- Reconcile re-reads with the same completeness evidence the stop had, so a run that read complete at the stop reads complete at reconcile; a final-reply worker that read complete at its stop does not rebuild as `unverified` (C 4b). How the stop's completeness reaches reconcile is open for the plan.
- The stored `effort_level` on the held stop and on `suspended_stop` (`hook-state-core.ts`, written in `subagentstop-skill.ts`) goes with its readers (`posttool-skill.ts` early stop, `recheck-completion.ts`) (B X6).
- Accepted cost, stated: in a direct-mode walk a true mismatch has no phase to hold (`direct-mode`); after 2a it stops only that dispatch's completion, which reads blocked, and `advance-phase.ts`'s hard-break read does not apply. Walk phases that match a blueprint repairs phase get a phase through mini-blueprint-path's `walk-gates-carry-phase` (B X5).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot, one batch. Supersedes the accepted-cost wording and "how the stop's completeness reaches reconcile is open" above.

- Fact correction (B F1): the effort hard break is skipped by `advance-phase.ts` `triageRefusals`; the phase hold is `pendingRefusals`, which reads `effort_failures` and `deferred_progressions` for the phase. The mismatched phase is still held twice (`effortEligible`, `pendingRefusals`). Accepted cost restated: in a direct-mode walk `pendingRefusals` is never run, so a true mismatch stops only its own dispatch's completion.
- A verified re-read, through reconcile or the `recheck-completion.ts` `replayDeferred` command the advance refusal prints, clears the failure and its hard-break fact, applies the progression, and updates the live `skill_dispatches` record so `completion_outcome` no longer reads `blocked` (C, B T2, T7).
- Reconcile passes the stop's stored last assistant message instead of null, as `replayDeferred` already does from `suspended_stop.last_assistant_message` (B T2, C 4b).
- The mismatch notice says mismatch and names the command that re-reads it, as `GATE_UNRUN` names reconcile today (B T5).
- `observed.hook_effort_level` is deleted from the record type and its writers (`effort-evidence.ts`, `skill-completion.ts`); old records still parse because `readEvidenceRecords` casts (B T6, C).
- Accepted limit: a positional fork with no log (`logPath === null && isPositionalSkill`) gets no deferred entry, so a false mismatch there still needs a rerun (B C3).
