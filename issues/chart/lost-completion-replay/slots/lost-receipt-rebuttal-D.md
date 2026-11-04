# Rebuttal: Seat D on `lost-receipt-merged.md` (2026-11-02)

1. **Q1 (O1a variant A — draining `pending_skill_stops` before `replayForkCompletion` loses `held` data):**
   - `drainPendingStop` (`.claude/hooks/infrastructure/hook-state-tracking.ts:1663-1677`) deletes `state.pending_skill_stops[key]`.
   - In `.claude/hooks/posttool/posttool-skill.ts:161-235`, when `verifyWorkerCanStop` returns `canStop: true`, `recordSuspendedForkStop` is *not* called; instead `main()` passes `held.agent_transcript_path`, `held.last_assistant_message`, and `extractHookEffortLevel(held.last_assistant_message)` (`lines 209, 217`) directly to `completeDispatch`.
   - If `recheck-completion.ts` runs that routine and then hands off to `replayForkCompletion` (`.claude/hooks/scripts/recheck-completion.ts:541-597`) or `rejudgeLatestWorkerStop` (`lines 375-376`), `state.pending_skill_stops[key]` is already deleted while `dispatch.suspended_stop` is `undefined`. That drops `held.last_assistant_message` / `hookEffortLevel` (which `replayForkCompletion` at `lines 576-592` never forwards), drops `held.background_tasks` for `rejudgeLatestWorkerStop`, and permanently loses `pending_skill_stops[key]` if `completeDispatchResult` returns `blocked` and `recheck-completion` is run again.
   - **Fix:** Keep `pending_skill_stops[key]` until `completeDispatchResult` succeeds (or copy `agent_transcript_path`, `last_assistant_message`, and `background_tasks` onto the record during bind) and forward `held.last_assistant_message` / `hookEffortLevel` in `replayForkCompletion`.

2. **Q2 (O2b vs O2c — separate `releaseSlotDispatch` leaves 2 lock acquisitions on every parallel batch worker):**
   - Every parallel batch skill (`implementer`, `reviewer`, `verifier`, `debugger` — including `#522`'s `reviewer` batch `b2`) is a slot skill (`isSlotSkillName` in `.claude/hooks/posttool/posttool-skill.ts:98`).
   - In `posttool-skill.ts:95-150`, `asForkedReceipt(raw.tool_response)` (`line 46`) is pure and `getSkillEffortPin(skillName)` (`line 149`) catches all errors; nothing between slot release and `bindDispatchAgent` can exit early on a forked receipt.
   - Keeping `releaseSlotDispatch` (`hook-state-tracking.ts:2291-2308`) as a separate `mutateHookStateStrict` call (O2b) forces every forked `reviewer`/`implementer` receipt to acquire `.hook-state.json.lock` and rewrite `.hook-state.json` **twice** instead of once. Running the in-memory `delete state.slot_dispatches[key]` at the top of the single forked-receipt `mutateHookStateStrict` callback (O2c) still releases the slot when `bindDispatchAgent` returns `unbound` or `conflict`, while cutting lock acquisitions on forked slot skills from 2 to 1.

3. **Q1 (Line 26 evidence correction — `expected_pin`):**
   - `expected_pin` is already persisted at `PreToolUse:Skill` admission by `storeExpectedPin` (`.claude/hooks/pretool/pretool-skill.ts:288-295, 535`), not only at receipt bind in `bindDispatchAgent` (`hook-state-tracking.ts:1487`).
