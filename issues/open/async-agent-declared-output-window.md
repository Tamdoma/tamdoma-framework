# Seeded Issue

## Observed Behavior

Every worker spawned through the canonical `Agent` lane halted at its first write with `DECLARED_OUTPUT_WINDOW_MISSING`, and the `.libraries.md` sidecar for the handoff never appeared, even though running the PreToolUse hook manually with the same stdin wrote both. Two defects combined. First, Claude Code runs `Agent` asynchronously, so PostToolUse fires at launch, not completion, and `posttool-agent.ts` closed the declared-output window before the worker wrote anything. Second, `hook-logger.ts` mapped `toolOutput` from `tool_output`, `output`, and `result`, but Claude Code sends the tool result under `tool_response`, so `toolOutput` was always an empty string and no hook could inspect an Agent result.

## Expected Behavior

A declared-output window opened at spawn stays open until the worker finishes or the TTL expires. Hooks can read the real tool response so launch-time and completion-time PostToolUse events are distinguishable.

## Where It Happened

Consumer project, blueprint `local-business-website`, phase wireframing. Four spawn rounds were lost before the cause was isolated.

## Reproduction Context

Spawn any handoff through `Agent` in a Claude Code version where the agent runs async. Inspect `.hook-state.json` immediately after the spawn: `authorized_handoffs` contains the id, `active_declared_output_windows` does not. Recurs on every async spawn.

## Urgency

Fixed. Commits `7781279e2` and `975fe2e3f` on main: `hook-logger.ts` reads `tool_response`, and `posttool-agent.ts` leaves the window open when `tool_response` carries `isAsync: true` or `status: async_launched` (the real payload shape, captured from a live PostToolUse). Remaining risk: detection keys off Claude Code's undocumented response fields. A completion-time PostToolUse does not fire for async agents, so windows now close only by TTL.

## Recommended Direction

Replace the string match with an explicit completion signal. Options: close the window from the worker's own log write, or from a SubagentStop hook if Claude Code exposes one, so window lifetime does not depend on result text or TTL.

## Grounding Anchors

- `.claude/hooks/posttool/posttool-agent.ts` — `isAsyncAgentLaunch` and `closeDetectedDeclaredOutputWindow`
- `.claude/hooks/infrastructure/hook-logger.ts` — `hookStdinData` `toolOutput` mapping
- `.claude/hooks/tests/test-declared-output-window.ts` — passes but never exercised an async launch payload
