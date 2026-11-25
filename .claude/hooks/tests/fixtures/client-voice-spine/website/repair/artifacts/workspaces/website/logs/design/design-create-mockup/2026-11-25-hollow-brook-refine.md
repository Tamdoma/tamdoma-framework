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

# design-create-mockup refine: hollow-brook round 1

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
- Dispositions: applied_content 2, applied_design 0, needs_operator 1, out_of_scope 0, already_applied 0

## Deliverables Created

- `.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` (round 1 block)
- Waiting on writer sync (`write-content` apply-change): `.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`, 4 approved replacements from hb-a1 and hb-a3. Refine did not write this file.

## Decisions

- All three annotations have pageUrl `https://hollowbrookpt.example/`, which maps to the homepage route `/`. All in scope.
- hb-a1: content. The comment gives exact wording, so it is an approved literal. One pair replaces the second hero sentence.
- hb-a2: needs_operator. It targets a phrase inside the same hero sentence hb-a1 replaces. Snapshot order applies hb-a1 first, after which hb-a2's locator matches nothing in the working copy. The edits are mutually exclusive. Its extension would also need a widened `absent` literal, but that is moot until the conflict is settled.
- hb-a3: content, approved literals, three pairs (one per heading rename). Its `prefix` ("before you come in.") does not appear in the base page, but `exact` and `suffix` match one place and all three old headings named in the comment are present verbatim. Treated as resolving.
- Section inventory and order unchanged (5 `data-section` blocks). No style, script, font, or layout change. Base variant file unchanged (sha256 51ab9d49...).

## Handoff Notes

Open needs_operator items:

1. hb-a2. Comment: "Extend this phrase to exactly: keeps you with the same therapist for every visit". Reason: conflicts with hb-a1, which replaces the whole sentence. Operator picks hb-a1's line (close hb-a2) or the original sentence plus the hb-a2 extension (revert hb-a1).
