# Brief: legacy-shell-notice

## What

`recheck-completion.ts` replays a record made before the lifecycle ledger when its worker's only background launches are Bash commands whose completed host notice sits in the worker's own transcript before the final SubagentHandback call. Every other legacy launch case stays unresolved.

## Why

Tamdoma/tamdoma-framework#303: a `content-review` record whose worker ran one background Bash, received its `completed` notice, wrote its log and handed back can never replay, because `legacyTerminalEvidence` refuses any recorded launch. The phase cannot advance without a full rerun of 284 pages.

## Done-criteria

1. Replaying a pre-ledger record whose worker transcript is the committed p10 fork recording (`.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p10-fork.jsonl`, unchanged) through the `recheck-completion.ts` exact-attempt selector completes the record through the shared completer, with the worker's correlated successful handback result as the transcript's last attributed entry; on the base commit the same replay reports `recorded launches still open`.
2. The same replay reports unresolved, naming the open launch, for each of these hand-written variants of that transcript (labelled synthetic): notice missing; notice placed after the handback call; notice `<tool-use-id>` naming a different launch; notice `<task-id>` differing from the task id the launch result recorded while worker, session and tool-use id match (A,B); the final handback result not successful, or attributed worker activity after it (A,B); notice carrying another agentId or sessionId; the same notice text in an assistant entry or in a user entry without `isMeta: true` and the `task-notification` / `session-task` origin; notice status `failed`, `killed` or `blocked`; a second background Bash with no notice.
3. A legacy transcript holding an async Agent launch stays unresolved even when a completed notice for that launch is present (committed `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p12-fork.jsonl` plus that notice, labelled synthetic).
4. A ledger record's replay and the live stop handler behave as on the base commit for the recorded p6, p10, p11 and p12 sequences.
