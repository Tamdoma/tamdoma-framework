# Design: denied-dispatch

## Binding decisions, verbatim

### Never-started dispatch (Q1: How does a host-denied Skill call's record stop holding the slot, refusing re-dispatch of its handoff and blocking phase close?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../chart/dispatch-records/slots/forks-merged.md), [B's rebuttal](../../../chart/dispatch-records/slots/forks-rebuttal-B.md) and probes p13 and p14 plus the denial-kind census run after it ([EVIDENCE](../../../chart/dispatch-records/probes/EVIDENCE.md) H2). B's F2 and F5 are adopted. The sensor below is A's after the rebuttal and goes to B's leaf review.

1. Pretool admission stays a provisional reservation. A correlated host denial retires it (A,B):
   1. its output window and slot claim are released,
   2. the record is kept as not-started evidence with the denial kind and no unit coverage,
   3. it never counts as completed work.
2. Sensor (A, answering B F2 with host evidence of a denial-specific classification): the call's tool_result entry in the calling transcript carries `toolDenialKind` of `permission-rule`, `user-rejected`, `automode-blocked`, `automode-unavailable` or `automode-parsing-error`. The host stamps this field when "an is_error:true result did not carry the tool's own execution output", and its absence "means the tool ran to completion" (binary schema text, H2). There is no text matching.
   1. `interrupted` and `cancelled` are excluded. The host sets them on an abort that can come mid-execution, and `interrupted` says the outcome is unknown. Such a record keeps today's behavior (B F2: preserve ambiguous errors).
   2. Corroboration: the record has no receipt (no `forked` stamp, agent id or task id), no completion claim and no completion. A record holding any of these with a denial stamp is a conflict: it is kept and reported, never retired (B F2).
   3. The calling transcript is the main transcript when the pretool event has no `agent_id`, else that agent's transcript by the existing derivation (`posttool-taskstop-skill.ts:102-107`). Pretool stores `transcript_path` and `agent_id` on the record. Nested Skill denial is therefore supported, not excluded (A, answering B F5 with p14: the denial is in the agent transcript, line 16).
3. Reconcile at pretool admission, before the unfinished-record refusal, slot occupancy and the claim count, and at phase close. Phase close is the reader that blocks when no next call comes, so no separate command is added (A, B agreed X2).
4. Retirement matches session plus `tool_use_id` plus the admitted attempt under the state lock. The `tool_use_id` lookup gains its session parameter (`hook-state-tracking.ts:577`) (B).
5. Validation cases: each accepted kind retires; `interrupted` and `cancelled` keep the record; an execution error (no stamp) keeps it; a failed completion (claimed, no `completed_at`) keeps it; a receipt arriving with a stamp present is a conflict; a nested denial retires through the agent transcript (A,B).
6. 2a check (A): a denial is a host fact about a call that never ran, not a verdict on work, and it changes no check. The existing `isNeverForked` excusal is automatic for the same reason.
7. Rejected (A,B): `agent_id` absent, TTL and PostToolUseFailure alone. Rejected (A): PermissionDenied alone (auto mode only), denial text matching, an execution marker written by `posttool-failure-skill.ts` (the host stamp makes it unneeded), and `is_error` plus missing completion (B F2).
8. Limits (A): `toolDenialKind` is an undocumented host field. If a later host drops or renames it, no record retires and today's behavior returns, which fails safe. No `automode-*` stamp on a Skill call was captured. The same stamp is on 142 `automode-blocked` results for other tools.

Dissent: none open.

