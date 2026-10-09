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

# design-create-mockup refine: hollow-brook, round 1

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-mockup-refine"]
  rationale: "chosen_variant_path and annotations_path present, composition_maps_path absent"
```

## Summary

- Round: 1
- Base file: `variant-01-plain.html` (unchanged)
- Snapshot: `_lens-review/round-001/annotations.json`, pulled 2026-10-09T00:00:00.000Z, 1 annotation
- Dispositions: applied_content 1, applied_design 0, needs_operator 0, out_of_scope 0, already_applied 0
- Review freshness: `check-refine-freshness.ts` returned `ok: true`, `review: accepted`

## Deliverables Created

- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/final.html`
- `/.spec/workspaces/website/deliverables/design/mockups/hollow-brook/_applied-annotations.json` (round 1 block)
- Waiting on writer sync (`write-content` route `apply-change`): `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`

## Decisions

- `hb-a1` (hero, text locator) is a content edit. The exact quote resolves once in the base HTML and once in the writer page. The comment gives exact wording, so the replacement is an approved literal, applied byte for byte and recorded with `approved: true`.
- Replaced: `Physical therapy in Summit, NJ, one-on-one with the same therapist every visit.`
- Applied: `One-on-one physical therapy in Summit, with the same therapist from your first visit to your last.`
- Layout, section inventory, section order, styles and font stack are unchanged. Only the hero line differs from the base. No font-delivery note sync was needed because no font changed.
- Writer path in `edit_evidence.paths` and `touched_files` is `core-pages/homepage.md`, the manifest unit `path` relative to the writer pages directory.

## Verification

- Manifest parses with `parseAppliedAnnotationsManifest` (Lens closure runner).
- `authorizeClosure` refuses before the writer sync because the replaced line is still in the writer page. It authorizes against a simulated post-sync writer page.
- Content coverage on `final.html` against the current writer page: 23 matched, 1 missing. The only missing paragraph is the replaced hero line.
- Content coverage on `final.html` against the simulated post-sync writer page: pass, 24 matched, 0 missing.

## Handoff Notes

- Operator checkpoint list: no `needs_operator` entries this round.
- The orchestrator must dispatch `write-content` route `apply-change` for `core-pages/homepage.md` before coverage on the real pairing passes and before Lens resolve.
- Evidence path root: the writer page is outside the mockups directory and evidence paths cannot use `..`. Resolve with `--deliverable-dir` set to the mockups directory cannot read `core-pages/homepage.md`. No single root reads both evidence paths, so the resolve step needs a framework decision on the evidence path root.
