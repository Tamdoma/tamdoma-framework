# Brief: ended-child-shell-evidence

## What

Completion replay (`bun .claude/hooks/scripts/recheck-completion.ts`) accepts a background child that the harness ended (`ended` terminal) while a background Bash it launched has no completed task-notification. It does so only when the worker stop's recorded host `background_tasks` snapshot is present and lists no task with that launch's host task id. The child is then recorded failed-terminal, and the worker's own completion decides the phase. In every other case the replay keeps refusing and names the open launch: the snapshot is absent, the snapshot lists the task, the launch's host task id is unrecorded, the launch is an Agent, or the child ended on `end_turn` or a handback.

## Why

Tamdoma/tamdoma-framework#567: a forked `arch-discover-providers` worker finished, and every check passed. One background child had been ended by the harness ("Autocompact is thrashing", `stop_reason: stop_sequence`) after it launched a background Bash. recheck-completion refuses with "transcript has open launches" before it reads the terminal shape. The phase cannot leave `network-research`, and only hand-editing `.hook-state.json` clears it. #466 (ended-child-terminal) accepted harness-ended children only when they had no open launch. A background subagent's shell may outlive the subagent (Claude Code tools reference, "When a background command stops"). So the host's own task registry, recorded at the worker's stop, decides whether that shell is still in flight.

## Done-criteria

1. Replaying a suspended dispatch completes the phase, with the child recorded `failed-terminal` and its transcript sha recorded. This holds when the only unresolved child ended on a harness-ended reply after launching a background Bash, has no completed notice, and the stored worker-stop `background_tasks` snapshot is present and does not list that Bash's host task id. The snapshot may list other tasks, such as other shells or subagents.
2. In the same scenario the replay leaves the record unresolved, naming the child and its open launch, in each of these cases: the snapshot lists that task id with any status, the snapshot is absent, or the launch result recorded no host task id.
3. The replay still refuses, as today, in each of these cases (A,B): an ended child with an open background Agent launch, an `end_turn` child with an open background Bash, a handback-terminal child with an open background Bash, a child whose offer evidence is unknown, a child whose terminal entry has no parseable timestamp, an ended child whose transcript ending predates a recorded later start, an ended child stamped at or after the worker stop, and a child whose transcript lines are attributed to another agent or another session.
4. The worker's own terminal evidence and the live stop handling behave as before (A,B): a worker with its own open launch is still refused by the replay, and a live SubagentStop of a forked worker reaches the same outcomes as on the base.
