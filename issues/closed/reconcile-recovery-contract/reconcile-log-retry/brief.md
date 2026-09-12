# Brief: reconcile-log-retry

## What
A reconciliation run that applied no mutations (hard block or clean) writes its log under a distinct identity suffix, so the write-once guard for the `pre..post` range still admits a later run that applies mutations. A run that applied mutations keeps the current write-once log. No log is ever overwritten. The legacy log migration ignores the suffixed identity.

## Why
`run-reconcile.ts` refuses a second log for the same merge range. A blocked run writes a log, so the hard-block instruction to park the workspace and re-run cannot be followed without deleting audit evidence.

## Done-criteria
1. `logIdentity` and `findRangeCollision` distinguish a no-mutation log from a mutation log for the same range, and a mutation run on a range already holding a mutation log still halts.
2. The legacy migration (`run-reconcile.ts` currently :386-396 and :464-472) neither migrates nor collides on a suffixed identity, proven by a fixture.
3. `bun run test:apply-framework-update-reconcile` passes and includes an end-to-end fixture: a merge range with a live workspace halts and writes a no-mutation log, the workspace is set to `awaiting_operator_resume`, the same range is re-run, repairs are applied, and both logs exist afterwards with distinct names.
4. A fixture asserts that a second mutation run on the same range halts and leaves the first mutation log byte-identical.
