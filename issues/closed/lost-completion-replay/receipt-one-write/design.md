# Design: receipt-one-write

## Binding decisions, verbatim

From issues/chart/lost-completion-replay/forks/lost-receipt.md, Taken (Q1 belongs to leaf lost-receipt-replay and is excluded here):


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

Split: one issue, two parallel leaves: `lost-receipt-replay` (Q1, recheck-completion) and `receipt-one-write` (Q2, posttool-skill). No output consumed between them; the replay writes its own exact-attempt mutation.

Correction 2026-11-02 after implementer leaf review (slots/leaf-review-B.md, -C.md, -D.md), A's pick under autopilot:
- The bind rule lives in one exported in-memory helper delivered by receipt-one-write and used by `bindDispatchAgent`, the receipt write and the replay; lost-receipt-replay is blocked by receipt-one-write. (C F2)
- A lease-refused receipt with admission proof of the same session and tool_use_id binds as today; only one without that proof keeps unbound ids. (B F7, C F3)
- Task id and pin are kept as supplied, not required. (B F8)
- Receipt recovery also requires the transcript entry's sessionId to equal the record's session. (B F9)
- No mutation prunes before the recovered agent id is written; pruning, when a write does it, runs after the bind roots the worker. `readHookState` does not prune. (B F10, D 3)
- The worker transcript chain keeps the latest effort-evidence record: suspended stop, held stop, latest evidence record, then derived from the caller. (D 1)
- The bind-and-claim write runs only for an unclaimed record; an already-bound record (for example suspended) claims through it when its agent id equals the judged worker; claimed and killed records keep their current route. (D 2)

Exclusion: Q1 (recheck-completion recovery) is owned by leaf lost-receipt-replay; this leaf does not edit `recheck-completion.ts`.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: a structural change with a behavior-preservation contract. Criterion 1's proof counts hook-state lock acquisitions (or strict persists) for one PostToolUse:Skill run at the hook boundary, the way `posttool-skill.test.ts` drives the hook, and must fail before the change (bound receipt: three or four writes today) and pass after. Criteria 2 and 3 are held by the existing receipt and drain tests (`posttool-skill.test.ts`, `subagent-stop-completion.test.ts` "2c: reversed order holds stop then drains on receipt", `fork-terminal-stop.test.ts` drain cases, `slot-dispatch.test.ts`); add only the cases they lack among bound, rejected and lease-refused, slot and non-slot. Proof commands: `bun test --isolate ./.claude/hooks/tests/<file>` for the touched files and `bun run framework:verify:cheap`. No machinery, model or outside call. No retry, no LOCK_TIMEOUT or hook timeout change.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/posttool/posttool-skill.ts` `main` forked-receipt branch.
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: one exported receipt function performing slot release, bind or unbound-id stamp, fork stamp and conditional drain inside one `mutateHookStateStrict`, returning the bind result and the drained held stop. `bindDispatchAgent`, `stampDispatchForked`, `drainPendingStop` and `releaseSlotDispatch` keep their contracts for other callers. The bind rule (record selection, blueprint session and tool_use_id match, identity fields written, rejection reasons) becomes one exported in-memory helper used by `bindDispatchAgent` and the receipt write; leaf lost-receipt-replay consumes it. (C) No prune runs before the bind writes the agent id. (B,D)
- The lease path: `withLeaseOwner` (`session-lease.ts`) takes the separate lease lock around the bind today. The lease-refused branch keeps its rule: admission proof of the same session and tool_use_id binds, otherwise unbound ids. (B,C) Open for the plan: how that branch folds into the same single hook-state write without changing which session may bind.

Consumers of changed state:
- `subagentstop-skill.ts` `handleSubagentStop` resolves dispatches by bound agent and holds stops otherwise; unchanged.
- `skill-completion.ts` `completeDispatch` on the held terminal stop runs after the write, outside it; unchanged, including its own `releaseSlotDispatch` in `finalizeDispatchRecord` (out of scope).
- `recheck-completion.ts` reads `pending_skill_stops` and bound records; the drain condition (bound only) is what it relies on.

Exclusions with owners: recheck-completion recovery (leaf lost-receipt-replay); `finalizeDispatchRecord` and SubagentStop double writes, lock timeout, state size (chart Off route).

Commit note: cite each touched test or fixture path on its own `Test-Change:` trailer line (learnings 2026-10-24 trailer rule).