Leaf review amendments, 2026-10-17, from [B's leaf review](../../../chart/dispatch-records/slots/leaf-review-B.md), each adopted by A after checking the cited lines:
- R1 (B LR3): Pretool stores the caller's `agent_id` and transcript path in caller fields of their own. The record's `agent_id` keeps its meaning, the worker the Skill receipt binds (`hook-state-core.ts:355`, `hook-state-tracking.ts:389`), so a nested denial never binds its caller as the worker and still passes the no-receipt corroboration. `toolDenialKind` sits on the outer transcript entry, and the matching `tool_use_id` is in that entry's `message.content` tool_result block (p14 subagent transcript line 16).
- R2 (B LR6): Retirement is one identity-checked mutation. It keeps the denial evidence in the attempt history with a not-started state and the denial kind, and releases only this attempt's window and slot. `abandonDeclaredOutputWindow` deletes without preserving and releases no slot (`hook-state-tracking.ts:1027-1040`), so it is not the retirement. Readers of attempt history never take unit coverage from a retired attempt. The caller fields travel through `DispatchIdentityInput` and `openDeclaredOutputAuthority` (`declared-output-window.ts:10-14`, `:31-36`), and the session-scoped lookup reaches its failure-hook caller (`posttool-failure-skill.ts:73`).

### Terminal evidence
Excluded: owned by the sibling leaves fork-terminal-stop and completion-replay.

### Retry ownership
Excluded: owned by the sibling leaf retry-ownership.

### Typed skill entry
Excluded: owned by the sibling leaf typed-entry-refusal.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs the real `pretool-skill.ts` and `advance-phase.ts` on temporary state files, extending their existing tests. No new runner.
- The host is an outside stage. The `permission-rule` and `user-rejected` cases read the unmodified recorded transcripts in `issues/chart/dispatch-records/probes/transcripts/` (p5 main, p8 main, p14 subagent), with the record's `tool_use_id` and session taken from the matching hook log row. The `automode-*`, `interrupted` and `cancelled` cases, the unstamped execution error and the conflict are hand-written, because no Skill call with those stamps was captured.
- No auth, secret, browser or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/hooks/pretool/pretool-skill.ts` (passing the caller fields at admission, reconciling before admission), `.claude/hooks/pretool/declared-output-window.ts` (`DispatchIdentityInput` and the forwarding in `openDeclaredOutputAuthority`), `.claude/hooks/infrastructure/hook-state-tracking.ts` (the caller fields on the dispatch record, `resolveDispatchByToolUse` with its new session parameter, the unfinished-record admission refusal, the one retirement mutation, `preserveAttemptRecord` carrying the not-started state and denial kind), its caller `.claude/hooks/posttool/posttool-failure-skill.ts`, the dispatch and attempt record types in `.claude/hooks/infrastructure/hook-state-core.ts` (`SkillDispatch`, `AttemptRecord`), the phase-close reconcile and attempt-history readers in `.claude/workflow/scripts/advance-phase.ts` (`recordExcusedByProof`, the unfinished-record reader, unit coverage), the agent transcript derivation now in `.claude/hooks/posttool/posttool-taskstop-skill.ts` (`deriveAgentTranscriptPath`, shared rather than copied), and their existing tests (A,B).

Literal interfaces: the transcript entry field `toolDenialKind` on the outer entry whose `message.content` holds the `tool_result` block for the record's `tool_use_id` (p14 subagent transcript line 16) (A,B), with the seven host values in [binary-extract.txt](../../../chart/dispatch-records/probes/binary-extract.txt), and the derived agent transcript path `<dirname(transcript_path)>/<session_id>/subagents/agent-<agent_id>.jsonl`.

States and their consumers:
- Caller fields: the pretool event's `agent_id` and transcript path, stored apart from the worker `agent_id` that the Skill receipt binds. Consumer: the reconcile, which reads the calling transcript (A,B).
- Retired attempt: kept in the attempt history as not-started evidence with the denial kind, its window and slot claim released by the same identity-checked mutation. Consumers: admission (no refusal, no occupancy, no claim count), phase close (no refusal, no unit coverage), triage readers (A,B).
- Conflict: a stamped record with a receipt, claim or completion stays live and is reported. Consumer: the operator through the existing refusal output.

Exclusions: no change to the TTL, `isNeverForked`, `stop-excluded-worker.ts` or PermissionDenied handling. Records stamped `interrupted` or `cancelled` keep today's behavior.

Dependencies: none.

Open for the plan:
- The caller field names. `abandonDeclaredOutputWindow` deletes without preserving and releases no slot, so it is not the retirement (amendment R2).
- How much of the calling transcript a reconcile reads: the denied call's result sits a few entries after its `tool_use`.
