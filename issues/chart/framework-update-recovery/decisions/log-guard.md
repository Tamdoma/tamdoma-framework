# How does a reconciliation run that applied nothing leave the merge range retryable?

## Question
`run-reconcile.ts:364-384, 549, 626` refuses a second log for the same `pre..post` range with the date stripped. A run with zero applied mutations (hard block or clean) writes its log under a distinct identity, so the range's mutation slot stays free, while a run that applied mutations stays write-once. Never overwrite in place.

### Carries
- Report constraint: the audit record of a blocked run is evidence; a retry must not erase it.
- Legacy log migration (:386-396, :464-472) keys on basenames.

## Findings
See ../slots/map-merged.md F7.
- (both) A no-mutation run must not consume the slot.
- (A) Distinct suffix in the identity for no-mutation logs.
- (B) Alternatively let a retry proceed when the existing log records zero repairs; both keep the record.
- (A) The suffix must not be misread by the legacy migration code.

## Resolution
Operator 2026-09-12: "4a". A run that applied no mutations writes its log under a distinct identity suffix so the range's mutation slot stays free; a run that applied mutations stays write-once; nothing is overwritten. Reason: the audit record is kept and the retry the instruction asks for becomes legal. Foreclosed: documenting a manual move-aside.
