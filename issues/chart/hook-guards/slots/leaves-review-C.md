# Leaf review: hook-guards (Slot C)

## 1. Final-shape corrections

- **`forks/approval-record.md` correction**: no defect.
- **`forks/effort-evidence.md` correction (bullet 1)**: `skill-completion.ts:424,824` (`finalizeDispatchRecord`) stamps `completion_outcome: 'blocked'` with `failure_evidence: undefined` on `skill_dispatches[windowKey]` for a mismatch, while `effort-evidence-reconcile.ts:228` (`applyDeferredProgression`) calls `completeDispatchResult(null, ...)` and never updates `skill_dispatches[windowKey].completion_outcome`. On any batch/cohort/checkpoint phase that does not auto-advance and sweep the record immediately, `residue-triage.ts:718` (`attemptEvidenceClear`) returns `false`, so `advance-phase.ts:338` still refuses phase close.
  - **Change**: add to `effort-evidence.md` bullet 1 that `applyDeferredProgression` updates the live `skill_dispatches[windowKey]` record (or passes it with `recheck: true`) on a verified pass so `completion_outcome` does not stay `'blocked'`.

## 2. Draft leaf reviews

### `checkpoint-approval-by-agent`

1. **`dispatchPrompt` short-circuit & ordering bug (`design.md:42`)**:
   - Evidence: `.claude/hooks/userprompt/userprompt-controls.ts:411-419` (`dispatchPrompt`) runs `if (handleCompactBoundary(prompt)) exitAllow();` before `if (handleCheckpoint(prompt, controls)) exitAllow();`, and a truthy `handleCheckpoint` exits before `handleResume`, `handleCheckpointOverride`, `handleParallelOverride` and `drainCompletionNotices`. Reducing `handleCheckpoint` to the stamp while leaving `dispatchPrompt` order unchanged either skips stamping on prompts containing `"compact"` or (if it returns `true`) breaks `RESUME`, `SKIP`, `PARALLEL OVERRIDE` and completion-notice drains.
   - **Change (`design.md:42`)**: replace `` `handleCheckpoint` reduced to the stamp; `dispatchPrompt` order otherwise unchanged `` with: `delete handleCheckpoint from the short-circuit chain; record the operator-prompt stamp as a non-exiting side effect immediately after handleTaskNotification (before handleCompactBoundary) so compact, RESUME, SKIP, parallel override and drainCompletionNotices still run.`
2. **Test filenames named as the result in `brief.md:16-17`**:
   - Evidence: `brief.md:16` names `checkpoint-skip.test.ts`, `checkpoint-approval-skill.test.ts`, `resolve-gate.test.ts`, `manual-phase-close.test.ts` and `brief.md:17` makes `phase-advance-replays.test.ts`, `session-lease-replay.test.ts`, `promotion-recheck.test.ts` the criterion's subject, violating the rule that no done-criterion names a test file as the result.
   - **Change (`brief.md:16-17`)**: rewrite criterion 4 around observable behavior (`CHECKPOINT OVERRIDE: SKIP`, `RESUME`, `admin-satellite-approve`, and `admin-satellite-reject` — including its 0.3.0 approve branch — resolve and refuse identically to main) and criterion 5 around the recorded replay behaviors (checkpoint-advance, session-lease and promotion-recheck replays pass through `approve-checkpoint.ts` with recordings unpatched); move the filenames to `design.md` / `readiness.yaml`.
3. **Missing owned surface (`design.md:42`)**:
   - Evidence: `.claude/workflow/scripts/run-satellite-live-replay.ts:1969` (`PENDING_GATE_STATUSES`) still lists `'reviewing'` and `'changes_requested'`, and `design.md:44` names it as a consumer without listing it in `Owned:`.
   - **Change (`design.md:42`)**: add `.claude/workflow/scripts/run-satellite-live-replay.ts` (`PENDING_GATE_STATUSES`) to `Owned:`.

### `effort-from-transcript`

1. **Wrong path in `Owned:` (`design.md:37`)**:
   - Evidence: `design.md:37` names `.claude/hooks/posttool/recheck-completion.ts`; the real file is `.claude/hooks/scripts/recheck-completion.ts` (lines 489, 625, 676).
   - **Change (`design.md:37`)**: replace `.claude/hooks/posttool/recheck-completion.ts` with `.claude/hooks/scripts/recheck-completion.ts`.
2. **Missing owned surface that breaks typecheck (`design.md:37`)**:
   - Evidence: `.claude/hooks/infrastructure/hook-state-tracking.ts:2050,2067-2068` (`holdPendingStop`) types `Pick<PendingSkillStop, ... 'effort_level' ...>` and writes `stop.effort_level`; deleting `effort_level` from `hook-state-core.ts` breaks `hook-state-tracking.ts`. Also `effort-evidence.ts:104,365` and `skill-completion.ts:748` write `observed.hook_effort_level` (unspecified whether removed or kept optional on `effort-evidence/v1`).
   - **Change (`design.md:37`)**: add `.claude/hooks/infrastructure/hook-state-tracking.ts` (`holdPendingStop`) to `Owned:` and state whether `EffortEvidenceRecord.observed.hook_effort_level` is deleted or made optional.
3. **Stale `completion_outcome: 'blocked'` after reconcile (`brief.md:17`, `design.md:39`)**:
   - Evidence: same `residue-triage.ts:718` (`attemptEvidenceClear`) / `effort-evidence-reconcile.ts:228` (`completeDispatchResult(null, ...)`) gap from Section 1; criterion 5 tests reconcile on a deferred progression, which passes an auto-advancing phase but still leaves `completion_outcome: 'blocked'` for `advance-phase.ts:338` on any batch/cohort/checkpoint phase.
   - **Change (`brief.md:17`, `design.md:39`)**: require criterion 5 to also prove the dispatch record no longer reads `completion_outcome: 'blocked'` for `advance-phase.ts`, and note updating the live `skill_dispatches[windowKey]` record in `design.md:39`.
4. **Omitted `effort_failures` consumers (`design.md:38`)**:
   - Evidence: `.claude/workflow/scripts/select-mockup.ts:282,291` and `.claude/hooks/scripts/recheck-completion.ts:716` (`stillWaiting`) also read/prune `effort_failures`.
   - **Change (`design.md:38`)**: append both to `Consumers:`.
