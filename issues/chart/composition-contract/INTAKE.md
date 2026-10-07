# Intake: composition-contract

## Scope
Approved compositions extract into component data without halts: each section's content authority is explicit, accepted writer shapes project into props, required fields are guaranteed by their producer, and CTA and surface rules match approved designs.

Composition to extraction boundary. #156 declared reads in workflow-point-repairs. Territory code M13 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#139
- GitHub: Tamdoma/tamdoma-framework#140
- GitHub: Tamdoma/tamdoma-framework#141
- GitHub: Tamdoma/tamdoma-framework#153
- GitHub: Tamdoma/tamdoma-framework#154
- GitHub: Tamdoma/tamdoma-framework#155
- GitHub: Tamdoma/tamdoma-framework#157
- GitHub: Tamdoma/tamdoma-framework#163
- GitHub: Tamdoma/tamdoma-framework#165
- GitHub: Tamdoma/tamdoma-framework#171
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#139
# Compositions cannot express one mockup component rendering two written sections: content_source holds one ID, so the orphan rule fires

Source: Tamdoma/tamdoma-framework#139
URL: https://github.com/Tamdoma/tamdoma-framework/issues/139

Unverified intake.

## Observation
A composition can't represent a mockup component that renders more than one written section. In Stopsol, the approved homepage (final.html) renders the written sections `termo-staklo-za-firme` and `obrada-stakla` inside one carried component (`comp-section-usluge`), and `forma-za-upit` and `lokacija-i-radno-vreme` inside `comp-section-kontakt`. In `composition-v1`, `content_source` holds exactly one section ID, so the second section of each pair is unreferenced and hits the orphan rule (contract rule 19, validator Gate 11 `HALT: ORPHAN_SECTION`).

Neither workaround is acceptable:
- Splitting the component redesigns the approved canon.
- Merging the written sections breaks the unit specs, which fix both section IDs.

N:1 (one source, several consumers) is supported. 1:N (one consumer, several sources) is not. Without a fix, dev-build content extraction would also drop the second section's content.

## Location
- `design-create-compositions/kit/contracts.md` (composition-v1 fields, rule 19)
- `subroutines/finalize/composition-validator.md` Gate 11
- `scripts/verify-composition-rules-fixtures.js` `validateOrphan`
- `dev-build-astro/subroutines/phases/content-extraction.md`
- Blueprint `local-business-website` phase composition-maps.

## Reproduction
Compose the homepage from a mockup where one section block shows two written sections. design-compose-batch ends `PARTIAL` with `Coverage: residue` naming the unreferenced sections. Seen in Stopsol on 2026-10-05, batch 1.

## Expected behavior
Applied locally: an optional `merged_sources: [section-id, ...]` on a composition-v1 section, for components carried verbatim from the approved mockup. It is not a content authority. Its IDs count as referenced for the orphan rule, and content extraction appends their blocks to the consumer's entry. Added to the contract, Gate 11, `validateOrphan`, the dev-build content-extraction doc, and a `merged-sources-positive` fixture. The fixtures pass.

## Urgency
It blocks composition-maps for any mockup with combined sections. Workaround: the local field above.

## Source: Tamdoma/tamdoma-framework#140
# Composition CTA-terminal rule blocks contact pages that lead with their form

Source: Tamdoma/tamdoma-framework#140
URL: https://github.com/Tamdoma/tamdoma-framework/issues/140

Unverified intake.

## Observation
design-create-compositions contract rule 17 (CTA-terminal) requires the highest-`order` content section of every composition to be a non-conditional CTA. A contact page whose form is the page's purpose and sits near the top (wireframe order: hero, form, company details) fails finalize with `HALT: CTA_TERMINAL_MISSING: /kontakt/`. The only compliant repairs are moving the form below the details (breaks the approved wireframe) or adding a redundant closing CTA under the form.

