# Design: composition-contract-by-prop

## Binding decisions, verbatim

### Seed decision #818 (issues/chart/thin-and-geo-templates/forks/seed-818.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#818, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Writer framing plus canonical items (issues/chart/thin-and-geo-templates/forks/framing-plus-items.md)

A's pick under full autopilot, 2026-11-22: Q6a.

Reason: the writer page is copy's one home and the page plan is the route list's one home (signpost 1a); one executable binding kind in K1's schema (3a). The script side is free and waits on K1's derivation leaf; the contract text and the `propsSource` removal change model-facing guidance and go in one paid leaf, ordered before K1's `page-data-spine-rerecord` where both re-record composition stages.

Rejected: Q6b (a fourth source key duplicating `dataSource`), Q6c (stored copy against 1a).

Binding mechanisms: the list is built by script from the stamped page plan (`tree_parent`, `office`), scoped to the page's office, without the page itself; Rule 18 one geo surface counts the projection; removals in the paid leaf: Rule 13's section exclusion, `propsSource`, `canonical_section_props`, `service-area-framing`, Rule 16, the agent projection step in `shared-data-prepass.md`.

Dissent: none standing.

Correction 2026-11-22 (A's, after leaf reviews ../slots/leaves-review-B.md CP1 to CP3 and leaves-review-C.md canonical-list-binding 1, composition-contract-by-prop 1, 2):
- The list is the `geo_area` routes of the page's office, without the page's own town (for a `geo_service` page, its `tree_parent` town) (C, B).
- `write-content/kit/templates.md` and `write-content/subroutines/prep/extract-unit-specs.md` also name the removed keys; writer guidance is model-facing, so its recordings join the paid set (B CP2, C 2).
- `normalizeContentAuthority` callers: `check-candidate-bindings.js`, `verify-composition-coverage.js`, `extract-template-family.ts`, `check-extracted-entries.js` (B CP3, C 1).
- The removal criterion reads live skill and script text, not transcripts (B CP1).

Correction 2 2026-11-22 (A's, after ../slots/final-shape-C.md framing-plus-items): `verify-composition-rules-fixtures.js` is also a `normalizeContentAuthority` caller. In `client-voice-spine` the removed keys appear only in raw prompt transcripts, so whether writer prep recordings join the paid set is checked by the leaf before its grant is proposed.

Correction 3 2026-11-25 (A's, re-audit against main bc8ea67550 after page-data-by-script closed; checked by B and C in ../slots/leaves-review-3-{B,C}.md, both agree; `page-data-spine-rerecord` merged 2026-11-24, not 2026-11-25):
- A `geo_service` page's own town is the `geo_area` entry with the same `office` and `area`, which `arch-create-ia/scripts/ia-plan.ts` `GEO_SERVICE_AREA` guarantees; `tree_parent` is not used for it.
- page-data-by-script's Buffalo snapshot (`dev-build-astro/test/buffalo-snapshot/`) holds no page plan; the Buffalo proof reads `.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` (25 `geo_area` routes over offices `buffalo-ny`, `niagara-falls-ny`, `sanborn-ny`).
- `page-data-spine-rerecord` landed 2026-11-25, so the ordering before it is moot; composition-contract-by-prop is blocked by canonical-list-binding only.
- No `shared-data-prepass.md` step is removed: its Step 3 builds `county-grouped-cities`, `service-family-routes`, `location-family-routes` and `related-page-routes` for their own `dataSource` consumers, and none builds the office town list, so none becomes redundant.
- The built list reaches the component through the page data at the bound prop, not through a `src/data/shared/` file.

Correction 4 2026-11-25 (A's, after leaf review ../slots/leaves-review-3-B.md and leaves-review-3-C.md):
- The projection is a third kind of the shared parser `binding-resolution/index.js` `propBinding`, value `{ "projection": "<name>" }`, owned by canonical-list-binding; `resolvePropValue` returns no writer value for it and never throws, so `candidate-binding.js`, `section-contract.js` and `check-extracted-entries.js` keep working until composition-contract-by-prop teaches `checkBinding` the kind (B CLB-1, C F2).
- One prop holds one source: a value carrying `projection` with `ref` or `literal` is refused (B CCP-1, C F5).
- Items are `{ title: <plan name>, href: <plan route> }`, the `related-links` item fields (`href` required); pages match plan entries by normalized route; a projection-bound page with no matching `geo_area` or `geo_service` entry is refused (B CLB-3, C F1, F4).
- The page plan reaches derivation through a new input on `extract-template-family.ts`, `derive-page-data.ts` and `build-entry.ts`; `check-review-edit.ts check website` stays without it because check mode judges writer copy fit, and projection-bound props carry no writer copy (B CLB-2, C F3).
- `normalizeContentAuthority` already accepts a writer section whose `binding.props` holds a projection (kind `writer`, sources and consumer ID unchanged), so its code changes only where composition-contract-by-prop removes `propsSource` text; it adds no `propsSource` refusal, since nothing writes the key once its guidance is gone (signposts 3a, 4a; C F5, F6).
- composition-contract-by-prop deletes only `validateFraming`, the `CANONICAL_FRAMING_LITERAL` doc check and the framing-only fixtures from `verify-canonical-section-coherence-fixtures.js`, keeping its video, image, variant and links checks (B CCP-3, C F7).
- composition-contract-by-prop's capture order is forced by the leaf worktree: each capture writes its recording, and the next driver's consumer build (`createAcceptanceConsumer` or `createReplayConsumer`) refuses a dirty worktree, so each recording is committed before the next capture; `record-composition-spine.ts`, `run-apply-change-proof.ts` and `run-context-acceptance.ts` also share the trusted consumer `.temp/proof-34b/consumer` (B CCP-4, C F8).
- The per-recording fresh-run call is the implementing seat's, on the evidence of the changed model-facing files against each recording's prompt inputs, recorded with its reason in the leaf's `plan.md` (C F9).

Correction 5 2026-11-25 (A's, after final-shape check ../slots/final-shape-4-B.md and final-shape-4-C.md):
- Correction 4 bullet 5 misread the file: `content-authority.js` holds no `propsSource` text and needs no code change (B D2).
- Check mode (`extract-template-family.ts --check`, run by `check-review-edit.ts check website`) builds no items and needs no page plan, counts a shown projection-bound prop as covered, and still refuses an unknown projection name and a value carrying `projection` with `ref` or `literal`; the no-plan and unmatched-route refusals apply in write mode only (B D1, C N2).
- The dual-key refusal reads the raw value before `propBinding`, in `deriveBoundEntry` and in `checkBinding`, for both `ref` and `literal` beside `projection` (C N1).
- canonical-list-binding owns scripts only: the page plan flag on `extract-template-family.ts`, `derive-page-data.ts` and `build-entry.ts`. Passing `page_plan_path` is model-facing subroutine and blueprint text, so it moves to composition-contract-by-prop: `prep/derive-page-data.md`, `phases/content-extraction.md`, the `build-entry.ts` callers `phases/whole-skill-default.md`, `phases/build-verify.md`, `phases/post-build-gate.md`, `targeted/apply-change.md`, `targeted/apply-site-annotations.md`, and the three website blueprints (B D1, C N3).
- Rule 18's executable copy is `verify-composition-rules-fixtures.js` `validateGeoSurface`, which must read `binding.props` values as well as `dataSource.projection`; `GEO_PROJECTIONS` alone cannot see a projection-bound prop (B D4, C N5).
- The kept coherence fixtures `positive-local-business.json`, `links-empty-negative.json` and `variant-unknown-negative.json` have the removed keys stripped (C N4).
- Recorded transcripts (`transcript-child.jsonl`) are records like files under `recordings/`, and both are excepted from the removal criterion (B D3).
- Drivers for recording sets with no driver in their fixture folder: `.claude/workflow/scripts/record-composition-spine.ts` (composition-spine `write-content`, `page-planner`, `design-compose-batch`), `run-apply-change-proof.ts` (apply-change-routes), `run-context-acceptance.ts` (context-delivery) (B D5).

Correction 6 2026-11-25 (A's, after final-shape check ../slots/final-shape-5-B.md, all resolved, and final-shape-5-C.md): the website blueprints that bind `page_plan_path` are four, adding `technical-seo-fix.md`, whose `apply-approved-fixes` phase runs `dev-build-astro` `targeted/apply-change` and so `build-entry.ts` (C). A restatement of Correction 5 bullet 4 with one more caller; no new mechanism, so no further check.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: contract, subroutine, blueprint and writer guidance text is model-facing, so recordings whose prompts quote it are re-recorded under the standing grant (signpost 3b of 2026-11-23) only where lifecycle-rules' fresh-call trigger requires; a wording-only change the seat judges cannot reach a proven property needs no fresh run, with the choice and reason in `plan.md`. The `checkBinding` and `validateGeoSurface` changes are mechanical and proven by their real scripts. Writer and checker share one rule: Rule 13's and Rule 18's text state what `checkBinding` and `validateGeoSurface` enforce. Removing the framing route deletes its tests as false expectations; the coherence checks for videos, images, variants and links guard other regressions and stay.

## Leaf architecture

Owned: Rule 13, Rule 16 and Rule 18 text in `contracts.md` and their copies in `design-create-compositions` subroutines and `SKILL.md`; `candidate-binding.js` `checkBinding` for the projection kind and the dual-key refusal; `verify-composition-rules-fixtures.js` `validateGeoSurface`; the page plan lines in the seven `dev-build-astro` subroutines and four website blueprints named in the brief; every removal file named in the brief; the recordings it re-records.

Consumers that rely on changed state: `normalizeContentAuthority` and `consumerId` already treat a writer section with a projection-bound prop as kind `writer` with unchanged sources and consumer ID, and `content-authority.js` holds no `propsSource` text, so it needs no code change; `composition-spine.test.ts` stage 3 runs them over the recorded stage-2 sections; `aggregation.test.ts` drives `framing-literal-negative` by name; `apply-change-routes` replays a recorded `changed-files.json` embedding `homepage.json`, so changing that fixture needs its recapture.

Recording set at main bc8ea67550 naming the removed keys: `fixtures/composition-spine/recordings/` (`stage-2`, `finalize`, `landing/{prep,compose,finalize}`, `page-planner`, `write-content`, `design-compose-batch`), `fixtures/apply-change-routes/recordings/compositions`, `fixtures/context-delivery/recordings/new-site`, `fixtures/declared-surfaces/recordings/composer`, `fixtures/image-slot-assignment/recordings/repair`, and the `fixtures/client-voice-spine/**/transcript-child.jsonl` prep transcripts. Drivers: `composition-spine/scripts/capture.ts`, `capture-finalize.ts` and `capture-landing-composition.ts`; `.claude/workflow/scripts/record-composition-spine.ts` (`write-content`, `page-planner`, `design-compose-batch`); `.claude/workflow/scripts/run-apply-change-proof.ts` (apply-change-routes); `.claude/workflow/scripts/run-context-acceptance.ts` (context-delivery); `declared-surfaces/scripts/capture.ts`; `image-slot-assignment/scripts/capture.ts`; `client-voice-spine/scripts/capture-*.ts`. specs-hold-no-copies also re-records client-voice-spine captures; whichever lands second replays on the other's recordings under the fresh-call trigger.

Exclusions: the projection kind in `propBinding`, `resolvePropValue`, the town list builder and the page plan flag on the scripts belong to canonical-list-binding. `dataSource` and its four navigation projections stay. `normalizeContentAuthority` gets no `propsSource` refusal.

Open for the plan: each recording's fresh-run choice.
