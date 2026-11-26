---
skill: write-content
result: FAILED
status: failed
coverage: complete
halt: MISSING_VOICE_SOURCE
units: []
inventory: []
local_plans:
  - prep/extract-unit-specs
---

# write-content prep: hollow-brook (website-stop-prep-001)

## HALT: MISSING_VOICE_SOURCE

`prep/extract-unit-specs` stopped at Step 0 (Resolve Voice Sources).

- `/.spec/shared/business/brand/` exists and is empty, so neither `approved-copy.md` nor `voice.md` is there.
- The handoff gives no `inputs.brand_voice_path`.
- The handoff gives no `inputs.neutral_draft_approval`.

No unit specs, link map or batch candidate were written. `prep/init-manifest` did not run, so there is no manifest and no published `_batch-assignments.yaml`. The `_batch-assignments.candidate.yaml` (`batches: []`) in the unit-specs folder was there before this run and is unchanged.

Step 0b and later steps were not run.

## To unblock

Do one of these, then dispatch the prep route again:

- Add `/.spec/shared/business/brand/approved-copy.md` or `/.spec/shared/business/brand/voice.md` from the owner's material.
- Pass `inputs.brand_voice_path` in the handoff, pointing at this client's voice file.
- Pass `inputs.neutral_draft_approval` with the operator's approval for a plain neutral draft.