## Location
- `.claude/skills/design-create-compositions/kit/contracts.md` rule 17
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` Gate 10 item 1
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (`validateCtaTerminal`)
- Phase `composition-maps-finalize`, blueprint `local-business-website`

## Reproduction
Stopsol, 2026-10-05. Custom composition for /kontakt/ with `cta-contact-form` at order 2 and `company-details` (list-items) last. Run finalize. Every time.

## Expected behavior
A page must contain a non-conditional CTA, at any position. Local fix applied in Stopsol: rule renamed to "CTA present", halt code `CTA_MISSING`, `validateCtaPresent` checks any non-conditional section with role `cta`, new fixture `cta-early-positive.json`. Negative fixtures keep their names.

## Urgency
Blocks composition finalize for any contact-style page that leads with its form. Workaround: edit the rule locally.

## Source: Tamdoma/tamdoma-framework#141
# Background parity cannot pass on templates with conditional sections

Source: Tamdoma/tamdoma-framework#141
URL: https://github.com/Tamdoma/tamdoma-framework/issues/141

Unverified intake.

## Observation
Background parity (contract rule 20, validator Gate 6) cannot be satisfied on a template with conditional sections. The template alternates base/card as declared, but a page that skips a conditional section puts two equal surfaces next to each other. In Stopsol, 18 of 21 SERVICE pages failed (24 pairs). No static base/card assignment works: one page renders service-intro > tech-specs and another renders service-intro > service-variants > tech-specs, an odd cycle.

## Location
- `.claude/skills/design-create-compositions/kit/contracts.md` rule 20
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` Gate 6 item 1
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` step 4 ("Apply `background` classes from composition")
- Phase `composition-maps-finalize`, blueprint `local-business-website`

## Reproduction
Stopsol, 2026-10-05. SERVICE template with conditional sections, 21 pages with differing section sets. Finalize checks each page's resolved sequence and halts with `BACKGROUND_PARITY`. Every time.

## Expected behavior
Only the build knows which sections render, so it should own per-page alternation. Local fix applied in Stopsol: the validator checks parity on the declared `sections` array only. On template pages, dev-build-astro re-alternates `bg-surface-base` / `bg-surface-card` over the rendered sections, starting from the first rendered section's class, and keeps `bg-surface-elevated` as declared.

## Urgency
Blocks composition finalize for any template with conditional sections. Workaround: edit the rule locally.

## Source: Tamdoma/tamdoma-framework#153
# extract-template-family selects family pages by page_type instead of the composition pages list

Source: Tamdoma/tamdoma-framework#153
URL: https://github.com/Tamdoma/tamdoma-framework/issues/153

Unverified intake.

## Observation
`dev-build-astro/scripts/extract-template-family.ts` picks the pages for a template family by writer frontmatter `page_type`, not by the template composition's `pages` list. The writer marks custom pages such as 404, proizvodi and cenovnik as `page_type: service`, so the script pulled them into the SERVICE family and halted with `HALT: UNRESOLVED_CONTENT_SOURCE: 404` (the 404 page has none of the template's sections).

## Location
Stopsol, blueprint local-business-website, phase development-data-extraction, `extract-template-family.ts --family service`.

## Reproduction
1. Have a writer tree where a CUSTOM page (with its own composition under `custom/`) carries the same `page_type` as a template family.
2. Run `extract-template-family.ts --family service --composition templates/service.json ...`.
3. The script tries to project the custom page against the template and halts.

Always reproduces on Stopsol (10 custom pages carry page_type service).

## Expected behavior
The template composition's `pages` array is the authority for family membership. The script extracts exactly those slugs and halts if a listed slug has no writer page.

Local fix in Stopsol: `discoverPages` selects by `composition.pages` slug and halts on a missing slug or an empty list. Fixture `pass-three-families` now includes `pages` in every composition and a `pricing.md` decoy (page_type service, not listed) that must not produce `src/data/services/pricing.json`. The old script fails the fixture.

## Urgency
Blocks all template-family extraction on any site whose writer reuses a template page_type for custom pages. Workaround: none without editing the script.

## Source: Tamdoma/tamdoma-framework#154
# Build shape check rejects body-prose lists/tables, framing-only galleries, H2 CTAs and H3 feature rows; hero subheadline takes the H1

Source: Tamdoma/tamdoma-framework#154
URL: https://github.com/Tamdoma/tamdoma-framework/issues/154

Unverified intake.

## Observation
The build-time section shape check rejects writer content that the approved compositions and components expect. Design never checks declared shapes against writer content, so every mismatch first shows up as a build HALT.

Three cases hit on Stopsol's SERVICE template (21 pages):

1. `body-prose` with a markdown list or table. `busenje-i-urezi/rupe` is an H2, a paragraph and a bulleted price list. The composition rationale says "a bulleted price list rendered through prose". `tech-specs`, `price-table` and `debljine` on most pages are prose plus a table. HALT: `SECTION_SHAPE_MISMATCH: busenje-i-urezi/rupe declared=body-prose detected=bullets`.
2. `client-gallery` with framing-only copy. `project-gallery` is an H2 plus one intro line. The photos come from the gallery component, and the contract projection says "Project gallery framing and composition images into gallery cards". The check still demands H3 cards. HALT: `... project-gallery declared=client-gallery detected=paragraphs`.
3. `cta` written as an H2 plus a paragraph. This is the normal writer output for a closing CTA or form band. The check demands H3 cards with a link line. HALT: `... cta-contact-form declared=cta detected=paragraphs`.

4. `list-items` written as H3 plus paragraph rows. `service-variants` and `variants-links` use `comp-section-feature-list`. The component map says "spec-sheet rows for repeated H3 plus paragraph units" and `consumes_shape: ["list-items"]`. The extractor only reads bullets, so the HALT is `declared=list-items detected=paragraphs` (or `detected=cards` when each H3 body has a link). Even a passing section would get `items: []`.
5. Hero H1 inside the hero section. Stopsol writers put `# H1` after `<!-- section: hero -->`. The hero projection takes the first paragraph of the section as `subheadline`, so it became `# Dvoslojno termo staklo` on every page. No check caught it.

