# Intake: denied-dispatch-scan

## Scope

Destination: a batch slot dispatch keeps its hook record in a long session, because the pretool denied-dispatch retire scan no longer reads the whole transcript once per dispatch record (#337). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#337
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#337

# Batch slot dispatches lose their hook record in long sessions because pretool-skill rescans the whole transcript per dispatch record and exceeds its 8 s timeout

Source: Tamdoma/tamdoma-framework#337
URL: https://github.com/Tamdoma/tamdoma-framework/issues/337

Unverified intake.

## Observation
In a long Claude Code session (transcript about 84 MB), `meta-batch-slot-N` Skill dispatches started launching without a `skill_dispatches` record, slot claim or declared-output window. Symptoms:
- Batch logs refused with `[tamdoma][BLOCK][log-route][log-facts-context-missing] log_path is not the declared output of a dispatched handoff`.
- Batches that report `result: DONE` leave their units pending at content finalize.
- Slots stay "occupied" until the 1 h `DECLARED_OUTPUT_WINDOW_TTL_MS` expires (session cap `session_max_claims` 5 is hit quickly).
- The completion notice reads "Batch X complete" instead of "Skill write-satellite-batch passed".

Measured: the denied-dispatch retire loop in `.claude/hooks/infrastructure/hook-state-tracking.ts` (around line 850) calls `deniedToolUseKind()` (line 140) once per same-session dispatch record, and each call reads the whole transcript. One call took about 166 ms on the 84 MB transcript. With 46 records that is about 7.6 s, against the 8 s `"timeout": 8` for `.claude/hooks/pretool/pretool-skill.ts` in `.claude/settings.json`.

## Location
`.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts` (`deniedToolUseKind`, retire loop), `.claude/settings.json` hook timeout. Workflow: satellite-network-v2 content batches via `meta-batch-slot-6..10`.

## Reproduction
1. Run a long session that dispatches many batch slots (here 40+ content batches plus reruns) until the transcript reaches tens of MB.
2. Dispatch another `meta-batch-slot-N` Skill with a batch handoff.
3. The batch runs and writes outputs, but no dispatch record exists, so its log or units are rejected at finalize.
Frequency: every dispatch once the transcript was large, in this session.

## Expected behavior
The pretool hook's cost should not grow with transcript size times dispatch count, and a dispatch should not launch silently without its record when the hook times out.

## Urgency
High for long blueprint runs: completed batch work is silently discarded and must be redone through new prep rounds. Workaround: start a fresh session, since the retire loop skips other sessions' records.
