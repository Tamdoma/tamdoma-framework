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
- Base file: `variant-01-plain.html` (left unchanged)
- Page scope: homepage (`https://hollowbrookpt.example/` maps to manifest unit `homepage`, route `/`)
- Snapshot: `_lens-review/round-001/annotations.json`, pulled 2026-10-09T00:00:00.000Z, 3 annotations
- Dispositions: applied_content 3, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0
- Freshness gate: `check-refine-freshness.ts` returned `ok: true`, review `accepted`, hash 51ab9d49...b96d
- Fingerprints computed with `shared/annotation-fingerprint.ts`

## Deliverables Created

- `.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` (round 1 block created)
- Waiting on the writer `apply-change` sync: `.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md` (5 replacement pairs, all approved literals)

## Decisions

- hb-a1 (hero): content edit. The comment gives exact wording, so it is an approved literal. 1 pair.
- hb-a2 (what-makes-us-different): content edit, approved literal. The new text extends the old text, so the `absent` literal is widened to include the trailing colon (`...every step of the way:`). `replaced_text` stays the exact replaced span. The colon stays after the new text in both surfaces.
- hb-a3 (what-makes-us-different, services-overview, testimonials): content edit, approved literals. One annotation renames three headings, so it records 3 pairs in one entry. The text locator's `exact` matches the services heading uniquely. Its `prefix` ("before you come in.") appears in neither the base HTML nor the writer page. The `exact` match is unique, so the locator still resolves. Noted here, not routed to the operator.
- No design edits. Section inventory and order unchanged: hero, what-makes-us-different, services-overview, testimonials, cta. Styles, fonts and title untouched, so no font-delivery sync was needed.
- Manifest checked with `parseAppliedAnnotationsManifest` (integrations/lens/closure-proof.ts): parses. Every `present` literal is in final.html and no `absent` literal remains.

## Handoff Notes

- Operator checkpoint list (from the round 1 `needs_operator` entries): none.
- Next step: run the write-content `apply-change` route to write the 5 pairs into `core-pages/homepage.md` with approved markers. Lens resolve evidence for all three entries depends on that sync.
