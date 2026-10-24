# Review A: lifecycle-prune-references

Base `4a579e31bf1518e7e51631661a5745365ff64a89`, reviewed head `d8caf5aa85cb1d1d0758bd137232e2f92ec57fa6` (two commits: tests `9539b17aa`, fix `d8caf5aa8`). Verdict: **ready**.

## Findings

None. No Fixes, no Nits.

## What was checked

- The new `pruneAgentLifecycle` implements plan D1–D4 verbatim: roots = unexpired entries plus `agent_id`/`caller_agent_id` of `skill_dispatches` records surviving `pruneSkillDispatches` (which runs first, so expired dispatches root nothing — confirmed the call order at `hook-state-tracking.ts:465`), transitive closure over a retained entry's `launched_agents` keyed by `lifecycleKey(entry.session_id, child)`, deletes exactly unretained keys, empty-map cleanup preserved. `record.session_id` is the referrer session, matching how `recordAgentLaunch` keys launcher and child.
- Reachability closes only over existing map keys; the `while (grew)` fixpoint is bounded by the finite map. `unbound_agent_id`, `task_id`, `attempt_records`, `retired_completion_notices` are correctly non-referrers (D3; locked exclusions in design hold: TTL, `pruneSkillDispatches` policy, the stop rule, `effort-evidence.ts` all unchanged).
- The criterion-3 comment states the retention rule and the ordering constraint; `DECLARED_OUTPUT_WINDOW_TTL_MS` is `3_600_000`.
- Tests sit at the real boundaries: `recordAgentStop`/`evaluateAgentStop` for the stop boundary, a spawned `recheck-completion` process for the replay criterion, `claimDispatch` as the established prune tick. No existing assertion changed or deleted; the `Test-Change:` trailer on `9539b17aa` correctly names the added case in `phase-advance-replays.test.ts`. The new `lifecycle-prune.test.ts` is a new file, no trailer owed.
- C4's fixture reproduces the #361 shape (expired terminal children, resumed parent, enforce-reprompt handback tail); red evidence on base recorded in plan.md — `suspended` stop and `unresolved: worker ... latest recorded stop is suspended` — matching the report's mechanism exactly.
- Docs: no `AREA.md` or doc in the diff; `.claude/hooks/AREA.md`'s description stays accurate — no documented behavior changed.
- Report (`implementation/report.md`) records the refresh (base `6a8e5a85b` → `4a579e31b`), both commits, and proof logs.

## Verification evidence

- `akrogon verify` green on `d8caf5aa8` (`check-cheap-1792696935880-2632573.log`).
- Criterion proofs green on the committed head: lifecycle-prune 6/6 (`check-lifecycle-prune-1792696847435-2621863.log`), replay 1/1 (`check-lifecycle-prune-replay-1792696850046-2622154.log`), typecheck 0 (`check-hooks-typecheck-1792696861131-2623363.log`).
- Adjacent suites rerun green: dispatch-outcome 20/20, fork-terminal-stop 25/25, phase-advance-replays 39/39 (`check-dispatch-outcome-1792696858235-2623365.log`, `check-fork-terminal-stop-1792696885732-2623837.log`, `check-phase-advance-replays-1792696897931-2629941.log`).

## Scope notes

- C3's comment check is a presence pattern, not wording fidelity; plan.md D9 records this, and the comment's substance is correct: "a surviving skill_dispatches record's agent_id or caller_agent_id, or a retained entry's launched_agents, transitively … only surviving dispatches root retention."
- No env, grants, or operator actions involved.
