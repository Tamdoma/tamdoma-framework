# Design: fork-terminal-stop

## Binding decisions, verbatim

### Terminal evidence (Q1: What tells the framework that a forked dispatch finished its work?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../chart/dispatch-records/slots/forks-merged.md), [B's rebuttal](../../../chart/dispatch-records/slots/forks-rebuttal-B.md) and probes p11 to p14 run after it ([EVIDENCE](../../../chart/dispatch-records/probes/EVIDENCE.md)). Every change B's rebuttal asked for is adopted. Lines tagged (A) alone after the rebuttal go to B's leaf review.

Q1 terminal stop:
1. Completion stays per worker on SubagentStop through the one idempotent completer (lock). A correlated stop completes only when it is the worker's terminal stop, which needs all three (A,B):
   1. Handback: when the stop's `permission_mode` is `auto`, the worker's successful SubagentHandback (PostToolUse with its `agent_id` and `tool_response.success: true`) was recorded before this stop. Other modes never offer handback (H5) and skip this test (A, the separate no-handback rule B's X3 asked for, observed in p11).
   2. Own shells: no `backgroundTaskId` from the worker's own Bash receipts is listed `running` in this stop's `background_tasks` (A,B).
   3. Own agents: every async Agent child from the worker's own receipts is terminal in the lifecycle ledger. Its latest event is a stop that passed this same rule, with no SubagentStart after it. Applying the rule to each child covers descendants. A child missing from `background_tasks` is never proof (B F1).
2. Lifecycle ledger (A): hook state keyed by session and agent id for every agent, not only dispatch workers. It is fed by PostToolUse Agent (async launch receipts), PostToolUse Bash (background receipts), PostToolUse SubagentHandback, SubagentStart and SubagentStop. The new matchers are PostToolUse Agent, Bash and SubagentHandback plus SubagentStart, and each acts only on the fields named here.
3. A stop that fails the rule is a suspension (A,B). It writes no verdict, and the record, window and slot stay open. The record keeps the latest suspended stop's evidence: time, agent transcript path, last assistant message, `background_tasks`, `permission_mode` and effort level. A stop held before its receipt carries the same fields, and the drain applies the same rule (A).
4. The HALT and failed-status checks (`skill-completion.ts:301`, `:345`) read the handback message when the run handed back, else `last_assistant_message` (A). The stop after a handback has an empty last message (H5).
5. Effort completeness replaces only the `end_turn` proxy (A,B). The transcript is complete when its last attributed entry closes the run the stop reports: the result entry of the worker's successful handback, or assistant text equal to the stop's `last_assistant_message`. This proves arrival, not terminality (B X3). A null `stop_reason` is accepted. The wait budget, the `incomplete-transcript` expiry, attribution and the mismatch refusal are unchanged.
6. No cascade from a child's terminal stop to its parent's suspended stop (A). In p11 the fork resumed 30 ms after its child's stop and then wrote its file (rows 16 to 19), so a cascade would have completed it early.
7. Limits (A):
   1. A worker can resume after its terminal stop to answer a late child notification (p12 rows 28 and 36, where it only acknowledged). A later stop for a completed record is a no-op on the idempotent completer. New work after a terminal stop is outside this rule and was not observed.
   2. Auto mode with the handback flag off leaves records suspended. The refusal names the missing handback and `CLAUDE_CODE_SENDMESSAGE_HANDBACK`.
   3. A `-p` fork does not wait for its children (sub-agents docs), so its record stays suspended until the replay.
   4. Background kinds other than Agent and Bash are not tracked.

9. Rejected (A,B): stop tokens, the first stop, elapsed time, log arrival as terminal authority, all-foreground batches and a replay that skips effort. Also rejected: the meta `finished` flag (A, H4), absence from `background_tasks` as proof for agent children (B F1), a handback-only rule (A, H5) and a child-to-parent cascade (A, p11).
10. Dependency: none on walk-resume/residue-verdicts. The replay calls the shared completer with main's current rules, and no criterion promises residue-verdicts' disposition (A,B, B X1).

Dissent: none open.

Leaf review amendments, 2026-10-17, from [B's leaf review](../../../chart/dispatch-records/slots/leaf-review-B.md), each adopted by A after checking the cited lines:
- R1 (B LR1): The replay completes or clears a record only on current terminal evidence for the selected worker. Either the worker's latest recorded stop passes the Q1 rule, counting only child terminal stops recorded before that stop, with no SubagentStart of the worker after it, or, for a record made before the ledger existed, the worker's complete attributed transcript records no async Agent launch and no background Bash launch and ends on the result of its own successful handback. A legacy transcript with such a launch is reported unresolved, because in p12 the fork's handback succeeded (row 32) while its resumed child stopped only at row 35 (B final-shape check). A retained stop superseded by the worker's SubagentStart is never used, and a child's later terminal stop never makes an earlier worker stop terminal (p11 rows 9, 16 and 17). An old `completed_at` and a later log are never terminal authority. Otherwise the replay reports unresolved. Ledger events keep their write order under the state lock. This replaces item 7.3: a `-p` fork's only stop comes before its children end, so the replay reports it unresolved.
- R2 (B LR2): The exact-attempt selector is session, window key and the attempt's admission time `opened_at` (`hook-state-tracking.ts:219-225`, `recheck-completion.ts:97-99`). The replay checks it again under the lock before any write, never acts on a later attempt that replaced the named one, and refuses a named attempt whose archived record lacks the inputs a replay needs. `--step <phase>` stays unchanged.
- R3 (B LR4): Proofs keep the recordings unchanged. A receipt payload keeps the fields its log row recorded intact and omits those the logger cut, because the hooks read only the fields named in item 2. A handback's full input comes from the same recorded transcript. A field no recording holds is left out where the real boundary permits it (`effort-guard.ts:178` accepts absent hook effort). Cases built from other material are labelled synthetic and kept apart from the recorded sequences. The p6 and p10 fork transcripts end on a handback result with `stop_reason: null`, and the p12 fork transcript ends on a resumed `end_turn` text (line 38).
- R4 (B LR5): Item 4's handback message is the `tool_input.message` of the worker's SubagentHandback call whose result succeeded, correlated by session, worker and `tool_use_id`. The result's own `message` is only the host acknowledgement "Report delivered to your caller." (p12 fork transcript lines 32 and 33). A later refused handback (p12 row 31) does not replace it. The held-stop drain and the replay pass that same report to the shared completer, so a replay keeps a handback HALT or failed refusal with its reason.

### Replay (Q2 of the same fork)
Excluded: owned by the sibling leaf completion-replay.

### Never-started dispatch
Excluded: owned by the sibling leaf denied-dispatch.

### Retry ownership
Excluded: owned by the sibling leaf retry-ownership.

### Typed skill entry
Excluded: owned by the sibling leaf typed-entry-refusal.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs the real hook scripts (`subagentstop-skill.ts`, the new receipt and start hooks, `posttool-skill.ts` for the held-stop drain) on temporary state files, extending the existing handler tests. No new runner.
- The host is an outside stage, so the event sequences come from the recorded probes in `issues/chart/dispatch-records/probes/`: p6 (waiting stop, early stop after the child's report, enforcement re-prompt, handback), p10 (background shell), p11 (default mode, no handback), p12 (child and grandchild, late resume after a terminal stop). The recordings stay unchanged (amendment R3). A payload keeps the fields its log row recorded intact and omits those the logger cut ([EVIDENCE](../../../chart/dispatch-records/probes/EVIDENCE.md) Recordings), a handback's full input comes from the same recorded transcript, and an absent `effort` is allowed by the real boundary (`effort-guard.ts:178`). (A,B)
- Effort criteria read the unmodified fork transcripts in `probes/transcripts/`: p6 and p10 end on a handback result with `stop_reason: null`, and p12 and p11 end on `end_turn` text. Cases built from other material, such as a cut or mismatched transcript, are labelled synthetic and kept apart from the recorded sequences. (A,B)
- No auth, secret, browser or live call is involved, and no live model run is needed.

## Leaf architecture
Owned surfaces: `.claude/hooks/posttool/subagentstop-skill.ts` (`handleSubagentStop`), the held-stop drain in `.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/infrastructure/effort-evidence.ts` (`buildForkEvidence` completeness, `waitForForkComplete`), the evidence read in `.claude/hooks/posttool/skill-completion.ts` (`completeDispatch`, the `HALT`/`status: failed` match and `recordSkillHalt`), the dispatch record and ledger types in `.claude/hooks/infrastructure/hook-state-core.ts` and their writers in `.claude/hooks/infrastructure/hook-state-tracking.ts` (`holdPendingStop` and a new ledger writer), new hook entry scripts for PostToolUse Agent, Bash and SubagentHandback and for SubagentStart, their registration in `.claude/settings.json`, and the existing tests of these files.

Literal interfaces: the host payload fields `agent_id`, `permission_mode`, `background_tasks[].id/type/status`, `agent_transcript_path`, `last_assistant_message`, `tool_use_id`, `tool_response.isAsync`, `tool_response.agentId`, `tool_response.backgroundTaskId`, `tool_response.success` and the SubagentHandback `tool_input.message` (the worker's report, while the result's `message` is only the host acknowledgement) (A,B), and the transcript entry fields `toolUseResult.success` and `toolEndsTurn`, as recorded in [EVIDENCE](../../../chart/dispatch-records/probes/EVIDENCE.md) H3 to H6 for Claude Code 2.1.302.

States and their consumers:
- Ledger entry per session and agent id: launch receipts (child agent ids, background shell ids), the successful handback with its report (a later refused handback does not replace it), SubagentStart and SubagentStop events in their write order under the state lock, and each stop's rule outcome (A,B). Consumers: the stop rule here, and completion-replay, which judges a worker's latest recorded stop against it (amendment R1).
- Suspended stop on the dispatch record: the fields of decision item 3 plus the condition that failed (criterion 6). Consumers: completion-replay's re-evaluation and its refusal text, retry-ownership's terminal snapshot timing.
- Terminal stop: the only stop that reaches `completeDispatch`, passing the handback report as the evidence the HALT and failed-status checks read. retry-ownership takes its terminal output snapshot at this point.

Exclusions: the replay, its selector, its terminal-evidence test (amendment R1) and every refusal's text are owned by completion-replay. Phase-close readers are unchanged. No change to the DONE-log collision guard, the effort pin or the mismatch refusal. Background kinds other than Agent and Bash stay untracked (decision item 7.4).

Dependencies: none.

Open for the plan:
- Where the shared rule lives so the stop handler, the held-stop drain and completion-replay call one function.
- Keeping the PostToolUse Bash hook cheap on the many foreground calls, for example by returning before any state read when `tool_response` has no `backgroundTaskId`.
- Pruning of ledger entries alongside the session's existing hook-state cleanup.
