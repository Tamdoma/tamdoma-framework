---
skill: design-create-mockup
result: DONE
status: success
coverage: complete
inventory:
  - /.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html
  - /.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json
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
- Base file: `variant-01-plain.html`
- Snapshot: `_lens-review/round-001/annotations.json`, pulled 2026-10-09T00:00:00.000Z
- Page scope: `https://hollowbrookpt.example/` (writer unit `homepage`, route `/`)
- Dispositions: applied_content 1, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0
- Review freshness: `check-refine-freshness.ts` returned `ok: true`, `review: accepted`

## Deliverables Created

- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` (created, `applied-annotations-v1`, parsed clean by `integrations/lens/closure-proof.ts`)
- Waiting on writer sync (`write-content` route `apply-change`): `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`

## Decisions

- `hb-a1` classified `content`. The comment says "Replace this line with exactly:", so the replacement is an approved literal (`approved: true`), used byte for byte.
- Locator resolved once in the base HTML: hero `<p>` after the `<h1>`. Prefix and suffix match the surrounding text.
- Applied text: "One-on-one physical therapy in Summit, with the same therapist from your first visit to your last."
- Replaced literal (absent evidence): "Physical therapy in Summit, NJ, one-on-one with the same therapist every visit." It is not a substring of the applied text.
- Fingerprint computed with the pinned recipe (sorted-key compact JSON of `{comment, targetType, target}`, SHA-256). `shared/annotation-fingerprint/index.ts` is not present in this checkout, so the recipe was run inline.
- Layout unchanged: same five sections in the same order. All base `<style>` content kept. No font change, so the font-delivery note did not need a sync. The base variant has no font-delivery note.

## Content Coverage

- `run-coverage.ts --handoff <refine handoff>` returned PASS (24/24), but it pairs the active set, so it only checked `variant-01-plain.html` and not `final.html`.
- Refined pairing (`final.html` + `core-pages/homepage.md`), checked with the same coverage library: 24 matched, 1 missing. The missing sentence is the replaced hero line, which the writer sync removes.
- Refined pairing with the writer sync simulated in a temp copy: 25 matched, 0 missing.

## Handoff Notes

- No open `needs_operator` items.
- Next: `write-content` route `apply-change` with this `_applied-annotations.json`, then re-run coverage against `final.html`.
- Evidence paths use `final.html` and `core-pages/homepage.md` as the contract specifies. Lens `resolve` reads both under one `--deliverable-dir`, and they sit in different roots (mockups dir vs writer content dir). Pick the resolve root to match before closing `hb-a1`.
