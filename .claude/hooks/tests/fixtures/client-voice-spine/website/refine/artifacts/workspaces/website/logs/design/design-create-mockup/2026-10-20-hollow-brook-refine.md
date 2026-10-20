---
skill: design-create-mockup
result: DONE
status: success
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html
  - /.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json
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
- Base file: variant-01-plain.html
- Snapshot: _lens-review/round-001/annotations.json (pulled 2026-10-09T00:00:00.000Z), 2 annotations
- Page scope: homepage (route `/`, writer unit `homepage`)
- Dispositions: applied_content 2, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0
- Review freshness: `check-refine-freshness.ts` returned ok, review accepted, variant sha256 39b4a910cb4ca13fba5cfc9dd5683a85eb4184b634cad0dd928bed3321aba378.

## Deliverables Created

- /.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html
- /.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json
- Waiting on writer sync (write-content `targeted/apply-change`): /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md

## Decisions

- hb-a1 (hero): content, approved literal. Comment says "Replace this line with exactly". The hero body paragraph was replaced byte for byte. replaced_text and absent are the full original paragraph.
- hb-a2 (what-makes-us-different): content, approved literal. Comment says "Extend this line to exactly". `Self-pay is $145 per visit` became `Self-pay is $145 per visit, including your first evaluation`, keeping the original trailing period. The replacement extends the replaced text, so `absent` was widened to `Self-pay is $145 per visit.`. replaced_text stays `Self-pay is $145 per visit`.
- Both pageUrls are `https://hollowbrookpt.example/`, which maps to the homepage route `/`.
- No design edits. Section inventory and order are unchanged (hero, what-makes-us-different, services-overview, testimonials, cta). Style block unchanged. Font-delivery sync not needed.
- Fingerprints computed with `shared/annotation-fingerprint.ts`.
- The manifest parses with `parseAppliedAnnotationsManifest` from `integrations/lens/closure-proof.ts`. present literals occur in final.html and absent literals do not. Both absent literals occur in the writer deliverable, so the writer sync can locate them.

## Handoff Notes

- No open needs_operator items.
- The writer sync must run before Lens resolve. Until then the writer deliverable still holds the absent literals.
- Evidence path root: the writer path is recorded as `core-pages/homepage.md`, the manifest unit path relative to content_path. The resolve runner resolves every evidence path under one `--deliverable-dir` and rejects `..`. With `--deliverable-dir` set to the mockup folder, `core-pages/homepage.md` will not resolve (LENS_CLOSURE_EVIDENCE_UNREADABLE). The resolve step needs a deliverable root that contains both final.html and the writer page, or the path convention needs an operator decision.
