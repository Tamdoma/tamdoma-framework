# Plan: fork-terminal-stop

## Decisions

- **D1 — one shared terminal-stop rule.** A pure evaluator `evaluateAgentStop(sessionId, agentId, stop)` in `hook-state-tracking.ts` is called inside `mutateHookStateStrict` for every correlated `SubagentStop`, dispatch worker or not. It reads only the ledger entry for `session_id:agent_id` plus the stop payload and returns `{verdict, conditions}`; the writer `recordAgentStop` appends `{kind:'stop', at, outcome}` to the same entry in the same mutation. The handler, the drain and completion-replay all read this ledger rather than re-deriving the rule. This answers "where the shared rule lives": in `hook-state-tracking.ts` beside `holdPendingStop`/`drainPendingStop`, because the rule is a ledger read and its result is a ledger write.
- **D2 — ledger shape.** `HookStateData.agent_lifecycle?: Record<string, AgentLifecycleEntry>` keyed `session_id:agent_id`. An entry holds `session_id`, `agent_id`, `launched_agents: string[]`, `launched_shells: string[]`, `handback?: {tool_use_id, message, at}` (first success only; a later refused or successful handback never replaces it), and `events: Array<{kind, at, outcome?}>` in ledger write order. `preserveStrictOwnedState` in `hook-state-core.ts` learns `agent_lifecycle` or strict writers would silently drop the section.
- **D3 — rule order and conditions.** `evaluateAgentStop` returns `terminal` plus zero conditions, or `suspended` plus every failed condition, each `{kind, id}`:
  1. `permission_mode === 'auto'` and no recorded successful `handback` → `{kind:'missing-handback'}`. Every other mode skips the handback test (H5). The condition's recorded detail names the flag: `missing handback in auto mode (CLAUDE_CODE_SENDMESSAGE_HANDBACK)`.
  2. Any id in `entry.launched_shells` listed `status: 'running'` in the stop's `background_tasks` → `{kind:'shell-running', id}`.
  3. Any `child` in `entry.launched_agents` whose ledger entry's latest event is not a `stop` with `outcome.terminal`, or has a `start` after that stop → `{kind:'child-not-terminal', id}`. Absence from `background_tasks` is never evidence either way (B F1); the ledger is the only source.
- **D4 — new hook entry points.** One receipt hook `.claude/hooks/posttool/lifecycle-posttool.ts` registered under three matchers (`Agent`, `Bash`, `SubagentHandback`), and `.claude/hooks/posttool/subagentstart-lifecycle.ts` for `SubagentStart`. Both are observational, always `exitAllow()`. `lifecycle-posttool` answers the "cheap Bash" question: it reads `tool_response` before any state work and returns early unless the response carries the one field it needs — `backgroundTaskId` for Bash, `{isAsync:true, agentId}` for Agent, `{success:true}` for SubagentHandback — so the many foreground calls cost only a stdin read.
- **D5 — handler flow.** `handleSubagentStop` parses `agent_id`, `session_id`, `agent_transcript_path`, `last_assistant_message`, `permission_mode`, `background_tasks`, `effort.level`; calls `recordAgentStop` (evaluates + appends in one mutation); then:
  - dispatch found + `terminal` → `waitForForkComplete(...)` then `completeDispatch` with `terminalEvidence = entry.handback?.message ?? last_assistant_message` (R4). Return `'completed'`.
  - dispatch found + `suspended` → write `dispatch.suspended_stop` `{at, agent_transcript_path, last_assistant_message, background_tasks, permission_mode, effort_level, conditions}`, close no window, claim nothing, return `'suspended'`. Latest suspended stop overwrites the evidence.
  - no dispatch → `holdPendingStop` extended with `rule_outcome`, `conditions`, `permission_mode`, `background_tasks`; return `'held'`.
- **D6 — drain applies the stored verdict.** `drainPendingStop` keeps the stored `rule_outcome`. In `posttool-skill`, a bound receipt drains the held stop; it completes only when `rule_outcome === 'terminal'` **and** the ledger holds no `start` event after that stop (replay-order guard from R1). A drained held stop that fails now writes `suspended_stop` on the bound record instead of completing; the record, window and slot stay open.
- **D7 — effort completeness replaces the proxy.** `ForkObservationInput` gains `lastAssistantMessage`. `buildForkEvidence` marks `complete` when the last attributed entry (matching `agentId` + `sessionId`) is:
  - a `type:'user'` entry with `toolUseResult.success === true`, `toolEndsTurn === true`, and its `tool_result.tool_use_id` resolves to an earlier `tool_use` block named `SubagentHandback`; or
  - an assistant entry whose joined text equals `lastAssistantMessage` exactly.
  Otherwise `incomplete-transcript`. `stop_reason` is no longer consulted (`null` accepted by not reading it). `waitForForkComplete` gains the same argument and passes it to the probe; the budget, poll interval, attribution and mismatch refusal are unchanged.
