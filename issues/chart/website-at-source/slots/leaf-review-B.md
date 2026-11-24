# Leaf review, slot B

Read 2026-11-23 at HEAD `cd021adb3d`. `FW/` = `.claude/skills/`, `T/` = `.claude/hooks/tests/`, `W722` = the `writers-write-full-unique-pages` draft.

## Job 1: page-copy `## Taken`

- J1 (2a) The rule list has no placement clause. The 14 deleted steps are the only HEAD text that says "Insert links from `inputs.internal_links`". HEAD `writer-brief.md` § 7 says only "Real links only: routes from the manifest or the internal links map". `W722` brief adds to § 7 "the names rule" only. Consequence: no file tells the writer to place the links. Fix: add "place every `inputs.internal_links` entry, in its `section` when named, at `href` else `to_route`" to the 2a rule, or name the #721 line that holds it.
- J2 (2a) The "points to the parent page" wording is a binding decision in `W722` design, town-pages Taken point 2: "with a pointer to `parent_route`". Rewording the brief leaves two binding lines that disagree. Fix: a correction in writer-follows-spec `forks/town-pages.md`, copied into the design.
- J3 (2a) `W722` design correction 2a lets these repeat across a batch: "the hero CTA line, the spec's internal link anchors and verbatim client-fact text". That treats anchors as literal text, against the hint rule. Fix: drop the anchors from the exception.
- J4 (2a) `W722` design keeps "Open for the plan: its anchor text source, which must be a render-ready IA label" for the added parent link. Under the hint rule nothing renders it. Fix: close it as the IA name, a hint.
- J5 (2a) `W722` owns `location-page.md` and `custom-page.md`. The join adds 11 national and ecommerce unit files, `core-homepage.md` and `kit/templates.md`, which its local synthetic run never exercises. Fix: add them to owned surfaces and say the `T/fixtures/client-voice-spine/ecommerce` writer recordings go stale in content.
- J6 (1a) "Heading Hierarchy (H1-H6)" in `FW/test-audit-technical-seo/libraries/on-page-elements-guide.md` is a validation checklist (Check and Severity tables). `SKILL.md` `context_loading` also loads that guide on the validation, crawl and `finalize/audit-merge` targets. Consequence: a writing rule there reads as an audit criterion for a live site. The same guide's "Meta Mapping Deliverable", "Mapping Guidelines" holds the title and description writing rules and no H1 block. Fix: put the rule there.

## Job 2: leaf drafts

### h1-family-rule

- H1 `brief.md` criterion 3: "A planner run on the Buffalo inputs writes family H1s that follow the rule... the paid re-record... is cut at handoff". It depends on a denied paid launch. The recording the leaf has shows the defect (probe: 16 of 16 town H1s in `T/fixtures/ia-spine/seo-planning/buffalo/output/meta-mapping.md` share one form). Fix: delete it and state what stays unproven.
- H2 `design.md` "Open for the plan: confirm the on-page elements guide is injected". Answered: `SKILL.md` `context_loading.targets.subroutines` lists it for all three `planning/*meta-tag-generation` targets. Close it.
- H3 `design.md` owned surface "`check-seo-plan.ts`'s test". The script has no own test file. Its cases are `seoCheck` and `expectSeoRefusal` in `T/ia-spine.test.ts`. The gate needs a page plan, wireframes and business folder, so "the committed mappings" means only the ia-spine planning sets. Fix: name the file and the sets.

### composer-picks-photos

- C1 `brief.md` criterion 4: "The paid recorded run is cut at handoff". No run or recording exists where a batch composer saw a pool. Fix: delete it and state what stays unproven.
- C2 Criterion 2 needs Buffalo's compositions, website data and photo bytes committed (`assign` records byte hashes), names a count (283) and ends "or Open for the plan". Criterion 1 already proves the behavior. Fix: delete it.
- C3 The photo map is `.spec/shared/business/media/web/photo-map.json` (`photo-intake-optimizer.ts` `PHOTO_MAP_REL`) and the notes file is in the same business folder. `.claude/hooks/pretool/pretool-read.ts` blocks a subagent read of a business file no live window declares (`business-read-undeclared`). `design.md` names the guard and gives no decision. Consequence: criterion 3 passes while the worker's read is blocked. Fix: an `Open for the plan:` on how the unit declares both paths, and criterion 3 states the guarded read succeeds.

