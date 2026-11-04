# Lost receipt recovery

## Question

Q1. When a forked Skill dispatch's PostToolUse:Skill hook loses the hook-state lock before it persists anything (no agent bind, no claim, no completion), how does `recheck-completion.ts` close that exact attempt from proven terminal evidence, without completing a worker that is still running, and so that `advance-phase` can then close the phase?

Q2. Does this chart also change the live hook path so the loss happens less or heals itself (fewer lock acquisitions in posttool-skill `main`, a bounded retry, or nothing), or does it rely on the replay alone?

### Carries

- Operator words (INTAKE.md, Source: operator door pane wA:pMT 2026-11-02T18:26:29Z): elegance, clarity, simplicity; systems thinking; remove redundant code that breaks things instead of adding patches.
- Lock: issues/chart/satellite-walk-unblock/forks/dispatch-close.md Taken 2026-11-01: replay judges current ledger evidence; raising LOCK_TIMEOUT rejected (SubagentStop hook 8 s timeout); bounding hook-state size or lock hold time Off route without a measured lock-hold trace.
- Lock: issues/chart/pruned-child-recovery: one shared re-judge in recheck-completion (`rejudgeLatestWorkerStop`).
- Lock: issues/chart/hook-budget Off route: moving dispatch-record creation from admission to receipt is out.
- Lesson 2026-10-18 (learnings/LESSONS.md): unit-outcomes store is idempotent per attempt_id; a surviving DONE log blocks re-dispatch.
- Consumer state of the report (MDConsultingNY/sun-aesthetic-clinic SEO workspace) is not on this machine (A, 2026-11-02: no `.spec/workspaces/seo` and no `rendered-review-r11-b2.json` found locally).

## Findings

- Blind notes slots/lost-receipt-B.md, -C.md, -D.md; merged with attribution in slots/lost-receipt-merged.md; rebuttals slots/lost-receipt-rebuttal-B.md, -C.md, -D.md; final-shape check slots/lost-receipt-final-shape.md with slots/lost-receipt-final-check-B.md, -C.md, -D.md (2026-11-02).
- better-than-training · `.claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl` lines 21 and 32 (A parse 2026-11-02) · the caller transcript's user entry for a Skill tool_result carries `toolUseResult {status: "forked", agentId}` beside `tool_result.tool_use_id` · made the transcript receipt the identity source (A,B,D; C withdrew its in-state scan in rebuttal 1).
- better-than-training · `.claude/hooks/scripts/recheck-completion.ts` `main` (the `kind === 'completion' && claimed_at === undefined` refusal), `candidatesForStep`, `eligibility`, `replaySuspended` (claims an unclaimed record before the completer) · read 2026-11-02 · the refusal is one unconditional check; `--step` returns the passed b1 ahead of b2 (B in-memory run of the two functions).
- better-than-training · `.claude/hooks/posttool/posttool-skill.ts` `main`; `hook-state-tracking.ts` `bindDispatchAgent`, `stampDispatchForked`, `drainPendingStop`, `releaseSlotDispatch`, `holdPendingStop`, `prunePendingSkillStops` (TTL `DECLARED_OUTPUT_WINDOW_TTL_MS` = 3,600,000); `subagentstop-skill.ts` (`recordAgentStop` before `holdPendingStop`); `hook-state-core.ts` `acquireLock` (5 s, 50 ms polls), `mutateHookStateStrict` (full read, backup, rename; throws on timeout); `session-lease.ts` separate lease lock; `.claude/settings.json` 8 s PostToolUse Skill and SubagentStop timeouts · read 2026-11-02 (A, Explore, B, C, D).
- better-than-training · `.claude/hooks/pretool/pretool-skill.ts` `storeExpectedPin` · read 2026-11-02 · the effort pin is stored at admission, so a lost bind does not lose it (D rebuttal 3; answers B rebuttal F1).
- `.claude/skills/test-rendered-satellite-batch` is `context: fork`, not a slot skill (`isSlotSkillName` matches `meta-batch-slot-N` only); D's rebuttal 2 premise that b2 is a slot skill does not hold, but its point holds for the slot batches (Explore, A 2026-11-02).
- Consumer state of #522 is not on this machine; proofs use fixtures in the recorded host format.

## Taken

A's pick under autopilot 2026-11-02 (not operator words): 1a 2a, with the final-shape corrections below.

