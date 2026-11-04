# Seat D — Blind Notes (`lost-receipt`)

Date: `2026-11-02`
Chart: `lost-completion-replay`
Fork: `lost-receipt`

---

## Q1 — Closing an unclaimed/unbound dispatch in `recheck-completion.ts` from proven terminal evidence

> When a forked Skill dispatch's `PostToolUse:Skill` hook loses the hook-state lock before it persists anything (no agent bind, no claim, no completion), how does `recheck-completion.ts` close that exact attempt from proven terminal evidence, without completing a worker that is still running, and so that `advance-phase` can then close the phase?

### 1. Pick (with reason and cost)

**Pick:** Unify `recheck-completion.ts` around a single pre-routing receipt recovery step from the caller transcript plus the existing `rejudgeLatestWorkerStop` + `completeDispatchResult` pipeline, while removing two artificial refusals/filters that block lost-receipt records:

1. **Recover missing receipt state from the caller transcript (`tool_result`) before classifying/routing the target dispatch:**
   - Every admitted `Skill` dispatch record already stores `session_id`, `tool_use_id`, `transcript_path` (caller transcript), `admission_position`, and `expected_pin` from `PreToolUse:Skill`.
   - When `dispatch.agent_id === undefined`, scan the caller transcript (`recordTranscriptPath(dispatch, {})`, starting at `dispatch.admission_position` or `firstLineOffsetWith(transcriptPath, dispatch.tool_use_id)`) for the `type: "user"` line whose `message.content` contains `{ type: "tool_result", tool_use_id: dispatch.tool_use_id }`.
   - If no `tool_result` line exists for `dispatch.tool_use_id`, **refuse** (`skill tool_use has no tool_result in caller transcript; dispatch may still be running`).
   - If the `tool_result` line's top-level `toolUseResult` matches `asForkedReceipt` (`status === 'forked'` and non-empty `agentId`), persist the missed receipt bind into `.hook-state.json` (`bindDispatchAgent`, `stampDispatchForked`, `releaseSlotDispatch`, and `drainPendingStop` for `(dispatch.session_id, agentId)` — carrying over `agent_transcript_path`, `last_assistant_message`, and if the held stop had `background_tasks` while non-terminal, `suspended_stop`).