`content-extraction.md` Step 8 also lists `client-gallery` among the structured roles that HALT on detected paragraphs.

## Location
`dev-build-astro/scripts/extract-template-family.ts` (`detectShapeKind` and the `SECTION_SHAPE_MISMATCH` check), `dev-build-astro/subroutines/phases/content-extraction.md` (Step 3 cross-check and Step 8), and `_shared/schemas/section-shape-contract.ts`. design-create-compositions `finalize/composition-validator.md` has no gate comparing a declared shape with the writer section pattern.

## Reproduction
Run `extract-template-family.ts --family service` on Stopsol. It halts on the first page that has any of the three patterns. Every SERVICE page has at least one.

## Expected behavior
`body-prose` accepts any markdown inside prose, and lists and tables stay in block content. `client-gallery` accepts framing-only copy. `cta` accepts heading-plus-paragraph copy, with `ctaText`/`ctaHref` from an inline link or composition props (still required). `list-items` accepts H3 rows and projects each H3 into `items[].title` and its body into `items[].description`. The hero projection skips the H1 line wherever it sits. Separately, the composition validator should flag a declared shape the writer content cannot satisfy, so the mismatch fails at design time.

Local fix in Stopsol: the extractor forces `paragraphs` for `body-prose`. A new `acceptsKind` allows `paragraphs` for `client-gallery` and `cta`, and `paragraphs`/`cards` with at least one H3 for `list-items`. The `list-items` projection falls back to H3 units, and the hero projection drops `# ` paragraphs. The contract .ts and .md and content-extraction.md are updated to match. The `pass-three-families` fixture adds a body-prose section with a list and a table, a framing-only gallery, an H2-plus-paragraph CTA, an H3-row feature list, and an H1 inside the hero section. The old script fails it. All 21 Stopsol SERVICE pages now extract with no empty items, H1 leaks or metadata leaks.

## Urgency
Blocks template-family extraction for any site with priced lists, spec tables, photo galleries or form CTAs. Workaround: none without editing the script.

