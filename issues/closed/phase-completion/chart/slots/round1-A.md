# Round 1 A: phase-completion (HEAD e12399723)

## Q24 completion-correlation

### How it works today
- posttool-skill reaches `processBlueprintProgression` (hooks/posttool/posttool-core.ts:398-407). `getMatchedPhaseIndex` (:148-163) picks the dispatched phase from the handoff's `phase_index` or `phase`, checked against the skill name.
- `finalizeBlueprintProgression` (:380-396) then calls `advancePhaseFromSnapshot(ctx.phaseSnapshot, ...)` (hooks/infrastructure/hook-state-checkpoint.ts:316-353). That function advances whatever phase the snapshot holds. It never compares the snapshot's `current_phase_index` with the matched phase index.
- Root cause of #48: the matched phase is only used to decide whether to wait. The write acts on the current snapshot. Three completions of phase 4 walk 4 to 5 to 6 to 7, exactly the reported arithmetic. A prior-phase re-run advances the current phase the same way.
- The "idempotency" comment at :309-311 only checks `phase` against `phases[current_phase_index]`, which is always true for a well-formed file. It is not a compare against the dispatch.
- The write is read-modify-write from a snapshot taken earlier in the hook (:342-345). Two sessions completing at once can both pass and both write. hook-state-core.ts:240-247 already has an O_EXCL lock that could cover it.
- Parallel phases: `waitForParallelWorkers` (:369-377) never advances. The orchestrator edits state.md by hand (workflow/orchestrator/parallel.md:101,401). So there are two advance authorities with different rules, and the manual one has no guard.
- Dispatch identity exists: `SkillDispatch` (hooks/infrastructure/hook-state-core.ts:125-143) holds session_id, tool_use_id and handoff_path. skill-completion.ts:189 builds `dispatch_id = session_id:tool_use_id`. The handoff already names its phase, so correlation needs no new identity.

### Simplest core design (A)
1. One advance function, compare-and-set: `advancePhase({ from: matchedIdx })`. It re-reads state.md under the existing lock and advances only when `current_phase_index === from` (slot-aware for cohorts). Otherwise it is a no-op with an INFO event naming the stale completion. This alone kills stale, duplicate, out-of-order and prior-phase re-run advances, and the two-session race.
2. The hook advances only a single-dispatch phase. A phase whose units are more than one dispatch (parallelizable, or any per-item phase) never advances from a completion. It advances through one orchestrator CLI (`advance-phase.ts --from <phase>`) that calls the same function after the unit manifest shows every unit terminal (log-terminal and gate-accepted, per C3 Q18 "18a").
3. The orchestrator stops editing `phase` and `current_phase_index` by hand. parallel.md:401 and the checkpoint approve path call the same function.
4. A blueprint rule: a phase dispatched once per item must be declared parallelizable. With C1 (satellite network phases run once), no current blueprint needs an exception. The hook cannot count items it was never told about, so the declaration is the only honest source.

Foreclosed: counting completions in the hook, a new dispatch-id ledger for phases, and a new status file. The handoff phase plus CAS carries all the correlation needed.

## Q25 private-scratch

- The harness scratchpad is per session, not per fork. Hook payload fixtures show `scratchpad_dir` keyed by the session id (hooks/tests/fixtures/window-caller-identity/main-interactive.json:5, worker-interactive.json:5). A forked Skill runs inside the parent session, so same-name and distinct-name forks share it. Slot names do not change this.
- Outside source: A did not find Claude Code docs describing per-subagent scratch isolation (search not completed this round). Defer to B or Fable for the citation.
- isolated-variant-workers (f20ae84ca) isolated variant briefs and outputs, not working scratch. It does not solve #51.
- Recommendation (A): the framework owns this. pretool-skill already creates the declared output directories per handoff. It also creates `<scratchpad_dir>/<dispatch key>/` and inject-context prints it as the fork's working directory, with one contract line: working files go there, never the scratchpad root. Foreclosed: documenting only, because #51 shows forks do not coordinate.
- Open detail: inject-context runs as a `!` line, not a hook, so it must read the path the pretool recorded for its handoff, not derive it.

## Replay proof (smallest set, all driven through the real posttool entry on fixture state)
1. Stale: state at phase 5, completion handoff for phase 4. State unchanged.
2. Duplicate: same completion replayed twice. One advance.
3. Partial: residue log (`Coverage: residue`). No advance (skill-completion.ts:110-112 already skips, keep it tested).
4. Per-item: three completions for a parallelizable phase. No hook advance. CLI advance refuses while one unit is pending, advances once when all are terminal.
5. One-unit retry: a repair completion for one unit. No advance until the gate accepts.
6. Two sessions: two processes CAS the same `from` at once. Exactly one advance.
7. Scratch: two concurrent dispatches of one skill get different injected working directories.

## New material question
- Q26 (A): should the checkpoint approve path (`resolveCheckpointGate('approve')`) use the same CAS function? It advances today without naming its from-phase. Recommend yes, same function, no separate path.
