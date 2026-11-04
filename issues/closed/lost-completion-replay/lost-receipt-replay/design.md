# Design: lost-receipt-replay

## Binding decisions, verbatim

From issues/chart/lost-completion-replay/forks/lost-receipt.md, Taken (Q2 belongs to leaf receipt-one-write and is excluded here except where it bounds this leaf):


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

Exclusion: Q2 (one write per receipt in posttool-skill) is owned by leaf receipt-one-write; this leaf does not edit `posttool-skill.ts` and does not call its receipt write; it calls the in-memory bind helper receipt-one-write exports. (C)

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: this is a bug fix plus one removed refusal; it builds on receipt-one-write's bind helper (blocked-by). Criterion 1 needs a red-first reproduction: a hook-state fixture with a passed sibling and a never-bound forked record whose caller transcript fixture holds a forked receipt in the recorded host format (shape of `.claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl` lines 21 and 32) and whose ledger holds a terminal stop; it fails on main with `has no claim and no blocking verdict` (selector) and `completion already passed` (`--step`) and passes after. The real consumer transcript of #522 is not available; the fixture copies the recorded host shape, never a hand-invented one. Criterion 2's refusals are consequential negatives written here at charting, each the smallest case at the CLI boundary (`recheck-completion.ts` as a subprocess, the way `phase-advance-replays.test.ts` drives it). Criterion 3 is held by the existing replay tests (`phase-advance-replays.test.ts`, `pruned-child-replay.test.ts`, `promotion-recheck.test.ts`, `fork-terminal-stop.test.ts`); no duplicate of them is added. Proof commands: `bun test --isolate ./.claude/hooks/tests/<file>` for the touched files, and `bun run framework:verify:cheap` (blocking `checks`, includes hooks:typecheck). No machinery, model or outside call.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/scripts/recheck-completion.ts`: `candidatesForStep`, `main` (refusal removed), identity recovery for unclaimed never-bound records, the merged fork route replacing `replaySuspended` and `replayForkCompletion`, `workerTranscript` sources.
- One exact-attempt bind-and-claim mutation in `.claude/hooks/infrastructure/hook-state-tracking.ts` (new exported function beside `claimDispatch`), run only for an unclaimed record: it checks session, window, opened_at, tool_use_id, no other bound agent, no claim or completion since the read and no worker start after the judged stop, binds through receipt-one-write's in-memory bind helper, then claims; any prune runs after the bind. (B,C,D)
- A caller-transcript receipt reader matching `tool_result.tool_use_id` and the entry's `sessionId` against the record. (B) Open for the plan: reuse or extend an existing transcript-locate helper (`hasToolResultFor`, `firstLineOffsetWith`, `stampAdmissionPosition` neighbours in hook-state-tracking.ts) before adding one; it reads from `admission_position` when present.
- `workerTranscript` chain: suspended stop, held stop, latest effort-evidence record, then derived from the caller (`deriveAgentTranscriptPath` from the main-transcript root, `deriveSiblingAgentTranscriptPath` for a subagent caller). (D)
- Tests under `.claude/hooks/tests/` for criteria 1 and 2.

Consumers of changed state:
- `.claude/hooks/posttool/skill-completion.ts` `completeDispatchResult` requires `claimed_at` on the in-memory record under `recheck: true`; the replay mirrors agent id and claim onto that object after the mutation.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` `pruneAgentLifecycle` roots ledger entries by bound `agent_id`; after the bind the worker's entry is rooted. `readHookState` does not prune; `pruneSkillDispatches` runs inside writes such as `bindDispatchAgent` and `claimDispatch` before they assign, so the new write prunes only after binding. (B,D)
- `.claude/workflow/scripts/advance-phase.ts` `checkManifestRule` reads completed records and unit outcomes; unchanged.
- `pending_skill_stops` is read, never drained, by recheck; `posttool-skill.ts` stays its only drainer.

Open for the plan: whether `stillWaiting`/`reportVerified` need changes once the never-bound record completes (criterion 1 expects `completed` or a phase close by advance-phase).

Exclusions with owners: posttool-skill write count (leaf receipt-one-write); the inline non-fork branch's `argsPath: dispatch.window_key` for slot skills, double writes in `finalizeDispatchRecord` and SubagentStop, and pending-stop or ledger retention for unbound dispatches (recorded only in the chart's Off route).

Commit note: cite each touched test or fixture path on its own `Test-Change:` trailer line (learnings 2026-10-24 trailer rule).
