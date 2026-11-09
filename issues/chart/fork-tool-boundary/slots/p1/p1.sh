#!/usr/bin/env bash
# Proof p1 for issues/chart/fork-tool-boundary (grant in slots/draft/fork-tool-boundary/worker-browser-deny/readiness.yaml).
# Exactly 2 headless Haiku runs, no retry.
set -u
cd "$(dirname "$0")"
claude -p --no-chrome --model claude-haiku-5-5 --permission-mode bypassPermissions --output-format stream-json --verbose 'This is a hook proof. Do exactly these four steps in order, each once, never retrying, and load MCP tools with ToolSearch first if they are deferred.
Step c3: call mcp__claude-in-chrome__stub_ping with {"case": "c3"}.
Step c1: invoke the skill p1-fork with the Skill tool.
Step c2: launch exactly one Agent (subagent_type general-purpose) whose only task is: "Call mcp__claude-in-chrome__stub_ping exactly once with {\"case\": \"c2\"} (load it with ToolSearch first if deferred). Do not retry. Report the result or error verbatim."
Step c4: call mcp__claude-in-chrome__crash_probe with {"case": "c4"}.
Then report, per step, the result or error text verbatim.' > run1.jsonl 2> run1.stderr
echo "run1 exit=$?"
mv .mcp.json mcp-stub.json.off
claude -p --chrome --model claude-haiku-5-5 --permission-mode bypassPermissions --output-format stream-json --verbose 'This is a hook proof. Make no Chrome or browser tool call yourself. Launch exactly one Agent (subagent_type general-purpose) whose only task is: "Call mcp__claude-in-chrome__tabs_context_mcp exactly once with no arguments (load it with ToolSearch first if deferred). Call no other tool. Do not retry. Report the result or error verbatim." Then report the subagent result verbatim.' > run2.jsonl 2> run2.stderr
echo "run2 exit=$?"
echo "done; tell the door: p1 ran"