### gallery-any-trade

- G1 `brief.md` criterion 2: "own test over Step 2.6c's script, or Open for the plan if the step is prose only". It is prose only: `extract-unit-specs.md` "Step 2.6c" is text and YAML examples. One precondition sentence covers the gallery and the grid. Fix: model-choice form, the reviewing seat reads the step, and What says the sentence is split per section.
- G2 Criterion 3 "No framework contract, validator, schema or fixture reads `mediaSource`". Committed recordings hold the word (`T/fixtures/composition-spine/recordings/finalize/output/_composition-notes.md` and recorded transcripts). Fix: scope it to contracts, validators and kit fixtures.

### family-image-prose

- F1 `design.md` "both edit `template-composition.md` in different lines" is false. The file has one `by_page` line ("When the writer pages name per-member images for a slot"), and composer-picks-photos rewrites it ("`by_page` (template) from map `output_path` values"). The new sentence "the composer chooses each member's image" is also untrue in batch until that leaf lands, since batch template units carry no photo input. Fix: move this line into composer-picks-photos. This leaf keeps the four prose deletions.
- F2 `brief.md` criterion 2 is proven by "the existing `image-slot-assignment.test.ts`" cases on code the leaf does not change. It is true before the leaf. Fix: delete it.

### site-chrome-once

- S1 `brief.md` criterion 4 and the owned surface "the contact popup pattern". No such file exists in `FW/dev-build-astro/kit/`, and no skill file names a contact popup (grep, 0 hits). The form value source is open in `design.md`. The criterion cannot be met within ownership. Fix: name the kit file the leaf creates and the field it reads, or move the popup line to exclusions with an owner.

### offices-from-records

- O1 `brief.md` "(`recordRows`, `recordSources`, `factBullets`) moves to `_shared`". `recordRows(run: RunData)` loops `run.plan.offices` and returns `EvidenceRow`, both audit types (`FW/test-audit-live-site/scripts/evidence/records.ts`). The new script loops `locations/*/`. Consequence: `_shared` gains audit types. Fix: move `factBullets` and `gbpOffices` only.

### link-style-rule

- L1 `design.md` owned surface "`dev-build-astro` `app.css` template". None exists. `tailwind-setup.md` step 2 has the session write `src/styles/app.css` from prose. Criterion 1's own test has no file for the build half. Fix: put the rule in a kit CSS file the build imports, as `pattern-motion-styles.css` is, and test that file and the mockup template.

### one-mobile-nav

- M1 Two consumers are missing, so criterion 2 fails on prose: `FW/dev-build-astro/libraries/content-separation-patterns.md` (navigation example with `"mobile": { "strategy": "accordion" }`) and `libraries/typed-nav-rendering.md` ("renders the same data source with native `<details>/<summary>` accordions").
- M2 Criterion 1 "or Open for the plan if none exists". One exists: `FW/dev-build-astro/test/mpa-navigation/playwright.config.ts`. Close it.

### shape-membership

- W1 `design.md` "Open for the plan: run the composition-spine recordings' compositions through the new refusal... fixing fixture maps". Probe over 16 committed `_component-map.json` files: 13 of 15 hero components do not declare `hero`. Example: `T/fixtures/internal-gate-function/recordings/fidelity/project` has `comp-section-hero: ["section-intro"]`. Editing a recorded map is hand-patching a recording, which standing design refuses, and a re-record is paid. Fix: settle at charting which maps are recordings, and scope the refusal or list each as a `by: standing` re-record.
- W2 `design.md` "`scan-section-shape-alignment.ts` (`requiresConsumesShape`)". That function is in `verify-mockup-fidelity.js`. The scan's rule is `validateComponentEntry` in `.claude/hooks/scripts/scan-section-shape-alignment.ts`, which scans framework fixture cases, not a consumer's compositions.
- W3 `brief.md` "The components step receives the block-shape labels of every member of each stem". No criterion covers it and no producer is named. Fix: add a criterion or an exclusion with an owner.
