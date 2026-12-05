# refusal-cap final-shape check, slot B

2026-12-03, main 7277b65be1. Disagreements only. Points 3, 4, 5 and 6: none.

## F1. Point 1, "handoff_path appears in the worker's first prompt" picks the wrong set

Checked against the first user entry of every fork transcript under `.claude/hooks/tests/fixtures` (171 that start "Base directory for this skill").

- F1a. 24 of the 140 forks that name a handoff path name more than one. Their inputs cite earlier phases' handoffs. Example: `client-voice-spine/landing/happy/04-copy-verify/transcript-child.jsonl` names `landing-happy-copy-prep-001.json`, `landing-happy-copy-execution-001.json` and its own `landing-happy-copy-verify-001.json`. The same holds for the website verify and review recordings.
  - Case that goes wrong: one of the other named handoffs still has an open, unbound fork dispatch in the session (a parallel sibling, or an earlier attempt left open and replayable after a block). The rule sees several matches and refuses nothing. Verify and audit skills are the ones that cite other handoffs, and #848 is an audit skill dispatched in parallel.
  - Worse case: the worker's own dispatch is not in the candidate set and exactly one other named handoff is. The refusal then names another dispatch's log path, the worker writes it, and that dispatch's completion reads a fresh log it did not produce.
- F1b. 31 of the 171 forks name no handoff path in the first prompt. Some are probe skills with no handoff (p6). Others are real handoff forks: `context-acceptance/combined-child.jsonl` (first prompt 145,007 chars, no `hand-route.json`), `backlink-audit-spine/recordings/analysis-happy/transcript-child.jsonl`. The prompt carries the handoff's content, not its path. For these the fallback never matches and an unbound fork is never refused.

What removes it. Match the fork's own argument, not any mention. The leaf has to name the one place the injected prompt identifies its own handoff (page 1 prints the handoff first), and compare that identity with the dispatch. F1b shows a path string is not always there, so the handoff `id` from the printed handoff is the candidate key. Record the share of forks the fallback reaches, measured on the recordings, as an acceptance number.

## F2. Point 2, the existing reader closes a shell only on `completed`

`inspectWorkerTranscript` in `effort-evidence.ts` closes a background Bash launch only on a notice with `<status>completed</status>`, a matching `<tool-use-id>`, and a matching `<task-id>` when the launch recorded one. The shape says "status is final" and "reuses" that reader. These differ.

- Case that goes wrong: a shell that failed or was killed carries a non-`completed` status. Reused as is, the reader keeps it open, and the gate denies with "stop it with TaskStop <id>" for a shell that is gone. TaskStop on a dead task does not return success, so the shell never closes by the second rule either. Both refusals are spent on a false claim and none is left for a missing log found after.

What removes it. The leaf states the closed set explicitly: any final notice status, or a TaskStop result for that id, successful or reporting the task is not running. No recording under the fixtures shows a failed or killed shell notice, so the status values need one capture before they are written into the reader.

## F3. Point 2, launches are keyed on the input flag, the ledger on the result

The reader finds launches by `run_in_background` on the tool input. The ledger records a shell from `tool_response.backgroundTaskId` (`lifecycle-posttool.ts`). The recordings hold one background Bash launch, with both set, so they agree today. This is a note, not a defect: key the gate on the task id the launch result recorded (`launchResultTaskId` already reads it), so the gate and the ledger cannot name different shells.

## Bottom line

F1 is the one to fix before the leaf: matching any handoff path in the first prompt is ambiguous for 24 of 140 recorded forks and finds nothing for 31 of 171. Match the fork's own handoff identity instead.
