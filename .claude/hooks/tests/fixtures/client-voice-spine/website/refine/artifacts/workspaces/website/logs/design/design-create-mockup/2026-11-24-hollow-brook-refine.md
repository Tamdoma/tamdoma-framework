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

# design-create-mockup: hollow-brook refine round 1

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-mockup-refine"]
  rationale: "chosen_variant_path and annotations_path present, composition_maps_path absent"
```

## Summary

- Round: 1
- Base file: variant-01-plain.html (review freshness check passed, review: accepted)
- Snapshot: pulled 2026-10-09T00:00:00.000Z, 3 annotations
- Page scope: homepage (route `/`, writer unit `core-pages/homepage.md`)
- Dispositions: applied_content 3, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0

## Deliverables Created

- .spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html
- .spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json
- Waiting on writer sync (`write-content` apply-change): .spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md (6 replacements across 3 entries, all approved literals)

## Decisions

- hb-a1: content, approved literal. Replaced the hero's second paragraph. The same opening clause also appears in what-makes-us-different, but the full replaced sentence is unique to the hero, so only the hero changed.
- hb-a2: content, approved literal. The new text extends the old text, so the absent anchor is widened to `self-pay is $145 per visit. Read`. `replaced_text` stays the exact span `self-pay is $145 per visit`.
- hb-a3: content, approved literal. One entry with four replacement pairs, one per service heading. The lowercase link text `sports injury rehabilitation` in the body is not a heading and was left unchanged. The absent checks are case-sensitive, so it does not conflict.
- Each replaced_text appears exactly once in homepage.md. A simulated writer sync passed every present/absent literal against final.html and the synced page. `parseAppliedAnnotationsManifest` accepts the manifest.
- Layout identity: same `data-section` inventory and order as the base. Styles unchanged. No font change, so the font-delivery note did not need a sync.
- No locator failures.

## Handoff Notes

- No open needs_operator items.
- The writer `apply-change` route must write all 6 replacements into core-pages/homepage.md, each wrapped in the approved marker, before Lens resolve checks the evidence.
