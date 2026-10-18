# Forks merged: dispatch-records

A merged its own view with [forks-B.md](forks-B.md). Tags name the slots that hold a line. A's host probes are below, and B's notes had none.

## Host probes (A)

Claude Code 2.1.302, 2026-10-17, scratch project `scratchpad/probe-dr/proj` (session scratchpad of 773ba851), model claude-haiku-5-5, `--setting-sources project`, only a logging hook installed. Cleanup: probe tmux sessions killed by exact name, no state outside the scratch folder.

- H1 typed entry. p1 and p2 ran in `-p` mode and p7 ran interactive in auto mode. A typed `/probe-skill hello` fires UserPromptSubmit, then UserPromptExpansion with `command_name: probe-skill`, `command_args: hello`, `command_source: projectSettings` and `expansion_type: slash_command`. A `{"decision":"block","reason":…}` reply to UserPromptExpansion ends it with "UserPromptExpansion operation blocked by hook: <reason>". No model turn, no tool event and no Stop follow.
- H2 denials. Every denial leaves an `is_error: true` tool_result for the call's `tool_use_id` in the calling transcript. None fires PostToolUse or PostToolUseFailure.
  - p5, dontAsk mode: PreToolUse, then Stop. The result reads "Permission to use Skill has been denied because Claude Code is running in don't ask mode…".
  - p8, default mode with an `ask` rule on Skill and the operator choosing "No": PreToolUse only, and the turn is interrupted with no Stop. The result reads "The user doesn't want to proceed with this tool use…".
  - Auto classifier: 143 recorded denials in this machine's transcripts (Bash, Edit, Agent and Write, none on Skill), all `is_error: true`, reading "Permission for this action was denied by the Claude Code auto mode classifier…".
  - The text differs by mode. The flag does not.
- H3 fork waiting on a background Agent child (p6 and p9, interactive, auto mode). The fork gets a SubagentStop at every turn end:
  - one while its child runs (p6 18:47:01, "The child agent is running in the background…"),
  - more after the child's report,
  - a last one right after its own `SubagentHandback` (PostToolUse SubagentHandback, `agent_id` = fork, `tool_response.success` true).

  The child's handback is a separate PostToolUse carrying the child's `agent_id`. When a run ends on the handback call, its last assistant entry is that tool_use with `stop_reason: null`. The child's transcript has no `end_turn` entry at all, and the fork's waiting stop does have `end_turn`.
- H4 launch receipts and running list (p6, p9, p10). The fork's Agent launch is a PostToolUse Agent with `agent_id` = fork and `tool_response` `{isAsync:true, status:"async_launched", agentId:<child>}`. Its background Bash is a PostToolUse Bash with `agent_id` = fork and `tool_response.backgroundTaskId`.

  SubagentStop `background_tasks` lists `{id, type: subagent|shell, status, …}` for the whole session, the stopping fork included. Each child or shell task the fork started is listed `running` at the fork's waiting stop and is gone at its later stops:
  - p6 18:47:10, child gone.
  - p10 19:05:22, shell running, then gone at 19:05:36.

  The host's `agent-<id>.meta.json` has `parentAgentId`, but its `finished` flag turns true at every turn end, the waiting stop included (p9 19:02:09). So it is not a terminal marker.
- H5 handback scope. The 2.1.302 binary offers handback only in auto mode (`e.mode==="auto"` plus a flag). It re-prompts a run that ends without one ("[handback-send-enforce]", at most 3 times), as seen at p6 18:47:14. p3 (`-p`, dontAsk) had no handback, and its last entry was `end_turn`.
- H6. A tool event fired inside a subagent carries the main session's `transcript_path` plus `agent_id`.
- H7. The fork's 5 s transcript wait polls for `end_turn` (`effort-evidence.ts:405-422`). It was added on 2026-09-23 (`60c6d09b9`), before handback-ending runs.
- Limits:
  - One host version and the Haiku model.
  - The p6 and p9 logger did read-modify-write appends and lost rows. p9 lacks the fork's last stop, which p6 and p10 show. p10 used append-only writes.
  - No auto-classifier denial of a Skill call was captured.
  - A child still listed `running` at a fork stop that comes immediately after the child's report was not seen, but it is not excluded.

## D1 terminal-evidence

