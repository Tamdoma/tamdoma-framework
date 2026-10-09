---
skill: design-create-mockup
result: DONE
status: success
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
  rationale: "chosen_variant_path and annotations_path are present and composition_maps_path is absent"
```

## Summary

- Round: 1
- Base file: `variant-01-plain.html` (unchanged, sha256 8ae45a008df6faf6397cc3c6896a1395b6f6bbe98b66b123076a02bb269f7d59)
- Snapshot: `_lens-review/round-001/annotations.json`, pulled 2026-10-09T00:00:00.000Z
- Page scope: `https://hollowbrookpt.example/` (writer unit `homepage`, route `/`)
- Freshness gate: `check-refine-freshness.ts` returned `ok: true`, review `accepted`
- Dispositions: applied_content 2, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0

## Deliverables Created

- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` (round 1 block, parsed by `parseAppliedAnnotationsManifest`)
- Waiting on the writer `apply-change` sync: `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md` (both entries are approved literals)

## Decisions

- hb-a1 (hero): content edit. The comment gives exact wording, so it is an approved literal. Replaced "One-on-one physical therapy in Summit, NJ, with the same licensed therapist from evaluation to discharge." with "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- hb-a2 (what-makes-us-different): content edit, approved literal. Replaced "Self-pay is $145 per visit" with "Self-pay is $145 per visit, including your first evaluation". The replacement extends the replaced text, so `absent` is widened to "Self-pay is $145 per visit. Sam Whitfield". `replaced_text` stays the exact span.
- Both locators resolved once in the base HTML with matching prefix and suffix. No design edits. Section inventory and order unchanged. Fonts unchanged, so no font-delivery note sync.
- Writer evidence path is `core-pages/homepage.md`, the manifest unit `path` relative to `content_path`.

## Handoff Notes

- No open `needs_operator` items.
- The writer must apply both `applied_text` strings to `core-pages/homepage.md` before Lens resolve.
- Resolve check: evidence paths mix `final.html` (mockups dir) and `core-pages/homepage.md` (writing dir). Both must resolve under the single `--deliverable-dir` the connector passes, and `..` is refused. Confirm the connector's deliverable root covers both files.
