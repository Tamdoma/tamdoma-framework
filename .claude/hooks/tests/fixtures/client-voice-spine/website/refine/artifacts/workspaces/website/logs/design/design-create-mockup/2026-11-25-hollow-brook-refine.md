---
skill: design-create-mockup
result: DONE
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html
  - .spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json
local_plans:
  - phases/whole-skill-mockup-refine
---

# design-create-mockup refine log: hollow-brook homepage, round 1

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-mockup-refine"]
  rationale: "Route carried no entries. chosen_variant_path and annotations_path are present and composition_maps_path is absent."
```

## Summary

- Round: 1
- Base file: `variant-01-plain.html` (review freshness check passed, `review: accepted`, sha256 `51ab9d49…b96d` unchanged)
- Snapshot: `_lens-review/round-001/annotations.json`, pulled 2026-10-09T00:00:00.000Z, 3 annotations
- Page scope: `homepage` (all three `pageUrl`s are `https://hollowbrookpt.example/`, writer unit `homepage`, route `/`)
- Dispositions: applied_content 2 (hb-a1, hb-a3), needs_operator 1 (hb-a2), applied_design 0, out_of_scope 0, already_applied 0

## Deliverables Created

- `.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` (created, round 1 block)
- Waiting on writer sync (`write-content` apply-change): `.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md` gets 4 replacements, all approved literals. Refine did not write it.

## Decisions

- hb-a1: content, approved literal. The comment gives the exact sentence. Replaced the second hero paragraph with "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- hb-a3: content, approved literals. The comment names three exact heading renames, so it is one entry with three replacement pairs (what-makes-us-different, services-overview, testimonials). Section ids and order are unchanged, so this is not a layout change.
- hb-a2: needs_operator. Its locator "keeps you with the same therapist" sits inside the sentence hb-a1 replaces wholesale. The two edits cannot both land. hb-a1 was kept because it is a complete approved sentence, and hb-a2 was not applied.
- Section inventory and order match the base (5 `data-section` blocks). The `<style>` block is unchanged. No font change, so the font-delivery note did not need a sync.
- Fingerprints were computed with `shared/annotation-fingerprint.ts`. The manifest was parsed by `integrations/lens/closure-proof.ts` `parseAppliedAnnotationsManifest` without error. Every `present` literal is found in final.html and every `absent` literal is gone from it.

## Operator Checkpoint List

| id | reason | comment |
|----|--------|---------|
| hb-a2 | Conflicts with hb-a1. hb-a1 replaces the whole hero sentence that holds this span, so the span no longer exists after hb-a1 lands. | Extend this phrase to exactly: keeps you with the same therapist for every visit |

## Handoff Notes

- Open for round 2: hb-a2. The operator decides whether the client wants "for every visit" folded into the new hero sentence, then resolves or re-annotates it in Lens.
- Next step: run the writer `apply-change` sync for hb-a1 and hb-a3 on `core-pages/homepage.md`, then Lens resolve.
