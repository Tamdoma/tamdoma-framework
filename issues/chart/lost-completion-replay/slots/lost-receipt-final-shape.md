# Proposed final shape: fork lost-receipt, A's autopilot pick 1a 2a (round 1)

Corrections from the rebuttals are marked [corr: source].

## Q1 = 1a: recheck recovers the receipt from the caller transcript

1. Selection. `candidatesForStep` returns every record naming the step whose `completion_outcome !== 'passed'`; when none remain it returns the passed ones so the existing `completion already passed` refusal stands (D). Several unfinished candidates print selectors and act on none (B,C).
2. Identity. When the record has no `agent_id`, read the caller transcript (`recordTranscriptPath`, from `admission_position` when present, whole file otherwise) for the user entry whose `tool_result.tool_use_id === record.tool_use_id` and whose `toolUseResult` is a forked receipt (`status: 'forked'`, non-empty `agentId`). No matching tool_result refuses (call not returned). A non-fork result, malformed receipt, or no transcript on record refuses naming what was checked. No in-state guessing [corr: C rebuttal 2 declined].
3. Terminal proof. The shared `rejudgeLatestWorkerStop` on the recovered (session, agent), judged on the state read inside the lease lock before any write [corr: B F2]. A ledger stop stored suspended needs its task snapshot: `dispatch.suspended_stop`, else the still-held pending stop's `background_tasks`, read not drained; neither present refuses (never an empty list) [corr: B F3, D 1]. No ledger stop with a ledger start stays unresolved naming the missing stop; no ledger entry at all uses the existing legacy transcript rule. Worker transcript path for the effort rebuild: suspended stop, else held stop, else `deriveAgentTranscriptPath` from the caller transcript; last assistant message and effort level from the held stop when present [corr: D 1].
4. Bind and claim. One strict mutation rechecks the exact attempt (session, window, opened_at, tool_use_id), refuses when another `agent_id` is already bound or a later start appeared, then writes `agent_id`, `task_id`, `forked: true` and `claimed_at` [corr: B F4]. Recheck never drains or deletes `pending_skill_stops`; held stops expire on their own TTL [corr: B F3, D 1]. `expected_pin` already stands from admission (`pretool-skill.ts` `storeExpectedPin`) [corr: B F1, D 3].
5. Completion. The unconditional `has no claim and no blocking verdict` refusal in `main` is removed. `replaySuspended` and `replayForkCompletion` become one fork route with the claim taken after terminal proof (eligibility judged before the claim, B R5); deferred precedence unchanged. `completeDispatchResult` writes the unit-outcomes row through `evaluateAttempt` and finalizes; `advance-phase --from <phase> --manifest <manifest>` then closes the phase.

## Q2 = 2a: one hook-state write per forked receipt

6. In `posttool-skill.ts` `main`, a forked receipt persists in one strict mutation: slot release (slot skills) runs first in that mutation on every bind outcome, including lease refusal and rejected bind; then bind (or unbound ids on rejection), fork stamp and held-stop drain [corr: D 2]. A non-fork reply keeps its own slot release. Held-stop completion (`waitForForkComplete`, `completeDispatch`) and `recordSuspendedStop` stay outside that mutation. No retry, no LOCK_TIMEOUT change. Claimed outcome: fewer acquisitions per receipt, not a measured timeout cure (B R9).

## Split

Two parallel leaves in one issue: `lost-receipt-replay` (items 1-5, recheck-completion and its shared helpers) and `receipt-one-write` (item 6, posttool-skill and hook-state-tracking). No consumed output between them: the replay writes its own exact-attempt mutation and does not call the hook routine.

## Off route (recorded only)

- `main`'s inline non-fork branch passes `argsPath: dispatch.window_key`, wrong for slot skills (D pitfall 3).
- `finalizeDispatchRecord` writes twice on slot-skill completion (D Q5); `recordAgentStop` + `holdPendingStop` two writes (C Q-Y1).
- Rooting held stops or ledger entries for unbound dispatches (D Q1).
