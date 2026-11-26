---
skill: write-content
phase: content-writing-prep
scope: prep
status: failed
result: FAILED
halt: NO_CUSTOMER_WORDS
coverage: complete
units: []
inventory: []
local_plans:
  - prep/extract-unit-specs
written: 0
failed: 0
warnings: 0
started: "2026-11-25T18:20:27Z"
completed: "2026-11-25T18:20:55Z"
---

# write-content prep: hollow-brook

## Summary

HALT: NO_CUSTOMER_WORDS. `prep/extract-unit-specs` stopped at Step 0b, so no unit specs, link map or batch candidate were written. `prep/init-manifest` did not run, `batch-lane.ts fit` did not run, and `_batch-assignments.yaml` was not published.

Evidence: `check-voc-research.ts /.spec/shared/business/voc/research.md` exited 1 with `FILE_MISSING: file does not exist`. The handoff has no `inputs.no_customer_words_approval`.

## Deliverables

None. This log is the only file written. The `_batch-assignments.candidate.yaml` already in the unit-specs directory (`batches: []`) was not touched.

## Decisions

- Route `prep`, run in order: `prep/extract-unit-specs`, then `prep/init-manifest`. The run ended in the first.
- Step 0 passed. Voice sources: `/.spec/shared/business/brand/voice.md`. `brand/approved-copy.md` does not exist.
- `customers/testimonials.md` was not used in place of the research file. Step 0b accepts only a usable `voc/research.md` or an operator approval.

## Handoff

The operator picks one, then prep is dispatched again:

1. Run `write-research-voc` to create `/.spec/shared/business/voc/research.md`. If the result is empty, option 2 is still required.
2. Approve writing without customer words and add that approval to the handoff as `inputs.no_customer_words_approval`.
