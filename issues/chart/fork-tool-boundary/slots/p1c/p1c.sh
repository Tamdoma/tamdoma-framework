#!/usr/bin/env bash
# Proof p1c for issues/chart/fork-tool-boundary (grants[2] in slots/draft/fork-tool-boundary/worker-browser-deny/readiness.yaml).
# Exactly 1 headless Haiku run, no retry.
set -u
cd "$(dirname "$0")"
claude -p --chrome --model claude-haiku-5-5 --permission-mode bypassPermissions --output-format stream-json --verbose 'This is a hook proof. Call mcp__claude-in-chrome__tabs_context_mcp exactly once with no arguments (load it with ToolSearch first if deferred). Call no other browser tool and launch no subagent. Do not retry. Report only whether it succeeded or errored, and the error text if it errored. Never repeat tab titles or URLs.' > run.jsonl 2> run.stderr
echo "run exit=$?"
echo "done; tell the door: p1c ran"
