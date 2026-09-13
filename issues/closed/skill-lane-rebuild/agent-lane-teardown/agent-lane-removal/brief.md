# Brief: agent-lane-removal

## What
Everything that existed only for the Agent lane is deleted: pretool-agent.ts (including the inline subagent-skill-bypass check), posttool-agent.ts, library-injection.ts and `.libraries.md` sidecar publication, spawn-gate.ts and the provisional/finalized spawn ledger, subagentstart-libraries.ts and its settings.json entry, parallel_phase_tracker in hook-state-tracking.ts, the probe protocol and sidecar and spawn-ledger docs, and the tests that only exercised them. The Agent tool has no framework hooks afterwards.

## Why
Each of those parts produced its own nuisance (forked-skill-worker report, nuisances 1 to 16) and none has a job once every skill dispatches through the Skill lane.

## Done-criteria
1. The files listed above no longer exist; `settings.json` has no SubagentStart entry and no Agent PreToolUse or PostToolUse command; `grep -rn 'parallel_phase_tracker\|\.libraries\.md\|spawn-gate\|library-injection\|SubagentStart' .claude/hooks .claude/workflow .claude/skills .claude/settings.json` returns nothing.
2. Of the 22 test files that referenced that machinery on the base commit, each is either deleted (it tested only deleted code) or rewritten (it also covered surviving behaviour), with the disposition per file in the leaf log.
3. The `.claude/agents/_template/agent.md` and any agent definitions remain only if a non-skill use still references them; otherwise deleted, recorded in the leaf log.
4. Docs that existed only for the Agent lane (the list orchestrator-docs-skill-lane recorded) are deleted and nothing links to them: `bun run docs:check-merge-recipe-coverage` failure count is not higher than on the base commit.
5. `hooks:typecheck` passes.
6. bun run hooks:selftest, bun run hooks:parity and bun run contracts:verify all exit 0 on the leaf branch.
