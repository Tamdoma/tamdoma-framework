# Second final-shape check: place-pages (slot C, 2026-11-19)

- page-identity.md 1: holds
- page-identity.md 2: holds
- office-source.md 1: holds
- child-links.md 2a (drop/dedupe before adding): holds
- child-links.md 2b (optional `inputs.office_type`): holds
- child-links.md 2c (single-line no-`|` Purpose row): holds
- child-links.md 2d (purpose names tag + `writer-brief.md` §7 line): holds
- area-facts.md 1: defect: making every `office`-without-`area` unit (`city_service`) multi-place across all `facts/local.md` places of that office (1 row per place per M7) inflates Buffalo's 12 `city_service` units from 24 rows (`allocate-area-facts.ts` `wanted = 2`) to 12×17 = 204 rows (221 with `/locations/buffalo-ny`) against ~160 entries in Buffalo `facts/local.md` (checked 2026-11-19); each `city_service` page gets up to 16 suburb facts and 13 multi-place units drain town pools over rounds 1–5 before single-place geo pages reach >2–3 facts, reproducing report #719.
- area-facts.md 2: holds (note: single-place-first per round protects 1-entry towns but does not prevent the multi-place drain caused by `area-facts.md` 1 above)
- area-facts.md 3: defect: exiting 1 when a `service_entries` key is held by no requested unit breaks Rewrite Mode (`write-content/subroutines/prep/extract-unit-specs.md` §Step 5b; `.claude/hooks/tests/area-facts-allocation.test.ts` rewrite run, checked 2026-11-19) and unoffered-service facts (e.g. Buffalo termites): rewriting `/fleas` alone passes `units: [{unit_id: 'fleas', services: ['fleas']}]`, so tagging `buffalo-09: rats` to exclude rat facts halts exit 1 because no requested unit holds `rats`, while omitting it assigns the rat fact to `/fleas`.
- area-facts.md 4: defect: emitting `EXHAUSTED <unit> <place>` only when a unit holds neither a research nor a folder row hides research exhaustion on the first unit of any zero-research place (`allocate-area-facts.ts` `exhausted`; `area-facts-allocation.test.ts` create/entry-less runs, checked 2026-11-19): on multi-place `summit` covering 6 places where `Quillmere Hollow` has 0 research entries and gets 1 folder row, `ALLOCATED summit 5` does not name `Quillmere Hollow`, so its shortfall vanishes from stdout and Step 7's `AREA FACTS` block.
- recordings-and-split.md 1a (client-voice-spine rebuild & recapture): defect: `.claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/` has no `page-plan.yaml`, `capture-local.ts` (`sabPrepHandoff`) passes no `page_plan_path`, and both `website/inputs/rewrite/ia/ia.md` and `local/sab-inputs/ia.md` use flat `## Page Inventory` (checked 2026-11-19); rebuilding only `wireframes/` leaves `capture-local.ts` S4/S2 failing `carry-wireframe-briefs.ts` (`--page-plan`) and `map-unit-types.ts` once `page-plan-carries-identity` refuses `## Page Inventory`—the fixture upgrade must also add tree-form `ia.md`, stamped `page-plan.yaml`, and `page_plan_path`.
- recordings-and-split.md 1b (`wireframes/buffalo/first/` regeneration): holds
