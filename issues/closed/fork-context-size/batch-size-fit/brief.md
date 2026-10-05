# Brief: batch-size-fit

## What
Batch preparation sizes every batch with the real builder before writing assignments, regroups same-type units so each batch fits ten pages, and the publishing step refuses any batch that still does not fit. Repair chunking splits by size as well as count. A single unit too large to fit is refused with `unit-over-limit` and goes to the operator.

Consumes from paged-injection: the pure builder and its fit function.

## Why
A batch slot's context is its worker context plus every unit brief in the slot, so a large batch can exceed 280,000 at dispatch. Failing at start wastes a slot and stops the run. Batch briefs are runtime data, so the static check cannot cover them.

## Done-criteria
1. The size helper's page count for a proposed batch equals the pager's page count for that rendered slot.
2. Every subroutine that writes a batch assignments file uses the helper and writes only batches that fit, regrouping same-type units into more batches when one would overflow.
3. `emitHandoffs` (`batch-lane.ts:165`) refuses a batch that needs more than ten pages before publishing any handoff of that run, with the reason word and sizes.
4. Repair chunking in `batch-lane.ts` takes the largest fitting prefix in stable order, bounded by both size and the existing count limit.
5. A unit or shared handoff that alone exceeds the limit is refused with `unit-over-limit` or `handoff-over-limit`, naming the unit, and no batch containing it is published.
6. The batch-fit and slot-render stage runs in the spine (`bun run hooks:selftest`). (B)
