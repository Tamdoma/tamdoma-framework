# Seeded Framework Issue

## User Intent Snapshot

The framework's entire hook enforcement pipeline silently stopped firing on skill invocations after Claude Code renamed its delegation tool from `Task` to `Agent`. All 20+ enforcement rules, library injection, handoff validation, and spawn gates are bypassed on every skill invocation. The framework needs to recognize the new tool name while preserving backwards compatibility with the historical `Task` name.

## Observed Symptom

When the orchestrator spawns a skill worker via Claude Code's `Agent` tool with a valid handoff JSON, no PreToolUse or PostToolUse hooks fire. The subagent runs as a bare general-purpose agent with zero methodology context — no library injection (12+ methodology files missing), no handoff validation, no spawn gates, no phase sequence checks, no checkpoint gates. The enforcement pipeline is completely invisible to the consumer project; there is no error, warning, or indication that hooks were skipped.

## Expected Behavior

PreToolUse and PostToolUse hooks should fire on every skill invocation regardless of whether Claude Code names the delegation tool `Task` or `Agent`. Library injection should produce `updatedInput` with all required methodology libraries. Handoff validation should block malformed handoffs. Spawn gates should block unapproved spawns. The enforcement pipeline should be tool-name-agnostic at the rule layer.

## Violated Framework Intent

The framework's hook enforcement pipeline is designed to intercept every skill delegation and enforce methodology compliance. The `skill-shape-contract.md` explicitly acknowledges the `Task`-to-`Agent` rename and defers alignment: "`Agent` is the current Claude Code tool name. `Task` is the historical framework runbook name for the same delegation lane; deeper naming alignment is a follow-up issue if needed." This deferred alignment means the enforcement pipeline has been silently broken since the rename.

## Why This Is Framework-Owned

The matching chain is entirely within framework-controlled files: `settings.json` hook matchers, entry-point guards in pretool/posttool scripts, and the normalizer's tool-name switch. No consumer-project code is involved in the matching failure. The consumer project's only role is calling the `Agent` tool as Claude Code instructs — the framework is responsible for recognizing it.

## Broken Systemic Contract

**Contract:** The hook enforcement pipeline fires on every skill delegation, regardless of the external tool name used by the Claude Code runtime.

**Breach:** Four links in the matching chain all hardcode `'Task'`:

| Layer | Component | Hardcoded Value | Effect When Tool Is `Agent` |
|-------|-----------|----------------|---------------------------|
| 1. Hook matcher | `settings.json` PreToolUse/PostToolUse entries | `"matcher": "Task"` | Hook process never spawns |
| 2. Entry-point guard | pretool entry script | `toolName !== 'Task'` | Exits immediately even if hook spawns |
| 3. Entry-point guard | posttool entry script | `toolName !== 'Task'` | Same |
| 4. Normalizer switch | normalizer tool-name switch | `case 'Task':` | Falls to `default:`, no handoff parsing |

All four must be addressed. The normalizer fix is the keystone — it canonicalizes `'Agent'` to `'Task'` so all 20+ downstream enforcement rules continue working without individual changes.

## Scope Of The Framework Problem

- 4 files need changes, 5 discrete edits
- 20+ enforcement rules are indirectly affected but need zero individual changes if the normalizer canonicalizes correctly
- Test fixtures need `Agent` coverage added
- The fix is mechanical with zero behavioral risk — same rules, same priorities, same fail-fast model

## Recommended Direction

1. **Hook matchers:** Change `settings.json` PreToolUse and PostToolUse matchers from `"Task"` to `"Agent"`
2. **Entry-point guards:** Accept both `'Agent'` and `'Task'` as valid tool names in pretool and posttool entry scripts
3. **Normalizer canonicalization:** Map `'Agent'` to `'Task'` as the internal canonical name before constructing the invocation object and entering the switch statement — this is the keystone fix that protects all downstream rules
4. **Test fixtures:** Add `toolName: 'Agent'` test cases alongside existing `'Task'` cases

This approach has a single canonicalization boundary rather than 20+ individual rule edits, preserves backwards compatibility, and makes future tool renames a one-line change.

## Acceptance Criteria

1. PreToolUse hook fires when the orchestrator calls the `Agent` tool with a skill handoff
2. Library injection produces `updatedInput` with all required methodology libraries when tool is `Agent`
3. Handoff validation blocks malformed handoffs when tool is `Agent`
4. Spawn gate blocks unapproved spawns when tool is `Agent`
5. PostToolUse hook fires and tracks skill output when tool is `Agent`
6. Normalizer returns `tool: 'Task'` with full handoff parsing when input tool name is `'Agent'`
7. Normalizer still works identically when input tool name is `'Task'` (backwards compatibility)
8. No enforcement rules modified — all enforcement passes through the canonical `'Task'` path
9. `hooks:typecheck` passes

## Constraints And Exclusions

- Do not change enforcement rule semantics, priorities, or fail-fast behavior
- Do not rename enforcement rules or their `appliesTo.tools` arrays — canonicalize at the normalizer boundary instead
- Do not bundle orchestrator runbook documentation updates (separate follow-up)
- Do not update `skill-shape-contract.md` deferred-note cleanup (separate follow-up)
- Do not add a tool-name alias registry or abstraction layer — over-engineering for a single rename
- Preserve backwards compatibility with any environment where the tool is still named `Task`

## Sanitized Evidence Summary

During a multi-phase orchestrator build, a skill worker was spawned via Claude Code's `Agent` tool with a properly structured handoff JSON. No hooks fired. The subagent ran without any of the 12 required methodology libraries. Investigation revealed all four links in the framework's hook matching chain hardcode `'Task'` — the historical tool name — causing silent total bypass when the runtime uses `'Agent'`. The framework's own `skill-shape-contract.md` acknowledges the rename and defers alignment, confirming this was a known gap. A local canonicalization fix was tested and confirmed working: the normalizer correctly maps `'Agent'` to `'Task'` and all downstream rules fire as expected.
