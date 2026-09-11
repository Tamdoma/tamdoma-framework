# Seeded Issue

## Observed Behavior

Claude Code (2.1.263 at the time of this note) launches every `Agent` call asynchronously. The tool returns immediately with `tool_response: { isAsync: true, status: "async_launched", agentId, outputFile }`, the worker runs in the background, and its result arrives later as a system task notification, not as a tool result. The framework's hook model assumes the old blocking behavior: PreToolUse opens state at spawn, PostToolUse closes it at completion, and the orchestrator reads the worker's return value directly. Under async that model breaks in several places at once, and each break showed up as a separate symptom this session before the shared cause was found.

## Expected Behavior

The framework treats spawn and completion as two distinct events with no PostToolUse at completion. Anything that must happen when a worker finishes (closing the declared-output window, finalizing spawn admission, setting pending-log reads, parsing DONE/HALT from output) needs a source other than the Agent tool's PostToolUse.

## Where It Happened

Consumer project on Linux after moving from Windows. Not platform related. The same Claude Code version behaves the same on Windows.

## Reproduction Context

Spawn any handoff through `Agent`. PostToolUse fires within a second, before the worker has read its handoff. Recurs on every spawn.

## Urgency

High for planning, because the operator intends a broad restructure of the framework and this is a design assumption that runs through the hook layer, not a single bug. Point fixes so far: `7781279e2` and `975fe2e3f` (async launch detection, `tool_response` mapping). Still open after those fixes:

- Windows close only by TTL (60 min), never on completion.
- `pending_log_reads` is set at launch from an empty output, so it can reference a log the worker never wrote (a HALT with no log). The orchestrator then gets blocked on a Read of a missing file and has to hand-edit `.hook-state.json`.
- `posttool-agent.ts` output analysis (DONE, HALT, log path extraction, artifact tracking) never sees worker output at all under async.
- Spawn admission finalization runs at launch, not completion.

## Recommended Direction

Decide on one completion signal and build the hook layer around it. Candidates: a SubagentStop or equivalent hook if Claude Code exposes it, the worker's own log write (the log path is already the exact-path window entry, so the Write PostToolUse on that path can close the window and clear pending state), or the orchestrator's next Read of the log. Then delete the launch-time completion logic from `posttool-agent.ts` rather than guarding it.

## Grounding Anchors

- `.claude/hooks/posttool/posttool-agent.ts` — all completion-time logic currently runs at launch
- `.claude/hooks/pretool/pretool-agent.ts` — spawn-time window and admission opening
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — window TTL and pending-log state
- `issues/open/2026-09-08/async-agent-declared-output-window.md` — the first symptom and its point fix
