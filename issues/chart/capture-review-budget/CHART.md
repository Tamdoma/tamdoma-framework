# Chart: capture-review-budget

## Destination

Under framework:verify load, .claude/hooks/tests/capture-review.test.ts "satellite record keeps the prior fixture when the verifier exits nonzero" finishes inside its budget, so merge verify runs stop going red on it. Destination repo: framework.

Route: direct

## Forks taken

- [budget](forks/budget.md): 300_000 ms, assertions unchanged

## Open forks

none

## Fog

## Off route

- wrangler-removed.fixtures.ts and other load flakes in the same runs (variant-review, deploy-core settle bound, chain-recorded-audit): separate causes, recorded only.
- merge queue order (dependentCounts before merge_stamp in akrogon turn.ts): akrogon-owned.
- making the replay consumer faster: root speed work, belongs to suite-regrowth suite-lanes.

## Pending steps

none

## Mode record

- mode 2026-11-21T23:33:02Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/894ee517-f5ea-4f7e-bd10-87d87d8f0547.jsonl: attended direct item from the operator's overnight grant (INTAKE.md Provenance); not an autopilot chart

## Direct attempt

- branch: capture-review-budget
- worktree: /home/ivan/.akrogon/worktrees/framework/capture-review-budget
- base: dfc0e1251368cc91816ab46d9a947900e90fee1d (rebase onto origin/main was a no-op)
- head: 3c62efc4f6477f4c41cbae3fb9e56732a0341012
- rounds used / fix_rounds: 0 / 8
- push attempts: 1 / 2
- done: destination criterion (capture-review passed inside full akrogon verify on 3c62efc4, direct/check-verify-1795305133789-346715.log, packed)
- not done: none
- trigger: none
- review files: slots/review-B-1.md
- landed SHA: 3c62efc4f6477f4c41cbae3fb9e56732a0341012 (pushed 2026-11-22, B review-B-1 ready, direct guards passed)

Closed 2026-11-22
