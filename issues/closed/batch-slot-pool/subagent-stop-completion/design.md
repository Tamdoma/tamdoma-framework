# Design: subagent-stop-completion

## Binding decisions, verbatim

### batch-concurrency.md · Q2 (operator 2026-09-18: "2a")
Per-worker completion: PostToolUse:Skill binds receipt agentId, SubagentStop hook in settings.json closes only that run's window, reads its log, runs HALT/gates/progression; one idempotent completion path; reversed event order handled. Supersedes lock 2a of `hooks-reports-import/forks/skill-async-completion.md` for background forks. Foreclosed: TTL-only closure with log reads.

### batch-concurrency.md · Q3 (operator 2026-09-18: "3a")
Give the coordinator a deadline below the grant. It stops starting new batches at that point, stops still-running children with TaskStop, and leaves unfinished units pending for the next round, which the existing round protocol already supports. No TTL renewal on child writes. Foreclosed: tying the window to the Skill call's life with no clock (two sessions share one hook state file).

### completion-contract.md · Taken
Settled by batch-concurrency.md Q2. Supersedes the 2026-09-13 lock "every Skill return is terminal" for background forks; synchronous returns keep the current terminal path. Foreclosed: all-foreground batch skills (operator round 2: "We need to keep the Skill as it is"), log-landing completion, TTL-only closure.

### Operator 2026-09-18, round 2, verbatim
"We need to keep the Skill as it is. I'm just wondering if we can have more than 2 at the same time. [...] I would also like to have some reporting, but if it's not possible, I don't want to rebuild the whole system Unless it uses the exact primitives we are using now."

Excluded here: slot pool and rendering (slot-pool-dispatch), argument-kind (argument-kind-frontmatter).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: no user-visible web flow; verification is hook tests plus one live run (B: including a launch failure and a short-deadline TaskStop) in a scratch consumer capturing real PreToolUse, PostToolUse and SubagentStop payloads as artifacts. Mandatory negative tests: stop without log, foreign agent id, duplicated stop, reversed order. No secrets, no mocks of the host: recorded payloads are fixtures, the live run is the evidence. Leaf work is agent-owned; no human prerequisite.

## Leaf architecture

Owned surfaces: `.claude/hooks/pretool/pretool-skill.ts` (dispatch record at the window open, :115-118), `.claude/hooks/posttool/posttool-skill.ts` (receipt branch before :489, completion function extracted from :493-516), a new `.claude/hooks/posttool/subagentstop-skill.ts` (or the repo's naming for a SubagentStop entry), (B) a PostToolUseFailure:Skill entry for failed launches, (B) `.claude/hooks/userprompt/userprompt-controls.ts:194-218` (completion line), `.claude/hooks/infrastructure/hook-state-tracking.ts` (dispatch and pending-stop records under the existing strict mutation helpers :24-45), `.claude/settings.json` (SubagentStop and PostToolUseFailure registration), `.claude/workflow/orchestrator/parallel.md` (round deadline), `.claude/hooks/tests/`, `.claude/hooks/checksums.json` regeneration as the repo requires.

Facts inspected 2026-09-18: Skill receipt shape `{status:"forked", agentId, background?:boolean, result}` (installed Claude Code 2.1.276, sha256 8a56c8a1…, output schema at byte 204001450); forked skills fire SubagentStart/SubagentStop with `agent_id` and `agent_type` equal to the manifest `agent:` (`general-purpose`), so matching is by agent id, never by type; SubagentStop input carries `agent_id`, `agent_transcript_path`, `last_assistant_message` (hooks.md, SubagentStop input). Window match is by path (`hook-state-tracking.ts:70-90`); two sessions share the hook state file, so every record is keyed by session id and no cleanup sweeps foreign records.

Interfaces: dispatch record `{session_id, tool_use_id, skill, handoff_path, log_path, agent_id?, task_id?, window_key}`; (B) pending stop record `{session_id, agent_id, received_at, terminal_evidence}` where terminal_evidence is the HALT/failed signal the synchronous path reads from tool output today; (B) outcome = validated log for success, terminal evidence or missing/partial/failed log as failure veto; one `completeDispatch(record)` used by both the synchronous PostToolUse path and the SubagentStop path, guarded by a durable per-dispatch completion claim written before gates run and finalized after. Slot occupancy (slot-pool-dispatch) is released inside `completeDispatch`; this leaf exposes the hook point and slot-pool-dispatch fills it.

Exclusions: no Agent lane, no SubagentStart pairing, no `last_assistant_message` as success authority (the validated log is; (B) it may only veto), no change to synchronous skills' behavior, no TTL renewal.

Dependencies: none. Prerequisite for slot-pool-dispatch.

Credentials: none.
