# Terminal evidence

## Question
Q1: What tells the framework that a forked dispatch finished its work? Today it is `stop_reason: end_turn` on the transcript's last assistant entry (#290 rejects finished work when the host wrote null), and the first correlated SubagentStop (#295 records a fork that is waiting on background children as a killed run).
Q2: When a blocking verdict on a record (deferred, killed run, failed) no longer matches the evidence on disk, what re-reads it? Today the rerun that would supersede it is refused by the DONE-log guard, and the replay command `recheck-completion.ts` exists but no refusal names it.

### Carries
- Lock, skill-fork-lifecycle [completion-contract](../../skill-fork-lifecycle/forks/completion-contract.md) Taken, operator 2026-09-18 "2a": background forked skills keep the window open on the Skill receipt and close it per worker on SubagentStop (agent id correlation, one idempotent completion path, reversed order handled). Foreclosed: all-foreground batch skills, log-landing completion, TTL-only closure.
- Lock, new-rules-pilot (merged on main `e5c0d452d`): one failure path. A failed step keeps its failed record and blocks phase close until a later dispatch of the same skill supersedes it or the operator accepts it.
- Lock, agent-latitude [check-retirement](../../agent-latitude/forks/check-retirement.md) Taken 2a, operator 2026-10-16: "the operator decides every change to what blocks; nothing changes by itself". A confirmed block on valid work is a review trigger. Protection checks are kept while a known-bad case is still refused.
- The effort check exists to refuse a worker that ran on the wrong model or effort. A mismatch must stay refused.
- Related: [never-started-dispatch](never-started-dispatch.md), [retry-ownership](retry-ownership.md).

## Findings
See [INTAKE.md](../INTAKE.md) `## Agent findings`, re-grounded at `e5c0d452d`.
- Host events (raw quotes in [INTAKE.md](../INTAKE.md) Agent findings): SubagentStop has no stop reason and no done-versus-waiting field, and its `background_tasks` array is the parent session's. Whether it fires before a fork's background work ends is not documented, so a host probe is owed before a pick relies on it.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md), [B's rebuttal](../slots/forks-rebuttal-B.md) and probes p11 to p14 run after it ([EVIDENCE](../probes/EVIDENCE.md)). Every change B's rebuttal asked for is adopted. Lines tagged (A) alone after the rebuttal go to B's leaf review.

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

Q2 replay:
8. `recheck-completion.ts` stays the one replay (A,B):
   1. An exact-attempt selector (session and window key) replaces latest-claim-by-phase (`recheck-completion.ts:59-81`).
   2. It also takes an unclaimed suspended record and re-evaluates its retained stop against the current ledger by the Q1 rule (B X4). It completes through the shared completer only when the rule passes, else it reports unresolved and names what is still live or missing. Elapsed time and absence from the task list never count.
   3. It rebuilds every check the first completion runs. Effort is rebuilt from the worker transcript under item 5, a mismatch still refuses, and context delivery gets its fork context (`skill-completion.ts:199`, `:213`) (B).
   4. A deferral clears only on verified effort. The report separates "attempt verified, phase still waiting on other work" from failed verification (`recheck-completion.ts:130`) (A,B).
   5. Refusals name it with the selector: a failed or deferred record at phase close, the DONE-log collision, the killed-run triage problem and a suspended record (A,B).
   6. The parent agent or the operator may run it. It changes no check, so check-retirement 2a is not engaged (B F3).
   7. The DONE-log collision guard stays (A,B).
9. Rejected (A,B): stop tokens, the first stop, elapsed time, log arrival as terminal authority, all-foreground batches and a replay that skips effort. Also rejected: the meta `finished` flag (A, H4), absence from `background_tasks` as proof for agent children (B F1), a handback-only rule (A, H5) and a child-to-parent cascade (A, p11).
10. Dependency: none on walk-resume/residue-verdicts. The replay calls the shared completer with main's current rules, and no criterion promises residue-verdicts' disposition (A,B, B X1).

Dissent: none open.

Leaf review amendments, 2026-10-17, from [B's leaf review](../slots/leaf-review-B.md), each adopted by A after checking the cited lines:
- R1 (B LR1): The replay completes or clears a record only on current terminal evidence for the selected worker. Either the worker's latest recorded stop passes the Q1 rule, counting only child terminal stops recorded before that stop, with no SubagentStart of the worker after it, or, for a record made before the ledger existed, the worker's complete attributed transcript records no async Agent launch and no background Bash launch and ends on the result of its own successful handback. A legacy transcript with such a launch is reported unresolved, because in p12 the fork's handback succeeded (row 32) while its resumed child stopped only at row 35 (B final-shape check). A retained stop superseded by the worker's SubagentStart is never used, and a child's later terminal stop never makes an earlier worker stop terminal (p11 rows 9, 16 and 17). An old `completed_at` and a later log are never terminal authority. Otherwise the replay reports unresolved. Ledger events keep their write order under the state lock. This replaces item 7.3: a `-p` fork's only stop comes before its children end, so the replay reports it unresolved.
- R2 (B LR2): The exact-attempt selector is session, window key and the attempt's admission time `opened_at` (`hook-state-tracking.ts:219-225`, `recheck-completion.ts:97-99`). The replay checks it again under the lock before any write, never acts on a later attempt that replaced the named one, and refuses a named attempt whose archived record lacks the inputs a replay needs. `--step <phase>` stays unchanged.
- R3 (B LR4): Proofs keep the recordings unchanged. A receipt payload keeps the fields its log row recorded intact and omits those the logger cut, because the hooks read only the fields named in item 2. A handback's full input comes from the same recorded transcript. A field no recording holds is left out where the real boundary permits it (`effort-guard.ts:178` accepts absent hook effort). Cases built from other material are labelled synthetic and kept apart from the recorded sequences. The p6 and p10 fork transcripts end on a handback result with `stop_reason: null`, and the p12 fork transcript ends on a resumed `end_turn` text (line 38).
- R4 (B LR5): Item 4's handback message is the `tool_input.message` of the worker's SubagentHandback call whose result succeeded, correlated by session, worker and `tool_use_id`. The result's own `message` is only the host acknowledgement "Report delivered to your caller." (p12 fork transcript lines 32 and 33). A later refused handback (p12 row 31) does not replace it. The held-stop drain and the replay pass that same report to the shared completer, so a replay keeps a handback HALT or failed refusal with its reason.

### Probes
Record: [EVIDENCE.md](../probes/EVIDENCE.md), rows cited above.
- Command: interactive `claude --setting-sources project --model claude-haiku-5-5 --permission-mode <auto|default>` in a scratch project with a logging hook on every event, prompt "Call the Skill tool with skill <probe-fork|probe-bgbash|probe-nest>. When it finishes, reply TOP-DONE." (p6, p9, p10, p11, p12).
- Identity: the operator's local Claude Code login. Version 2.1.302. Date 2026-10-17.
- Result: H3, H4 and H5 in EVIDENCE.md. The rule above passes at the final stop and refuses every earlier stop in p6, p10, p11 and p12.
- Cleanup: tmux sessions killed by exact name, files only in the session scratchpad, logs copied to `probes/`.
- Limits: as listed in EVIDENCE.md and item 7.
