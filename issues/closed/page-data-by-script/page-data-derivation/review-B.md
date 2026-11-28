# Slot B review — page-data-derivation

- Phase `check.review`, 2026-11-24
- Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`
- Reviewed head `556fdbb77d03146ca5020d07324dd1ed49d7f965`
- Verdict `fix`

Paths in findings are relative to the leaf worktree. The extractor, `derive.ts`, `item-grammar.ts` and the coverage reader are under `.claude/skills/dev-build-astro/scripts/`. The Buffalo paths refer to the committed snapshot under that skill's `test/buffalo-snapshot/`.

## Fixes

### F1 — Partially failed write runs exit successfully

The committed Buffalo `location-sanborn` run reports `LINK_LED_BODY` at `location-pages/gasport.md:30`, writes five other members, omits `gasport.json` and exits 0. The same happens for Lancaster in `home`. `extract-template-family.ts:661` counts misfits but line 703 returns failure in write mode only when every member failed. A caller sees a successful family with a missing file or stale data from a previous run. C2/C4 and D6 require all member outcomes and a failing exit on any misfit. The snapshot write-mode proof at `buffalo-snapshot.test.ts:284` currently requires zero even for both of these families. Keep the complete run of member diagnostics and change the exit proof to require failure on mixed results. Evidence: `review-b-snapshot`, `review-b-census`.

### F2 — The item stability gate is never called

`lib/page-data/derive.ts:17` imports `assertItemStable` without calling it. The H3 branch in `lib/page-data/item-grammar.ts:197` copies the child markdown as-is, bypassing `linkBody`. On the real CLI with the existing grammar fixture and a link-only H3 body, write mode exits 0 with `{heading:"Repairs",content:"[Drain cleaning](/services/drain-cleaning/)"}`. The reader rewrites it to `{heading:"Repairs",href:"/services/drain-cleaning/"}`, losing the body label. A link followed by more body text likewise writes successfully and is rewritten instead of producing `LINK_LED_BODY`. C4, C11 and D5 require the correct shape and refusal if any final item would change. The current unit test calls the helper directly, so it passes with the production gate absent. Exercise the actual output boundary after all item mutations and retain the C11 snapshot proof. Evidence: `review-b-contracts`.

### F3 — Website review loses binding drift and its location

A selected Buffalo rewrite that renames Wheatfield's bound section prints a structural halt from the extractor. When Gasport's existing misfit was printed earlier in the same family, `check-review-edit.ts:392-426` counts it before filtering by selected member and suppresses the structural halt. The review prints only its pre-existing marker finding, with zero binding findings. Making Gasport the structural failure instead demonstrates the full-family call halting before selected Wheatfield's copy is examined. Separately, `extract-template-family.ts:293-299` discards the file and line of `SECTION_FIELD_EMPTY`; the CLI probe emits only `plumbing/features:shown:items`, and the review parser likewise has no location to carry. Real callers are `write-review-copy/SKILL.md` Step 6 and the selected-page rewrite in `.claude/workflow/orchestrator/parallel.md`. C9 requires distinct actionable findings with file and line. Cover mixed family outcomes and a selected shown/count drift on the website entry point. Evidence: `review-b-contracts`, `review-b-boundaries`.

### F4 — A phrase match moves Buffalo prose into a heading

The North Buffalo writer page `location-pages/north-buffalo.md:109-112` and home template `compositions/templates/home.json:700` bind the section H2 to `heading` and the next paragraph to `content`. The output puts the full paragraph and its Markdown links into `heading` because it repeats the H2 phrase. `derive.ts:627-645` moves it before scalar props can claim it, and the snapshot oracle only tests containment somewhere among the bound props. The Buffalo `website/src/components/layout/SectionSplitProse.astro:35-39,59,65` reads Markdown from `content` and interpolates `heading` inside `h2`, so the intended linked body is rendered as heading text. Preserve unit position, prop kind and source identity when assigning claims. This breaks C3's writer-to-prop proof and D11's explicit heading and prose assignment. Evidence: `review-b-census`.

### F5 — The snapshot skips one of the passing families

Chart `forks/page-data-design.md:32` records five halting families on main, which do not include `service-location-bed-bugs-niagara-falls`. The committed template has five members, including `bed-bugs-niagara-falls-ny`. Its `members/*.json` file is empty and the README confirms no writer page was copied. The CLI and snapshot membership test accept the resulting zero-member run. C2 requires a real result for one member of each passing family. Include a writer page resolved by the family membership command and require a real outcome. The test at `buffalo-snapshot.test.ts:389-407` currently accepts the empty intersection and does not enforce the sampling rule. Evidence: `review-b-census`.

### F6 — The EmDash generator replaces the existing listing contract

`generate-emdash-block-map.ts:104-131` replaces `roleFields`, removes the text-only carve-out and publishes editable repeater fields for the listing roles. The current conversion consumes this committed block map and registers the new fields, including required `related-links.items[].href` and `service-area-grid.items[].links`, where links previously came from menus, collections or code. `block-map.test.ts` replaces the existing listing-policy assertion with an expectation for the new repeaters. Final design M1 explicitly keeps `roleFields` unchanged and keeps the item-level href requirement in derivation. C1 requires the renamed vocabulary and generated map, so preserve the generator policy while updating the role fields and expected output it actually shares with the vocabulary.

### F7 — A binding literal bypasses the image fold

`derive.ts:940-944` passes every binding literal through, while the filter in `extract-template-family.ts:208-209,252` covers only `section.props`. In the C1 literal-passthrough CLI fixture, moving the fixture's ignored image value into `binding.props.images.literal` succeeds and writes `[{slot:"image",src:"/ignored.jpg"}]` without the assigned identity, alt, source or single-image alias. C1, C6 and D8 require composition image props to come from the fold. Exercise both literal locations in the fixture. Evidence: `review-b-boundaries`.

### F8 — The typed coverage reader rejects valid shown steps

The existing heading-only extraction integration binds `steps` to a fragment and requires `shown: ['heading', 'steps']`. The branch removes `steps` from `shown` in `.claude/hooks/tests/heading-only-extraction.test.ts` even though the typed entry contains all three steps. Restoring just that existing fixture requirement made the extractor write the steps and the coverage reader fail `SECTION_FIELD_EMPTY:...:shown:steps` at the real CLI. The report itself identifies this reader issue. C10 requires that reader to accept the typed data and D10 retains the shown contract. Preserve the case and fix the typed-path check rather than weakening a valid composition fixture. Evidence: `review-b-boundaries`.

### F9 — The media proof edits captured model output

Commit `3c4fbb8429` adds writer binding, a slot and alt to `.claude/hooks/tests/fixtures/image-slot-assignment/recordings/repair/output/templates/service.json`, while the same recording's capture metadata and transcript stay pinned. `media-intake-spine.test.ts:268` and `:608` replay that output as the recorded composer repair. The run now certifies a repair output carrying facts the capture did not produce. The trailer cites a typed output shape, which justifies generated data changes but does not justify rewriting an upstream recording. C10 and the design's recorded-input exclusion allow adapting a temp copy, as `extract-template-family-spine.test.ts` does for the stage-2 recording. Preserve captured output and make the fixture-only adaptation at the derivation boundary.

### F10 — N:1 source slices are computed but not applied to claims

On main `resolveSharedSourceSlices` feeds matched source slices to extraction. On this branch `extract-template-family.ts:415,447-452,516` uses the slice for a consumer ID only. The existing N:1 composition and writer fixture have two consumers matched by `props.eyebrow`; its new fixture entries hard-code complementary fragment refs and hide the regression. Using the same valid whole-source refs with those matches, the CLI prints `N1_SOURCE_SLICED`, exits 0 and writes both First Topic and Second Topic in both consumers. A page-level Set masks duplicate unit ownership. D10 keeps the N:1 slicing semantics and C3 requires each writer text unit once. Keep a boundary case exercising the selected slices without relying on the fixture to apply them. Evidence: `review-b-slices`.

## Verification

- The configured `cheap` check has a green `akrogon verify` receipt `b2bd6a8a-d693-4297-ba2e-407b5a66b85b` from `6d2367b8f`, tree `612f362aced6a98c0a2832c9417e91a4331e8e9b`. The reviewed head has the same tree. Receipt output `implementation/check-cheap-1795537526852-2184077.log`.
- `check review-b-proofs: 0 implementation/check-review-b-proofs-1795537658179-2213878.log`. Current `bun run test:extract-template-family` passed 56 fixtures and 25 snapshot/item tests. The isolated review-edit suite passed 8 tests and `bun run test:section-content-purity` passed six fixtures. The package alias adds the isolated snapshot and item tests while preserving the fixture runner.
- `check review-b-lanes: 0 implementation/check-review-b-lanes-1795537916027-2229322.log`. Current block-map `--check`, `bun run test:emdash-kit`, canonical-data-sources and section-required-fields passed. The isolated role and C10 suites passed 198 tests across nine files, including the frozen composition spine. Earlier worker logs predate some amalgamated code changes. These reruns used the reviewed tree and the commands in the plan. No paid or covered operations.
- `check review-b-snapshot: 0 implementation/check-review-b-snapshot-1795537677298-2220029.log`. Direct snapshot write and check runs and workspace-shaped `check website --units` runs. The wrapper captured the product exit codes. The four named misfits match the locked source lines, and the reviewed file copy only removed external `spec_path` pointers from its copied manifest.
- `check review-b-contracts: 0 implementation/check-review-b-contracts-1795537750139-2227470.log`. Real CLI diagnostics and H3 item probes on temporary inputs. The probe logged the outputs and product exits.
- `check review-b-census: 0 implementation/check-review-b-census-1795537819870-2233778.log`. Write run and output audit for every committed member list. The probe logged the product exits.
- `check review-b-boundaries: 0 implementation/check-review-b-boundaries-1795537913740-2248675.log`. Binding literal, blank shown and restored C10 fixture probes. The wrapper captured the reproduction failure.
- `check review-b-slices: 0 implementation/check-review-b-slices-1795537957105-2269060.log`. A temp copy of the existing N:1 fixture using whole-source refs shows both slices in both outputs.
- Read the extractor header and Buffalo README, `write-review-copy/SKILL.md`, selected-page rewrite, current content-extraction and page-assembly routes, the section-shape contract, canonical data sources and composition validator. The changed extractor and review entry points change documented behavior. The legacy guidance is intentionally deferred to the switch leaf per the design, and the build wiring stays outside this leaf. The documentation does not explain the observed missing sample or misleading success exit. No `AREA.md` changes or retired lessons in the reviewed diff.
- `git diff --check 5351fc6f3f..HEAD` returned clean. No implementation files were changed during review.

## Test-Change trailer judgment

All changed existing test paths match at least one trailer under installed `src/test-files.ts`. The trailer presence gate and the following source judgments are separate.

| Commit | Source assessment |
| --- | --- |
| `4a73f6cc2c` | D3/D4/D6–D14 generally support new role paths, grammar tests, fixture binds, snapshot provenance and the review test. The omitted Buffalo sample fails D13's intended family coverage (F5). D3/M1 do not support changing the generator's listing policy (F6). D10 supports adapting bindings to typed props and requires preserving N:1 slicing semantics (F10). |
| `e4fe03eed5` | D3 supports replacing old narrative paths. The three fixtures still run and still fail when forbidden copy appears at the corresponding typed path. |
| `5f5dc166a5` | The concrete TS2345 diagnostic supports the map key typing correction. No test case was removed. |
| `2921935634` | C11 protects items and text props. The reader synthesizes an empty structural `blocks` key, so the comparison masks only that key. |
| `8240716902`, `aed31ead38`, `556fdbb77d` | D9 and real Buffalo page files support the `sections` envelope for regenerated goldens. The snapshot oracle's office-label split is grounded in K2. Its relaxed heading match and broad containment do not prove the correct writer unit reached its assigned prop (F4). Mixed-success exit remains locked green by the snapshot write assertion (F1). |
| `3c4fbb8429` | C6/C10 support typed envelope, role names and image-fold changes in generated fixture data and assertions that keep the old functional case. The cited shape change does not support deleting `shown: steps` (F8) or altering captured repair output (F9). Landing fixture changes use the normalized gallery image field and related-links rename, retaining the negative checks. |
| `bc1f10f6a6`, `2c8935929e`, `7ede55f677`, `f04e73eca9`, `b8b6bb8e11`, `6d2367b8f0` | No trailers on these commits. Their overall changes to previously modified fixture paths are covered by the listed branch trailers. The alias change in `f04e73eca9` expands the proof. |

<details>
<summary>Trailer listing from the reviewed range</summary>

```text
556fdbb77d test(page-data): trailer citations for the remaining re-nested goldens
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-consumer-override-two-instances/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-empty-collection/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-groups/expected/src/data/locations/harrison.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-hero-h1-in-section/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-images-multi-no-alias/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-label-value-rows/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-literal-passthrough/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-multi-source/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-shown-items-met-by-groups/expected/src/data/locations/harrison.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-slices/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/industries/restaurants.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/locations/harrison.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/services/electrical.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-conditional-absent/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-first-wins/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-order/expected/src/data/services/plumbing.json plan.md D9 nested sections shape

6d2367b8f0 style(page-data): forEach callbacks return no value (biome errors)

b8b6bb8e11 fix(page-data): complete writer unit and item types for skills typecheck

f04e73eca9 chore(page-data-derivation): wire leaf tests into framework:verify closure

7ede55f677 feat(page-data-derivation): check website derives composition-binding findings (U5)

3c4fbb8429 feat(page-data-derivation): readers accept typed-prop template data (U4)
Test-Change: .claude/hooks/tests/extract-template-family-spine.test.ts typed-prop output shape
Test-Change: .claude/hooks/tests/extracted-entries-regressions.test.ts typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/composition-spine/extract-script/drain-cleaning.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/composition-spine/extract-script/plumbing.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/pack/compositions/templates/service.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/image-slot-assignment/recordings/repair/output/templates/service.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/compositions/templates/service.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/content/drain-cleaning.md typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/content/leak-detection.md typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/content/plumbing-repair.md typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/content/sewer-repair.md typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/content/water-heaters.md typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/project/src/data/service/drain-cleaning.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/project/src/data/service/leak-detection.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/project/src/data/service/plumbing-repair.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/project/src/data/service/sewer-repair.json typed-prop output shape
Test-Change: .claude/hooks/tests/fixtures/reader-consistency/project/src/data/service/water-heaters.json typed-prop output shape
Test-Change: .claude/hooks/tests/heading-only-extraction.test.ts typed-prop output shape
Test-Change: .claude/hooks/tests/media-intake-spine.test.ts typed-prop output shape
Test-Change: .claude/hooks/tests/reader-consistency.test.ts typed-prop output shape
Test-Change: .claude/hooks/tests/website-writer-context.test.ts typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-bad-props/landing.json typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-blank-label/landing.json typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-broken-route/landing.json typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-drop-note/landing.json typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-missing-media/landing.json typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-missing-secondary/landing.json typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data/landing.json typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/src/components/comp-section-footer.astro typed-prop output shape
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/src/components/comp-section-gallery.astro typed-prop output shape

aed31ead38 test(page-data): goldens nest under sections; oracle matches contract
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts plan.md D6 oracle heading/office-row parity rules
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/expected/src/data/services/water-heater.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fold-assignment-ignored-check/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fold-component-missing/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fold-item-media/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fold-miss-partial-image/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fold-relation-miss/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fold-stale-slot/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-check-mode/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-decoy-numeric/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-entry-shape/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-grammar-forms/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-hero-dual/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-office-rows/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-props-only/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-role-faq/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-row-variants/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-shared-source/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-stats/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/locations/tonawanda.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/industries/medical.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-reversed/expected/src/data/services/plumbing.json plan.md D9 nested sections shape
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/synthetic-faq-lead-ins/expected/src/data/services/plumbing.json plan.md D9 nested sections shape

2c8935929e fix(page-data): nest entries under sections, protect structured fields from parity dedupe

8240716902 feat(page-data-derivation): derive page data from writer pages into typed props (U2)
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-consumer-override-two-instances/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-grammar-forms/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-hero-h1-in-section/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-office-rows/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-props-only/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-slices/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/industries/restaurants.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/locations/harrison.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/services/electrical.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-conditional-absent/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-first-wins/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-order/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-reversed/expected/src/data/services/plumbing.json regenerated golden for typed-props output
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/synthetic-faq-lead-ins/expected/src/data/services/plumbing.json regenerated golden for typed-props output

2921935634 test(page-data-derivation): normalizePage check masks synthesized blocks
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts criterion-11 wording vs reader blocks synthesis (worker U2 mismatch)

5f5dc166a5 test(page-data-derivation): fix field-roles roleOf map typing
Test-Change: .claude/hooks/tests/section-field-roles.test.ts hooks:typecheck TS2345 on byRole.get(string)

e4fe03eed5 test(page-data-derivation): move purity fixtures to D3 narrative paths
Test-Change: .claude/skills/dev-build-astro/test/section-content-purity/fail-custom-disclaimer-in-items/fixture.json plan D3 narrative rename description->content
Test-Change: .claude/skills/dev-build-astro/test/section-content-purity/fail-template-disclaimer-in-items/fixture.json plan D3 narrative rename description->content
Test-Change: .claude/skills/dev-build-astro/test/section-content-purity/fail-custom-fully-parenthesized/fixture.json plan D3 removes blocks[]; defect moved to items[].content

bc1f10f6a6 feat(page-data-derivation): section vocabulary as the one prop contract (D1-D3)

4a73f6cc2c test(page-data-derivation): new-vocabulary red tests and fixtures
Test-Change: .claude/hooks/tests/check-review-edit-derivation.test.ts plan.md D12/D14 derivation test
Test-Change: .claude/hooks/tests/scan-section-shape-alignment.test.ts plan.md D10 contract-stub update
Test-Change: .claude/hooks/tests/section-field-roles.test.ts plan.md D3/D5 vocabulary literal update
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/README.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/_component-map.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/_secondary-units.txt plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/assignment-manifest.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/custom/about-us.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/custom/commercial-pest-control.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/custom/contact.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/custom/homepage.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/custom/locations.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/custom/services.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/home.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/industry.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/location-sanborn.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/location.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/service-location-bed-bugs-niagara-falls.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/service-location-bed-bugs-sanborn.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/service-location-bed-bugs.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/service-location-niagara-falls.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/service-location-sanborn.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/compositions/templates/service-location.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/expected-outcomes.yaml plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/home.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/industry.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/location-sanborn.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/location.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/service-location-bed-bugs-niagara-falls.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/service-location-bed-bugs-sanborn.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/service-location-bed-bugs.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/service-location-niagara-falls.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/service-location-sanborn.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/members/service-location.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/meta-lookup.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/site-media-map.json plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/custom-pages/form-error.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/custom-pages/thank-you.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/alden.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/amherst.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/cheektowaga.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/clarence.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/depew.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/east-amherst.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/east-aurora.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/eden.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/gasport.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/getzville.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/grand-island.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/hamburg.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/kaisertown.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/kenmore.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/lackawanna.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/lancaster.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/lewiston.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/locations-niagara-falls-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/locations-sanborn-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/lockport.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/north-buffalo.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/orchard-park.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/tonawanda.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/west-seneca.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/wheatfield.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/williamsville.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/location-pages/youngstown.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/manifest.yaml plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/amherst-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/bed-bugs-sanborn-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/cockroaches-east-aurora-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/east-amherst-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/gasport-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/getzville-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/government-buildings.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/healthcare-assisted-living.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/industrial-manufacturing.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/lockport-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/multifamily-housing.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/niagara-falls-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/restaurants-hospitality.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/retail-offices.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/sanborn-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/schools-public-facilities.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/warehouses-distribution.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/wasps.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/writing/pages/buffalo-exterminators/service-pages/wheatfield-ny.md plan.md D13 snapshot fixture/test; D6 four locked misfits
Test-Change: .claude/skills/dev-build-astro/test/canonical-data-source-fixtures/fail-props-owned-links/composition-maps/custom/homepage.json plan.md D10 items prop update
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/composition/landing.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-bad-props/landing.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-blank-label/landing.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-broken-route/landing.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-drop-note/landing.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-missing-media/landing.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data-missing-secondary/landing.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/landing-full/data/landing.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts plan.md D3/D10 block-map expectation update
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts plan.md D3/D10 block-map expectation update
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/negative/seed/BLOCK_RENDERER_MISSING/seed.json plan.md D3/D10 block-map expectation update
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/negative/seed/_valid/seed-fill.json plan.md D3/D10 block-map expectation update
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/negative/seed/_valid/seed-setup.json plan.md D3/D10 block-map expectation update
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed-fill.json plan.md D3/D10 block-map expectation update
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed-setup.json plan.md D3/D10 block-map expectation update
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed/seed.json plan.md D3/D10 block-map expectation update
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/decoy/writer/service-pages/plumbing.md plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-check-mode/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-check-mode/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-check-mode/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-collection-mixed-units/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-collection-mixed-units/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-collection-mixed-units/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-group-without-prop/compositions/location.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-group-without-prop/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-group-without-prop/writer/location-pages/harrison.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-alt-missing/_component-map.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-alt-missing/compositions/assignment-manifest.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-alt-missing/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-alt-missing/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-alt-missing/site-media-map.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-alt-missing/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-identity-missing/_component-map.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-identity-missing/compositions/assignment-manifest.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-identity-missing/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-identity-missing/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-identity-missing/site-media-map.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-image-identity-missing/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-item-field-missing/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-item-field-missing/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-item-field-missing/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-link-led-body/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-link-led-body/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-link-led-body/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-missing-fold-files/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-missing-fold-files/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-missing-fold-files/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-multi-misfit/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-multi-misfit/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-multi-misfit/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-office-rows-unlabeled/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-office-rows-unlabeled/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-office-rows-unlabeled/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-orphan-content/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-orphan-content/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-orphan-content/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-prop-dual-source/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-prop-dual-source/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-prop-dual-source/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-prop-not-in-role/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-prop-not-in-role/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-prop-not-in-role/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shown-empty/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shown-empty/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shown-empty/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-table-columns/compositions/location.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-table-columns/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-table-columns/writer/location-pages/harrison.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-check-clean/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-check-clean/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-check-clean/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-consumer-override-two-instances/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-consumer-override-two-instances/writer/service-pages/plumbing.md plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-empty-collection/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-empty-collection/expected/src/data/services/plumbing.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-empty-collection/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-empty-collection/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-grammar-forms/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-grammar-forms/expected/src/data/services/plumbing.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-grammar-forms/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-grammar-forms/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-groups/compositions/location.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-groups/expected/src/data/locations/harrison.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-groups/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-groups/writer/location-pages/harrison.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-hero-h1-in-section/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/_component-map.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/compositions/assignment-manifest.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/expected/src/data/services/plumbing.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/site-media-map.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-image-fold/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-images-multi-no-alias/_component-map.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-images-multi-no-alias/compositions/assignment-manifest.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-images-multi-no-alias/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-images-multi-no-alias/expected/src/data/services/plumbing.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-images-multi-no-alias/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-images-multi-no-alias/site-media-map.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-images-multi-no-alias/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-label-value-rows/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-label-value-rows/expected/src/data/services/plumbing.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-label-value-rows/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-label-value-rows/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-literal-passthrough/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-literal-passthrough/expected/src/data/services/plumbing.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-literal-passthrough/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-literal-passthrough/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-multi-source/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-multi-source/expected/src/data/services/plumbing.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-multi-source/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-multi-source/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-office-rows/compositions/service.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-office-rows/expected/src/data/services/plumbing.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-office-rows/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-office-rows/writer/service-pages/plumbing.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-props-only/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-shown-items-met-by-groups/compositions/location.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-shown-items-met-by-groups/expected/src/data/locations/harrison.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-shown-items-met-by-groups/fixture.json plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-shown-items-met-by-groups/writer/location-pages/harrison.md plan.md D10/D11 new fixture, D4/D6-D9 grammar or fold
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-slices/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shown-list-member/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shown-prose-member/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/_component-map.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/industry.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/location.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/site-media-map.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/writer/industry-pages/restaurants.md plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/writer/location-pages/harrison.md plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/writer/service-pages/electrical.md plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/writer/service-pages/plumbing.md plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-conditional-absent/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-first-wins/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-order/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-two-source-reversed/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/synthetic-faq-lead-ins/compositions/service.json plan.md D10 binding rewrite for ref-claimed units
Test-Change: .claude/skills/dev-build-astro/test/page-data/item-stability.test.ts plan.md D4/D10 assertItemStable test
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/fail-custom-related-links-empty/fixture.json plan.md D3 items rename
Test-Change: .claude/skills/dev-build-astro/test/section-required-fields/pass-custom-related-links-populated/fixture.json plan.md D3 items rename

```

</details>

## 2026-11-24 check.repair

Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`. Reviewed input `556fdbb77d03146ca5020d07324dd1ed49d7f965`. Slot B repair head `2fddcca184372ad7ca00fd416374271d5fc5ea84`. Below, `A/Fn` refers to the original finding in `review-A.md`. Unqualified `Fn` refers to this review.

### Repaired

- **F5 — C2 missing snapshot case** — `0cc18b91f`. The old green run `check review-b-proofs: 0 implementation/check-review-b-proofs-1795537658179-2213878.log` checked an empty member list and skipped this family's write case. The existing `family-membership.ts check` command on the full Buffalo writer manifest and the captured compositions returned `bed-bugs-niagara-falls-ny` in the intended family, and the existing extractor returned `DERIVED` for the member. Evidence is `check repair-b-buffalo-source: 0 implementation/check-repair-b-buffalo-source-1795538153926-2300545.log`. Copied its writer page from Buffalo working-tree HEAD `ceaa72a8823b1d6e917516df82808781cb530fe0`, with SHA-256 `d1b3b31285c9f9a32a376333a69ae4b6cc258c1048e8dc7f58ef8d0cca35ccfe`. The 46 prior writer pages matched the current source byte for byte. The relevant template matched except for the recorded testimonials role change. The fixture README records the additional copy separately from the original capture. The existing Bun snapshot runner now requires every captured template to have a populated member list and exercises the sample in both modes. A scratch-only extractor change skipping the added member made both the check and write cases fail without filtering the suite. Evidence is `check repair-b-snapshot-break: 1 implementation/check-repair-b-snapshot-break-1795538205467-2305997.log` and `check repair-b-snapshot: 0 implementation/check-repair-b-snapshot-1795538220580-2307010.log`. The latter passed 56 extractor fixtures and 26 snapshot and stability tests.
- **F9 — C10 recorded media repair input** — `2fddcca18`. The old green run `check review-b-lanes: 0 implementation/check-review-b-lanes-1795537916027-2229322.log` replayed a capture containing inserted binding and image fields. Restored the original capture bytes from `5351fc6f3f` and verified exact equality. The existing media spine now supplies the typed binding and test alt only in its temporary composition, with the slot and member taken from assignment. The pre-assembly and image assertions stay in place. A scratch-only image fold that returned an unrelated URL failed the existing recorded-repair image assertion and two other image assertions, with all 20 media tests running. Evidence is `check repair-b-media-break: 1 implementation/check-repair-b-media-break-1795538270339-2319435.log` and `check repair-b-media: 0 implementation/check-repair-b-media-1795538271619-2319388.log`. The latter passed all 130 media and composition spine tests.

### Handed to A

- **F1** — Make a family write fail on any misfit while still reporting all member outcomes. The snapshot currently expects a zero exit on mixed results, so repair the product and the C2/C4 snapshot expectation together.
- **F2 / A/F1** — Apply the stability gate to the final item output and follow the C4/C11 link-body rules. The helper unit test never calls the production path. Product and CLI regression proof belong together.
- **F3** — Preserve selected member binding failures and file/line, including blank shown and an early structural halt after another member's misfit. The existing website test has no such combined case. Product and C9 boundary proof belong together.
- **F4** — Keep the North Buffalo body paragraph in `content` and reserve `heading` for its H2. The current containment test accepts the wrong prop. Product and C3 positional proof belong together.
- **F6** — Restore the existing EmDash listing-field policy while updating names required by C1 and design M1. The generated map and tests now require the opposite policy. Restore the producer policy and its expectation together.
- **F7** — Ignore binding-literal image values in the same way as section image props. The current literal fixture tests only `section.props`. Product and C1/C6 proof covering both literal inputs belong together.
- **F8** — Restore the existing `shown: steps` case and accept its typed output in the coverage reader. The current fixture hides the false failure. Product and C10 fixture correction belong together.
- **F10** — Apply the matched N:1 source slices to derivation. The current fixture supplies the desired result through explicit refs and cannot catch unsliced copy. Product and C3/D10 boundary proof belong together.
- **A/F2** — Emit a single `PROP_DUAL_SOURCE` finding per defect with its actionable location. The existing fixture only checks for a substring. Product and duplicate-count proof belong together.
- **A/F3** — Preserve the start of quote attribution after its dash. No existing proof distinguishes a lowercase `s` immediately following the dash in this branch. Product and C4 regression proof belong together.
- **A/F4** — Keep authored ordinals outside process-step H3 normalization. The current snapshot oracle strips them and does not detect lost copy. Product and C3/C4 regression proof belong together.

### Final verification

`check repair-b-final-proofs: 0 implementation/check-repair-b-final-proofs-1795538328253-2327535.log` ran on committed head `2fddcca18`. It passed 56 extractor fixtures, 26 snapshot and item tests, 158 media, image assignment and composition spine tests, and `hooks:typecheck`. The branch diff for this pass contains only the affected proof files and snapshot provenance. No paid or covered operations ran.

## 2026-11-24 check.review after slot A repair

- Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`
- Repair diff `2fddcca184372ad7ca00fd416374271d5fc5ea84..d0e0c417a6b71731ff7b10de67f9744a60ebcb4c`
- Reviewed head `d0e0c417a6b71731ff7b10de67f9744a60ebcb4c`
- Verdict `fix`

### Fixes

#### F11 — Structural halts escape selected-page scope and lack a writer location

On a workspace copy of the committed Buffalo snapshot, record a review for East Amherst only and rename the `services-grid` marker at `location-pages/wheatfield.md:26`. The same family reports Gasport's earlier copy misfit and then halts on Wheatfield. East Amherst's own check completes cleanly. The prior review exits 0 for East Amherst on this input, as does the repaired review before the marker edit. The repaired review after the edit exits 1 with `REVIEW_EDIT_FINDING binding_drift location-sanborn HALT: UNRESOLVED_CONTENT_SOURCE: wheatfield: ...`. A targeted rewrite of East Amherst now stops on unselected content. Selecting Wheatfield instead surfaces the named drift, but that line carries the family and section order without a writer file or line. The generic marker check's separate line also has no line number.

`check-review-edit.ts:433-436` adds every `HALT:` line as a family finding without resolving its affected member against the selection. `extract-template-family.ts:490` emits this member-specific structural failure without writer location. Retain the halt when it concerns a reviewed member, keep the selected member's results when a sibling halts, and report the affected writer path and line. Use a separate finding for genuine family-wide failures. C9 and D12, and the selected-page rewrite in `.claude/workflow/orchestrator/parallel.md:109`, tie this exit to the selected units. The new later-sibling test currently requires the unwanted family finding. Evidence is `recheck-b-live-boundary` and the prior-reader comparison in `recheck-b-contracts`.

#### F12 — The new Youngstown halt records key order instead of the table-body misfit

The committed Buffalo `location-pages/youngstown.md:32` supplies a two-column row whose second cell starts with an Ants link and continues with a cockroaches link. This member previously derived. The repaired output boundary now halts it with only `ITEM_NOT_NORMALIZED`. Replaying just the real row through `tableRowItem` and the kit reader gives the same fields and values. Serialization differs because the reader moves `href` before `content`. The fixture change accepts that as the new outcome. C4, K1 and D4 require `LINK_LED_BODY` for an item body that starts with a link and has more text. `item-grammar.ts:223-259` bypasses that grammar for the second cell, so the newly active stability check mistakes a key-order difference for the reason the copy halts. Keep the correct halt and location, apply the named grammar to the table body, and make the snapshot expectation check the actual code and source line. Evidence is `recheck-b-live-boundary` and `recheck-b-contracts`.

#### F13 — Populated arrays now hide missing shown bindings

The shared rule in `section-contract.js:302-316` exempts any nonempty entry array before it checks whether the current composition binds that shown prop. On the existing heading-only integration, generate the real typed page JSON and remove only `binding.props.steps` from its composition before invoking the real coverage CLI. The previous reader rejects the stale page with `SECTION_FIELD_EMPTY:...:shown:steps`. The repaired reader exits 0 even though the composition still requires the prop and no longer binds it. This changes the live gate on independently stored composition and page data, including the branch that reads legacy files. C10 requires accepting valid typed steps while `subroutines/phases/content-extraction.md:214` requires that an absent binding halt. Restrict the typed reader exemption to a populated collection with a qualifying binding. Keep the valid typed case and prove the missing-binding case remains red. Evidence is `recheck-b-contracts`.

#### F14 — The duplicate-diagnostic repair has no regression assertion

The existing `fail-prop-dual-source` CLI fixture reaches the C7 dual-source conflict. On `2fddcca18` it prints the same Plumbing hero conflict twice at lines 7 and 8. The repaired code prints it once at line 8, but the fixture still passes with the prior product because it only checks substring presence. The repair therefore lacks the durable proof requested for A/F2. Preserve the section and file/line check and assert that the one conflict yields one report. Evidence is `recheck-b-before`.

### Earlier findings

| Finding | Recheck result |
| --- | --- |
| F1 | A mixed Buffalo home write exits 1 and still writes clean members. The new mixed fixture fails with the prior extractor and passes on the reviewed head. |
| F2 and A/F1 | The general H3 lone-link and output gate cases pass and fail on the prior implementation. The newly gated table outcome remains F12. |
| F3 | Selected Wheatfield now surfaces a halt after Gasport's misfit. Blank shown fields in bound entries carry a writer location. The new scope regression and missing structural location remain F11. |
| F4 | North Buffalo's output has only the H2 in `heading` and the full linked paragraph in `content`. |
| F5 | The added Niagara Falls bed-bug member stays in the proof. Its check and write cases are green. |
| F6 | The three listing roles are flat again, with source-owned href/links fields excluded. The current map check and 146-test EmDash suite are green. |
| F7 | The literal-passthrough golden ignores both top-level and binding image literals. It fails with the prior extractor. |
| F8 | The restored valid typed `shown: steps` case passes. The reader now accepts stale output for an absent binding, covered by F13. |
| F9 | The restored captured media output is outside the repair diff and the media spine is green. |
| F10 | Whole-source refs now produce separate N:1 slices. The new slice golden fails with the prior extractor. |
| A/F2 | The current CLI emits one conflict. The fixture's missing count assertion remains F14. |
| A/F3 and A/F4 | The quote dash regex now preserves a following lowercase `s`. Writer inventory keeps authored text and process-step H3 conversion still strips its ordinal. The repair report records results for the aggregate fixtures and no dedicated before/after case for these two changes. |

### Verification and Test-Change review

- Green configured `cheap` receipt `a74b02cd-f8c2-41ae-806e-cc4885a2152a` on the reviewed head and tree `e1f95ac35e7283667fce01e29780427e518b7ef2`. Kept receipt log `implementation/check-cheap-1795542174538-3112585.log`. The report records no base refresh during this repair. The worktree merge-base agrees with the recorded base.
- `check recheck-b-readers: 0 implementation/check-recheck-b-readers-1795542349018-3489999.log`. Current planned extractor fixtures and 28 snapshot/item tests, canonical sources, required fields, content purity, and 204 website-review and reader tests across nine files, including both media and composition spines. Read `check-fix-emdash-1795541755121-3087618.log` and `check-fix-blockmap-1795541621946-3086376.log` for the unchanged EmDash proof inputs.
- `check recheck-b-live-boundary: 0 implementation/check-recheck-b-live-boundary-1795542290076-3487034.log`. Kept actual CLI exit codes for the scoped Buffalo rewrite, Youngstown check and mixed home write.
- `check recheck-b-contracts: 0 implementation/check-recheck-b-contracts-1795542378789-3500510.log`. Kept Youngstown table reader comparison, the coverage CLI on a detached binding before and after the repaired reader, and the previous East Amherst review result.
- `check recheck-b-before: 0 implementation/check-recheck-b-before-1795542482736-3509454.log`. Wrapper logged failing suites with the previous product and current tests in a scratch checkout. The partial write, image literal, whole-source slice, typed steps, selected-page halt and H3 gate checks fail against the prior product. The duplicate-source fixture still passes there, while the direct CLI shows two reports.
- Read the extractor CLI header, `write-review-copy/SKILL.md` Step 6, selected-page rewrite and the required-field section of `subroutines/phases/content-extraction.md`. The latter's absent-binding rule is the live contract in F13. No `AREA.md`, lesson retirement or recorded output changes in the repair diff. No paid or covered operations. `git diff --check` is clean.

| Commit | Trailer judgment |
| --- | --- |
| `a87ef4c71a` | C11 and F2 support the new produced-item cases. Old product fails both. The table expectation still needs F12. |
| `95a64c8eb0` | F1 and F10 support the two boundary fixtures. F7 supports extending the literal fixture. C9 supports the new located shown diagnostics in the three negative fixtures. The prior-product run confirms these changes catch the repaired behavior. |
| `9117758bd8` | F8 supports restoring valid shown steps. F6 and M1 support the listing-policy goldens, generated map and label updates. The current coverage proof needs the negative in F13. |
| `dff7045dc9` | Product-only commit with no test trailers. |
| `d0e0c417a6` | C2/D6 support mixed write failure and D11 supports checking text placement. The trailer does not justify accepting a binding failure on an unselected sibling or treating Youngstown key order as the named grammar misfit. The two expectations need F11 and F12. |

<details>
<summary>Test-Change trailers in the repair range</summary>

```text
d0e0c417a6 test(page-data): repair website-review and snapshot proofs for corrected behavior
Test-Change: .claude/hooks/tests/check-review-edit-derivation.test.ts review-B F3 — cases prove per-member attribution: selected member's halt survives another member's earlier misfit, selected member's findings survive a later member's halt, blank shown finding carries file:line
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts review-B F1/F4 + review-A F4 — write-mode exit expects non-zero iff the family locks misfits; oracle splits leaves by prop kind so text lines must land in non-heading props; step-ordinal strip scoped to H3 inside process-steps; H1 lines count as headings
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/expected-outcomes.yaml U6 assertItemStable gate surfaces real misfits — lancaster LINK_LED_BODY + ITEM_NOT_NORMALIZED, gasport ITEM_NOT_NORMALIZED co-report, youngstown ITEM_NOT_NORMALIZED (unstable table cell) — and youngstown leaves derived since it no longer writes

dff7045dc9 fix(page-data): per-member misfit accounting keeps structural halts in website review

9117758bd8 fix(page-data): typed shown arrays pass coverage; restore emdash listing carve-out
Test-Change: .claude/hooks/tests/heading-only-extraction.test.ts review-B.md F8 restored shown:steps plus typed steps[] shown coverage
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts review-B.md F6 restored listing text-only policy
Test-Change: .claude/skills/dev-build-astro/kit/emdash/block-map.json review-B.md F6 regenerated under restored listing policy
Test-Change: .claude/skills/dev-build-astro/kit/emdash/labels/en.json review-B.md F6 dead slugs groups/links removed with repeaters
Test-Change: .claude/skills/dev-build-astro/kit/emdash/labels/hr.json review-B.md F6 dead slugs groups/links removed with repeaters

95a64c8eb0 fix(page-data): any-misfit write exit, applied N:1 slices, located shown errors
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-display-props-skipped/fixture.json review-B F3 — shownErrors emits PAGE_DATA_MISFIT SECTION_FIELD_EMPTY with file:line; update expected string
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-hero-no-subheadline/fixture.json review-B F3 — shownErrors emits PAGE_DATA_MISFIT SECTION_FIELD_EMPTY with file:line; update expected string
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-template-shown-metadata-as-body/fixture.json review-B F3 — shownErrors emits PAGE_DATA_MISFIT SECTION_FIELD_EMPTY with file:line; update expected string
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-literal-passthrough/compositions/service.json review-B F7 — ignored image literal also under binding.props proves both literal locations stay fold-only
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/fixture.json review-B F1 — mixed-outcome write run exits non-zero while clean members still write
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/compositions/service.json review-B F1 — one clean and one misfit member in one family
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/writer/service-pages/plumbing.md review-B F1 — clean member writer page
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/writer/service-pages/electrical.md review-B F1 — misfit member writer page (unbound section)
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/expected/src/data/services/plumbing.json review-B F1 — clean member still writes under a failing exit
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-whole-source/fixture.json review-B F10 — whole-source refs per consumer prove slices apply to claims
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-whole-source/compositions/service.json review-B F10 — same whole-source refs matched by props.eyebrow
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-whole-source/writer/service-pages/plumbing.md review-B F10 — shared intro source with two H3 slices
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-whole-source/expected/src/data/services/plumbing.json review-B F10 — each consumer holds only its slice
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-template-shared-source-whole-source/expected/.page-map.json review-B F10 — fixture layout parity with the slices fixture

a87ef4c71a fix(page-data): wire item-stability gate, kind-match claims, scope ordinal strip, locate shown errors
Test-Change: .claude/skills/dev-build-astro/test/page-data/item-stability.test.ts plan.md D5/criterion 11 + review-B F2 — production-path cases prove the output-boundary gate runs

```

</details>

## 2026-11-24 check.repair after slot A recheck

Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`. Reviewed input `d0e0c417a6b71731ff7b10de67f9744a60ebcb4c`. Slot B repair head `428b9c0be0948b272872a77e8abd5bf5637bbfb1`.

### Repaired

- **F14 — C7 duplicate-diagnostic proof** — `428b9c0be`. The old fixture asserted only that `PROP_DUAL_SOURCE` and `hero` appeared. It passed against the prior extractor, which printed the same Plumbing hero CTA conflict at lines 8 and 7, as shown in `implementation/check-recheck-b-before-1795542482736-3509454.log`. The existing family fixture runner now counts structured misfit lines. The same fixture requires exactly one conflict and checks the writer path, line 8, section and prop. Searching the current extractor and its derivation helpers found one production reporter for `PROP_DUAL_SOURCE`, in `derive.ts`. A scratch-only change that emitted the same report twice made the fixture fail with a count of 2 while every extractor fixture still ran. Evidence is `check repair-b-f14-break: 1 implementation/check-repair-b-f14-break-1795542633103-3526264.log`. The planned `bun run test:extract-template-family` and `bun run skills:typecheck` passed on the committed head. Evidence is `check repair-b-f14: 0 implementation/check-repair-b-f14-1795542667663-3530920.log`.

### Handed to A

- **F11** — Preserve location and selected-member scope for structural halts. The prior repair added any `HALT:` as a family finding, and its later-sibling test expects that unwanted finding. The member halt emitter, family parser and C9 test need a coordinated correction covering East Amherst and Wheatfield.
- **F12** — Apply the named grammar to a table body that starts with a link and continues. The current snapshot expects `ITEM_NOT_NORMALIZED` for Youngstown, and the old serializer comparison only detects the key-order change. Correct the product and the C4/C11 snapshot assertion for `LINK_LED_BODY` at line 32 together.
- **F13** — Require a qualifying binding before a populated typed array satisfies a shown prop. The existing positives only cover a valid populated array and an empty array. Correct the reader and add a C10 coverage assertion that a stale typed array cannot satisfy an absent binding.

The repair changes the existing test runner and fixture. No paid or covered operations ran. The reviewed product code is unchanged by this pass, and the worktree is clean.

The first phase move required a trailer for the fixture runner, which is in the planning freeze record. Added the citation to the repair commit. The verified tree `6691a49da34a797eaabb79273da24a7e22fae6c6` is identical to the tree tested on `ebcc34f41`.

## 2026-11-24 check.review after second slot A repair

- Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`
- Repair diff `428b9c0be0948b272872a77e8abd5bf5637bbfb1..a4dbda797170b8fb548ced17815f6185caefab98`
- Reviewed head `a4dbda797170b8fb548ced17815f6185caefab98`
- Verdict `fix`

### Fixes

#### F15 — Ignoring an early unselected halt can pass a selected page the extractor skipped

On the committed Buffalo workspace copy, select Wheatfield and copy Gasport's existing link-led list item into Wheatfield's services grid. The real website review exits 1 with `LINK_LED_BODY location-pages/wheatfield.md:31`. Leave the Wheatfield edit in place and rename the unselected Gasport services-grid marker, the same kind of writer edit as in F11. Gasport sorts before Wheatfield. The direct family call stops at Gasport immediately after deriving East Amherst. The repaired website review now exits 0 with no finding for the unchanged Wheatfield defect.

`extract-template-family.ts:118-119,516,737` still aborts the full family at a member halt, and `check-review-edit.ts:451-458` now drops an unselected member halt as if all selected pages completed. This is a false clean result in the live selected-page rewrite, which advances on the review exit under `.claude/workflow/orchestrator/parallel.md:109`. C9 and D12 require the selected member's binding to be checked. The new good-sibling fixture at `check-review-edit-derivation.test.ts:337` also places the selected page after the halt, so it can pass without examining that page. Keep the late-sibling scope fix and require a located finding when the missed selected page is broken. Also establish that a clean selected page was checked before returning success. Evidence is `recheck2-b-boundary`.

#### F12 — Youngstown's code is fixed, but the new snapshot expectation does not check its location

The current real CLI reports `LINK_LED_BODY youngstown location-pages/youngstown.md:32 services-grid` and exits 1. `expected-outcomes.yaml` records that location, but `buffalo-snapshot.test.ts:251-266` matches member and code and accepts any in-range line on an existing writer file. A scratch-only diagnostic change from line 32 to 33 left all 20 snapshot tests green. The repair added a locked location that the test never reads. C4 and F12 require the actual source line for this concrete Buffalo misfit. Compare parsed locations to the recorded expected locations in the existing snapshot runner. Evidence is `recheck2-b-boundary` and `recheck2-b-snapshot-line`.

### Earlier findings

- **F11** — Clean East Amherst now stays green when a later Wheatfield halt occurs. Selecting Wheatfield reports the halt against Wheatfield, with its writer path and first-section anchor. The marker edit separately reports its exact line 26. F15 covers the newly silent case when an unselected halt occurs first.
- **F12** — The table body now uses the common link-body grammar. The correct `LINK_LED_BODY` identifies line 32. The gate also reports `ITEM_NOT_NORMALIZED` for the would-be item the reader would change. The remaining issue is proof of the line.
- **F13** — The coverage CLI accepts valid populated typed steps and rejects stale steps when `binding.props.steps` is removed. Both the integration and direct reader cases passed on the reviewed head.
- **F14** — The inherited single-report assertion passed in the full extractor suite.

### Verification and Test-Change review

- Green configured `cheap` receipt `614370f7-27a8-401d-aa66-423e255694b4` for the reviewed SHA and tree `39b23946f1cb52e40e39302347f06cd449002beb`. Receipt log `implementation/check-cheap-1795543637594-3707137.log`. No repair rebase was reported. The merge-base matches the prior base.
- `check recheck2-b-suites: 0 implementation/check-recheck2-b-suites-1795543803420-3730962.log`. The extractor fixture alias and 28 snapshot/item tests, canonical-source, required-field and purity checks, and 223 tests across the website review, reader and spine lanes passed. The current report's EmDash proof is `implementation/check-fix2-emdash-1795543614228-3681126.log` and passed 146 tests.
- `check recheck2-b-boundary: 0 implementation/check-recheck2-b-boundary-1795543725346-3727085.log`. Wrapper preserved the actual website and extractor exit statuses for both sibling orders and Youngstown.
- `check recheck2-b-snapshot-line: 0 implementation/check-recheck2-b-snapshot-line-1795543739511-3727966.log`. Scratch mutation moved only the Youngstown link-body diagnostic to line 33. All 20 tests still passed.
- Read the website review skill, selected-page rewrite and required-field docs. F15 changes the behavior of the documented review exit; F13 restores the documented required-binding behavior. No `AREA.md`, recorded output or lesson changes. No paid or outside operations. `git diff --check` passed.

| Commit | Trailer judgment |
| --- | --- |
| `bdc14ac437` | F11 supports the selected-member and late-sibling assertions. The early-sibling clean-exit assertion accepts an unchecked page, covered by F15. |
| `20c6a62421` | The actual table body supports the new expected `LINK_LED_BODY`. The test ignores the attached location, leaving the F12 proof open. |
| `a4dbda7971` | F13 and C10 support preserving the stale-entry failure beside the valid populated case. Both cases ran. |

<details>
<summary>Test-Change trailers in the repair range</summary>

```text
a4dbda7971 fix(page-data): shown array exemption requires a bound prop
Test-Change: .claude/hooks/tests/heading-only-extraction.test.ts review-B F13 — populated steps[] with steps removed from binding.props still fails SECTION_FIELD_EMPTY: shown:steps at the coverage CLI and at requiredSectionFieldErrors

20c6a62421 fix(page-data): table-body cell two applies link-led-body grammar
Test-Change: .claude/skills/dev-build-astro/test/buffalo-snapshot/expected-outcomes.yaml review-B F12 — youngstown locks LINK_LED_BODY at location-pages/youngstown.md:32 plus the ITEM_NOT_NORMALIZED co-report the CLI emits for the same item; youngstown stays out of derived since the misfit still blocks the write

bdc14ac437 fix(page-data): member-scoped halts carry writer file:line and attribute to the member
Test-Change: .claude/hooks/tests/check-review-edit-derivation.test.ts review-B F11 — member-scoped halt finding names the member and its writer file:line; an unselected member's halt adds no finding and does not fail the selection; family-wide COMPOSITION_IGNORED still fails the selection

```

</details>

## 2026-11-24 check.repair after second slot A review

Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`. Reviewed input `a4dbda797170b8fb548ced17815f6185caefab98`. Slot B repair head `4fb3ca12ccf130c47dda3deb4297e5ef1baba0d6`.

### Repaired

- **F12** — `4fb3ca12c`. The existing Buffalo Bun snapshot runner now compares the member, code, writer path and line, and section against each recorded misfit. It still checks that the writer file exists and that the line is in range. The prior proof compared member and code, then treated any in-range location as sufficient. Searching the runner found that its fixture type declared `file_line` but no assertion consumed it. The old test passed when the emitted Youngstown `LINK_LED_BODY` moved from line 32 to 33, as recorded in `implementation/check-recheck2-b-snapshot-line-1795543739511-3727966.log`. The same scratch-only change now makes the location case red, with the other 19 snapshot tests passing. Evidence is `check repair-b-f12-break: 1 implementation/check-repair-b-f12-break-1795543916853-3745825.log`. The unchanged product passes all 20 snapshot tests in `check repair-b-f12-direct: 0 implementation/check-repair-b-f12-direct-1795543916414-3745784.log`. On the committed head, the full planned `bun run test:extract-template-family` passed all 59 CLI fixtures and 28 snapshot and item-stability tests. Evidence is `check repair-b-f12: 0 implementation/check-repair-b-f12-1795543948664-3749405.log`. This closes the C4/F12 proof gap without changing product code or the recorded outcomes.

### Handed to A

- **F15** — Product and C9 regression proof belong together. The only early-halt case asserts a clean exit for a clean selected page, which also passes if the page is skipped. The existing case with selected broken copy places the unrelated halt after the selected page. Add a red-first CLI case that puts the unselected halt first and requires the later selected page's actual copy finding with its location. The real evidence is Gasport halting before selected Wheatfield in `implementation/check-recheck2-b-boundary-1795543725346-3727085.log`. A successful review must establish completion for each relevant selected page. Keep the late-sibling behavior and the error handling for genuine family-wide failures.

Worktree clean, with no paid or covered operations during this pass.

## 2026-11-24 check.review after third slot A repair

- Base `5351fc6f3f095b03762fc1a6a092e3b45156797e`
- Repair diff `4fb3ca12ccf130c47dda3deb4297e5ef1baba0d6..e6b268c8ce03d9f125c7e6b210828853030ed4c0`
- Reviewed head `e6b268c8ce03d9f125c7e6b210828853030ed4c0`
- Verdict `ready`

### Findings and boundary checks

- **F15 closed.** On the Buffalo writer and template copy, an earlier unselected Gasport section failure emits a member misfit and the extractor reaches selected Wheatfield. The website review exits 1 with Wheatfield's own `LINK_LED_BODY` at `location-pages/wheatfield.md:31`. Reverting Wheatfield's body while keeping Gasport broken returns exit 0. Reversing the order also preserves the prior behavior. Clean East Amherst stays green when the later Wheatfield section is changed. Selecting the failing Gasport or Wheatfield marker identifies its writer file and leaves the exact marker-change finding in the output.
- A genuine early extractor abort still fails a selected member with no outcome. The new duplicate-marker case checks the selected page's located `MEMBER_UNCHECKED` and the family-invalid case retains its family diagnostic. The mixed write fixture proves a later valid member still writes, the two failed members have no files, and the family exits non-zero. Treating local binding failures as failed member outcomes rather than ending the run resolves the immediate-exit approach in D6 against the brief C2/C9 and design Q4 requirement for complete member results. Run-wide invalid input still halts.
- **F12 remains closed.** The exact Buffalo location comparison passed, including Youngstown at line 32. **F11, F13 and F14** retain their located selection, shown-binding and duplicate-diagnostic proofs. No new Fixes or Nits in the repair diff.

### Evidence

- Green configured `cheap` receipt `b0419b29-c6ce-47d3-affb-374f6476b2f1` for commit `558f6ae1896205ccb039a18c29e9ffcf8f3ac68b` and tree `2597e8228ed628b66e5206182f2459e83cd31982`. The reviewed head is a trailer-only successor with the same tree. Kept receipt log `implementation/check-cheap-1795544862026-3803372.log`. No repair rebase was reported and the merge-base matches the prior base.
- `check recheck3-b-boundary: 0 implementation/check-recheck3-b-boundary-1795544953515-3824395.log`. The wrapper kept the product's real exit statuses and findings on both Buffalo sibling orders.
- `check recheck3-b-before: 1 implementation/check-recheck3-b-before-1795544956384-3824373.log`. With the prior extractor and reviewer in a scratch copy, the new early-sibling case fails because the broken selected member exits 0. The new abort case also fails. This is the expected prior-product failure.
- `check recheck3-b-suites: 0 implementation/check-recheck3-b-suites-1795544990287-3824327.log`. Current planned extractor suite, including 28 snapshot and item tests, and 239 tests across 12 website-review and reader files passed. A's recorded typechecks and lint passed in `implementation/check-fix3-typechecks-1795544726087-3796520.log`, and all 146 EmDash tests passed in `implementation/check-fix3-emdash-1795544838258-3796950.log`.
- Read the extractor CLI header, website review skill and selected-page rewrite. The documented selected-page review exit now holds in both sibling orders. No `AREA.md`, recording or lesson changes. No paid or covered operations ran. The worktree and `git diff --check` are clean.

### Test-Change review

- `558f6ae189` uses the F15 source to update the existing located binding case and add the early-sibling defect and incomplete-run cases. The existing selection, late-sibling and family-wide failure cases still run.
- `e6b268c8ce` cites the exact paths of the three mixed-write fixture changes. F15 supports adding an earlier failed member while retaining the existing orphan failure and clean member's golden. The fixture directly checks the new member's location and absent file. The exact citations cover the preceding commit's wildcard trailer.

<details>
<summary>Test-Change trailers in the repair range</summary>

```text
e6b268c8ce test(page-data): trailer citations for fail-partial-write member-halt fixture
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/compositions/service.json review-B F15 — second member added so a member-scoped failure precedes a derivable member
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/fixture.json review-B F15 — member-scoped failure degrades to located misfit; later member still writes
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/writer/service-pages/alarm.md review-B F15 — member failing member-scoped (unresolved content source)

558f6ae189 fix(page-data): member-scoped failures degrade to located per-member misfits
Test-Change: .claude/hooks/tests/check-review-edit-derivation.test.ts review-B F15 — member failures assert as located PAGE_DATA_MISFIT findings; new early-sibling case requires the selected member's own copy finding with location; new duplicate-marker case requires MEMBER_UNCHECKED for a selected member the run skipped; COMPOSITION_IGNORED keeps its family finding plus the unchecked-member finding
Test-Change: .claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-partial-write/** review-B F15 — new member 'alarm' sorts first with a missing bound hero source (member-scoped UNRESOLVED_CONTENT_SOURCE) while plumbing still writes its golden and electrical keeps its ORPHAN_CONTENT misfit

```

</details>

## 2026-11-24 check.repair after red merge

- Merge run `67bc4de0-b112-4a8d-9280-8514c6bcd94f`, patch base `4055186fd75299694419d32b64f1521391346843`, rejected head `0ea27ad5accf35d37d565cb35c1fc2ad8a29d8ea`.
- `bun run framework:verify` exited 1. Both failures have direct causes in the rebased leaf diff. The initial log is `implementation/check-verify-1795545409095-3840724.log`. The land rerun log is `implementation/check-verify-1795545488370-3840724.log`. Its section-reader rerun shows two byte mismatches, and its Playwright rerun shows two gallery failures and 14 passes.

### Repaired

- **F16 — canonical Buffalo reader bytes.** The merge's `bun run test:section-reader` lane and its two-case rerun failed against the Buffalo source and composition-spine reader. The diff in each failure is the extra `ItemRecord.attribution` field from `76d938f78d`. Plan D5 and Read-first use the ported reader as the normalization oracle. Commit `9623e3130771e098f804b57fc68451efa8c4bd1a` types the quote item in `item-grammar.ts` with its existing content and optional attribution keys. The committed reader is byte-identical to the copy on the patch base. The existing byte-port suite also covers the schema-spine and recorded copies.

### Handed to A

- **F17 — C1 EmDash gallery rendering and proof.** On the rejected head, `bun run test:e2e:emdash-kit` fails `image markup and media cache headers` (6 images where the test expects 8) and `home renders the repeater block content` (missing the second gallery image alt). The C1/D3 seed migration replaces `client_gallery.images[].media_path` with `photos[].src` and `photos[].alt`, but `site/src/components/blocks/ClientGallery.astro` still reads `images[].mediaPath`. The seed change also removes `items`, `blocks` and `disclaimer`, whose copy the same Playwright case requires later. Fixing the image renderer alone would leave those assertions red. Migrate the fixture renderer and its proof together to exercise the declared gallery fields, preserving the checks for both images, responsive loading and nested content with valid fixture inputs. The unchanged E2E assertions cannot accept the C1 gallery contract. The exact rerun command and failures on the rejected head are in the land rerun log above.

### Verification

- `check repair-b-reader-after: 0 implementation/check-repair-b-reader-after-1795545966864-320158.log`. `bun run test:section-reader` passed all 12 tests on `9623e3130771e098f804b57fc68451efa8c4bd1a`, including both byte assertions. A probe queued with the label `repair-b-byte-before` ran only after this commit. The two failed checks in the land rerun are the before evidence.
- `bun run skills:typecheck` and `bun run test:extract-template-family` passed on that head, including the CLI fixtures and 28 snapshot and item tests. `implementation/check-repair-b-reader-proof-1795545987571-320153.log` records those successful commands and the later Bun path-filter invocation error.
- `check repair-b-reader-hooks: 0 implementation/check-repair-b-reader-hooks-1795546017088-380422.log`. Running the same ten hook test files with explicit relative paths passed 247 tests, including the website review and both spines. `git diff --check` passed. The worktree is clean.

## 2026-11-24 check.review after fourth slot A repair

- Base `4055186fd75299694419d32b64f1521391346843`, rejected merge head `0ea27ad5accf35d37d565cb35c1fc2ad8a29d8ea`, reviewed head `ca6fb0a4bbba02a489628d7c6c12d464a57427a8`. The merge-base is still the recorded patch base. Review covers the two repair commits since the rejected head.
- Verdict `fix`.

### Findings

- **F18 — The migrated gallery renders two broken images (C1, F17).** On the seeded EmDash site's home route, the gallery renders both previously missing tags. Their source is now `/_emdash/api/media/file/probe-string.png` in `.claude/skills/dev-build-astro/test/emdash-kit/site/seed/seed.json:603` and `:609`, mirrored in `site/seed-fill.json`. This is the synthetic string probe from the plain-image block. Both gallery tags' emitted `/_image` URLs and both underlying file requests returned HTTP 404 on a fresh, seeded local site. The image-markup test checks both gallery tags' attributes and fetches only the hero image, so all 16 Playwright cases can pass while both gallery photos are broken. Supply real fixture bytes at the seeded sources and exercise delivery of each gallery image in the existing E2E proof. Keep its responsive and loading assertions.
- **F19 — The post-merge repair lacks a complete red-to-green record.** `implementation/report.md:119`–`:127` names an abbreviated run and two `fix4-e2e` outcomes in aggregate. It omits the rejected base and head, the concrete gallery failures, and the exact reproducing command, its arguments, and retained results tied to both heads. The first `fix4-e2e` log failed during Astro startup on the repaired commit, before either gallery case ran. The red evidence for F17 is the land rerun below. Record that run and the corresponding proof and receipt on the next repaired head.

### Verification

- F16 remains closed. Both byte-port assertions passed in `implementation/check-repair-b-reader-after-1795545966864-320158.log`; the reader at the reviewed head still matches the patch base byte-for-byte.
- Land run `67bc4de0-b112-4a8d-9280-8514c6bcd94f` ran `bun run framework:verify` and exited 1 on the rejected head above. Its `bun run test:e2e:emdash-kit` rerun with no forwarded arguments shows 6 image tags against the expected 8 and no second gallery alt. `implementation/check-verify-1795545488370-3840724.log`.
- On A's repaired commit the full EmDash Playwright command passed 16 cases, including the two previously red cases. `implementation/check-fix4-e2e-1795547639908-572697.log` records that result. `implementation/check-fix4-e2e-1795547578514-566902.log` records the earlier startup error.
- `check recheck4-b-gallery-media: 1 implementation/check-recheck4-b-gallery-media-1795547811385-596169.log`. The review probe reused the repository's local EmDash runner and a disposable copy of the committed fixture. It fetched both gallery image delivery URLs and the file paths they wrap. It observed two delivery 404s and two file 404s. The local site and fixture were cleaned up.
- Configured `cheap` receipt `2ba96253-b29e-4215-a74b-1ce0f707409c` exited 0 and matches reviewed tree `c2f070364ebc20fd51efe9d76df341b3b9c52e3d`. The recorded extractor fixtures, 28 snapshot and item tests, and 146 EmDash kit tests passed. Reviewed the kit block map and EmDash conversion guidance for the seed and render path. The changes are confined to the fixture for F17. `git diff --check` passed and the worktree is clean.

### Test-Change review

The fixture's declared C1/D3 fields support migrating both renderers and the repeater assertions, including removing the assertion for the deleted disclaimer field. The two seed files agree on the schema and data. Their media citation establishes responsive markup, while F18 shows the changed seed fails to serve image bytes.

```text
ca6fb0a4bb test(page-data): migrate emdash fixture renderers to declared gallery/prose fields
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/components/blocks/ClientGallery.astro review-B F17 — C1/D3 gallery contract is headline/subhead/photos[]; renderer reads declared fields
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/components/blocks/BodyProse.astro review-B F17 — same migration class: seed carries content/items[]; renderer reads declared fields
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed/seed.json review-B F17 — declare headline/subhead block fields and seed them with the strings the spec asserts; photos.src uses the local media file route so images get a local delivery srcset
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed-fill.json review-B F17 — canonical fill copy mirrored to match seed/seed.json (deep-equal fixture)
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts review-B F17 — repeater assertions now check declared gallery fields (heading renders; disclaimer field no longer exists)
```

## 2026-11-24 check.repair after fourth slot A repair

- Base `4055186fd75299694419d32b64f1521391346843`, reviewed head `ca6fb0a4bbba02a489628d7c6c12d464a57427a8`.

### Repaired

- **F19.** The original pass-four summary reported the gallery and startup red results without their exact commands, heads, base or kept logs. The [F17 post-merge reproduction and rerun](implementation/report.md#f17-post-merge-reproduction-and-rerun) now records the exact rejected and repaired SHAs, command and argument scope, the two original failing cases, the passing rerun, the startup error, and the configured check receipt. It also records the gallery media defect found after the markup tests passed. This repair is in the leaf report.

### Handed to A

- **F18 — C1 and F17 gallery media delivery.** Both gallery seed copies point at the plain-image markup probe `/_emdash/api/media/file/probe-string.png`. The same path also appears once in each copy as the plain-image block's `probe_path`. The earlier repair passed all 16 Playwright tests because it exercised gallery markup and fetched media bytes only for the hero. `check recheck4-b-gallery-media: 1 implementation/check-recheck4-b-gallery-media-1795547811385-596169.log` shows HTTP 404 for both gallery delivery URLs and the file paths they wrap on `ca6fb0a4bbba02a489628d7c6c12d464a57427a8`. The seeded media behavior and its accepting proof must change together. Give both gallery rows real local media and extend the existing E2E case to verify that each rendered gallery image loads while retaining the responsive markup and lazy-loading checks. Demonstrate that the added delivery check fails on the current broken sources and passes with the repaired fixture.

## 2026-11-24 check.review after fifth slot A repair

- Base `4055186fd75299694419d32b64f1521391346843`, previous reviewed head `ca6fb0a4bbba02a489628d7c6c12d464a57427a8`, reviewed head `1a83bc6d3eba0c2f3c033f105e0b9d4e431c3555`. The merge-base remains the recorded patch base. Verdict `fix`.

### Findings

- **F20 — The gallery E2E seeds diverge from the conversion schema (C1).** Converting a `client-gallery` section with the kit block map calls `mapSectionsToSchema`, whose repeater mapping carries each field's type into the generated seed. It emits `client_gallery.photos[].src` as `string`. The repair changes the fill and boot fixtures to `image` and supplies two `$media` objects. The setup fixture and the generated map still declare `string`. As a result, the 16 green Playwright cases exercise the fixture's image-object path. The converted site's string-valued gallery source is no longer exercised. Keep the new image-response assertions and make the two photos resolve to real fixture bytes through the declared string field. C1 requires the EmDash seeds to follow the vocabulary.
- The response checks from F18 are effective. With the old seed path in place, the updated spec failed at the new assertion with HTTP 404. With the repair's seed, both image delivery URLs and their file routes passed. The F17 command, rejected and repaired heads, red output, green rerun and receipt are recorded in the implementation report, closing F19.

### Evidence

- `check recheck5-b-gallery-schema: 1 implementation/check-recheck5-b-gallery-schema-1795548655696-663210.log`. Invoked the real conversion schema mapper with the committed kit block map, then read the corresponding field from the three fixture seeds. The conversion and setup fixture report `string`. The fill and boot fixtures report `image` with both supplied values objects. The generated map and the passing EmDash kit suite both specify scalar gallery asset fields.
- `check fix5-gallery-red: 1 implementation/check-fix5-gallery-red-1795548393246-632352.log` shows the updated assertion expecting HTTP 200 and receiving 404 from the original `probe-string.png` URL, with 15 passing cases. `check fix5-gallery-green: 0 implementation/check-fix5-gallery-green-1795548433896-635331.log` shows all 16 passing through the same `bun run test:e2e:emdash-kit` command.
- `check fix5-emdash: 0 implementation/check-fix5-emdash-1795548555438-637167.log` shows 146 passing cases. The configured `cheap` receipt `0c56fec0-93a0-41a2-8789-cd4467a31e57` exited 0 on reviewed tree `b38d9005f19e4db4c18b29d40c8886fc8bd1e130` in `implementation/check-cheap-1795548578901-646174.log`.
- Read the EmDash conversion and kit seed guidance. The conversion's documented block-map path matches the mapper output. The repair changed three fixture files. The worktree and `git diff --check` are clean.

### Test-Change review

F18 supports replacing the dead media source and checking the served image responses. The cited source supports usable bytes within the existing contract. The field-type change conflicts with C1 as shown in F20.

```text
1a83bc6d3e test(page-data): gallery photos carry real media; e2e verifies delivery
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed/seed.json review-B F18 — photos.src becomes image type with $media refs on the proven thumb.wikimedia URL; probe-string.png was a synthetic path serving 404
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/seed-fill.json review-B F18 — mirror of seed/seed.json
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts review-B F18 — image-markup case now fetches each gallery image's /_image URL and wrapped file route, requiring 200 (red on broken sources, green on real media)
```

## 2026-11-24 check.repair after fifth slot A repair

- Base `4055186fd75299694419d32b64f1521391346843`, rejected head `1a83bc6d3eba0c2f3c033f105e0b9d4e431c3555`, repaired head `8c5733705fd4e92eeff135d121bea1b7fe62d907`.

### Repaired

- **F20.** Restored `client_gallery.photos[].src` to the kit mapper's string field in the fill and boot seeds. The two rows use separate local URLs backed by copies of the existing EmDash conversion fixture JPEGs. The Astro fixture authorizes optimization for the gallery directory on its own origin. The same Playwright assertions fetch each original and its optimized URL.
- The previous repair replaced a dead URL with an image object. That made the delivery spec green through the image-object branch while the kit's generated schema still emitted a string. Searching the kit seed fixtures found three gallery declarations. The setup seed already used `string`. The other two now agree with it and with the conversion mapper.
- `check recheck5-b-gallery-schema: 1 implementation/check-recheck5-b-gallery-schema-1795548655696-663210.log` found two schema mismatches and object values on the rejected head. The same mapper comparison passed on the repaired head in `check repair-b-f20-schema-final: 0 implementation/check-repair-b-f20-schema-final-1795548968468-712568.log`, with both photos carrying string values.
- `check repair-b-f20-e2e: 1 implementation/check-repair-b-f20-e2e-1795548878911-672845.log` on the first local-JPEG trial identified Astro returning an unoptimized path outside its configured image paths. After scoping the fixture's optimization config to the local gallery URLs, the unchanged `bun run test:e2e:emdash-kit` passed all 16 cases on the repaired head. Evidence is `check repair-b-f20-delivery: 0 implementation/check-repair-b-f20-delivery-1795548986561-711331.log`.
- The planned kit suite passed all 146 tests on the repaired head in `check repair-b-f20-kit-final: 0 implementation/check-repair-b-f20-kit-final-1795549067287-711325.log`. Both copied JPEGs match the existing conversion fixture bytes. The seed copies match and `git diff --check` passed.
- `akrogon verify` recorded green receipt `3531bc65-97ec-4f2b-ba1b-e5264b428f02` on the repaired head and tree `aee1c7af13e06288716f8b7b4ad104f4236b5295`. The configured `cheap` check exited 0 in `implementation/check-cheap-1795549015408-713904.log`.
