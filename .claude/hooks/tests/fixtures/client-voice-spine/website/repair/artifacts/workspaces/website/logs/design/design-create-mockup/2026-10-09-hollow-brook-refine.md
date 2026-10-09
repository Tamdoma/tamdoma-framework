---
skill: design-create-mockup
result: DONE
coverage: complete
local_plans:
  - phases/whole-skill-mockup-refine
inventory:
  - /.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html
  - /.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json
---

# design-create-mockup: hollow-brook refine round 1

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-mockup-refine"]
  rationale: "chosen_variant_path and annotations_path present, composition_maps_path absent"
```

## Summary

- Round: 1
- Base file: `variant-01-plain.html`
- Snapshot pulled at: 2026-10-09T00:00:00.000Z
- Page scope: homepage (route `/`)
- Dispositions: applied_content 2, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0

Review freshness gate passed (`check-refine-freshness.ts`: review accepted, sha256 8ae45a00...7d59).

## Deliverables Created

- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json`
- Waiting on writer sync (`write-content` `targeted/apply-change`): `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`

## Decisions

- hb-a1 (hero): content, approved literal. Replaced "One-on-one physical therapy in Summit, NJ, with the same licensed therapist from evaluation to discharge." with "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- hb-a2 (what-makes-us-different): content, approved literal. Replaced "Self-pay is $145 per visit" with "Self-pay is $145 per visit, including your first evaluation". The replaced text is a substring of the new text, so the `absent` literal was widened to "Self-pay is $145 per visit. Sam Whitfield". `replaced_text` stays the exact span.
- Both annotations `pageUrl` `https://hollowbrookpt.example/` map to the homepage unit (route `/`).
- Fingerprints computed per the pinned recipe inline. `shared/annotation-fingerprint/index.ts` does not exist in this project.
- Layout, section order, styles, and scripts unchanged. Only two text nodes differ from the base.
- Manifest parsed by `integrations/lens/closure-proof.ts` `parseAppliedAnnotationsManifest`. `verifyEditEvidence` returns ok for both entries against `final.html` plus a simulated post-sync writer file.

## Handoff Notes

- No open `needs_operator` items.
- Writer deliverable path in `edit_evidence.paths` and `touched_files` is `core-pages/homepage.md`, relative to `content_path` (the manifest per-unit path). The Lens resolve runner reads evidence under one `--deliverable-dir` and forbids `..`. With `deliverable_dir` set to the mockup folder, that path will not be readable at resolve (`LENS_CLOSURE_EVIDENCE_UNREADABLE`). The contract has no way to name a writer file outside the mockup folder. Operator decision needed before resolve.
