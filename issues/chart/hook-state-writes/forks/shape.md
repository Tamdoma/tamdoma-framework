# Shape

## Question

Q1. What does this chart change, now that the lock-timeout count is in?

- 1a (recommended) Move only the agent ledger out of the shared state file. Each agent event is its own small file, written without the lock. The state file keeps the dispatch records and stays small. Recovery rules stay.
- 1b Keep one file and trim it: stop storing each worker's final message in the ledger and run the existing cleanup on every ledger write. Recovery rules stay.
- 1c The full session-map plan: every hook record is an event file, one function computes a run's outcome, and recovery rules for lost writes are deleted.
- 1d Change nothing. Record the findings and close the chart.

### Carries

- Split binding (issues/chart/framework-systemic-wins/forks/split.md, 2026-11-10): the first probe is a free count of real lock timeouts in run logs, before any design is locked. If lost writes are rare, this chart shrinks.
- Signposts (forks/signposts.md): 1a failure classes first, 3a a fragile part may be replaced by a simpler one when its existing proofs still pass, 4a a guard goes with the part it guarded and the leaf names what still catches the failure, 6 a network still being built must be able to receive fixes.
- Earlier decisions that stand:
  - (A) issues/chart/lost-completion-replay/CHART.md:25 and issues/chart/stale-dispatch-close/CHART.md:22 kept lock, file-size and lock-hold work off route "without a measured trace". P3 and P6 below are that trace.
  - (A) issues/chart/lost-completion-replay/forks/lost-receipt.md:43 rejected a bounded retry or a higher LOCK_TIMEOUT.
  - (agent) issues/chart/hook-budget/CHART.md:5: hooks do bounded bookkeeping only, and Skill admission cost does not grow with hook-state size.
  - (agent) issues/chart/dispatch-records/forks/terminal-evidence.md:26: the lifecycle ledger is hook state keyed by session and agent id.
  - (agent) issues/chart/pruned-child-recovery/forks/pruned-child-evidence.md:40-41: retained ledger entries stay authoritative, and recheck never writes `agent_lifecycle`.
  - (agent) learnings/LESSONS.md:23: ledger order judges which stop supersedes.

## Findings

Single slot. (A) was read or run by the door on 2026-11-10 at repo HEAD d41fd0ce3f. (agent) came from a read-only fact agent and is not rechecked.

### Mechanism

- (A) One lock file guards `.spec/orchestrator/.hook-state.json`. A waiter retries every 50 ms for up to 5,000 ms with no queue (hook-state-core.ts:711-712, :751-785). A lock older than 10 s is removed as stale (:713, :768-771).
- (A) Every strict write reads and parses the whole file, copies it to a backup, and rewrites it whole (:901-920, :1022-1039). On lock timeout the write throws and nothing is saved (:1027-1029).
- (A) The host kills lifecycle hooks at 3 s and dispatch hooks at 8 s (.claude/settings.json: PostToolUse Agent, Bash, SubagentHandback and SubagentStart 3 s; SubagentStop, PreToolUse Skill, PostToolUse Skill 8 s). The 3 s limit is shorter than the 5 s lock wait, so a lifecycle hook stuck on the lock is killed without printing.
- (agent) Non-test write sites of `mutateHookStateStrict`: 61, of which 40 in hook-state-tracking.ts. Test sites: 144. The legacy `writeHookState` has no caller outside hook-state-core.ts.
- (A) `agent_lifecycle` is referenced 19 times in 5 non-test files (hook-state-tracking.ts 10, hook-state-core.ts 4, recheck-completion.ts 3, stop-excluded-worker.ts 1, posttool-skill.ts 1) and 75 times in 12 test files. No JSON fixture holds it.
- (A) The ledger cleanup `pruneAgentLifecycle` (hook-state-tracking.ts:556-594) runs only inside `pruneSkillDispatches`, which only dispatch paths call (:266, :863, :878, :962, :1003, :1055, :1704, :2042). Ledger writes do not call it.
- (A) A stop event stores the worker's final message (hook-state-tracking.ts:1906). recheck-completion.ts:414-415 and :445-446 read it back as replay evidence.

### Probes

