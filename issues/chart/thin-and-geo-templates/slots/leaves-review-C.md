# Final-Shape Check & Leaf Review (Slot C), thin-and-geo-templates, 2026-11-22

## 1. Final-shape check (`forks/{geo-stem,thin-state,split-gate,framing-plus-items}.md`)

- **`forks/geo-stem.md` (`## Taken`):** contradicts `main` in two places:
  1. Deleting `borrows` alone does not make geo pages `facts_only: no_read`. On main, `arch-create-ia/scripts/ia-plan.ts` `geoPages` writes `read` (throwing `GEO_READ_MISSING`), `local-pages.md` sets `reads:` on `geo_area`/`geo_service`, `fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` carries `reads:` on every `geo_area`, and `arch-create-wireframe/scripts/plan-units.ts` `evidenceOf` falls through to `entry.reads[0]` when `borrows` is absent — turning every geo page into an own-read unit instead of `no_read`. `ia-plan.ts` `entryProblems` also validates `geo_service.services` through `borrowOf`'s `lent`.
  2. `RouteFactsPage` (`_shared/libraries/wireframe/wireframe.ts`) carries only `area?: string`, not area fact rows; `finalize/pool-stems` reads area facts from `<business_data_path>/facts/local.md` (already an input).
- **`forks/split-gate.md` (`## Taken` + observation):** `Charting observation` lists fixture `manifest.yaml` dirs whose `wireframe_path` entries are `null` (`finished-site-review/recordings/review-*/inputs/design/compositions/manifest.yaml`), non-`wireframes/<stem>.md` (`composition-spine/oversized/manifest.yaml`), or nonexistent (`image-slot-assignment/pack/compositions/manifest.yaml`), which conflicts with `template-files-are-stems` Criterion 4 if any test passes them.
- **`forks/thin-state.md` (`## Taken`):** no disagreement.
- **`forks/framing-plus-items.md` (`## Taken`):** `propsSource`/`canonical_section_props`/`service-area-framing` also live in `write-content/kit/templates.md`, `write-content/subroutines/prep/extract-unit-specs.md`, and `design-create-compositions/{SKILL.md,subroutines/build/{page,template}-composition.md,subroutines/targeted/{missing-slots,rendered-review}.md}` (not only `contracts.md`).

## 2. Leaf review

### `template-files-are-stems` (hands off now)
1. **Split-uniqueness hole in What & Criteria 1–2:** allowing `<key>` to be either `<stem>` OR lowercase `templateType` per file lets a 2-file split of one split-stem family (`stem: service-location-buffalo`, `templateType: SERVICE-LOCATION`) into `templates/service-location.json` + `templates/service-location-buffalo.json` pass both files. Add: two template files resolving to the same wireframe stem fail `check` (1 template per stem, matching `page-planner.md` Step 2b).
2. **Criterion 4 vs existing fixture manifests & landing mode:** clarify Criterion 4/5 that `--landing-census` skips manifest wireframe loading even when `manifest.yaml` exists with `wireframe_path: null` (as in `fixtures/composition-spine/recordings/landing/*/output/manifest.yaml`), and check whether any test runs `family-membership.ts check` on `image-slot-assignment/pack/compositions` or `composition-spine/oversized` (both carry `manifest.yaml` with non-resolving `wireframe_path`). Note `family-membership-spine.test.ts` stage 4 passes `artifacts/compositions` (its `manifest.yaml` sits one level up in `artifacts/`, so stage 4 bypasses the new check unless tested explicitly).
3. **`WriterUnit.route === null`:** `family-membership.ts` `WriterUnit.route` is nullable; specify the `AssignmentError` when a template `pages[]` member has `route: null` instead of crashing in `joinRoute`.

### `thin-state-in-capture` (hands off now)
- **No disagreement.** `blocked-by: [review-capture-by-unit]` is exact (`review-findings-by-cause` does not own `page-measure.mjs` or `site-capture.ts`), Criteria 1–3 are mechanical, and `state` inside `structure_signature.sections[]` flows through `REVIEW_EVIDENCE_FIELDS` with no prose change. (Minor plan note: treat empty/whitespace `data-state=""` as absent.)

### `geo-pages-own-stem` (waiting on N2)
1. **`entry.reads` and `geo_service.services` omissions break Criterion 1:** must also remove `reads` from `geo_area`/`geo_service` (`ia-plan.ts` `geoPages` + `GEO_READ_MISSING`, `entryProblems`, `local-pages.md`, and Buffalo `page-plan.yaml`), and keep `geo_service.services` validated against the office's `city_service` routes after deleting `borrowOf`.
2. **Criterion 1 `geo_service` is vacuous on Buffalo:** `fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` has `0` `geo_service` rows; Criterion 1 needs a hand-plan `geo_service` case beside the Buffalo scope.
3. **`route-facts` area facts:** fix wording to cite `<business_data_path>/facts/local.md` (not `route-facts.yaml`).

### `thin-states-declared` (waiting on N3 + K1)
1. **Criterion 3 `blocked-by` gap against `blankShownCovered` callers:** `dev-build-astro/scripts/check-extracted-entries.js` and `dev-build-astro/scripts/lib/composition/section-contract.js` `shownFieldErrors` call `blankShownCovered` on main. Deleting `blankShownCovered` requires `blocked-by` on K1's removal/switch leaf (not only `page-data-derivation`) or updating `section-contract.js` and deleting its `shown-rule-one-definition` tests with #805 as the reason.
2. **Criterion 1 "long thin copy renders as prose" needs a named trigger after N3:** standing design requires one right answer; bind Criterion 1 to the N3-confirmed structural fallback (e.g. multi-paragraph / `paragraphGroups > 1`).

### `canonical-list-binding` (waiting on K1)
1. **Filter key (`tree_parent`, `office`) is wrong for `geo_service` and ambiguous on `office`:** in `page-plan.yaml`, `office` spans `gbp_landing_page`, `city_service`, `geo_area`, and `geo_service`, while a `geo_service` page's `tree_parent` is its single `geo_area` town (`local-pages.md`). Specify filtering by `page_role === 'geo_area'` + same `office` (minus self) so Criterion 1 has one right answer (and state whether `geo_service` projects sibling `geo_service` or `geo_area` routes).

### `composition-contract-by-prop` (waiting on N2 + `canonical-list-binding`)
1. **Missing `normalizeContentAuthority` callers in What/Owned:** changing `content-authority.js` `normalizeContentAuthority` to per-prop authority breaks `design-create-compositions/scripts/check-candidate-bindings.js`, `verify-composition-rules-fixtures.js`, `dev-build-astro/scripts/verify-composition-coverage.js`, and (if still present) `extract-template-family.ts`/`check-extracted-entries.js`. List them explicitly and coordinate `blocked-by` with K1's removal/switch leaf.
2. **Criterion 2 hits `write-content` files omitted from What:** `write-content/kit/templates.md` and `write-content/subroutines/prep/extract-unit-specs.md` both declare `canonical_section_props` / `propsSource`. Include them in `What` and check whether `ia-spine` stage 8 / `client-voice-spine` recordings reference them.
