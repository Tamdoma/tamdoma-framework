# Intake: lean-scoreboard

## Scope

Measure first (signposts 1a): a client-run scoreboard (false stops and repair rounds, then minutes per run with fan-out, then tokens) and a fix-loop scoreboard (repair rounds per leaf, verify red rate, merge red rate), so every later lean-* chart reports against one baseline. First of the 13 charts the split opened.

## Provenance

- Operator: 2026-12-03 split reply "1a | 2a | 3a | 4a |" (issues/chart/framework-lean/forks/split.md), chart 1 of 13
- Operator: 2026-12-03 signposts reply, 1a (issues/chart/framework-lean/forks/signposts.md, verbatim copy in forks/signposts.md)
- Operator: 2026-12-03 messages one to twelve, verbatim in issues/chart/framework-lean/INTAKE.md

## Source: operator 2026-12-03 (split, chart 1)

1. lean-scoreboard: measure first (client-run and fix-loop scoreboards)

## Source: operator 2026-12-03 (signposts 1a as taken)

1a (rec) Measure first, then go by hotspot. Scoreboard for client runs: false stops and repair rounds, then minutes per run with fan-out, then tokens. Scoreboard for the fix loop: repair rounds per leaf, verify red rate, merge red rate. Order: whole removals, test estate, walk control, dev-build-astro, the rest by size. Steers: chart order, every leaf's report.

## Agent findings

- Fix-loop records exist in this repo: issues/log.jsonl (9,778 lines), issues/merge-attempts.jsonl (1,404), issues/timings.jsonl (123,019), issues/verify-runs.jsonl (4,132). verify-runs.jsonl rows carry per-test `durations` and, on a red run with a rerun, `rerun.failures` with test names (A, 2026-12-03).
- Client-run records on this machine: Claude transcripts for consumer repos under ~/.claude/projects/-home-ivan-Work-personal-* (about 93 sessions, all since 2026-10-03), and 65 fixture run captures under ~/.claude/projects/-tmp-akr-run-run-* from `akrogon run-check` (A, 2026-12-03). Consumer `.spec/` logs are named in transcripts (e.g. `.spec/workspaces/website/logs/architecture/...`).