P1. Count of real lock timeouts (the split binding).
- Command: `rg -l -F -e 'Failed to acquire lock within timeout' -e 'Strict mutation lock acquisition failed' -e 'Could not acquire lock for state write' --glob '*.jsonl' /home/ivan/.claude/projects`, then each file's matching lines through `jq 'select(.type=="attachment" and ((.attachment.type // "")|startswith("hook_")))'`.
- Inputs: 5,866 Claude transcript files, every project on this machine, modified 2026-09-23 to 2026-11-10.
- Identity: local user, read-only. Versions: transcripts from Claude Code 2.1.x, ripgrep, jq.
- Result: 24 files contain a string. 0 are real hook error records. All 24 quote code, tests or reports.
- Cleanup: none, read-only.
- Limits: this machine and Claude transcripts only. Runs on other machines are not visible. Codex and pi session matches were not classified. A hook the host killed prints nothing, see P2.

P2. Hooks the host cancelled or that failed.
- Command: `rg -o '"attachment":\{"type":"hook_(non_blocking_error|blocking_error|cancelled|error_during_execution)","hookName":"[^"]+"' --glob '*.jsonl' /home/ivan/.claude/projects | sort | uniq -c`, then the error text of each group through jq.
- Inputs and identity: as P1.
- Result: 1 `hook_cancelled` (PreToolUse:Bash, 2026-10-21). 627 `hook_non_blocking_error`: PreToolUse:Bash 460, UserPromptSubmit 45, PreToolUse:Read 43, PostToolUse:Read 43, SubagentStop 11, PreToolUse:Skill 8, PreToolUse:Write 7, PostToolUse:Skill 7, PreToolUse:Edit 1, PostToolUseFailure:Skill 1. All 27 in the four dispatch hooks, and 586 of the other 600, are `Unexpected while resolving package 'js-yaml'` or `Module not found`, all dated 2026-10. None is a lock timeout.
- Cleanup: none, read-only.
- Limits: as P1. Whether any of the 27 left a dispatch open was not checked.

P3. Time of one read, backup and rewrite.
- Command: a scratch bun script ran 25 cycles of read, `JSON.parse`, `copyFileSync`, `JSON.stringify(state, null, 2)`, write and rename on a scratch copy of `.spec/orchestrator/.hook-state.json`.
- Inputs: the live file, 4,406,418 bytes. Host: 32 cores, 123 GB RAM, bun 1.4.4.
- Result: median 10.1 ms, worst 15.9 ms. Parts at the median: read 0.8, parse 2.5, backup 0.6, stringify 4.6, write 1.5.
- Cleanup: scratch folder deleted.
- Limits: idle host, one warm process, no contention.

P4. Cold start of a hook process.
- Command: `bun -e "import './.claude/hooks/infrastructure/hook-state-core.ts'"`, 5 runs.
- Result: 17 to 48 ms.
- Limits: import only. Time per tool call end to end is still unmeasured. Claude transcripts record no hook durations.

P5. What fills the file.
- Command: `jq` over `.spec/orchestrator/.hook-state.json`, never printed.
- Result: `agent_lifecycle` is 4,168,985 of 4,406,418 bytes. 1,305 entries from 96 sessions, 9 updated in the last hour, the oldest 23 days old. The `message` field of 905 stop events holds 2,871,453 bytes. `offer` holds 211,951. Median entry 477 bytes, largest 27,918.
- Limits: this repo runs no skill dispatches, so the cleanup never runs here. The 9.8 MB consumer file of the field reports is not on this machine. (agent) The largest consumer file here is 226,262 bytes.

P6. Many hooks writing at once.
- Command: a scratch driver started K bun processes at the same instant. Each called the real `mutateHookStateStrict` once, pointed at a scratch folder through `TAMDOMA_TEST_SPEC_ROOT`.
- Inputs: three scratch state files built from the live file. Times in ms.

| File | K | Failed | Over 3 s | Median | Worst |
|------|---|--------|----------|--------|-------|
| 0.4 MB | 10 | 0 | 0 | 253 | 453 |
| 0.4 MB | 30 | 0 | 0 | 253 | 704 |
| 0.4 MB | 60 | 0 | 0 | 153 | 403 |
| 0.4 MB | 120 | 0 | 0 | 203 | 855 |
| 4.4 MB | 10 | 0 | 0 | 266 | 468 |
| 4.4 MB | 30 | 0 | 0 | 766 | 1,469 |
| 4.4 MB | 60 | 0 | 0 | 715 | 1,819 |
| 4.4 MB | 120 | 0 | 1 | 1,016 | 3,021 |
| 8.3 MB | 10 | 0 | 0 | 282 | 483 |
| 8.3 MB | 30 | 0 | 0 | 781 | 1,485 |
| 8.3 MB | 60 | 0 | 0 | 1,535 | 2,989 |
| 8.3 MB | 120 | 0 | 35 | 1,935 | 4,788 |

- Result: every write was saved. At 8.3 MB, 60 writers reach the 3 s host limit and 120 reach 4.8 s of the 5 s lock limit. At 0.4 MB, 120 writers finish in under 0.9 s.
- Cleanup: scratch folder deleted.
- Limits: one write per process, while real hooks also judge stops and read transcripts. A same-instant start is the worst burst. Idle host with 93 GB free, no memory pressure.

### Field reports of real lock timeouts

Lines read by the door.

- issues/chart/pipeline-plumbing/INTAKE.md:352: `pretool-skill` timed out twice and failed once with the lock timeout, during write-satellite-batch round 3.
- issues/chart/satellite-walk-unblock/INTAKE.md:393, :411, :419 (#513): three forked review children stopped together and lost their SubagentStop record. The state file was about 9.8 MB and host memory was under pressure.
- issues/chart/lost-completion-replay/INTAKE.md:37, :71 (#522): the same timeout in posttool-skill left batch b2 open.
- issues/chart/stale-dispatch-close/INTAKE.md:34, :46-47 (#533): the receipt write and the SubagentStop were both lost, to the lock timeout and the 8 s hook limit, with three forked batches stopping close together.

### What the evidence says

- F1. Lost writes are rare on this machine: 0 in 48 days. They are real in the field: at least two satellite network runs, four reports.
- F2. The wait grows with two things: how many hooks write at once and how big the file is. The agent ledger is 95% of the file, and every agent event of every worker rewrites all of it.
- F3. Only 3 of the 9 issues in the session map's chain are lost writes (#513, #522, #533). (agent) The other 6 are other causes: #466 and #567 a child the harness ended, #514 a resumed suspended stop, #534 a session restart, #545 a text match on HALT, #563 a stale hard break.
- F4. No storage change prevents a hook that crashed or that the host killed before it wrote. The recovery rules in recheck-completion.ts also cover that case. Nothing else catches it, so under signpost 4a those rules stay.
- F5. Trimming alone (1b) is bounded by what a run legitimately holds in its last hour. Here the final messages are 69% of the ledger, so the cut is about 3x, and the field file's makeup is unknown.
- F6. The October hook failures were a missing `js-yaml` package, gone in November. Recorded only.

### Correction, 2026-11-10 (A, after the pick)

- Option 1a's words "stays small" hold for this repo's file only. A field file measured by part was 82% dispatch and attempt records (issues/chart/pipeline-plumbing/INTAKE.md:355). The evidence and the question it opens are in forks/leaf-scope.md.
- The Mechanism line "75 times in 12 test files" is wrong: 56 references in 7 test files, 19 in 5 non-test files.

## Taken

Operator, 2026-11-10 (door pane t3k), verbatim: "1a,"

- Q1: 1a. Only the agent ledger moves out of the shared state file. Each agent event is its own small file, written without the lock. The state file keeps the dispatch records. Foreclosed: 1b (trim one file), 1c (all hook state as event files, recovery rules deleted), 1d (no change).

Reason: none stated beyond the pick. The round was shown twice, the second time in simpler words at the operator's request, with the same four options.

Binding from the chosen option:

- Dispatch records stay in `.spec/orchestrator/.hook-state.json` under the existing lock.
- The recovery rules in recheck-completion.ts stay (F4).
- A run in flight when the update arrives must still close. The leaf carries a done-criterion for it.
- Event order must hold. The existing order tests must still pass.

Drawing of the chosen option, as shown:

```text
1a
+---------------------------+
| state file: dispatches    |
|   one lock, stays small   |
| agent event files         |
|   no lock                 |
+---------------------------+
```
