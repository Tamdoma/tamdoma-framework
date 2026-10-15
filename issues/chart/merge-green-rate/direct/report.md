# Report: merge-green-rate (framework, direct)

base 54346de070245fd18c283240838c9833ed3d6ca5, head 673ea4ab94013b4404e21bf931e7fda83b62d452

## Why
Since 17:46 on 10-14, 2 of 3 framework merge reds were verify-aliases.test.ts asserting the cheap body equals the hand-copied `fastBaseline` (7 edits since 10-08); `heavyLanes` had 4 edits. A survey found more copies of live sources (package.json, skill catalog, blueprint folders).

## Changes
- verify-aliases.test.ts: delete `fastBaseline` and the cheap-body equality; delete `heavyLanes` and the core direct-member / rest-lane equalities (the exactly-once lane test stays). The preserve test now walks every base `framework:verify` step, not only core, so a non-file step (lint, typecheck) dropped from cheap is caught (B plan review F1), while moving it between fast and core passes.
- run-with-checkout-guard.test.ts: assert the guard prefix of hooks:selftest instead of a copy of its whole body (commit 9d8ddccf4 had to follow a package.json edit).
- parallel-execution-mandate.test.ts: drop `UNIT_EXECUTION_SKILLS`; the phase filter reads `discoverUnitExecutionCatalog().skills`.
- blueprint-resolution.test.ts: drop the copy of the named blueprint folders; keep the reviewed global exclusion list.
Kept lists and reasons: CHART.md Off route.

## Proof (worktree, `bun test --timeout=30000 --isolate` on the 4 files)
- green: 54 pass 0 fail.
- drop `lint` from cheap: preserve test red.
- drop `hooks:typecheck` from cheap: preserve test red.
- drop `test:browser-owner` from cheap: preserve test red.
- hooks:selftest without the guard: checkout-guard test red.
- move `lint` from cheap into framework:verify:rest-a: verify-aliases 17 pass 0 fail.
Each break was a scratch package.json edit, restored with `git checkout package.json`.
- Without `--isolate`, blueprint-resolution shows 5 cross-file failures in the combined run; alone it passes on base and head, and selftest runs isolated.

## Not run yet
`akrogon verify --holder` (cheap + full verify) runs at landing.

## Repair after review-B-1

F1: verify-aliases now asserts `framework:verify:cheap` starts with `bun run --sequential --no-exit-on-error `. Proof with `bun test --timeout=30000 --isolate`: 17 pass on the head. Dropping `--sequential` from the cheap body in package.json turns that test red (16 pass, 1 fail). package.json was restored after the probe.
