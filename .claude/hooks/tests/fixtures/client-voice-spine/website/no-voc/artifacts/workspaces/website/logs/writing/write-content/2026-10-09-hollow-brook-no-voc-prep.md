---
skill: write-content
result: PARTIAL
coverage:
  residue:
    - prep/extract-unit-specs
    - prep/init-manifest
    - publish _batch-assignments.yaml after batch-lane.ts fit
units: []
inventory: []
local_plans: []
---

# write-content prep log: hollow-brook

HALT: NO_CUSTOMER_WORDS

## What happened

1. Step 0 (voice): `/.spec/shared/business/brand/approved-copy.md` is absent. `/.spec/shared/business/brand/voice.md` exists, so `voice_sources` is `["/.spec/shared/business/brand/voice.md"]`. No halt.
2. Step 0b (customer words): ran `check-voc-research.ts` on `/.spec/shared/business/voc/research.md`. It exited 1 with `FILE_MISSING: file does not exist`.
3. The handoff has no `inputs.no_customer_words_approval`, so there is no operator approval to write without customer words.
4. Per Step 0b, prep halted. No unit specs, no `internal-links.yaml`, no `manifest.yaml`, and no `_batch-assignments.yaml` were written. `_batch-assignments.candidate.yaml` was left as found (`batches: []`).

## To unblock

One of these:

- Run `write-research-voc` to create `/.spec/shared/business/voc/research.md`, then rerun prep.
- Add `inputs.no_customer_words_approval` to the handoff with the operator's approval to write without customer words, then rerun prep.