2. **Collapse `replaySuspended` and `replayForkCompletion` instead of refusing `claimed_at === undefined`:**
   - Remove the `if (kind === 'completion' && dispatch.claimed_at === undefined)` refusal in `recheck-completion.ts:705-708`.
   - Route every forked dispatch (`dispatch.agent_id !== undefined`, whether previously suspended, claimed, or freshly bound from caller transcript recovery) through `rejudgeLatestWorkerStop` and `replayForkCompletion`.
   - In `replayForkCompletion` (and in the inline non-fork `completion` path once `hasToolResultFor` proves the inline call returned), claim an unclaimed record via `claimDispatch(dispatch.window_key)` before invoking `completeDispatchResult(..., { recheck: true })` — the exact pattern `replaySuspended` already uses at `recheck-completion.ts:520-525`. Also pass `argsPath: dispatch.handoff_path ?? dispatch.window_key` on the inline branch (fixing line 733's `argsPath: dispatch.window_key` bug for slot skills).
   - If `state.agent_lifecycle[lifecycleKey(dispatch.session_id, agentId)]` has a stop event, `rejudgeLatestWorkerStop` proves terminal stop (including `noStartAfterStop` and `evaluateAgentStopBefore` over all launched child agents and background shells). If `agent_lifecycle` has no `stop` event for `agentId` (because `SubagentStop` also lost the lock, as in `#513`, or was TTL-pruned while `agent_id` was unbound), require both `evaluateAgentStopBefore(state, dispatch.session_id, agentId, Number.POSITIVE_INFINITY, pending?.background_tasks) === null` (when a ledger entry exists) **and** a terminal handback turn (`DONE`/`BLOCKED`) from `inspectWorkerTranscript(agentTranscriptPath)` + `resolveHandbackOffer` before calling `completeDispatchResult`.
3. **Fix `--step` candidate selection in `candidatesForStep` so passed siblings neither shadow nor collide with unfinished siblings:**
   - In `candidatesForStep` (`recheck-completion.ts:152-164`), remove the `if (record.claimed_at !== undefined || record.suspended_stop !== undefined)` gate (which hides unclaimed lost-receipt records like `b2`) and exclude records with `record.completion_outcome === 'passed'` when any non-passed matching record exists for that step (preserving the `refused: completion already passed (step '<step>')` error when *all* matching records for `<step>` have already passed).

- **Reason:**
  - **Establishes worker identity (`agent_id`) authoritatively:**
    - `state.pending_skill_stops` (`hook-state-core.ts:556-570`) and `state.agent_lifecycle` (`hook-state-core.ts:595-605`) are both keyed by `${sessionId}:${agentId}` and store **neither `tool_use_id` nor `window_key`/`handoff_path`**. Background `Agent` children spawned by a worker also record held stops in `pending_skill_stops` (`fork-terminal-stop.test.ts:491, 546-550`), and multiple forked batches in the same session share both maps. Therefore, `pending_skill_stops` and `agent_lifecycle` cannot map an unbound `Skill` dispatch record to its `agent_id` on their own.
    - By contrast, the caller transcript's `tool_result` entry is keyed 1-to-1 by `record.tool_use_id` and carries `toolUseResult: { status: "forked", agentId: "<id>", result: ... }`. Once `agentId` is read from that `tool_result`, `pending_skill_stops[${sessionId}:${agentId}]`, `agent_lifecycle[${sessionId}:${agentId}]`, and `deriveAgentTranscriptPath(transcriptPath, sessionId, agentId)` all resolve deterministically by exact key.
  - **Never completes a running worker:**
    - If a foreground or background `Skill` has not returned its receipt, there is no `tool_result` for `record.tool_use_id` in the caller transcript.
    - If a background/forked `Skill` returned its `"forked"` receipt while the worker subagent is still running, `toolUseResult.agentId` binds the worker, and `rejudgeLatestWorkerStop` refuses because either no `stop` event exists (and transcript inspection finds no terminal handback turn / live children remain) or `noStartAfterStop` / `evaluateAgentStopBefore` fails.
  - **Closes the phase cleanly for `advance-phase` without duplicate code:**
    - Driving the recovered record through `completeDispatchResult(..., { recheck: true })` runs the single canonical completion pipeline:
      1. `evaluateAttempt(argsPath, logPath)` (`skill-completion.ts:276-282`) parses `b2`'s handoff and `b2`'s `DONE` log and writes the missing `r11` (`network-variety`, `disposition: 'complete'`, `current: true`) row into `08-review/unit-outcomes.json` (idempotent per `attempt_id`).
      2. `closeSkillDeclaredOutputWindow(dispatch.window_key)` (`skill-completion.ts:234`) closes the open declared-output window.
      3. `stampVerifiedUnits` (`skill-completion.ts:394`) and `commitVerifiedStepOutputs` -> `freezeStepOutputs` (`skill-completion.ts:622-662`) populate `record.verified_units` and `record.frozen`.
      4. `finalizeDispatchRecord` (`skill-completion.ts:740-764`) stamps `completed_at` and `completion_outcome = 'passed'`, and calls `releaseSlotDispatch(dispatch.session_id, dispatch.skill, dispatch.tool_use_id)` to clear the leaked slot claim in `state.slot_dispatches`.
      5. When `advance-phase.ts --from network-rendered-review --manifest ...` runs (`advance-phase.ts:369-443`), `blueprintPhaseRecords` sees all phase dispatches with `completed_at !== undefined`, `failure_evidence === undefined`, and `frozen` present, and `coverageMissingUnits` sees zero unfinished units in `08-review/unit-outcomes.json`.
  - **Removes code paths instead of adding one:** Eliminates the `claimed_at === undefined` refusal and merges `replaySuspended` with `replayForkCompletion`.
- **Cost:**
  - Adds one small helper to read the `tool_result` line for `(transcriptPath, admissionPosition, toolUseId)` and extract `asForkedReceipt(entry.toolUseResult)` when `dispatch.agent_id === undefined`.

### 2. Rejected options (with reasons)

- **Rejected Option A — Match an unbound dispatch to `pending_skill_stops` or `agent_lifecycle` by timestamp/heuristic without reading the caller transcript `tool_result`:**
  - **Reason:** Neither `PendingSkillStop` (`hook-state-core.ts:556-570`) nor `AgentLifecycleEntry` (`hook-state-core.ts:595-605`) records `tool_use_id` or `handoff_path`. Both maps also contain entries for background `Agent` children spawned by workers (`fork-terminal-stop.test.ts:491`) and concurrent sibling batches. Guessing by timestamp can bind a child agent's stop or a sibling batch's stop to the wrong `Skill` dispatch.
- **Rejected Option B — Complete an unbound dispatch from the `DONE` log on disk alone (skipping `agent_id` recovery and `rejudgeLatestWorkerStop`):**
  - **Reason:** A worker writes its `DONE` log *before* its final assistant turn and `SubagentStop` (`effort-evidence.ts:510-758`), and potentially while background child agents or background shells it launched are still running (`dispatch-close.md` Taken 2026-11-01). Completing from the `DONE` log alone could close the dispatch while the worker or its background children are still running, violating the fork-terminal-stop invariant.
- **Rejected Option C — Add a standalone `reconcile-unit-outcomes` CLI or teach `advance-phase` to bypass unclosed dispatches when a `DONE` log exists:**
  - **Reason:** Duplicates `completeDispatchResult` (`skill-completion.ts:177-427`). Bypassing `completeDispatchResult` leaves `record.completed_at === undefined`, `record.frozen === undefined`, the declared-output window open in `state.declared_output_windows`, and the slot leaked in `state.slot_dispatches`, which breaks `advance-phase.ts:386-416` (`checkManifestRule`) and subsequent slot dispatches.

### 3. Evidence

| Tier | Source | Date | What it establishes |
|---|---|---|---|
| `better-than-training` | `.claude/hooks/pretool/declared-output-window.ts:43-97` (`openDeclaredOutputAuthority`), `.claude/hooks/infrastructure/hook-state-tracking.ts:246-339` (`openDeclaredOutputWindow`), `.claude/hooks/pretool/pretool-skill.ts:288-295, 535` (`storeExpectedPin`) | `2026-11-02` | At `PreToolUse:Skill`, the dispatch record is persisted with `session_id`, `tool_use_id`, `transcript_path` (caller transcript), `admission_position`, and `expected_pin`. |
| `better-than-training` | `.claude/hooks/infrastructure/hook-state-tracking.ts:125-133` (`hasToolResultFor`), `.claude/hooks/posttool/posttool-skill.ts:46-58` (`asForkedReceipt`), `.claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl:21, 32` | `2026-11-02` | The caller transcript's `type: "user"` line for `tool_result` matching `record.tool_use_id` carries top-level `toolUseResult: { success: true, commandName, status: "forked", agentId, result }`, preserving the exact 1-to-1 `(tool_use_id -> agentId)` receipt on disk even when `PostToolUse:Skill` fails to acquire the lock. |
| `better-than-training` | `.claude/hooks/infrastructure/hook-state-core.ts:556-605` (`PendingSkillStop`, `AgentLifecycleEntry`), `.claude/hooks/infrastructure/hook-state-tracking.ts:533-590` (`prunePendingSkillStops`, `pruneAgentLifecycle`), `.claude/hooks/tests/fork-terminal-stop.test.ts:491, 546-550` | `2026-11-02` | `pending_skill_stops` and `agent_lifecycle` are keyed only by `${sessionId}:${agentId}` (no `tool_use_id` or `window_key`), include child `Agent` stops, and are subject to 1-hour TTL pruning when `record.agent_id` is unbound. |
| `better-than-training` | `.claude/hooks/scripts/recheck-completion.ts:152-164` (`candidatesForStep`), `.claude/hooks/scripts/recheck-completion.ts:201-213` (`eligibility`) | `2026-11-02` | `candidatesForStep` requires `record.claimed_at !== undefined \|\| record.suspended_stop !== undefined` and does not filter out `record.completion_outcome === 'passed'`. In a 2-batch phase where `b1` passed and `b2` lost its receipt, `--step` returns `[b1]` and refuses with `completion already passed`. |
| `better-than-training` | `.claude/hooks/scripts/recheck-completion.ts:505-597` (`replaySuspended`, `replayForkCompletion`), `.claude/hooks/scripts/recheck-completion.ts:705-745` (`main`) | `2026-11-02` | `main` refuses `kind === 'completion' && dispatch.claimed_at === undefined` at line 705, whereas `replaySuspended` at lines 520-525 already claims an unclaimed record via `claimDispatch(dispatch.window_key)` before calling `completeDispatchResult(..., { recheck: true })`. Also line 733 passes `argsPath: dispatch.window_key` instead of `dispatch.handoff_path ?? dispatch.window_key`. |
| `better-than-training` | `.claude/hooks/posttool/skill-completion.ts:197-203, 234, 276-282, 394-417, 622-662, 740-764` (`completeDispatchResult`, `commitVerifiedStepOutputs`, `finalizeDispatchRecord`), `.claude/workflow/scripts/advance-phase.ts:336-352, 369-443` (`coverageMissingUnits`, `checkManifestRule`) | `2026-11-02` | `completeDispatchResult` executes `evaluateAttempt(argsPath, logPath)` (writing the `unit-outcomes.json` row), closes the declared-output window, freezes step outputs (`record.frozen`), marks `completed_at` and `completion_outcome = 'passed'`, and releases `slot_dispatches`, satisfying every check in `advance-phase.ts`'s `checkManifestRule`. |

### 4. Pitfalls (with what removes each)

1. **Pitfall — `--step <name>` regression when all dispatches for a step really have passed:**
   - If `candidatesForStep` simply drops `record.completion_outcome === 'passed'` unconditionally, running `--step <name>` when all attempts for `<name>` are already `passed` would return `[]` and print `unknown step '<name>'` instead of `refused: completion already passed (step '<name>')` (breaking `.claude/hooks/tests/promotion-recheck.test.ts:473`).
   - **What removes it:** Partition step matches into `active = matches.filter(m => m.dispatch.completion_outcome !== 'passed')`; return `active.length > 0 ? active : matches`. When an unfinished sibling like `b2` exists, `active` is `[b2]`; when all siblings have passed, `matches` is returned and `eligibility` (or `selectTarget` when multiple passed siblings exist and all are passed) reports `completion already passed`.
2. **Pitfall — Both `PostToolUse:Skill` AND `SubagentStop` lost the lock (or `agent_lifecycle` was TTL-pruned because `record.agent_id` was unbound for >1 hour):**
   - If `SubagentStart` or `SubagentHandback` created `state.agent_lifecycle[key]` (`ledger !== null`), the current `replayForkCompletion` (`recheck-completion.ts:551-557`) calls `rejudgeLatestWorkerStop`, which immediately fails with `no recorded stop for agent <id>` if `SubagentStop` was also lost — never reaching the transcript fallback at lines 558-575 (`pruned-child-evidence.md` only handled `ledger === null`).
   - **What removes it:** When `ledger !== null` has no `stop` event, verify `evaluateAgentStopBefore(state, dispatch.session_id, agentId, Number.POSITIVE_INFINITY, pending?.background_tasks) === null` (ensuring no launched child agent or background shell is still live in the ledger) **and** require `inspectWorkerTranscript(agentTranscriptPath)` + `resolveHandbackOffer` to find a valid terminal `DONE`/`BLOCKED` handback turn (which already skips hook-injected post-stop turns via `isHookTrailer` from `#513`).
3. **Pitfall — Passing `dispatch.window_key` as `argsPath` for slot skills on the inline `completion` branch:**
   - For slot skills, `dispatch.window_key` is `${handoff_path}#${tool_use_id}`, not a file path. `recheck-completion.ts:733` currently passes `argsPath: dispatch.window_key`, which causes `fs.readFileSync(argsPath)` in `completeDispatchResult` (`skill-completion.ts:209`) and `evaluateAttempt(argsPath, logPath)` (`skill-completion.ts:280`) to fail with `ENOENT`.
   - **What removes it:** Always pass `argsPath: dispatch.handoff_path ?? dispatch.window_key` (matching `replayForkCompletion` at line 582).

### 5. Questions a peer would ask that the fork does not ask

1. **Should `pruneAgentLifecycle` and `prunePendingSkillStops` (`hook-state-tracking.ts:533-590`) also be prevented from pruning entries while an open, uncompleted `Skill` dispatch exists in the same session with `agent_id === undefined`?**
   - Today, `pruneAgentLifecycle` only roots expired entries whose `agentId` is in `record.agent_id` or `record.caller_agent_id` (`hook-state-tracking.ts:563-570`), and `prunePendingSkillStops` prunes unconditionally after 1 hour (`DECLARED_OUTPUT_WINDOW_TTL_MS`). If an unbound dispatch sits for >1 hour before `recheck-completion` is run, both the held stop and the worker's lifecycle entry are pruned on the next hook mutation. Rooting lifecycle/pending-stop entries for sessions that have an unfinalized `record.agent_id === undefined` dispatch prevents losing child-agent stop history across a >1h pause.

---

## Q2 — Live hook path changes in `posttool-skill.ts` vs. relying on replay alone

> Does this chart also change the live hook path so the loss happens less or heals itself (fewer lock acquisitions in `posttool-skill` `main`, a bounded retry, or nothing), or does it rely on the replay alone?

### 1. Pick (with reason and cost)

**Pick:** Collapse the four back-to-back strict hook-state mutations in `posttool-skill.ts` `main()`'s forked-receipt path (`releaseSlotDispatch`, `bindDispatchAgent`, `stampDispatchForked`, and `drainPendingStop` at `.claude/hooks/posttool/posttool-skill.ts:98-181`) into **one** atomic `mutateHookStateStrict` transaction (e.g., `bindForkedSkillReceipt`), and **do not** add a retry loop or raise `LOCK_TIMEOUT`.

- **Reason:**
  - In `posttool-skill.ts:98-181`, every forked `Skill` receipt currently performs **four separate `mutateHookStateStrict` calls** before it even checks whether a held `SubagentStop` needs completion:
    1. `releaseSlotDispatch(sessionId, skillName, toolUseId)` (`posttool-skill.ts:99` -> `hook-state-tracking.ts:2291`)
    2. `bindDispatchAgent(sessionId, skillName, toolUseId, forked.agentId, ...)` (`posttool-skill.ts:150` -> `hook-state-tracking.ts:1441`)
    3. `stampDispatchForked(bound.windowKey)` (`posttool-skill.ts:159` -> `hook-state-tracking.ts:1512`)
    4. `drainPendingStop(sessionId, forked.agentId)` (`posttool-skill.ts:161` -> `hook-state-tracking.ts:1663`)
  - Each `mutateHookStateStrict` call (`hook-state-core.ts:1007-1047`) acquires `.hook-state.json.lock`, reads and `JSON.parse`s the entire ~9.8 MB `.hook-state.json`, runs `pruneExpiredState`, writes `.hook-state.json.bak`, `JSON.stringify`s the state, writes `.hook-state.json.tmp.<pid>`, `fs.renameSync`s it over `.hook-state.json`, and releases the lock.
  - Doing this 4 times in a row on a single receipt turn multiplies lock hold time and disk I/O by 4×, and creates a partial-failure hazard: if mutation #1 (`releaseSlotDispatch`) succeeds and mutation #2 (`bindDispatchAgent`) fails to acquire the lock under parallel sibling activity, the state is left torn (slot released, agent unbound, pending stop undrained).
  - Combining those four in-memory mutations into a single `mutateHookStateStrict` call is a pure simplification: it eliminates 3 redundant read-backup-write-rename cycles per forked skill receipt and makes receipt binding + pending-stop drain atomic, while respecting the `dispatch-close.md` lock against raising `LOCK_TIMEOUT`.
- **Cost:**
  - ~25 lines in `hook-state-tracking.ts` + `posttool-skill.ts` to perform `releaseSlotDispatch`, `bindDispatchAgent`, `stampDispatchForked`, and `drainPendingStop` inside one `mutateHookStateStrict` callback returning `{ bound, held }` (while keeping the existing individual helpers for unit tests or callers that need them).

### 2. Rejected options (with reasons)

- **Rejected Option A — Add a bounded retry loop around `posttool-skill.ts` or raise `LOCK_TIMEOUT`:**
  - **Reason:** `LOCK_TIMEOUT` is already 5000 ms (`hook-state-core.ts:27`) with `LOCK_STALE = 10000` ms (`hook-state-core.ts:28`). `dispatch-close.md` (Taken `2026-11-01`) explicitly locked out raising `LOCK_TIMEOUT` because `SubagentStop` has an 8 s hook timeout in `.claude/settings.json`. Adding a retry loop on top of a 5 s spin-wait risks exceeding the hook process timeout while amplifying lock contention instead of reducing lock hold frequency.
- **Rejected Option B — Do nothing in `posttool-skill.ts` (rely on replay alone):**
  - **Reason:** While `recheck-completion.ts` must handle a lost receipt regardless (because even a single lock acquisition can time out), leaving 4 sequential full-file read-backup-write-rename mutations in `posttool-skill.ts:98-181` preserves gratuitous lock contention and torn-state states between `releaseSlotDispatch`, `bindDispatchAgent`, `stampDispatchForked`, and `drainPendingStop`.

### 3. Evidence

| Tier | Source | Date | What it establishes |
|---|---|---|---|
| `better-than-training` | `.claude/hooks/posttool/posttool-skill.ts:98-181` (`main`), `.claude/hooks/infrastructure/hook-state-tracking.ts:1441-1522, 1663-1677, 2291-2308` (`bindDispatchAgent`, `stampDispatchForked`, `drainPendingStop`, `releaseSlotDispatch`) | `2026-11-02` | On a forked `Skill` receipt, `posttool-skill.ts` executes 4 separate `mutateHookStateStrict` calls sequentially (`releaseSlotDispatch`, `bindDispatchAgent`, `stampDispatchForked`, `drainPendingStop`) before deciding whether to complete or defer to `SubagentStop`. |
| `better-than-training` | `.claude/hooks/infrastructure/hook-state-core.ts:27-29, 902-985, 1007-1047` (`LOCK_TIMEOUT`, `saveHookStateStrict`, `mutateHookStateStrict`) | `2026-11-02` | Every `mutateHookStateStrict` call acquires `.hook-state.json.lock` (5 s timeout), reads/parses `.hook-state.json`, runs `pruneExpiredState`, copies `.hook-state.json` to `.hook-state.json.bak`, serializes and writes `.hook-state.json.tmp.<pid>`, and renames it over `.hook-state.json`. |
| `better-than-training` | `issues/chart/satellite-walk-unblock/forks/dispatch-close.md` (`Taken`, `2026-11-01`) | `2026-11-02` | Raising `LOCK_TIMEOUT` was explicitly rejected because `.claude/settings.json` sets an 8 s timeout on `SubagentStop`. |

### 4. Pitfalls (with what removes each)

1. **Pitfall — Releasing the slot inside the combined forked-receipt mutation when `bindDispatchAgent` returns `status: 'unbound'`:**
   - In `posttool-skill.ts:98-100`, `releaseSlotDispatch` runs unconditionally at the top of `main()` even if `bindDispatchAgent` returns `unbound`. If the combined mutation only ran `releaseSlotDispatch` on `status === 'bound'`, an unbound slot skill would not release its slot.
   - **What removes it:** Inside the single `mutateHookStateStrict` transaction, always run the in-memory `releaseSlotDispatch` logic first (when `isSlotSkillName(skillName)`), then run `bindDispatchAgent` + `stampDispatchForked` + `drainPendingStop` on the same `state` object before saving once.
2. **Pitfall — Duplicate `releaseSlotDispatch` mutation during `completeDispatch`:**
   - When `held` is drained and `posttool-skill.ts` proceeds to `completeDispatch`, `finalizeDispatchRecord` (`skill-completion.ts:759-761`) calls `releaseSlotDispatch` a second time.
   - **What removes it:** Make `releaseSlotDispatch` (or `finalizeDispatchRecord`) skip the lock/write when the slot entry was already removed, or fold slot release into `finalizeDispatch` (`hook-state-tracking.ts:1548-1595`) which already mutates `state` right above line 759 (`skill-completion.ts:749-761`), eliminating another redundant `mutateHookStateStrict` call on every slot-skill completion.

### 5. Questions a peer would ask that the fork does not ask

1. **Why does `finalizeDispatchRecord` (`skill-completion.ts:749-761`) also do two consecutive `mutateHookStateStrict` calls (`finalizeDispatch` followed immediately by `releaseSlotDispatch`) on every slot-skill completion, including inside `SubagentStop`?**
   - Folding `releaseSlotDispatch` into `finalizeDispatch` removes an extra lock-and-write cycle from `SubagentStop` (`subagentstop-skill.ts`), which is the hook with the tightest timeout (8 s) and the one most likely to contend with a sibling `PostToolUse:Skill`.
