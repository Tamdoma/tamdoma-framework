# Signposts addendum brief (slots B and C)

The operator added this after your first brief. Keep your first return file as it is and write a second return file.

## Operator words, verbatim (2026-12-03)

"Also look at the last 2 months of issues (not including issues related to satellite-network) and see where most of the fixes and problems went. This charting process if full creative process, there are no limits, except for the fact that I want the core to stay the same (workspaces, blueprints, phases, skills, subroutines with subcommand loading)."

Later the same day:

"Parallelism is required sometimes. Like writing articles. I can't wait for a single agent to output 50 articles one at a time. So speed is also a factor."

Read the parallel-subagent research with this in mind: fan-out over many independent units (articles, pages) is a speed requirement, not waste. The cut question is fan-out over work that is not independent, or overhead per batch.

## Task

1. Hotspots: from issues dated 2026-10-03 to 2026-12-03, leaving out satellite-network work, find where most fixes and problems went: by area (skill, hook, workflow script, workspace, blueprint, verify/test machinery, integrations) and by failure kind (false stop, flaky test, contract drift, duplicate logic, slow run, cost). Sources: /home/ivan/Work/infra/tamdoma/framework/issues/closed/, issues/open/, issues/chart/*/CHART.md and INTAKE.md, issues/log.jsonl, issues/timings.jsonl, learnings/LESSONS.md and `git log --since=2026-10-03` in the repo. Give counts with the paths or commits behind them.
2. Revise your signposts questions in light of the hotspots and of the new limit: anything may change except the core shape (workspaces, blueprints, phases, skills, subroutines loaded by subcommand). Say which of your earlier questions change and why.

## Reading rule

Same as your first brief: read process text by named section with bounded output, read held content at most once, name sections never line ranges; the full source is allowed when it is the subject of the work.

## Report step

1. Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/signposts-<X>-2.md, where <X> is your slot letter (B or C).
2. Run: hc send t4vv "done <X>: <return path>"
