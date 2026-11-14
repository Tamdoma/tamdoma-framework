---
skill: write-content
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Hollow Brook rewrite prep (rewrite mode)

Handoff: website-rewrite-prep-002. Route: prep, rewrite mode. Scope: LOCAL, PLB. `rewrite_unit_ids`: sports-injury, summit. No add or retire ids.

## Result

- Re-specced `sports-injury` (service-page) and `summit` (location-page). Both carry `prep_run: website-rewrite-prep-002` and keep their `batch:` blocks unchanged (batch 1, sequences 1 and 4).
- `sports-injury`: added the Maple Street Run Lab line to `inputs.service_facts`, copied from `services/sports-injury.md` (graded treadmill runs and a video gait review before discharge).
- `summit`: added `inputs.location_details.saturday_walk_in`, copied from `locations/summit/info.md` (Saturday Walk-in Screening, 8:00 to 10:00, free 15-minute injury screens, no appointment needed). `hours` stays `Sat 8:00-12:00` because the walk-in sits inside those hours.
- Other four specs, `internal-links.yaml` and `_batch-assignments.yaml` untouched. Their `prep_run` stays `website-rewrite-prep-001`.
- Manifest: top-level `rewrite: { unit_ids: [sports-injury, summit], prep_run: website-rewrite-prep-002 }` set. `units[]`, `batching` and all other keys unchanged. No reconcile call, since no retire or add ids.
- Dispatch set for `batch-lane.ts rewrite --units`: `sports-injury,summit` (`rewrite_unit_ids`).
- `batch-lane.ts fit` on the manifest and published assignments: exit 0.

## Gates

- Unknown ids (rewrite step 1): `map-unit-types.ts` maps both ids to the IA rows `/services/sports-injury/` and `/locations/summit/`. Both specs already existed, so neither is an add.
- Voice (Step 0): `brand/approved-copy.md` does not exist. Voice source is `/.spec/shared/business/brand/voice.md` only. No neutral draft approval needed.
- Customer words (Step 0b): `check-voc-research.ts` returned `usable`.
- Render-ready labels (Step 2.6d): `primary_service` "Sports Injury Rehabilitation" and `primary_location` "Summit" come from IA Page Names. No violations.
- Canonical enumeration (Step 2.6b): no IA-owned entity arrays added.
- Sources changed (init-manifest rewrite step 2): spec `voice.sources` equals the voice entries of each manifest row's `source_paths` for both units. The manifest row also lists `voc/research.md`, as built by prep 001. Treated as no change, so no `REWRITE_SOURCES_CHANGED`.

## DATA GAPS

- warning area_facts: `facts/local.md` missing, Step 5b skipped. The `summit` spec has an `areas-served` section and no `inputs.area_facts`. The owner's town list is in `locations/summit/geo-areas.md` but reaches specs only through the allocator. Run `write-research-voc` route `local` and re-prep `summit` to fill it.
- info content_research: null on both specs, no `content_research_path` handed off.
- info target_word_count: null on both specs.

## Notes for the orchestrator

- The Run Lab and the Saturday Walk-in Screening are fixture-invented programs from the saved records. Writers use them only as the records state them.
- `voc/research.md` competitor and market quotes are not Hollow Brook patient quotes. Writers must not present them as patient testimonials.