## Source: Tamdoma/tamdoma-framework#155
# Hero eyebrow and hero/CTA ctaText/ctaHref required from composition props that compositions never emit

Source: Tamdoma/tamdoma-framework#155
URL: https://github.com/Tamdoma/tamdoma-framework/issues/155

Unverified intake.

## Observation
dev-build-astro requires hero and CTA fields that only composition `props` can supply, but design-create-compositions never emits them.

1. `hero` has `required_fields: ['heading', 'eyebrow', 'subheadline']`. The contract says "eyebrow is satisfied from composition props — writer markdown carries no eyebrow line." No Stopsol composition has an eyebrow prop, and the approved page-hero component renders none (breadcrumbs, H1, copy, actions). The only way through is inventing text the design does not show. HALT: `SECTION_FIELD_EMPTY: busenje-i-urezi/hero:hero:eyebrow`.
2. `kit/contracts.md` section G requires `ctaText` and `ctaHref` on service, location, core, solution and industry heroes, "satisfied through composition props". The `cta` role also requires both. No Stopsol composition sets either prop, and the hero projection does not pull a CTA line from writer text. A form CTA (`comp-section-cta-contact-form`) has no link in the writer copy at all.

design-create-compositions has no instruction to carry hero eyebrow or CTA literals from the mockup or component library into `props`.

Also seen: the `targeted` route bundles `targeted/apply-change` and `targeted/missing-slots`, and handoff validation requires the inputs of both (`path`, `spec_path`, `content_path`, `ia_path`, `design_system_path`, `output_path`), even for a one-file prop edit.

## Location
`_shared/schemas/section-shape-contract.ts` (hero, cta), `dev-build-astro/kit/contracts.md` section G, `dev-build-astro/subroutines/finalize/content-extraction-finalize.md` Step 4.1, and design-create-compositions `build/template-composition` and `build/page-composition`.

## Reproduction
Run the Stopsol SERVICE family extraction. It halts on hero eyebrow on the first page. With eyebrow fixed, finalize Step 4.1 would halt on hero `ctaText` for all 21 service pages.

## Expected behavior
Required fields match what the approved design renders, and the stage that owns each value produces it. Eyebrow is optional, because the design may have none. Compositions carry approved CTA literals (button text and target) into `props` for heroes and CTA sections whose writer copy has no link.

Local fix in Stopsol: removed `eyebrow` from hero `required_fields`, section G and finalize Step 4.1. The `fail-custom-hero-eyebrow-empty` fixture became `pass-custom-hero-no-eyebrow`. `kit/emdash/block-map.json` was regenerated (eyebrow `required: false`), and `scan-section-shape-alignment.test.ts` T01b and `emdash-kit/block-map.test.ts` were updated. The CTA props were added to the SERVICE template through a direct-mode `design-create-compositions` targeted handoff (hero and form: "Pošaljite upit" → `#kontakt`).

## Urgency
Blocks extraction and finalize on any site whose design has no hero eyebrow or whose CTAs live in components. Workaround: a targeted compositions run that adds props by hand.

## Source: Tamdoma/tamdoma-framework#157
# CUSTOM N:1 slicing halts on props-only sections that must still declare content_source

Source: Tamdoma/tamdoma-framework#157
URL: https://github.com/Tamdoma/tamdoma-framework/issues/157

Unverified intake.

## Observation
dev-extract-batch halted the homepage with `N1_SOURCE_UNRESOLVED`. The composition has two sections with `content_source: "zasto-stopsol"`:
- order 2 `comp-section-brojke`, shape `stats`. All of its data is in `props.stats`.
- order 3 `comp-section-zasto-stopsol`, shape `list-items`.

The stats band takes nothing from the writer page. It still has to declare `content_source`, because design-create-compositions `kit/contracts.md` rule 13 requires exactly one content authority per section. That declaration turns the source into an N:1 group. N:1 slicing (dev-build-astro `kit/contracts.md` Section C, `phases/content-extraction.md` Step 3 item 9, `scripts/verify-composition-coverage.js`) then needs `props.eyebrow` or `props.heading` matching an H3 on every consumer. The stats band has neither, so extraction halts.

