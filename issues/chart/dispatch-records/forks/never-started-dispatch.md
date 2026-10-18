# Never-started dispatch

## Question
Q1: A Skill call the host denied (auto mode classifier, or the operator rejecting the permission prompt) never starts a worker, but pretool already wrote a dispatch record and an output window. How does that record stop holding the slot, refusing re-dispatch of its handoff and blocking phase close (#291)?

### Carries
- `isNeverForked` keeps the termination barrier for any record whose start is unknown, because something may still be writing (`hook-state-tracking.ts:630-637` comment).
- Lock, skill-fork-lifecycle completion-contract: TTL-only closure is foreclosed.
- Lock, agent-latitude check-retirement Taken 2a (see [terminal-evidence](terminal-evidence.md) Carries).
- Related: [terminal-evidence](terminal-evidence.md).

## Findings
See [INTAKE.md](../INTAKE.md) `## Agent findings`, re-grounded at `e5c0d452d`.
- Host events (raw quotes in [INTAKE.md](../INTAKE.md) Agent findings): an auto-mode denial fires PermissionDenied with `tool_use_id`. An operator rejecting the prompt fires no documented event, and PostToolUseFailure never fires for a denial. An event-only outflow covers auto mode only.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md), [B's rebuttal](../slots/forks-rebuttal-B.md) and probes p13 and p14 plus the denial-kind census run after it ([EVIDENCE](../probes/EVIDENCE.md) H2). B's F2 and F5 are adopted. The sensor below is A's after the rebuttal and goes to B's leaf review.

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

Leaf review amendments, 2026-10-17, from [B's leaf review](../slots/leaf-review-B.md), each adopted by A after checking the cited lines:
- R1 (B LR3): Pretool stores the caller's `agent_id` and transcript path in caller fields of their own. The record's `agent_id` keeps its meaning, the worker the Skill receipt binds (`hook-state-core.ts:355`, `hook-state-tracking.ts:389`), so a nested denial never binds its caller as the worker and still passes the no-receipt corroboration. `toolDenialKind` sits on the outer transcript entry, and the matching `tool_use_id` is in that entry's `message.content` tool_result block (p14 subagent transcript line 16).
- R2 (B LR6): Retirement is one identity-checked mutation. It keeps the denial evidence in the attempt history with a not-started state and the denial kind, and releases only this attempt's window and slot. `abandonDeclaredOutputWindow` deletes without preserving and releases no slot (`hook-state-tracking.ts:1027-1040`), so it is not the retirement. Readers of attempt history never take unit coverage from a retired attempt. The caller fields travel through `DispatchIdentityInput` and `openDeclaredOutputAuthority` (`declared-output-window.ts:10-14`, `:31-36`), and the session-scoped lookup reaches its failure-hook caller (`posttool-failure-skill.ts:73`).

### Probes
Record: [EVIDENCE.md](../probes/EVIDENCE.md) H2, [transcript-extracts.txt](../probes/transcript-extracts.txt), [denial-kinds.txt](../probes/denial-kinds.txt), [binary-extract.txt](../probes/binary-extract.txt).
- Commands: p5 `claude -p "Call the Skill tool with skill probe-skill and args x. If the call is refused, reply REFUSED." --setting-sources project --model claude-haiku-5-5 --permission-mode dontAsk --output-format json`. p8 interactive default mode with an `ask` rule on Skill, where the operator chose "No". p14 `claude -p "<launch a foreground general-purpose subagent that calls the Skill tool with skill probe-skill>" --setting-sources project --model claude-haiku-5-5 --allowedTools Agent --disallowedTools "Skill(probe-skill)" --output-format json`.
- Identity: the operator's local Claude Code login. Version 2.1.302. Date 2026-10-17.
- Result: `permission-rule` (p5, p14 nested) and `user-rejected` (p8) on `is_error: true` results, with no PostToolUse or PostToolUseFailure. The census found 3292 stamped entries on this machine from 2.1.263 to 2.1.302, all `is_error: true`.
- Cleanup: tmux session killed by exact name, files only in the session scratchpad, logs copied to `probes/`.
- Limits: item 8.
