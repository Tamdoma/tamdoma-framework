---
skill: design-create-mockup
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html
  - .spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json
local_plans:
  - phases/whole-skill-mockup-refine
---

# design-create-mockup refine log: hollow-brook, round 1

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-mockup-refine"]
  rationale: "chosen_variant_path and annotations_path present, composition_maps_path absent"
```

## Summary

- Round: 1
- Base file: `variant-01-plain.html` (review freshness check passed: `review: accepted`, sha256 0d663af3...)
- Snapshot: `_lens-review/round-001/annotations.json`, pulled 2026-10-09T00:00:00.000Z
- Page scope: `https://hollowbrookpt.example/` (writer unit `homepage`, route `/`)
- Dispositions: applied_content 2, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0

## Deliverables Created

- `.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` (created with round 1)
- Waiting on writer sync (`write-content` `targeted/apply-change`): `.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`. Refine did not write this file.

## Decisions

- hb-a1 (hero): `applied_content`, approved literal. The comment gives exact wording. It replaces "You see the same therapist from evaluation to discharge, with no aides running your exercises and no double-booking." with "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last." The `absent` literal is the full replaced sentence, which is unique. The similar sentence in what-makes-us-different ends differently and is untouched.
- hb-a2 (what-makes-us-different): `applied_content`, approved literal. `applied_text` "self-pay is $145 per visit, including your first evaluation" extends `replaced_text` "self-pay is $145 per visit". The `absent` literal was widened to "self-pay is $145 per visit. Read" so it cannot survive inside the correct edit. `replaced_text` stays the exact span.
- Fingerprints were computed with `shared/annotation-fingerprint.ts`.
- Layout is unchanged: the same 5 `data-section` blocks in the same order, with only two text spans changed. Styles are untouched, so no font-delivery sync was needed. The base has no font-delivery note, and this round did not add one.
- Edit-evidence paths use `final.html` and the writer-manifest unit path `core-pages/homepage.md`.
- Verification: `parseAppliedAnnotationsManifest` accepts the manifest. `verifyEditEvidence` returns ok for both entries against `final.html` and a simulated writer sync of `homepage.md`.

## Handoff Notes

- No open `needs_operator` items. The operator checkpoint list is empty.
- Next: run the writer `apply-change` sync for both `applied_content` entries, wrapping each in the approved marker (who `client`, date 2026-10-09). Then run Lens resolve.
