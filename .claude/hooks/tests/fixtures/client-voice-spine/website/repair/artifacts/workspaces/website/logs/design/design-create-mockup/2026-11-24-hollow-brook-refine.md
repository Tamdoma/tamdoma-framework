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

# design-create-mockup refine: hollow-brook, round 1

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-mockup-refine"]
  rationale: "chosen_variant_path and annotations_path present, composition_maps_path absent"
```

## Summary

- Round: 1
- Base file: `variant-01-plain.html`
- Page scope: homepage (writer unit `homepage`, `core-pages/homepage.md`)
- Snapshot pulled at: 2026-10-09T00:00:00.000Z
- Dispositions: applied_content 3, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0
- Freshness gate: `check-refine-freshness.ts` exit 0, review `accepted`.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json`
- Waiting on writer sync (`write-content` `apply-change`): `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md` (6 replacement pairs, all approved literals)

## Decisions

- hb-a1 (hero): content, approved literal. Replaced the second hero paragraph with the client's exact wording.
- hb-a2 (what-makes-us-different): content, approved literal. Extended `self-pay is $145 per visit` to `self-pay is $145 per visit, including your first evaluation`. The replaced text survives inside the new text, so the `absent` anchor is widened to `self-pay is $145 per visit. Read`. `replaced_text` stays the exact span.
- hb-a3 (services-overview): content, approved literals. Locator `Physical therapy services in Summit` resolved. Four heading renames recorded as four pairs in one entry. Each old heading occurs once (case-sensitive) in both final.html and the writer page. The lowercase link text `sports injury rehabilitation` is not a heading and was left unchanged.
- Layout, section inventory and order, styles and links are unchanged. No font changes, so the font-delivery note was not touched.
- Manifest parsed with `parseAppliedAnnotationsManifest` (integrations/lens/closure-proof.ts). All `present` literals occur in final.html, all `absent` literals are gone from it, and every `replaced_text` occurs in the writer page.

## Handoff Notes

- No open `needs_operator` items.
- Next: run the writer `apply-change` sync for the 6 pairs, wrapping each in the approved marker, then Lens resolve.

## Operator Checkpoint List

None. The round block has no `needs_operator` entries.
