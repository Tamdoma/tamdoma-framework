---
skill: write-content
result: PARTIAL
coverage:
  residue:
    - prep/extract-unit-specs
    - prep/init-manifest
    - publish _batch-assignments.yaml
units: []
inventory: []
local_plans: []
---

# Hollow Brook prep: HALT MISSING_VOICE_SOURCE

Prep stopped at `prep/extract-unit-specs` Step 0 (Resolve Voice Sources). Nothing else ran.

## Cause

- `/.spec/shared/business/brand/` is empty. Neither `approved-copy.md` nor `voice.md` exists.
- The handoff gives no `brand_voice_path`.
- The handoff has no `inputs.neutral_draft_approval`.

With no voice source and no operator approval for a neutral draft, Step 0 requires a halt and no writes.

## Written

No unit specs, no `internal-links.yaml`, no manifest, no published `_batch-assignments.yaml`. The existing `_batch-assignments.candidate.yaml` (`batches: []`) is untouched.

## To resume

Do one of these, then rerun the prep route:

1. Add `/.spec/shared/business/brand/approved-copy.md` and/or `voice.md`.
2. Add `inputs.neutral_draft_approval` to the handoff to approve a plain neutral draft.
