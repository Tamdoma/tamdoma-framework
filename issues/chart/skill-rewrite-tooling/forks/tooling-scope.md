# Tooling scope

## Question
Which code leaves leave skill-model-rewrite early, and with which binding decisions?

### Carries
Source chart: `issues/chart/skill-model-rewrite/`. Locks: CHART.md Forks taken there. Standing operator rule 2026-10-05: no personal operator approvals anywhere.

## Findings
- Leaves (skill-model-rewrite slots/leaf-merged.md G2, leaf-rebuttal-B.md, leaf-rebuttal-C.md): render-ready fix, lane fix, rewrite proof harness, three test-effectiveness repairs (mutation anchors, emitter cross-check, slice boundaries), size-test fixture, model-run harness.
- Real prerequisites: the harness consumes the render-ready and lane exports. The model-run harness consumes the `skipPermissions: false` launch that fork-context-size leaf `context-acceptance` adds to `.claude/workflow/scripts/lib/session-trace.ts` (branch commit f184f6b12, lines 106-116).

## Taken
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
