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

# design-create-mockup refine: hollow-brook homepage, round 1

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-mockup-refine"]
  rationale: "Route carries no entries; chosen_variant_path and annotations_path present, composition_maps_path absent."
```

## Summary

- Round: 1
- Base file: `variant-01-plain.html` (sha256 `cc6c9339...e848`, unchanged)
- Snapshot: `_lens-review/round-001/annotations.json`, pulled 2026-10-09T00:00:00.000Z
- Page scope: `homepage` (pageUrl `https://hollowbrookpt.example/` maps to manifest route `/`)
- Dispositions: applied_content 3, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0

Startup checks: handoff `handoff-v1` valid, all inputs resolve, `check-refine-freshness.ts` returned `review: accepted` (exit 0), snapshot parses with an `annotations` array, writer manifest resolves `homepage` to `core-pages/homepage.md`, `tokens.yaml` present. No prior `_applied-annotations.json`, so no re-entry diff.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` (round 1 block created)
- Waiting on writer sync (`write-content` apply-change): `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`. Refine did not write it. All 5 replacement pairs are approved literals.

## Decisions

- hb-a1 (hero): content, approved literal. The comment gives exact wording. Replaced the second hero paragraph whole.
- hb-a2 (what-makes-us-different): content, approved literal. `and only you` becomes `and only you from start to finish`. The replaced text is a substring of the new text, so the `absent` literal is widened to `and only you, for all of it`. `replaced_text` stays `and only you`.
- hb-a3 (three headings): content, approved literal. The locator anchors on `What we treat`, and the comment names all three headings with exact new wording, so one entry carries three replacement pairs. Heading renames keep section inventory and order. No layout change.
- No design edits. Styles, scripts and the section order of the base are unchanged.
- Verification: `parseAppliedAnnotationsManifest` accepts the manifest. Every `present` literal occurs in `final.html` and every `absent` literal does not. A simulated writer sync on a copy of `homepage.md` (each `replaced_text` occurs exactly once) also satisfies all evidence.

## Handoff Notes

- No open `needs_operator` items.
- Next: run the writer `apply-change` sync for `core-pages/homepage.md` before Lens resolve, since resolve checks evidence in both files.
