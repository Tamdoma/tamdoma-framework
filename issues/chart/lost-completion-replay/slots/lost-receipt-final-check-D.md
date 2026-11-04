# Final-shape check: Seat D (`lost-receipt`, round 1)

1. **Item 2 contradicts inline replay in `recheck-completion.ts:710-717, 731-738` (`main`):**
   - Already-claimed inline dispatches have `dispatch.agent_id === undefined` and `dispatch.claimed_at !== undefined` (exercised in `.claude/hooks/tests/promotion-recheck.test.ts`). Running Item 2 whenever `dispatch.agent_id === undefined` and refusing on a non-fork result or missing `tool_result` breaks `replayDeferred` and inline `completeDispatchResult`. Gate Item 2 on `kind !== 'deferred' && dispatch.agent_id === undefined && dispatch.claimed_at === undefined`.

2. **Item 3 `[corr: B F3, D 1]` contradicts `subagentstop-skill.ts:46-57` (`backgroundTasksOf`) and `hook-state-tracking.ts:1553-1559` (`evaluateAgentStopBefore`):**
   - `backgroundTasksOf(raw)` returns `undefined` whenever `raw.background_tasks` is absent in `SubagentStop` stdin (e.g., a worker suspended on a child `Agent` with no shells), leaving `.background_tasks === undefined` on both `dispatch.suspended_stop` and `pending_skill_stops[key]`. Refusing when `.background_tasks` is `undefined` breaks child-only suspensions (`pruned-child-replay.test.ts`). Refuse only when `(entry.launched_shells?.length ?? 0) > 0` and neither `dispatch.suspended_stop` nor `pending_skill_stops[key]` exists.

3. **Items 3–5 `[corr: B F2, B F4]` vs in-memory `dispatch` reads in `recheck-completion.ts:344, 604` and `skill-completion.ts:199`:**
   - `rejudgeLatestWorkerStop` (`recheck-completion.ts:344`) reads `dispatch.agent_id`, `eligibility` (`line 604`) requires `dispatch.claimed_at === undefined` before claiming, and `completeDispatchResult` (`skill-completion.ts:199`) returns `null` when `ctx.recheck === true && dispatch.claimed_at === undefined` on the in-memory `dispatch` object. Populate `dispatch.agent_id` in memory after Item 2 (before Item 3) and mirror `dispatch.claimed_at` in memory only after `eligibility` and Item 4's mutation (`recheck-completion.ts:524`).
