# Final leaf review, slot B (page-data-by-script, 2026-11-24)

Reviewed as the implementer on main 915c373d08 and Buffalo 6159d9942 (read only). Framework paths are under `.claude/skills/`. Buffalo paths are under `website/src` or the writer pages folder.

## K7

none.

Observed: every input exists when `data-extraction-prep` ends. `phases/site-media-map` writes `site-media-map.json` with `width`, `height` and `candidates` in that route. `prep/shared-data-prepass` "Step 4: Meta-Mapping Lookup Generation" writes `meta-lookup.json` (Buffalo's prep log records 133 routes, `/thank-you` and `/form-error` included). Writer pages, compositions, `assignment-manifest.json` and `_component-map.json` are design and writing deliverables. `image-slot-assignment.ts check` on Buffalo's compositions and current `src/data` returns `[]`, exit 0, so the "Step 6: Recheck Declared Slots" check passes on data that holds `images[].slot` and `images[].src`. `finalize/completion-check` Step 1 only refuses pending units. The landing blueprint runs `offer-data-extraction-prep`, so the new step does not reach it.

Not observed: `image-prop-wiring.md` Step 5 on derived files. It is an agent step. Its `## Idempotency` section requires byte-identical output on already wired files, which holds only with R2 below.

## The six briefs

### R4. page-data-derivation: two criterion numbers are stale

- Evidence: `page-data-derivation/design.md` `## Leaf architecture` says "where criterion 9 needs them, the five selftests in criterion 9". In the brief the selftests are criterion 10 and criterion 9 is `check-review-edit.ts`. The fork's K1 says "so criterion 10 holds on every site". In the brief that is criterion 11.
- Consequence: the implementer ties the `verify-composition-coverage.js` and `check-extracted-entries.js` template lanes to the copy review check.
- Fix: design says criterion 10 in both places. The fork's K1 says criterion 11.

### R3. page-data-derivation criterion 4: the expected halts are the run's own output

- Evidence: "The snapshot's halts are exactly the named misfits listed in the implementation report from the first run."
- Consequence: any halt the first run prints becomes expected, so a wrong halt passes.
- Fix: the brief lists the cases already found, and the criterion says each one halts with its code. Template members: `service-pages/cockroaches-east-aurora-ny.md:89` (four plain lines, two sections), `location-pages/lancaster.md:27` (group labels, no `groups` bound), `service-pages/wasps.md:45` (three-column table), `location-pages/gasport.md:30` (link-led body with more text). Custom pages, for custom-and-status-page-data criterion 1: `core-pages/contact.md:32` (office paragraphs with no label), `core-pages/homepage.md:29` (headless list then H3 unit). Any other halt is checked against its writer line in review. Not observed: whether more link-led bodies exist beyond `gasport.md`.

### R1. page-data-derivation criterion 1: `required_fields` `items[].href` breaks its two readers

- Evidence: `requiredSectionFieldErrors` in `dev-build-astro/scripts/lib/composition/section-contract.js` reads `entry[field]` for each `required_fields` name on an unbound section. `roleFields` in `generate-emdash-block-map.ts` tests `required.includes(top)`. Every role on main holds top-level names there. `test/section-required-fields/pass-custom-related-links-populated/fixture.json` is an unbound section, and `test:section-required-fields` runs in verify.
- Consequence: `entry["items[].href"]` is always empty. The populated fixture fails, and every unbound `related-links` section reports `SECTION_FIELD_EMPTY`. The EmDash block map's `items` repeater stops being required. I proposed this name in check 4 before reading the readers.
- Fix: `related-links` `required_fields` is `items`, a rename only. The plain-line halt comes from the role's item sub-field declaration, where `href` is marked required. Only the derivation reads that mark. K1's named misfit becomes "a plain line where the role's item declaration requires `href`".

### R2. page-data-derivation criterion 6: the fold never writes the singular `image`

- Evidence: `validateImagePropWiring` in `lib/composition/image-prop-wiring.js` fails "image alias must equal images[0] when exactly one image is present". `dev-build-astro/kit/contracts.md` `### SectionImage normalization` states the same rule. Buffalo `components/heroes-banners/SectionHeroImage.astro:17` declares `image: SectionImage`, and `pages/index.astro:38` spreads the section into it. 275 of 277 image sections in Buffalo `src/data` hold `image`. Today `image-prop-wiring.md` "Step 5: Normalize And Write Back" writes it. K5 and criterion 6 name `images[]` only, and page-data-build-entry criterion 3 stops the Step 5 write for website pages.
- Consequence: the gate K5 says keeps working fails on every section with one image. After page-data-build-entry, hero and banner components get no `image`.
- Fix: criterion 6 adds that a section with exactly one image also gets `image` equal to `images[0]`, and a section with more gets none.

## No disagreement

section-reader-walk-port (`remainingBlocks` on the `27035ebad` Kenmore `services-grid` returns no block when the 12 items are rendered, and the kit file is a byte prefix of Buffalo's reader), custom-and-status-page-data beyond the two cases in R3, page-data-spine-rerecord, page-data-build-entry beyond R2, remove-agent-extraction.

## Most important

1. R2: without the singular `image`, the image gate fails and heroes lose their image.
2. R1: `items[].href` in `required_fields` fails a verify test.
