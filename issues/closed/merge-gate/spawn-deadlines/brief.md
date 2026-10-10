# Brief: spawn-deadlines

## What
hooks:selftest (package.json:8), test:cf-workers-deploy (:48) and test:render-satellite (:194) pass `bun test --timeout <ms>` sized from measured valid runs; per-test `{ timeout }` still overrides it. deploy-core.test.ts:1342 gets a per-test deadline covering both Wrangler dry-runs (:1352, :1369). The 47 apply-change-routes timeouts are re-run on the pinned Bun with child start and exit recorded before any change to those tests.

## Why
Three merge failures were 5 s default timeouts under load (#207). The deploy-core case runs two real bundles inside one 5 s default. When the default fires, Bun kills the test but not its child, which can wedge the runner. bunfig `[test] timeout` is not honored; the flag is. (B) Repair scope and final proof: this run may fix another leaf's bug in-branch only when no lock, feature or acceptance rule changes, with a fail-first test in the owning code; rerun every changed stage and its consumers; stand-ins never count as proof; the final proof is valid at the final commit (standing-design.md, slow-run rule).

## Done-criteria
1. Each of the three scripts runs with a `--timeout` value whose sizing source (measured runs, Bun revision, load) is recorded in the implementation report.
2. In test:cf-workers-deploy, the case running two real Wrangler dry-runs completes both, including the expected missing-contract refusal, inside a deadline sized for both runs instead of the 5 s default. (B,C)
3. The apply-change-routes subprocess tests are re-run on the pinned Bun with child start and exit times recorded; any change to them cites that record, or the report records that none failed.
