#!/usr/bin/env bash
# Proof p1b for issues/chart/fork-tool-boundary (grants[1] in slots/draft/fork-tool-boundary/worker-browser-deny/readiness.yaml).
# Exactly 1 headless Haiku run, no retry.
set -u
cd "$(dirname "$0")"
claude -p --chrome --model claude-haiku-5-5 --permission-mode bypassPermissions --output-format stream-json --verbose 'This is a hook proof. Do exactly these three steps in order, each once, never retrying, and load tools with ToolSearch first if they are deferred. Call no browser tool other than the ones named.
Step c3: call mcp__claude-in-chrome__tabs_context_mcp once with no arguments.
Step c1: invoke the skill p1-fork with the Skill tool.
Step c4: call mcp__claude-in-chrome__shortcuts_list once with no arguments.
Then report per step only whether it succeeded or errored, and the error text if it errored. Never repeat tab titles, URLs or shortcut names.' > run.jsonl 2> run.stderr
echo "run exit=$?"
echo "done; tell the door: p1b ran"
