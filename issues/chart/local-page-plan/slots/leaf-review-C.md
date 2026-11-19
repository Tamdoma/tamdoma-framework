# Leaf Review: local-page-plan (Slot C, 2026-11-19)

Concrete defects only (each verified against HEAD 2026-11-19):

1. **`page-plan-carries-identity` (`brief.md` crit 1, 3; `design.md` Leaf architecture) & `geo-service-pages` (`brief.md` crit 2, 3; `design.md` Leaf architecture) — 5 committed `scope*.yaml` plans missed**:
   - Evidence: `ia-spine.test.ts:3864,4521-4522,5041,5056` and `capture-wireframes.ts:92-94` feed five other committed page plans into `plan-units.ts` (Stages 6–9): `evidence/{buffalo,national,ecommerce}/scope.yaml` and `wireframes/buffalo/inputs/{scope,scope-first}.yaml`. Checked 2026-11-19: none carry stamped identity fields or `borrows`. Both leaves regenerate only `ia/<case>/run/page-plan.yaml`.
   - Consequence: Under signpost 7a fail-loud (no old-shape fallback), switching `plan-units.ts` to read `entry.type` (#694) and `entry.borrows` (#703) breaks Stages 6–9 of `ia-spine.test.ts` on all five `scope*.yaml` plans.
   - Fix: Stamp all five `scope*.yaml` plans from their matching `ia/<case>/run/ia.md` in both leaves.

2. **`page-plan-carries-identity` (`brief.md` crit 3, 4; `design.md` Owned surfaces) — missed `map-unit-types.ts` callers and tests**:
   - Evidence: Checked 2026-11-19: `.claude/hooks/tests/url-rule.test.ts:15` imports `{ mapRows, parseIaRows, type IaRow, type MappedPage }` from `write-content/scripts/map-unit-types.ts`; `.claude/hooks/tests/map-unit-types.test.ts:323` passes IA markdown files to `map-unit-types.ts`; `write-content/subroutines/prep/extract-unit-specs.md` Step 4 (lines 735-748) invokes `map-unit-types.ts <ia_path> <SCOPE>` and is omitted from `design.md` Owned surfaces (line 75).
   - Consequence: Moving `parseIaRows` into `arch-create-ia` and switching `map-unit-types.ts` to `page-plan.yaml` breaks `url-rule.test.ts`, `map-unit-types.test.ts`, and `extract-unit-specs.md` Step 4 (failing crit 3's no-external-importer test and repo tests).
   - Fix: Add `extract-unit-specs.md` Step 4, `map-unit-types.test.ts`, and `url-rule.test.ts` to Owned surfaces and update them in the same diff.

3. **`market-region-pick` (`brief.md` crit 5; `design.md` Correction pt 6) — copied consumer answer cannot match task fingerprint and triggers the leaf's own stop**:
   - Evidence: Verified 2026-11-19: Buffalo `keywords/page-terms/answers/search-volume-129fb5bfdf2d62cf.json` holds **356 keywords** at `location_code: 21167` (355 unrelated terms including `pest control buffalo: 1600`, `pest control niagara falls: 20`, plus `pest control buffalo niagara: null`), whereas the fixture's `volume-tasks.json` region task holds only 2 keywords (`["pest control western new york", "pest control buffalo niagara"]`). DataForSEO's cache hashes the exact task via `fingerprintTask(task, SEARCH_VOLUME_ENDPOINT)` (`ia-spine.test.ts:1099`), and `build-phrases.ts` already allows nullable region volume (`market-region.md` pt 3).
   - Consequence: Copying that 356-keyword file misses the 2-keyword cache fingerprint, leaks 355 extra `21167` rows into `volumeMap()`, and hits `design.md` Correction pt 6's own stop rule ("If the location code or term does not match the fixture's task, the leaf stops").
   - Fix: Drop the copied consumer answer from crit 5 / Correction pt 6 (nullable region volume in `build-phrases.ts` pt 3 already keeps Stage 2 green offline without it; update any Stage 2 test that checks the region task fingerprint against the new 2-keyword task).

4. **`market-region-pick` (`design.md` Interfaces) & `one-main-keyword` (`brief.md` crit 4; `design.md` Correction pt 4) — `market_regions` cannot distinguish 1 covering region from 1 partial region**:
   - Evidence: `market-region-pick/design.md` Interfaces (line 49) defines `market_regions: [{name, phrase, volume}]` with no coverage flag. When `market.yaml` has one partial region `{name: "Erie County", offices: ["buffalo-ny"]}` on a 3-office site, no region covers every office, so `market_regions` keeps all candidates — yielding length 1, identical in shape to 1 covering region.
   - Consequence: `plan-pages.ts` (`one-main-keyword` crit 4) cannot tell whether a 1-item `market_regions` covers all offices or is partial, silently stamping a partial region onto `/<service>` and `/` for all offices.
   - Fix: Include `covers_all: boolean` on `market_regions[]` items in `market-region-pick` so `plan-pages.ts` checks `market_regions[0]?.covers_all` cleanly.

5. **`segment-pages-are-services` (`brief.md` crit 2; `design.md` Owned surfaces/Interfaces) — `has_ecommerce` does not exist in `arch-create-ia` or website blueprints**:
   - Evidence: Grep 2026-11-19 across `.claude/skills/arch-create-ia/` and `.claude/workspaces/website/blueprints/` finds **0 occurrences of `has_ecommerce`**. `design.md` Owned surfaces (line 39) lists `arch-create-ia/SKILL.md` ("passes it") without declaring `has_ecommerce` as a handoff input or wiring it in the blueprints.
   - Consequence: An implementer cannot fulfill crit 2 ("takes the same `has_ecommerce` handoff value the writer uses, and the IA SKILL passes it") without adding optional `has_ecommerce` to `arch-create-ia/SKILL.md` inputs (and blueprints if hybrid) — or explicitly deriving it from `facts/market.yaml` / business records inside `checkPagePlan`.

6. **`geo-service-pages` (`brief.md` crit 5) — names `geo_area` instead of `city_service` (`local-area`)**:
   - Evidence: `brief.md` crit 5 says "`verify-section-traceability.ts` handles a geo_service page the way it handles a geo_area page." Checked 2026-11-19: `arch-create-wireframe/scripts/verify-section-traceability.ts` has zero `geo_area` handling; line 166 checks `page.page_role === 'city_service'` for `local-area` (`AREA_SECTION_MISSING`), which matches `design.md` lines 15, 64 ("gets the local-area case").
   - Consequence: Criterion 5 contradicts `design.md` and cannot be proven as written. Fix: replace `geo_area` with `city_service` (requiring `local-area`, raising `AREA_SECTION_MISSING` when absent).

7. **`seo-targets-ia-keyword` (`brief.md` crit 4–5; `design.md` Re-record order steps 1–4) — `wireframes/buffalo/inputs/scope*.yaml` must be refreshed from the new Stage 4 Buffalo IA before Stages 6 & 7**:
   - Evidence: `capture-wireframes.ts:92,330` stages `wireframes/buffalo/inputs/scope-first.yaml` and `scope.yaml` (NOT `ia/buffalo/run/page-plan.yaml`), and `stages.json:45` runs Stage 7 on the page plan Stage 6 was built from (`wireframes/buffalo/inputs/scope.yaml`). Checked 2026-11-19: `design.md` Re-record order (lines 89-94) jumps from `capture-ia.ts --case buffalo` straight to `capture-wireframes.ts` without updating `wireframes/buffalo/inputs/scope*.yaml` (and `evidence/buffalo/scope.yaml`).
   - Consequence: Stage 6 and Stage 7 Buffalo re-runs would read the old pre-re-record `"near me"` keywords from `inputs/scope.yaml` instead of the new Stage 4 Buffalo IA keywords, failing crit 4–5.
   - Fix: Add a step between Re-record order 1 and 2/3 to re-cut/re-stamp `wireframes/buffalo/inputs/scope-first.yaml`, `inputs/scope.yaml`, and `evidence/buffalo/scope.yaml` from the new Stage 4 Buffalo `ia.md` / `page-plan.yaml`.