The composition validator does not catch this. It surfaces only at data extraction.

The vocabulary manifest records `consumerCountByPage: { homepage: 2 }` for the source.

## Location
- dev-build-astro content-extraction and verify-composition-coverage.js.
- design-create-compositions content authority rule.
- Stopsol, phase development-data-extraction, `custom/homepage.json`, 2026-10-05.

## Reproduction
1. Write a CUSTOM composition with a section whose props supply every required field of its shape (e.g. `shape: stats` with `props.stats`).
2. Give it the same `content_source` as another section.
3. Run content extraction or verify-composition-coverage.js.

## Expected behavior
A section whose props supply every required field of its shape (`required_fields` in section-shape-contract.ts) takes no writer slice. It is not counted as an N:1 consumer and gets no data entry. If one real consumer is left, the source uses the bare key.

Applied locally in Stopsol:
- `propsSupplyRequiredFields` in `scripts/lib/composition/section-contract.js`, used by verify-composition-coverage.js grouping and the expected-entry check.
- Rule text in `kit/contracts.md` Section C, content-extraction, page-assembly, and the composition-validator `consumerCountByPage` rule.
- Fixture `n1-content-source-fixtures/pass-n1-props-only-consumer`.

## Urgency
It blocks data extraction for any CUSTOM page with a props-only band, such as a stats band carried from the mockup. Workaround: the local framework patch above.

## Source: Tamdoma/tamdoma-framework#163
# Finalize hero gate: hero-minimal not recognized, CTA required where no source exists, extraction skips hero projection

Source: Tamdoma/tamdoma-framework#163
URL: https://github.com/Tamdoma/tamdoma-framework/issues/163

Unverified intake.

## Observation
`dev-build-astro` finalize Step 4.1 (`subroutines/finalize/content-extraction-finalize.md`, `kit/contracts.md` §G) halted the data-extraction-finalize phase with 16 failures on 7 pages:

1. `HERO_REQUIRED_ABSENT` on kontakt and 404. Their hero key is `hero-minimal` (the writer section marker), and Step 4.1 only matched `hero` and `hero--*`. Local fix in Stopsol: match any `hero-<suffix>` key.
2. The extraction batches did not project the hero per the section-shape-contract hero row on termo-staklo, vrste-stakla, o-nama and kontakt. The first paragraph after the H1 stayed in `blocks` instead of `subheadline`, and the trailing CTA link line stayed in `blocks` instead of `ctaText`/`ctaHref`.
3. The homepage custom hero was extracted with component prop names (`tagline`, `primaryCtaLabel`, `primaryCtaHref`) instead of the contract names (`subheadline`, `ctaText`, `ctaHref`).
4. §G requires `ctaText`/`ctaHref` for every `core` and `service` hero. On reference, kontakt and 404 neither the writer page nor the composition carries a hero CTA, and the approved design shows none, so the gate cannot pass without invented copy. The writer also labels 404 as `page_type: service`.

Workaround used: finalize ran `targeted/missing-fields` from the writer pages, and an operator override accepted the missing CTA on the three pages without a source.

## Location
Stopsol, blueprint local-business-website, phase development-data-extraction-finalize (32), 2026-10-05. Files: `dev-build-astro/subroutines/finalize/content-extraction-finalize.md` Step 4.1, `dev-build-astro/kit/contracts.md` §G, `_shared/schemas/section-shape-contract.md` hero row, `phases/content-extraction.md`.

## Reproduction
Writer pages with a `hero-minimal` section marker, or `core`/`service` pages whose hero has no CTA link, run through extraction and finalize. Every time.

## Expected behavior
The gate finds hero entries by role, not exact key. Extraction projects subheadline and CTA per the contract. The CTA requirement follows what the composition or writer page actually supplies, or the composition step must supply hero CTA props for these page types.

## Urgency
Blocks phase 32. Workaround: targeted repair plus an operator override.

## Source: Tamdoma/tamdoma-framework#165
# Content extraction drops the section H2 when H3 items follow it directly

