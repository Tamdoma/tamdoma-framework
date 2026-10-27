# Opening map brief (blind, independent)

You are a consultant seat in a chart door. Work alone. Do not read any other seat's map file in this folder.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Intake (operator words, verbatim)

"I need you to find more bottlenecks when it comes to testing and in the entire framework in general. See if you can increase the speed, reduce the cost or reduce the error rate by 20 to 50% somewhere without changing how it works. Find something small that makes a big difference that will not create technical debt. Use slot B which is codex GPT 6.1 sol on high reasoning and slot c which is pi with default settings (muse wonder full contributor 1.0) as consultants. If any of you find something different, we can do that too, so it's not just only one thing. Show me what you found, what the potential gains could possibly be, and then I'll decide if we go to autopilot mode."

## Live surface

- Repo: /home/ivan/Work/infra/tamdoma/framework (read-only for you; write nothing outside your return file)
- Entry points: /home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md, package.json scripts, /home/ivan/Work/infra/tamdoma/framework/issues/config.yaml, `akrogon config`
- Hooks that run on every agent tool call: /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/ and /home/ivan/Work/infra/tamdoma/framework/.claude/settings.json
- Measured data: /home/ivan/Work/infra/tamdoma/framework/issues/timings.jsonl (leaf phase/prompt timings), issues/verify-runs.jsonl (verify runs with logs), issues/merge-attempts.jsonl, issues/token-ledger.yaml, issues/red-records.jsonl, `akrogon flaky`, .claude/hooks/selftest-timings.json, issues/closed/*/ implementation reports
- Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md

## Existing locks (already delivered or rejected; do not re-propose without new evidence)

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/check-speedups/ (CHART.md and INTAKE.md "Agent findings"): cheap members now run in parallel; playback-probe 60 s miss wait fixed. Rejected there: merge bounces, stage collapse (~7%), same-tree verify reuse (3%), single flaky test, token cost (no current ledger), networkidle floor, in-suite --parallel re-deal (3-8%).
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-speed/ : test:changed selection and flaky-test fixes.

## Task

Map the territory independently. Look beyond the test suite: hook latency per tool call, leaf lifecycle wall time and round counts, model/token cost per phase, repeat failures and reruns, verify and merge flow, skill dispatch. Find candidates that cut speed, cost or error rate by 20 to 50% somewhere, are small, change no behavior, and add no technical debt.

For each candidate give:
1. Short code (I1, I2, ...), the change in one or two sentences, the file(s).
2. Measured baseline with source (file, command, date). Run cheap read-only measurements yourself where possible. Mark estimates as estimates.
3. Expected gain and what it is a share of (one command, one leaf, every tool call).
4. What it could break now or invite later, and what removes that risk.
5. Evidence tier: operator, practitioner, better-than-training (code, docs, measured), model-knowledge.

Also list candidates you rejected and why, and any question the operator should answer. Rank your top 3.

## Return

Write your map to exactly: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/2b140bf4-cae2-47d0-b43d-6886d16cc5be/scratchpad/map/map-B.md
