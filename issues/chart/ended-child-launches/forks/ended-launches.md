# ended-launches

## Question

Q1. When a forked worker's background child ends on a harness-ended reply (`ended` terminal: a non-null stop_reason other than end_turn, tool_use or pause_turn, with no tool_use block) and its transcript holds a background Bash launch with no completed task-notification, what lets phase close accept that child? Today `.claude/hooks/scripts/recheck-completion.ts` proveAbsentChildTerminal refuses on any open launch before it reads the terminal, and `.claude/hooks/infrastructure/effort-evidence.ts` inspectWorkerTranscript closes a Bash launch only by a completed notice placed before the terminal.

Q2. Where does that rule live: only in absent-child recovery (recheck-completion), or in the shared inspectWorkerTranscript that the live stop path (hook-state-tracking.ts evaluateAgentStopBefore) and recheck both call?

Q3. Does the same rule cover a child that ends with an `end_turn` final reply while a background Bash it launched has no notice, or only harness-ended children?

### Carries

- Signposts (A's picks): forks/signposts.md. 5a source fix; 6a a halt names its fix, no waiver flags; 4a no new repair commands for consumers.
- Intake: INTAKE.md (#567). Related merged work: issues/closed/pipeline-plumbing/ended-child-terminal (#466), issues/closed/pruned-child-recovery, issues/closed/recheck-child-paths, issues/closed/resumed-agent-completion.
- Opening map: slots/map-merged.md, section ended-child-launches.

## Findings

Merged notes with attribution: slots/ended-launches-merged.md. B's blind notes: slots/ended-launches-B.md. B's rebuttal: slots/ended-launches-rebuttal-B.md (withdraws E, accepts H on condition of the subagent-shell observation; Q2 and Q3 none).

Research (tier, source, date, finding, what it changed):
- better-than-training · code.claude.com/docs/en/tools-reference#when-a-background-command-stops, read 2026-11-08 · a background subagent's command keeps running after a final response, until it exits, is stopped or times out · removed option E (the ended terminal alone proves nothing for a background child's shell).
- better-than-training · code.claude.com/docs/en/hooks#stop-input, read 2026-11-08 · Stop/SubagentStop `background_tasks` lists each in-flight task (types include `shell`), scoped to the parent session, present when the registry is reachable · made the stored worker-stop snapshot the liveness authority (option H).
- better-than-training · observation p1, 2026-11-08 (below) · a real SubagentStop snapshot lists a running main-session shell under the Bash tool's task id · proves id equality for main-session shells only.
- better-than-training · local transcripts, 2026-11-08 · 86 subagent background Bash launches: no notice ever arrived after the launching child ended, and 13 never got one · not proof either way. It shows the class is real beyond #567.
- better-than-training · repo, 2026-11-08 · `recheck-completion.ts:404` already reads `suspended_stop.background_tasks` and passes it only to evaluateAgentStopBefore (`:412-414`). proveAbsentChildTerminal (`:300`) has no tasks parameter. inspectWorkerTranscript computes each Bash launch's host task id (`effort-evidence.ts:570`, launchResultTaskId `:439-457`) but returns only labels (`:633`). The existing tests (`.claude/hooks/tests/pruned-child-replay.test.ts` ended-c1..c5, criterion-2 rows `:631-638`) set no `background_tasks`. `seedSuspendedWorker` (`:212`) accepts `suspendedFields`.

Observation p1 (free; rode on a research subagent the door ran for this fork, with no separate model launch):
- command: the door ran `sleep 400` as a background Bash (task id `bp638nv06`), then one Explore research subagent (`a0f52ccf0de3e26ed`). It then read `.spec/orchestrator/.hook-state.json` `pending_skill_stops["9f0e4ce4-70a8-49b9-b571-c70c588c5cfa:a0f52ccf0de3e26ed"].background_tasks`.
- identity: the operator's Claude Code login on this machine, claude 2.1.319, framework hooks at HEAD 654ed8b6a2.
- result: `[{"id":"bp638nv06","type":"shell","status":"running"},{"id":"a0f52ccf0de3e26ed","type":"subagent","status":"running"}]`.
- cleanup: the sleep ends on its own (400 s). No files written beyond the hook state the session already writes.
- limits: proves that a main-session shell is listed by its Bash task id at a subagent's stop. It does NOT prove that a shell launched by a subagent appears in the parent-session snapshot (the #567 case). Proof p2 owes that.

Observation p2 (paid, run under the leaf grant approved by the operator 2026-11-08 "yes, run it"; 1 of 1 subagent invocation used):
- command: the door (session 9ec3624e-6304-4398-8531-ad1ab6ec68b6) ran one Agent tool call, subagent_type Explore, model haiku (`a34e1ce901056c6fb`), told to run `sleep 300` as a background Bash, report the task id and end. It then read `.spec/orchestrator/.hook-state.json` `pending_skill_stops["9ec3624e-6304-4398-8531-ad1ab6ec68b6:a34e1ce901056c6fb"].background_tasks` and grepped the subagent transcript `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9ec3624e-6304-4398-8531-ad1ab6ec68b6/subagents/agent-a34e1ce901056c6fb.jsonl` for the Bash result.
- identity: the operator's Claude Code login on this machine, claude 2.1.319, framework hooks at HEAD 64464c54e3.
- date: 2026-11-08.
- result: the subagent's Bash result printed task id `b3s52xueq` (transcript). The SubagentStop snapshot recorded at the subagent's stop was `[{"id":"a34e1ce901056c6fb","type":"subagent","status":"running"},{"id":"b3s52xueq","type":"shell","status":"running"}]`. The subagent-launched shell is listed in the parent-session snapshot under the same id the Bash result printed. Pass.
- cleanup: the `sleep 300` process (pid 4176496) was killed after the read; `pgrep` showed it gone. No files written beyond the hook state and transcripts Claude Code already writes.
- second stop (same invocation, no extra Agent call): after the kill, the host delivered the shell's exit notice to the subagent, which resumed and stopped again (`stop_event_index` 3). That stop's snapshot was `[{"id":"a34e1ce901056c6fb","type":"subagent","status":"running"}]`: the exited shell `b3s52xueq` is no longer listed. `agent_lifecycle` records `launched_shells: ["b3s52xueq"]` and the exit as status failed, exit 143.
- limits: proves a subagent-launched shell is listed by its Bash task id while it runs and is dropped from the next stop's snapshot once it exits. It does not reproduce a harness-ended (`stop_sequence`) child, which the leaf's fixtures cover by hand-written transcripts, and it observes the subagent's own stops, not a later worker stop of a different agent.

B's rebuttal condition (subagent-shell observation) is met by p2.

## Taken

A's pick under full autopilot (not operator words), 2026-11-08:

- Q1: H. A harness-ended child's background Bash launch with no completed notice counts terminal for absent-child recovery when the worker stop's recorded host `background_tasks` snapshot is present and lists no task with that launch's host task id. Any snapshot entry carrying that task id keeps refusing, because the snapshot lists in-flight tasks only. An absent snapshot (undefined) keeps refusing, naming the missing snapshot. A launch whose host task id was not recorded keeps refusing. Agent launches keep refusing. Reason: the host's own task registry is the one liveness authority the live path already uses (`hook-state-tracking.ts:1842-1847`), so no second authority, command or waiver is added (signposts 5a, 6a). Rejected: E (the docs say a background subagent's command outlives its final response), a completed-notice-only rule, a retire command, process scans and output-file reads. Standing consultant dissent: none. B accepts H conditional on p2 (rebuttal Q1).
- Q2: the rule lives in recheck-completion's absent-child recovery. proveAbsentChildTerminal receives the stored snapshot it already has in scope at `:404`. inspectWorkerTranscript returns each open launch's kind and host task id alongside the existing labels, with no change to its terminal logic, and its worker caller (`:482`) is unchanged. The live path is unchanged. Rejected: clearing launches inside the shared inspector, changing the live path. Dissent: none.
- Q3: only `ended` children. An `end_turn` or handback child with an uncollected Bash keeps refusing. Reason: signpost 2a, the reported failure. Rejected: widening to success-shaped endings. Dissent: none.

Binding avoidance mechanisms: an absent snapshot never counts as "nothing in flight". Timestamp, resume, unknown-offer and attribution refusals stay. No transcript edit or manufactured notice. Proof p2 runs before handoff.
