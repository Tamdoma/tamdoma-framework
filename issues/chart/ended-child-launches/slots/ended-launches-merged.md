# ended-launches merged notes (A, B)

## Q1. What lets phase close accept a harness-ended child with an uncollected background Bash?

- Option H, host registry snapshot (A). An open Bash launch of a harness-ended child is terminal when the worker stop's recorded host `background_tasks` exists and lists no in-flight task with that launch's task id. That snapshot is already stored on the dispatch as `suspended_stop.background_tasks` and passed to the replay (`recheck-completion.ts:404`). The live path already uses this authority for the worker's own shells (`hook-state-tracking.ts:1842-1847`). An absent snapshot or a listed `running` task keeps refusing. Cost: it depends on the host listing in-flight shells by the same id the Bash result reports. That needs a real observation.
- Option E, the ended terminal closes Bash launches (B). Reason: "a command that a background subagent started is stopped when the run exits". Cost: it relies on host teardown with no liveness check.
- Rejected (A,B): requiring a completed notice forever (cannot recover #567). A retire command, a process scan or task-output-file reads (signposts 4a and 5a, a second liveness authority). Clearing Agent launches (they keep their own lifecycle records).
- Evidence:
  - (B) code.claude.com/docs/en/tools-reference#when-a-background-command-stops, fetched 2026-11-08.
  - (A) The same section, read 2026-11-08: "A command that the main conversation or a background subagent started keeps running after a final response, until it exits, is stopped, or reaches its time limit." The sentence B cites sits in the `-p` paragraph and means the non-interactive run's exit. The #567 child is a background Agent child, so its shell may outlive it. Option E's premise does not hold for it.
  - (A) code.claude.com/docs/en/hooks#stop-input, read 2026-11-08: `background_tasks` describes "one in-flight task" per entry, with types including `shell`. It is "present when the task registry is reachable and empty when nothing is in flight". SubagentStop arrays are "scoped to the parent session, not the subagent".
  - (A) Local transcripts, 2026-11-08: in 86 background Bash launches by subagents on this machine, no notice ever arrived after the launching child ended, and 13 never got one. This is consistent with a shell outliving silently, or being torn down silently, so it is not proof either way.
  - (B) Free inspector probe: background Bash then `stop_sequence` gives an open launch plus `ended`.
- Pitfalls (A,B): keep the timestamp, resume and unknown-offer refusals (`recheck-completion.ts:324,341,350`). Never edit transcripts or manufacture notices.

## Q2. Where does the rule live?

- (A,B) In absent-child recovery (recheck-completion proveAbsentChildTerminal) only. The shared inspector keeps reporting terminal shape and open launches.
- (B, accepted by A) Premise correction: the live `evaluateAgentStopBefore` does not call inspectWorkerTranscript. Its only production callers are `recheck-completion.ts:328` (child) and `:482` (worker). The live path judges shells from the stop's `background_tasks` and children from the ledger (`hook-state-tracking.ts:1842,1850`), and the transcript judge is a callback that only recovery supplies (`recheck-completion.ts:412`).
- (B) Typed launches: the inspector returns label strings (`effort-evidence.ts:514,633`). The recovery rule needs each Bash launch's host task id (`launch.taskId` from launchResultTaskId), not label prefixes. Expose the existing structured launch, not a parser redesign.
- Rejected (A,B): clearing launches inside the shared inspector, because worker evidence would change for no gain. Changing the live path.

## Q3. end_turn children too?

- (A,B) No. Only `ended` children, the reported failure (signpost 2a). An end_turn child with an uncollected shell stays blocked, as completion-evidence-gate decided for success-shaped endings.
- Pitfalls (B): keep the existing negatives (`pruned-child-replay.test.ts:637,638`). Add the ended-with-Bash positive, ended-with-Agent negative, later-start, wrong-session and worker-ended cases.

## Where the slots differ

- Q1: H (A) versus E (B). The deciding fact is the docs sentence on background-subagent commands (quoted above) and whether the host lists in-flight shells (needs a real observation).
