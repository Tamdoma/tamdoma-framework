# Brief: selftest-batch-validity

## What
Give `.claude/hooks/tests/batch-scripts.test.ts:143` (real generated-handoff validation) and `:221` (repair case) a current-HEAD verdict and fix. Run them on a clean HEAD checkout and classify: the generated handoff is actually invalid at HEAD (product defect in the batch script or the skill it targets), the fixture or expected shape is stale against the current handoff schema, or the case depends on environment. Fix in the place the verdict names.

## Why
These two cases validate real generated handoffs, so a failure may be a real batch-script defect that consumers hit. They have no verdict at framework HEAD.

## Done-criteria
1. The leaf report states the verdict per case with the validator errors observed at HEAD.
2. Both cases pass in `bun run hooks:selftest` on the leaf worktree; a stale-fixture verdict updates the fixture to a currently valid handoff and the report shows the diff of schema fields that moved.
3. If the verdict is product defect, a new negative test pins the previously generated invalid shape as rejected.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.