Source: Tamdoma/tamdoma-framework#165
URL: https://github.com/Tamdoma/tamdoma-framework/issues/165

Unverified intake.

## Observation
In the service family data (dev-build-astro content extraction), a feature-list section keeps its H2 only when something sits between the H2 and the first H3. In low-e, troslojno and staklena-vrata, an `<!-- anchor: ... -->` comment follows the H2. The H2 becomes a titled intro block (`{heading: "<H2>", content: "<!-- anchor: ... -->"}`). In ogledala `service-variants`, float-staklo `variants-links` and secenje `vangabaritno-secenje`, the H3 items follow the H2 directly. The H2 ("Vrste ogledala", "Parsol i satinato", "Vangabaritno sečenje preko 3m i transport") is lost entirely, and only the H3 items are stored.

Downstream, `SectionFeatureList` throws `SECTION_TITLE_MISSING` without a title. Page assembly (dev-assemble-batch) therefore skipped all three sections and logged them as residue. Foundation verify (`verify/content-extraction-coverage`) passed because the section was non-empty, so it did not catch the lost heading. Anchor comments are also stored as block content.

The operator fixed the data by hand by adding the H2 verbatim as an intro block. All three sections now render.

## Location
Stopsol, blueprint local-business-website, phases development-data-extraction (31) and development-page-assembly (35), 2026-10-05. Data: `website/src/data/service/{ogledala,float-staklo,secenje}.json`. Subroutine: `dev-build-astro/subroutines/phases/content-extraction.md` (service family script and batch).

## Reproduction
A writer section of the form `## Title` followed directly by `### Item` subsections. Every time.

## Expected behavior
Every section H2 is projected to the section heading (or a titled intro block) whatever follows it. Coverage verify flags a missing section heading. Anchor comments are not stored as content.

## Urgency
Sections silently disappear from built pages. Workaround: a hand data fix.

## Source: Tamdoma/tamdoma-framework#171
# Composition background vocabulary cannot express component-owned brand bands, so Check 16 forces a wrong fix

Source: Tamdoma/tamdoma-framework#171
URL: https://github.com/Tamdoma/tamdoma-framework/issues/171

Unverified intake.

## Observation
The composition contract (`design-create-compositions/kit/contracts.md:81`) allows only `bg-surface-base`, `bg-surface-card` or `bg-surface-elevated` as a section background. The Stopsol SERVICE template sets `bg-surface-elevated` for page-hero and cta-contact-form. In this project that token is `#222222`. The built components from the approved component library render a dark brand teal (`SectionPageHero` uses `bg-primary-950`, `SectionCtaContactForm` uses `bg-brand-accent`) and take no background prop.

verify-astro-architecture Check 16 (`scripts/lib/architecture/composition-checks.js:221-233`) then requires the literal class string in the dynamic route file. That is a substring test that only covers templates. Custom pages declare the same background and are not checked. The two available fixes are both wrong: rendering the token turns service heroes grey and breaks consistency with every other page, and adding the string without rendering it only fools the check.

## Location
design-create-compositions composition contract, dev-build-astro Check 16. Stopsol, phase development-page-assembly-finalize, 2026-10-05.

## Reproduction
Use a component library whose hero or CTA bands own a brand color outside the 3 surface tokens, then run strict architecture verification on a template route. Always.

## Expected behavior
The composition background describes what the component actually renders, or the check validates the rendered surface rather than a string in the route file, applied the same way to custom and template pages.

## Urgency
Blocks strict Check 16. Workaround: operator accepted the finding as an override and kept the approved teal bands.

## Agent findings
- Root: required-ness set at a stage that does not own the value; shape detection private to the extractor (A).
- Shape contract: section-shape-contract.ts:3-18,73-78,103-108; extract-template-family.ts:213-221,353-354,438-445 (B R04).
- Point fixes without a fork: #165 H2 kept (splitUnits :196-209), hero by role, H1 kept, Check 16 substring, #153 plus compute-content-batch-assignments.md:86 (A,B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
