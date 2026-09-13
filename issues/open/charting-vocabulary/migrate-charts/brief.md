# Brief: migrate-charts

## What
Every chart folder in this repo uses the disk names the akrogon command reads after `rename-vocabulary` in the akrogon repo merged and the command reinstalled.

For `issues/chart/*/` and `issues/closed/*/chart/`: rename `decisions/` to `forks/`; in CHART.md rewrite `## Decisions So Far` to `## Forks taken`, `## Open Decisions` to `## Forks open`, `## Not Yet Specified` to `## Fog`, `## Out Of Scope` to `## Off route`, and relative links `decisions/` to `forks/`; in each fork file rewrite `## Resolution` to `## Taken`. Nothing else in any file changes.

Record `akrogon status --charts` before and after. The taken/total count of every chart is the same on both.

## Why
The command counts forks and fog by folder and heading name. Until this repo migrates, every chart here reports 0/0 empty. Nothing breaks, the count is wrong, and the next chart opened here would be the only one in the new shape.

## Operator inputs
None.

## Done-criteria
1. `find issues/chart issues/closed -type d -name decisions` prints nothing.
2. `grep -rlE "^## (Decisions So Far|Open Decisions|Not Yet Specified|Out Of Scope|Resolution)" issues/chart issues/closed/*/chart` prints nothing.
3. `akrogon status --charts` lists every chart present before the leaf with the same taken/total count it had before, recorded in the implementation report.
4. `git diff --stat` for the leaf touches only files under `issues/chart/` and `issues/closed/*/chart/`, and every changed line is a heading or a `decisions/` link.
