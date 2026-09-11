# Seeded Issue

## Observed Behavior

The framework records nothing about what a run costs. There is no per-agent record of turns, tokens, context size, tool calls, bytes read, files written or wall time. The only cost signal the operator had was the live "tokens used" counter on the running subagents, which is why the execution overspend was noticed at 190k context rather than at dispatch time.

To answer "where are the bottlenecks" today, a collector had to be written in the consumer project that parses Claude Code's own transcripts: the subagent JSONL files under `/tmp/claude-1000/<slug>/<session>/tasks/*.output` and the session JSONL under `~/.claude/projects/<slug>/`. It is copied to `learnings/analytics/collect-analytics.sh` with its outputs. It depends on the transcript format of Claude Code 2.1.263 and on `jq`, `awk` and GNU `date`.

Facts it exposed that no framework artifact records:

- per-run turns, cache_read, cache_create, output tokens, max context, minutes
- tool result bytes by tool and per call, and which results were spilled to disk
- files written per run versus tokens spent (79 files for 120M cache-read tokens across the day, 1.5M per file)
- orchestrator versus worker split

`issues/token-ledger.yaml` exists in the framework but held nothing from this run.

Claude Code does expose per-subagent telemetry that the framework ignores (code.claude.com/docs/en/hooks, "Agent" tool section): for a foreground Agent call the PostToolUse `tool_response` carries `totalTokens`, `totalDurationMs`, `totalToolUseCount`, `usage`, `resolvedModel` and `modelsUsed`, though `totalTokens` and `usage` cover only the final request. For a background launch it carries only `status: "async_launched"`, `agentId`, `outputFile` and `resolvedModel`. OpenTelemetry counters (docs/en/monitoring-usage) tag every request with `query_source` and `agent_id`, so per-subagent token rollups are available there. None of this is wired into any framework artifact.

## Expected Behavior

Every dispatched run leaves a cost record that the orchestrator and the operator can read without parsing Claude Code internals.

## Where It Happened

Consumer project D & R Maintenance, whole day. The collector lives at `.spec/user/analytics/collect-analytics.sh` in that project.

## Reproduction Context

Run any phase and try to find out afterwards how many tokens it cost per deliverable.

## Urgency

Medium. Not a blocker, but every other cost issue in this folder was invisible until this existed.

## Grounding Anchors

- `issues/open/2026-09-08/learnings/analytics/collect-analytics.sh` — the collector
- `issues/open/2026-09-08/learnings/analytics/summary.md` — its output for the day
- `issues/token-ledger.yaml`
