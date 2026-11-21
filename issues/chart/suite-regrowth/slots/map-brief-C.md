# Map brief: suite-regrowth, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t2z2). You map independently. You do not see A's or any other slot's map. Write no code and change no file except your return file.

## Task

Write an independent territory map for this chart: the material forks that change the outcome, the questions a practitioner would ask, and the pitfalls over the work's lifetime, including what each option could break or invite later. Ground every claim in an inspected surface with path (and line where it helps) or a command you ran, plus the date. Proportional: a page or two.

The central question: framework's merge suite (`bun run framework:verify`) had a green median of about 4.4-5.0 min on 2026-11-02 to 11-06 and is now about 13 min (11-20, 11-21). What grew it, by how much per cause, and what change brings it back toward about 5 min with every check still running? Also: about half of merge runs exit non-zero, and failed runs take a large share of line time. Which part of that is in this chart's reach (framework tests and suite shape) versus akrogon's merge-lanes chart (line policy, handled later)?

Name each cause with evidence (which scripts or test files grew, which commits added them, per-stage or per-script time if the logs allow). Name each candidate change with its expected saving and its risk. Say which leaves you would cut it into, and what a done-criterion could observe for each.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-regrowth/INTAKE.md (read whole).

## Locks (session signposts, operator 2026-11-21)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-regrowth/forks/signposts.md, section `## Taken`. In short: merge speed ranks first (first entry into merge to landed, failed rounds included); hard limits: no leaf adds a new test failure to main, the PC stays inside its limits, token cost does not grow; each leaf tested alone, no batching; every check still runs (INTAKE.md Scope). Line policy (failed merge leaves the line, waiting leaves off the seat cap, two suites at once) belongs to the later akrogon merge-lanes chart, not this one.

## Live surfaces

- /home/ivan/Work/infra/tamdoma/framework/package.json scripts `framework:verify`, `framework:verify:cheap`, `framework:verify:core`, `framework:verify:rest-a` to `rest-d`
- /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/scripts/run-verify-stages.ts and run-with-root-state-guard.ts
- /home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl (one line per run: scope, commands with exit and log path, start, end) and issues/merge-attempts.jsonl
- Verify logs named in those records (paths under issues/open and issues/closed leaf implementation folders, or worktree paths)
- `git -C /home/ivan/Work/infra/tamdoma/framework log` for package.json and test files since 2026-11-01
- Earlier charts on suite time and reds: /home/ivan/Work/infra/tamdoma/framework/issues/chart/{suite-reshape,merge-speed,verify-core-waves,verify-time-tradeoffs,merge-verify-time,full-suite-load-flakes,verify-load-flakes,verify-red-tests,suite-test-isolation}/CHART.md
- `akrogon flaky` and `akrogon status` run from /home/ivan/Work/infra/tamdoma/framework
- Akrogon's verify code: /home/ivan/Work/infra/akrogon/src/verify.ts (slow alarm, newRedUnits)
- /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when you cite process text. You choose your own evidence and may locate other needed sections under the same rule. Data files and code (logs, jsonl, package.json, tests) are the subject of this work and may be read as needed, with bounded output.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-regrowth/slots/map-C.md. Mark low-confidence items. Flag anything surprising or contradictory.

Then run: `hc send t2z2 "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/suite-regrowth/slots/map-C.md"`