Q1 = 1a. recheck-completion recovers the receipt from the caller transcript and closes the exact attempt through the existing completer.
1. Selection: `candidatesForStep` returns the records naming the step whose `completion_outcome !== 'passed'`; when none remain it returns the passed ones, so `completion already passed` stands. Several unfinished candidates print selectors and act on none.
2. Identity: only for a record with no `agent_id`, no `claimed_at` and replay kind not deferred [corr: D final 1], read the caller transcript (`recordTranscriptPath`, from `admission_position` when present, whole file otherwise) for the user entry whose `tool_result.tool_use_id` equals the record's `tool_use_id` and whose `toolUseResult` is a forked receipt (`status: 'forked'`, non-empty `agentId`). No matching tool_result refuses (the call has not returned). A non-fork result, a malformed receipt or no transcript on record refuses naming what was checked. No identity guessing from in-state stores.
3. Terminal proof: the shared `rejudgeLatestWorkerStop` on the recovered (session, agent), judged on the state read inside the lease lock before any write. A ledger stop stored suspended uses `dispatch.suspended_stop`, else the still-held pending stop's snapshot, read and never drained; when the ledger entry records launched shells and neither snapshot exists it refuses, never judging an empty shell list [corr: D final 2]. A ledger start with no stop stays unresolved naming the missing stop; no ledger entry uses the existing legacy transcript rule. Worker transcript for the effort rebuild: suspended stop, else held stop, else derived from the caller: `deriveAgentTranscriptPath` from the main-transcript root, `deriveSiblingAgentTranscriptPath` when the caller is itself a subagent [corr: B final F6]. Last assistant message and effort level come from the held stop when present.
4. Bind and claim: one strict mutation rechecks the exact attempt (session, window, opened_at, tool_use_id), refuses when another `agent_id` is bound, a later worker start appeared, or the record was claimed or completed since the read [corr: B final F4], then writes `agent_id`, `task_id`, `forked: true` and `claimed_at`; the in-memory record mirrors them before the completer runs [corr: D final 3]. Recheck never drains or deletes `pending_skill_stops`. `expected_pin` stands from admission.
5. Completion: the unconditional `has no claim and no blocking verdict` refusal in `main` is removed; `replaySuspended` and `replayForkCompletion` become one fork route that takes the claim after terminal proof, with eligibility judged before the claim; deferred precedence is unchanged. `completeDispatchResult` writes the unit-outcomes row through `evaluateAttempt` and finalizes the record; `advance-phase --from <phase> --manifest <manifest>` then closes the phase.

Q2 = 2a. A forked receipt persists in one hook-state write in `posttool-skill.ts` `main`: slot release (slot skills) first, on every bind outcome including lease refusal and a rejected bind; then the bind (or the unbound ids on rejection) and the fork stamp; the held-stop drain only when the bind succeeded [corr: B final F5]. A non-fork reply keeps its own slot release. Held-stop completion (`waitForForkComplete`, `completeDispatch`) and `recordSuspendedStop` stay outside that write. No retry and no LOCK_TIMEOUT change. Claimed outcome: fewer lock acquisitions per receipt, not a measured timeout cure.

Reason: the receipt survives exactly in the transcript, the shared stop judge and the completer already own safety and side effects, and removing one refusal plus one duplicate route closes the dead end without a second completion system. One write per receipt removes redundant full-file rewrites and the torn bind-without-stamp state.

Rejected: 1b identity from `pending_skill_stops` / `agent_lifecycle` (no tool_use_id in either; child agents and sibling batches share them). Completing from DONE plus outputs (DONE lands before children end). Recheck running the hook's drain-and-complete routine (deletes replay inputs, uses a second terminal judge; B F3, D 1). A transcript fallback when the ledger has a start but no stop (widens the terminal rule; B). 2b stamp-into-bind only (leaves slot release a second write; D 2). 2c replay only. A bounded retry or a higher LOCK_TIMEOUT (5 s polls already, 8 s hook limit, dispatch-close lock).

Standing dissent: C keeps unbound ids written before the bind as defense in depth (rebuttal 3, not required). D wants held stops and ledger entries rooted for unbound dispatches (D Q1; declined, no retention change).

Split: one issue, two leaves: `receipt-one-write` (Q2, posttool-skill) and `lost-receipt-replay` (Q1, recheck-completion).

Correction 2026-11-02 after implementer leaf review (slots/leaf-review-B.md, -C.md, -D.md), A's pick under autopilot:
- The bind rule lives in one exported in-memory helper delivered by receipt-one-write and used by `bindDispatchAgent`, the receipt write and the replay; lost-receipt-replay is blocked by receipt-one-write. (C F2)
- A lease-refused receipt with admission proof of the same session and tool_use_id binds as today; only one without that proof keeps unbound ids. (B F7, C F3)
- Task id and pin are kept as supplied, not required. (B F8)
- Receipt recovery also requires the transcript entry's sessionId to equal the record's session. (B F9)
- No mutation prunes before the recovered agent id is written; pruning, when a write does it, runs after the bind roots the worker. `readHookState` does not prune. (B F10, D 3)
- The worker transcript chain keeps the latest effort-evidence record: suspended stop, held stop, latest evidence record, then derived from the caller. (D 1)
- The bind-and-claim write runs only for an unclaimed record; an already-bound record (for example suspended) claims through it when its agent id equals the judged worker; claimed and killed records keep their current route. (D 2)
