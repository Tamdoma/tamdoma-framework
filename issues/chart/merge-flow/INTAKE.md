# Intake: merge-flow

## Scope
Framework only. Stop main and leaf checks from failing for reasons no leaf caused, and make each red cheaper. akrogon hold, base-run and check-issue changes are off route (akrogon issues/chart/red-base-wait).

## Provenance
- Operator: chat 2026-10-11, after no overnight merges.

## Source: operator 2026-10-11
We haven't had any meaningful merges over night. Take on the role of the systems thinker who makes thing simple and elegant: do the stock and flow and feedback loop analysis. Find out where the stock and flow are producing bad repeated failure behavior and slowness, and find out where the reinforcing loops are pushing the bad behavior. Find out where balancing feedback loops are optimizing for wrong targets, and where the sensors are wrong.

do the changes, And consult with slot A and B, which are active right now, to create a plan to simplify things and to optimize them so that these things don't happen anymore. Then we start charting them with chart-issues. This is for the framework part only. The akrogon part I'm handling with arkogon-chart tab in that repo.

## Agent findings
- Opening maps: slots/plan-A.md, slots/plan-B.md, slots/plan-C.md (blind), merged in slots/plan-merged.md.
- Done before the chart: hold cleared (`akrogon unhold`, 06:0x UTC), config committed 57a819f31 (default worktree store, copyfile setup).
- Local unpushed commit d78282a71 on main (08:22 local) restores the spec root in validation-profile.test.ts and removes the committed batch-scripts fixture. Author of the edit not recorded in this chart.
- Gap: .claude/guides/testing.md says nothing about test spec sandbox or writing outside a test root.
