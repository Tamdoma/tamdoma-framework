# Brief: worker-browser-deny

## What

A project PreToolUse hook in `.claude/settings.json`, with matcher `^mcp__claude-in-chrome__.*$`, `onFailure: "block"` and a focused handler, denies every personal-browser MCP call whose hook payload carries `agent_id`. That covers forked skills, Agent-dispatched batch slots, their children, and any subagent of a framework session. The deny is a tool error named `personal-browser-forbidden` that names the tool, the caller `agent_id` and the replacement `connectors/browser-automation` (blepsis). A call without `agent_id` (the main session) passes, so the operator-directed use of the operator's own tab stays possible. The docs and the registration test that today say "no hook" are changed to match.

## Why

Tamdoma/tamdoma-framework#568: framework-dispatched workers called `mcp__claude-in-chrome__*` tools. Orchestrator.md Browser Access Tier 4 forbids that, but nothing enforced it. `.claude/settings.json` has no MCP matcher, `browser-hook-registration.test.ts` asserts that native-browser tools match no framework hook, and `browser-default.md` lets interactive agents use the harness browser with no stop. Skill `allowed-tools` grants tools and does not restrict them, so skill frontmatter cannot be the enforcer. Charting proofs p1, p1b and p1c observed the mechanism on Claude Code 2.1.319 on the real built-in Chrome path (issues/chart/fork-tool-boundary/forks/enforcement-point.md ## Proofs).

## Done-criteria

1. A PreToolUse payload for any `mcp__claude-in-chrome__<tool>` that carries `agent_id` gets a deny decision from the configured hook command. Its reason names `personal-browser-forbidden`, the tool, the `agent_id` and `connectors/browser-automation`. A payload with the same tool and no `agent_id` gets no decision and exit 0.
2. A payload that does not parse, lacks `tool_name`, or names an event other than PreToolUse never yields an allow. The handler exits non-zero, or emits a deny, with an error naming what was wrong. `.claude/settings.json` declares the entry with `onFailure: "block"`.
3. `.claude/settings.json` registers exactly one PreToolUse entry whose matcher selects every `mcp__claude-in-chrome__*` tool name, and it selects no non-Chrome tool. (A,B)
4. `browser-default.md` and orchestrator.md Browser Access state the current rule. The harness-browser carve-out applies to the main session only. The runtime-enforcement list names the subagent deny. Tier 4 for the main session is stated as enforced by instruction only. The default browser-policy scan raises no new finding on the changed files. (A,B)
