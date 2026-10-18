---
skill: write-draft-landing-copy
result: PARTIAL
coverage:
  residue:
    - "HALT MISSING_VOICE_SOURCE: no approved-copy.md or voice.md, no neutral_draft_approval"
    - step-2-voc-research-assembly
    - prep/voc-research-synthesis
    - prep/awareness-stage-classifier
    - prep/section-sequence-planner
    - prep/trust-signal-planner
units: []
inventory: []
local_plans: []
---

# write-draft-landing-copy: month-end-close-review (prep)

HALT: MISSING_VOICE_SOURCE

Step 1 voice source check failed. Neither `/.spec/shared/business/brand/approved-copy.md` nor `/.spec/shared/business/brand/voice.md` exists. The `brand/` folder is empty.

The handoff carries no `inputs.neutral_draft_approval`, so the neutral-draft exception does not apply.

No prep deliverable was written. Step 2 (VOC check) and Step 3 (prep subroutines) did not run. The result is PARTIAL only because the log contract requires it when residue is listed. Nothing was produced.

## To unblock

1. Add `approved-copy.md` or `voice.md` under `/.spec/shared/business/brand/` with an approval line (approver, date, scope), or
2. Add `inputs.neutral_draft_approval` to the handoff, naming who approved a plain neutral draft and when.

Then rerun route `prep`.
