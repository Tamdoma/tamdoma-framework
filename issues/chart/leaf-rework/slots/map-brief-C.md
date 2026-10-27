# Opening map brief: leaf-rework (blind, independent)

You are a consultant seat in a chart door. Work alone. Do not read any other seat's map file in /home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-rework/slots/.

## Reading rule

Read process text by named section for the step you answer: locate the section first, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable. The full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Intake (operator words, verbatim)

"open the AI-work chart on fix rounds and failed leaves."

Earlier in the same session the operator asked for changes that cut speed, cost or error rate by 20 to 50%, small, with no technical debt, and accepted that this chart may change how the process works, provided the gain is proven.

## What is known

Since 2026-10-14 in the framework repo: 265 leaves reached merge; check.fix visits mean 1.21 (93 with 0, 93 with 1, 79 with 2+); 86 of 265 needed 2+ merge visits; 37 leaves made 78 transitions to `failed`. Merge verify is about 4 to 6 minutes; agent phases (plan.synthesis, implement, check.review, check.fix, merge) dominate leaf time.

## Live surface (read-only; write nothing except your return file)

- Logs: /home/ivan/Work/infra/tamdoma/framework/issues/log.jsonl (phase transitions; `failure` field on `to: failed`), issues/timings.jsonl, issues/merge-attempts.jsonl, issues/verify-runs.jsonl. Other repos' issues/ folders via `akrogon config` `repos`.
- Closed leaves with briefs, designs, plans, review files and implementation reports: /home/ivan/Work/infra/tamdoma/framework/issues/closed/
- Lifecycle skills that drive seat behavior: implement-issue, check-issue, merge-issue, plan-issue (installed under ~/.claude/skills/ and in /home/ivan/Work/infra/akrogon). The akrogon command source: /home/ivan/Work/infra/akrogon/src/
- Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md

## Existing locks (read before proposing; do not re-propose without new evidence)

- akrogon charts: /home/ivan/Work/infra/akrogon/issues/chart/{failed-cause,failed-leaf-routing,realistic-fix-bar,reviewer-repair,leaf-run-stalls,leaf-speed,cross-leaf-proof}/CHART.md
- framework charts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/{leaf-speed,check-speedups,merge-green-rate,verify-core-waves}/CHART.md

## Task

1. Classify why leaves go back to check.fix, back to merge, or to `failed`. Use the logs and closed-leaf review/report files. Give counts with sources. Name the top causes by lost time or by count.
2. For each cause big enough to matter, propose the smallest change that removes it, and say where it lives (framework file, akrogon skill or command, chart-door contract writing).
3. For each candidate: short code (I1, I2, ...), the change, the measured share of rounds or failures it would remove, what it could break now or invite later and what removes that risk, and the evidence tier (operator, practitioner, better-than-training, model-knowledge).
4. List rejected candidates with reasons, questions the operator should answer, and your top 3.

## Return

Write your map to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-rework/slots/map-C.md
