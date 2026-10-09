---
skill: write-content
result: FAILED
coverage: complete
units: []
inventory: []
local_plans: []
---

# write-content prep: hollow-brook

HALT: MISSING_VOICE_SOURCE

## What happened

`prep/extract-unit-specs` Step 0 (Resolve Voice Sources) found no voice source, so prep stopped before writing anything.

- `/.spec/shared/business/brand/approved-copy.md`: absent. The `brand/` folder is empty.
- `/.spec/shared/business/brand/voice.md`: absent. The handoff gives no `brand_voice_path`.
- `inputs.neutral_draft_approval`: not in handoff `website-stop-prep-001`.

Step 0 rule: an empty `voice_sources` list with no neutral draft approval halts and writes nothing.

## Not run

- `prep/extract-unit-specs`: halted at Step 0. Step 0b (customer words) and every later step did not run.
- `prep/init-manifest`: not run.
- `batch-lane.ts fit` and the `_batch-assignments.yaml` publish: not run.

## Written

No unit specs, no `internal-links.yaml`, no manifest, no output directories. The existing `_batch-assignments.candidate.yaml` (`batches: []`) was left untouched.

## To unblock

Do one of these, then re-dispatch prep:

1. Add `brand/approved-copy.md` or `brand/voice.md` under `/.spec/shared/business/`.
2. Add `inputs.neutral_draft_approval` to the handoff, with the operator's approval for a plain neutral draft.

Note: `voc/research.md` is present. Step 0b was not evaluated because Step 0 halted first.