Root cause (A, from H3, H5 and H7): one wrong target fails both ways. `end_turn` on the last entry means "finished" (`effort-evidence.ts:286-294`), but a waiting stop has `end_turn` (#295), and a run that ends on a handback never has it (#290). The first correlated stop also means "terminal" (`subagentstop-skill.ts:65-87`).

- Q1 (A,B): keep per-worker SubagentStop completion, and gate the `completeDispatch` call on a lifecycle check.
  - (A) A stop is a suspension while any background work the worker started is listed `running` in that stop's `background_tasks`. That work is each Agent launch receipt's `agentId` and each Bash receipt's `backgroundTaskId` where the receipt carries the worker's `agent_id`.
  - (A,B) A suspension writes nothing: the record, its output window and its slot stay open, with no verdict and no triage problem. A stop with no such work running ends the run and completes through the one idempotent path.
  - (A) A held stop keeps its own `background_tasks`, and the PostToolUse drain applies the same rule.
  - (A) Nested work is covered, because a child that waits on its own work stays listed `running` (H3).
- (B) A handback can supply finality where the host proves its meaning. A: H5 limits handback to auto mode, so a handback-only rule would hang every other mode. The stop after a handback is already a stop with no work running (H3, H4), so the running-work rule covers it. A: no handback clause.
- Effort (A,B): replace only the `end_turn` proxy.
  - (A) The transcript is complete when its last attributed entry closes the run the stop reports. That entry is either an assistant text entry equal to the stop's `last_assistant_message`, or the result of the worker's own `SubagentHandback` call.
  - (A,B) Null `stop_reason` is accepted. The wait budget, its `incomplete-transcript` expiry, attribution and mismatch refusal are unchanged. A truncated transcript stays unverified.
- Q2 (A,B): extend `recheck-completion.ts` as the one replay.
  - An exact-attempt selector replaces latest-claim-by-phase (`recheck-completion.ts:59-81`).
  - (B) The replay runs every check the first completion runs and rebuilds their inputs. Effort is rebuilt from the worker transcript under the new rule, a mismatch still refuses, and context delivery gets its fork context. Today the replay nulls effort (`skill-completion.ts:199`, which counts as eligible at `:333`) and has no fork context (`:213`).
  - (A,B) A deferral clears only on verified effort. The report separates "this attempt verified, phase still waiting on other work" from failed verification (`recheck-completion.ts:130`).
  - (A,B) Refusals that a replay resolves name it with the attempt selector: the failed or deferred record at phase close, the DONE-log collision and the killed-run triage problem. A refusal for a suspended record names the worker and that it is still running.
  - (A,B) The DONE-log collision stays. The replay runs only when the operator runs it (check-retirement 2a).
- Rejected (A,B): stop tokens, first stop, elapsed time, log arrival as terminal authority, all-foreground batches, and a replay that skips effort. Rejected (A): the meta `finished` flag (H4) and a handback-only rule (H5).
- Dependency:
  - (A) none on walk-resume/residue-verdicts, because the replay calls the one shared completer and uses whatever finding rules main holds.
  - (B) A replay that consumes the shared disposition depends on residue-verdicts.
  - Open for rebuttal.

## D2 never-started-dispatch

- (A,B) Pretool admission stays a provisional reservation. A correlated host denial retires it:
  - its output window and slot claim are released,
  - the record is kept as not-started evidence with no unit coverage,
  - it never counts as completed work.
- (A) Sensor: pretool stores the call's `transcript_path` on the record. The call was denied when that transcript holds an `is_error: true` tool_result for the record's `tool_use_id`, the record has no receipt (no `forked` stamp, no agent or task id) and it has no completion.
  - H2 makes this mode-independent with no text match.
  - Execution errors cannot match (B R4), because an executed Skill call fires PostToolUse or PostToolUseFailure, and `posttool-failure-skill.ts:87-97` completes the record.
- (A,B) Reconcile at pretool admission, before the unfinished-record refusal, slot occupancy and the claim count. Also reconcile at phase close.
  - (B) Add an explicit recovery path for when no next call comes.
  - A: phase close is the reader that blocks when no next call comes, so no separate command.
  - Open for rebuttal.
- (B) Retirement matches session plus `tool_use_id` plus the admitted attempt under the state lock. The `tool_use_id` lookup gains its session parameter (`hook-state-tracking.ts:577`).
- (A) A Skill call made inside a subagent reports the main transcript (H6), so its result is not found there and its record keeps today's behavior. Framework dispatches come from the main lane, because slot skills render their worker inline (`meta-batch-slot-1/SKILL.md:17`).
- 2a check (A): a denial is a host fact about a call that never ran, not a verdict on work. The existing `isNeverForked` excusal is automatic for the same reason.
- Rejected (A,B): `agent_id` absent, TTL, PostToolUseFailure alone. Rejected (A): PermissionDenied alone (auto only, H2) and denial text matching.

## D3 retry-ownership

- (B, A agrees) A verified retry of the same handoff owns the pages its blocked predecessor wrote. It owns only pages whose admission bytes match the predecessor's terminal snapshot and that the retry's accepted evidence covers.
  - The blocked attempt keeps its admission baseline and a terminal output snapshot. That snapshot survives same-key replacement, which drops it today (`hook-state-tracking.ts:219`).
  - Retry verification freezes the transferred paths with its own outputs, and the commit-time drift check stays.
  - Pages that were dirty before the predecessor, unmatched hashes, ambiguous overlaps and older records without a snapshot stay held, with a hold naming the missing proof.
  - Unrelated holds are not suppressed (`step-commit.ts:233`, `:253`).
- (A,B) Depends on D1. Today's `completed_at` can be stamped before the worker's real end (#295), so the terminal snapshot must come from a terminal stop.
- Rejected (A,B): carrying the old baseline forward, clearing untracked holds, adopting a whole directory, committing blocked outputs, and supersession as file provenance.

## D4 typed-skill-entry

- (A,B) Block at UserPromptExpansion when `command_name` resolves, aliases included, to a registered skill whose argument kind is handoff (`skill-registry.ts:242`, `:331`, `:381`). The reason tells the operator to have the agent dispatch it through the Skill tool. No record and no window are opened. Positional, setup and unrelated commands pass. H1 confirms this in `-p` and interactive auto mode.
- Rejected (A,B): registering at UserPromptSubmit.

## Proposed leaves (A)

1. `fork-terminal-stop`: D1 Q1 and effort (#295, the #290 sensor).
2. `completion-replay`: D1 Q2 (#290 recovery, the #295 hint), blocked by `fork-terminal-stop`, because its deferral criterion needs the new completeness rule.
3. `denied-dispatch`: D2 (#291).
4. `retry-ownership`: D3 (#293), blocked by `fork-terminal-stop`.
5. `typed-entry-refusal`: D4 (#241).

## Disagreements for rebuttal

- X1: completion-replay's dependency on residue-verdicts.
- X2: an explicit recovery command for denied reservations.
- X3: no handback clause in the terminal rule.
- X4: accepting the unseen child-status race, where a suspension with no later stop leaves the record open.