- **D8 — suspended evidence survives completion.** `suspended_stop` is never cleared; the `Suspension` record is the worker's latest held stop. Completion preserves it so completion-replay (R1) and the criterion-6 read see which condition last held the record.
- **D9 — ledger pruning rides the existing pass.** `pruneSkillDispatches` gains a `pruneAgentLifecycle(state, now)` call dropping entries whose latest `at + DECLARED_OUTPUT_WINDOW_TTL_MS <= now`. No separate cleanup path: dispatch records and their lifecycle evidence expire on the same horizon. This answers the pruning question.
- **D10 — recorded sequences drive the rule tests.** Event payloads for p6/p10/p11/p12 are reconstructed into `fixtures/fork-terminal-stop/events-*.jsonl`, one object per wire event: kept fields verbatim, `last_assistant_message` at its recorded 200-char cut except on message-equality terminal stops where the wire carried the full text (recovered from the same run's transcript, R3), `tool_response` restricted to the recorded-intact fields, `tool_input` only where the logged event carries it plus the handback `message` recovered from the same run's transcript (R3). `transcript_path`/`agent_transcript_path` are placeholders rewritten to committed fixture copies because the recorded absolute paths are dead. Unmodified probe transcripts live beside the events for the effort-evidence cases. For the spawned handler sequences the completing stop's `agent_transcript_path` is a synthetic transcript (fingerprinted prompt, matching model/effort, the recorded ending shape: handback-result tail for p6/p10, final `end_turn` text equal to the stop message for p11/p12) — the unmodified probe transcripts are not usable there because `checkContextDelivery` fails their fingerprintless first prompt. Synthetic payloads (missing-child `background_tasks`, cut transcript, synthetic transcripts) are labelled synthetic.
- **D11 — existing fixtures move to the new completeness.** `writeVerifiedForkTranscript` and every `last_assistant_message` in the spawned/handler tests are updated so each "complete" transcript ends on either a recorded-shape handback-result tail or a last assistant text equal to the stop message. `effort-i` switches its derived TaskStop transcript to a synthetic handback-result tail; that keeps the transcript-derivation proof while matching the new rule.
- **D12 — TaskStop and replay are untouched.** `posttool-taskstop-skill.ts` keeps completing on explicit kill (not a SubagentStop correlation) and gains only the new `lastAssistantMessage` argument (`null`). `effort-evidence-reconcile.ts` passes `null` for `lastAssistantMessage` too: rebuilt pre-ledger records verify only on a handback-result tail, matching the leaf-review direction that a legacy transcript without its own handback stays unresolved. `recheck-completion.ts` and every completion-replay surface are owned by the sibling leaf and are not edited.

## Read-first

- `.claude/hooks/posttool/subagentstop-skill.ts` — stop handler to extend.
- `.claude/hooks/posttool/posttool-skill.ts` — receipt bind + held-stop drain.
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch`, HALT/`status: failed` match at the evidence read.
- `.claude/hooks/infrastructure/effort-evidence.ts` — `buildForkEvidence`, `waitForForkComplete`, `ForkObservationInput`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `holdPendingStop`, `drainPendingStop`, `resolveDispatchByAgent`, `pruneSkillDispatches`, new evaluator/writers.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `PendingSkillStop`, `HookStateData`, `preserveStrictOwnedState`, `mutateHookStateStrict`.
- `.claude/hooks/infrastructure/hook-logger.ts` — `readHookStdinJson` field names.
- `.claude/settings.json` — PostToolUse/SubagentStop matcher blocks to extend.
- `issues/chart/dispatch-records/probes/EVIDENCE.md` + `hook-logs/{p6-fork,p10-bgbash,p11-fork-default,p12-nest}.log` + `transcripts/` — recorded wire shapes and transcripts.
- `.claude/hooks/tests/subagent-stop-handler.test.ts`, `subagent-stop-completion.test.ts`, `effort-evidence.test.ts`, `harness/paged-prompt.ts` — fixture conventions.

## Interfaces

- Host payloads: `agent_id`, `agent_type`, `agent_transcript_path`, `last_assistant_message`, `permission_mode`, `background_tasks[].id/type/status`, `tool_name`, `tool_use_id`, `tool_input.message`, `tool_response.{isAsync,status,agentId,backgroundTaskId,success}`, `effort.level`, `hook_event_name`, `session_id`, `transcript_path`.
- Transcript fields: `toolUseResult.success`, `toolEndsTurn`, `tool_result.tool_use_id`, `tool_use` block `name`/`id`, `agentId`, `sessionId`, `stop_reason` (ignored by the new rule), `version`, `effort`.
- `evaluateAgentStop(sessionId, agentId, stop) → {verdict:'terminal'|'suspended', conditions: StopCondition[]}` where `StopCondition = {kind:'missing-handback'|'shell-running'|'child-not-terminal', id?:string, detail:string}`.
- `recordAgentStop(...)` — appends the evaluated stop under the lock; new writers `recordAgentLaunch`, `recordShellLaunch`, `recordHandback`, `recordAgentStart` feed the ledger from `lifecycle-posttool`/`subagentstart-lifecycle`.
- `PendingSkillStop` gains `rule_outcome`, `conditions`, `permission_mode`, `background_tasks`. `SkillDispatch` gains `suspended_stop`.
- `ForkObservationInput`/`waitForForkComplete` gain `lastAssistantMessage`.

## Units

Serial-solo: every wave holds exactly one unit, so implement-issue's rule has A implement this plan itself with no workers.

### Wave 1 — terminal-rule implementation

Owns: `.claude/hooks/infrastructure/hook-state-core.ts`, `hook-state-tracking.ts`, `effort-evidence.ts`, `posttool/subagentstop-skill.ts`, `posttool/posttool-skill.ts`, `posttool/lifecycle-posttool.ts` (new), `posttool/subagentstart-lifecycle.ts` (new), `.claude/settings.json`, `.claude/docs/` / `orchestrator.md` one-line hook updates, `tests/subagent-stop-handler.test.ts`, `tests/subagent-stop-completion.test.ts`, `tests/effort-evidence.test.ts` (fixture updates only), `tests/harness/paged-prompt.ts` if the handback tail lands there. Prerequisite: none. Lands first: yes.

### Wave 2 — audit + no-doc confirmation

Owns: one-line doc updates if wave 1's wording lands (`hooks/AREA.md`, `orchestrator.md`); otherwise the one-line "no doc affected" statement. Prerequisite: wave 1.

Doc line: `orchestrator.md` names the lifecycle hooks once; `AREA.md` lists the two new entry scripts. No SKILL.md is touched.

## Criterion proofs

All criterion tests live in `.claude/hooks/tests/fork-terminal-stop.test.ts`, committed red in `ec712a9ac`. Plan-stage run (`check forkstop-plan-tests: 1`, log `implementation/check-forkstop-plan-tests-1792267386690-824127.log`): 11 of 12 cases fail for the missing rule; `effort: p11 and p12 unmodified transcripts verify on last-message equality` passes early because the old `end_turn` proxy accepts them, and is proven again under the new rule at implementation.

| # | Criterion | Test (`bun test -t`) | Command | Size | Rerun trigger |
|---|-----------|--------------------|---------|------|---------------|
| 1 | p6 auto: waiting and pre-handback stops suspend; the post-handback stop completes DONE with log on disk | `p6:` | `akrogon run-check --name 'forkstop-p6' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t 'p6:'` | minutes | rule or receipt changes |
| 2 | p10: the stop while shell `b8d6j46tp` runs suspends; the stop after it clears completes | `p10:` | `akrogon run-check --name 'forkstop-p10' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t 'p10:'` | minutes | shell listing/rule changes |
| 3 | p12: row-34-style stop suspends while the child is resumed; completes after child+grandchild terminal stops; child absent from `background_tasks` still suspends | `p12:` + `p12-missing-list` | `akrogon run-check --name 'forkstop-p12' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t 'p12'` | minutes | ledger/child rule changes |
| 4 | p11 default: waiting stop suspends; final stop completes after log | `p11:` | `akrogon run-check --name 'forkstop-p11' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t 'p11:'` | minutes | mode-branch changes |
| 5 | held stops judged by the same rule at receipt: held waiting stop suspends, held terminal stop completes with the stored handback report | `drain:` | `akrogon run-check --name 'forkstop-drain' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t 'drain:'` | minutes | drain/bind changes |
| 6 | `dispatch.suspended_stop` records the latest stop's `at` and named `conditions` (missing-handback / shell-running id / child-not-terminal id) | asserted inside `p6:`, `p10:`, `p12-missing-list`, `p11:` (latest suspension kept) | covered by the `p6`/`p10`/`p11`/`p12` commands above | seconds | evidence shape changes |
| 7 | unmodified p6/p10/p11/p12 transcripts complete under the new rule (handback-result tail, null `stop_reason`, last-message equality); synthetic cut transcript unverified; model mismatch refused | `effort:` | `akrogon run-check --name 'forkstop-effort' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t 'effort:'` | seconds | completeness rule changes |
| 8 | `HALT:`/`status: failed` inside the successful handback report blocks with that reason despite an empty `last_assistant_message`; the later refused child handback never replaces it | `halt:` | `akrogon run-check --name 'forkstop-halt' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t 'halt:'` | seconds | evidence read changes |
| 9 | a worker stop after the record completed is a no-op | `late-stop:` | `akrogon run-check --name 'forkstop-late' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t 'late-stop:'` | seconds | completer changes |

One `checks` command runs the whole file (`akrogon run-check --name 'forkstop-plan-tests' -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts`); per-criterion `-t` filters give the sized reruns.

## Notes

- `CLAUDE_CODE_SENDMESSAGE_HANDBACK` is a host flag, not a repo env; `akrogon status` shows no `Missing:` lines. No blocker.
- `permission_mode: 'bypassPermissions'` and any non-`auto` mode skip the handback test identically (design 1.1 names `auto` only).
- Row-20 p6/`p11`/`p12` transcripts are unmodified fixtures; the p12 fork's final `end_turn` text is the stop's `last_assistant_message` taken from the transcript because the 200-char log cut keeps it complete.
