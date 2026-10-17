# Design: outcome-delivery

## Binding decisions, verbatim
Source chart: issues/chart/agent-latitude (CHART.md, INTAKE.md, no GitHub identity). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 2026-10-16 at main 1f2201dea, and the plan locates each place by function name.

Exclusions for this leaf: check retirement 1 belongs to block-ledger and check-defect-statements, 2 and 3 are operator and akrogon work, 4.2 belongs to output-dirs-after-admission. Admission 2.1, 2.2 (the chrome completion gate) and 3 (the failed dispatch record and `pending-halt` removal) belong to new-rules-pilot, which depends on this leaf for the delivered code, file, field and log path; admission 2's lead is copied because it fixes what the run log, and so the notice, holds.

### Fork: Check retirement (issues/chart/agent-latitude/forks/check-retirement.md), item 4.1 only

#### Taken
2026-10-16, operator: "1a | 2a | 3a |" (after one plain re-explanation).
4. Settled without a question (A,B,C after rebuttals):
   1. `pending-log-read` (`.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`): the block, the warning and the counter state go. Prerequisite: every completion path gives the orchestrator the outcome, failure code, file, field and log path, proven on ordinary failure with residue, a missing log and a verification failure (today `skill-completion.ts:791,802-803` print "complete" with no verification failure even for a blocked outcome). One substantive result notice stays, with no read-ack token; read-ack plumbing goes only after its other consumers are checked (two replay scripts read it).

### Fork: Admission (issues/chart/agent-latitude/forks/admission.md), item 2 lead only

#### Taken
2026-10-16, operator: "1a | 2a | 3a | 4a" (after one plain re-explanation).
2. 2a: the run log stays the one end report, holding the outcome, the produced outputs and, on failure, the code, file and field; no list of inputs used (no reader needs one). A DONE is a claim: acceptance needs the expected outputs present, machine files parsing with their writer's loader, expected identities reconciled, and the skill's gates passing. PARTIAL with residue is failure evidence and never progresses (`skill-completion.ts:253-258,302`).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- The product is hook behavior, so proof is the hook at its real boundary: the posttool Skill hook run on recorded completion inputs for each completion kind, and the pretool hooks run on a following call sequence. No live model run is needed, because the notice is built from the skill's output and the log on disk, not from model judgment.
- Criterion 1 is a set of negative cases written at charting: each failure kind is its own case, and one deliberate break (a failure kind printed as "complete") turns its case red.
- Removal follows proof. The notice criteria pass on the head before the rule and state are deleted, and the deleted rule's tests go with it as outdated expectations, each named with its reason. A test that guarded a real past regression through the pending-log rule keeps its regression case in the surviving owner if the defect is still possible.
- No machinery is added. The existing hook test runner and fixtures are used.

## Leaf architecture
Owned surfaces:
- Result notice: `formatBackgroundNoticeLine` and `finalizeDispatchRecord` in `.claude/hooks/posttool/skill-completion.ts`. The builder receives the skill name, log path and deliverable verification failure today, but not the outcome (`passed` or `blocked`) or the failure evidence (FAILED result, residue, HALT, gate id) the same file computes for the dispatch record. The notice takes them from that one place, so the record and the notice cannot disagree.
- Foreground completion: `recordSkillLog` emits a `pending-log` NOTICE ("Read execution log before invoking next Skill") and a `missing-log` WARN. Both become the result notice.
- Removed: `.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts` and its engine registration; `setPendingLogRead`, `setPendingLogReadUnlessAcknowledged`, `recordReadAcknowledgment`, `clearPendingLogRead`, `commitPendingLogReadDeletions`, `reconcilePendingLogReads` and the pending-log query functions in `.claude/hooks/infrastructure/hook-state-tracking.ts`; `updateToolCallCount` and the `pending_log_reads` and `read_acknowledgments` fields (with the old singular field's migration) in `hook-state-core.ts`; their re-exports in `hook-state.ts`; the counter increments in `.claude/hooks/pretool/pretool-read.ts` and in the write validation of `.claude/hooks/index.ts`; the acknowledgment and clear in `.claude/hooks/posttool/posttool-read.ts`; the clear in `clearKilledSkillRun`; the `pending_log_read` types in `.claude/hooks/types/index.ts`; `_locked-mutation-helper.ts`'s use of the setter.
- Replay scripts: the `clearPendingLogReads` helper in `.claude/workflow/scripts/run-satellite-live-replay.ts` (exported), the local copy in `run-satellite-update-replay.ts`, and the import and calls in `record-satellite-write-stage.ts`. They only delete pending-log state between stages. None reads the read acknowledgment, so check retirement 4.1's "two replay scripts read it" is corrected: no other consumer of the read acknowledgment exists (door Explore, 2026-10-16, spot-checked).
- Docs: `.claude/workflow/orchestrator/invoke-contract.md` (the `pending-log-read` gate line and the "sets `pending_log_read` ... on completion" sentence), `interaction-checkpoints.md` (the Skill-lane gate set), `state-and-modes.md`, `.claude/workflow/spec.md`, `.claude/docs/architecture.md`, `.claude/docs/validation.md`; stale comments in `posttool-skill.ts` and `posttool-read.ts` that name a `pending_log_read` set by `posttool-skill`.

Consumers of the changed state:
- `userprompt-controls.ts` `drainCompletionNotices`, `clearPendingNoticeForLog` and `handleTaskNotification` deliver and de-duplicate the background notice through `notice_line`, `notice_pending` and `notice_emitted`. They stay, and the richer line passes through them unchanged.
- The declared-output window: `reconcilePendingLogReads` drops a pending entry whose log is missing outside a declared-output window. With the pending state gone, nothing else reads that relation. Open for the plan: confirm no window function depends on a pending-log entry existing.
- `.claude/hooks/tests/fixtures/outcome-spine/stage-7/hook-state.json` is a live-run recording (`run-excluded-worker-proof.ts`) holding a notice line in the old form. It is outside output and is re-recorded, never hand-patched, if a test reading it needs the new form. Open for the plan: whether any test reads its notice text.

Exclusions: the failed dispatch record, phase-close refusal and `pending-halt` removal (new-rules-pilot); block lines for refusals (block-ledger).

Open for the plan:
- The delivery channel for a foreground completion. The background notice reaches the orchestrator through `drainCompletionNotices`. Decide how a foreground completion's result reaches the orchestrator's context (the PostToolUse hook's additional-context output per the Claude Code hooks reference, or the existing emit path), and show by a hook-level case that the text is delivered and not only printed.
- The failure code each kind carries. Use the codes the dispatch record already holds where they exist, and name the source for each kind in the plan.
