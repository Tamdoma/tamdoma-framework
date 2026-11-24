# Fork notes, slot C (page-data-by-script / derivation-inputs, 2026-11-24)

---

## Q1. Where does each bound prop's kind come from?

### Pick, reason, and cost

**Pick:** **(d) Composer writes `kind` on each `{ ref }` entry in `binding.props`, drawn from one closed `PropKind` enum defined in `.claude/skills/_shared/schemas/section-shape-contract.ts` (validated by Gate 12 `check-candidate-bindings.js`).**

**Reason:**
- **Earliest producer (signpost 1a):** `design-create-compositions` is the earliest step that knows which visual slot a section renders. On Buffalo, even a **single component** changes collection shape per section (`comp-section-services-grid` runs in pest-card mode on `homepage.json` with `{ title, href, description }` and in grouped link-tile mode on `services.json` with `{ heading, items: [{ title, href }] }`; `comp-section-feature-blocks` runs in H3-card, bold-lead-card, or plain-checklist mode). Only the per-section binding has that information.
- **One executable definition (signpost 3a):** Placing the closed `PropKind` enum and each kind's schema (accepted markdown forms, emitted JSON structure, required item fields, leaf copy/link/structure roles) in `_shared/schemas/section-shape-contract.ts` gives Gate 12 (`check-candidate-bindings.js`), the derivation script, `check-review-edit.ts`, `verify-composition-coverage.js`, `render-paragraph-coverage/data-extractor.ts`, and `generate-emdash-block-map.ts` one imported contract with no second schema module.
- **Eliminates Q2 as a separate knob:** Distinct collection kinds (`card-list`, `linked-card-list`, `ordered-steps`, `faq-list`, `quote-list`, `label-value-list`, `checklist`, `link-tiles`, `grouped-links`, `prose-units`) make `#837` (body required vs title-only by design) a property of `PropKind` itself.

**Cost:**
- Changes `design-create-compositions` model-facing guidance and Gate 12 (`check-candidate-bindings.js`), so `composition-spine.test.ts` stage 2 must be re-recorded alongside stage 10 in `page-data-spine-rerecord` (1 extra paid session inside `paid_budget`, already behind N3 per `forks/before-n3.md`).
- Buffalo's 2026-11-19 working-tree compositions have bare `{ ref }` bindings without `kind`, so the committed Buffalo test snapshot needs a one-time mechanical `kind` backfill verified against Buffalo's rendered site rather than runtime fallback code in production (signpost 8a: new walks only, no migration code).

### Rejected options

- **(a) Extend `SECTION_SHAPE_VOCABULARY` / `SECTION_SHAPE_BY_ROLE` with a kind per `(role, field)`:** Fails on real Buffalo data. Across Buffalo's 16 composition files, **324 of 569 bound props (57%)** are absent from `SECTION_SHAPE_BY_ROLE[shape].fields` (39 distinct `shape.prop` misses including `body-prose.items`, `child-listing.groups`, `related-links.items`, `cta.formTitle`, `list-items.intro`). More fundamentally, `(role, field)` is genuinely polymorphic: `list-items.items` carries quotes (`comp-section-testimonials`), titled cards (`comp-section-trust-signals`), checklists/H3 groups (`comp-section-feature-blocks`), label-value pairs (`comp-section-location-details`), season cards (`comp-section-local-pests`), and office records (`comp-section-office-directory`); `child-listing.items` carries linked cards with descriptions (`services-grid`) AND descriptionless town link tiles (`service-area-map`). Splitting the 13 roles into component-specific roles would also pollute `generate-emdash-block-map.ts`, which maps `SECTION_SHAPE_VOCABULARY` rows 1:1 to EmDash CMS block types.
- **(b) Read the bound component's `Props` type from the component file:** Fails on three independent grounds:
  1. *Timing:* `.claude/workspaces/website/blueprints/local-business-website.md` (`phases` frontmatter) runs `development-component-build` `parallel-with: development-data-extraction`; `.spec/.../design/components/buffalo-exterminators/` contains `_component-map.json` and `_component-library.html`, no `.astro` files. `check-review-edit.ts` also runs before component build.
  2. *Parser:* `.claude/skills/_shared/libraries/component-loader/index.js` (`loadComponentProps`) returns `null` on **21 of 22** Buffalo site components because it rejects `interface Props extends SectionEntryProps` and discriminated-union `type Props = (Shared & ...) | ...`.
  3. *Type erasure:* Even with a full TS resolver, Buffalo's components (`SectionTrustSignals`, `SectionLocalPests`, `SectionServicesGrid`, `SectionServiceAreaMap`, `SectionLocationDetails`, `SectionTextUnits`) type `items?: Item[]` or `ItemRecord[]` (`Item = string | ItemRecord` with 15 optional fields), which erases the distinction between titled cards, link tiles, quotes, and checklists.
- **(c) A new schema module with a prop-name-to-kind table (today's draft):** Violates signpost 3a (adds a second schema beside `_shared/schemas/section-shape-contract.ts`) and breaks on prop-name polymorphism (`items` alone carries 7 distinct item shapes across 59 Buffalo bindings; `content` carries plain prose, H3 legal bodies, and form intros across 88 bindings).

### Evidence

- **Practitioner (direct measurement, 2026-11-24):** Scripted audit over Buffalo working tree `.spec/workspaces/website/deliverables/design/compositions/buffalo-exterminators/{custom,templates}/*.json` (HEAD `6159d9942`) against framework main `cd021adb3d` `_shared/schemas/section-shape-contract.ts`: 569 bindings across 23 prop names, 0 unknown shapes, 245 `SECTION_SHAPE_BY_ROLE` field hits vs 324 misses (39 distinct `shape.prop` pairs).
- **Practitioner (direct measurement, 2026-11-24):** `loadComponentProps` (`.claude/skills/_shared/libraries/component-loader/index.js`) over all 22 Buffalo site components referenced by compositions (`website/src/components/`): 1 parsed (`SectionClientGallery.astro`), 21 returned `null`. Component library dir `.spec/.../design/components/buffalo-exterminators/` holds no `.astro` files.
- **Practitioner (direct read, 2026-11-24):** Buffalo `website/src/utils/section-content.ts` (`Item = string | ItemRecord`), `website/src/data/pages/{homepage,services,contact}.json`, `website/src/data/service-location/{ticks,rodents}.json`, and `.spec/.../design/components/buffalo-exterminators/_component-map.json` (`comp-section-feature-blocks`, `comp-section-services-grid` multi-mode notes).
- **Practitioner (direct read, 2026-11-24):** Framework `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts`, `scripts/lib/composition/section-contract.js`, `_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`.
- **Operator (2026-11-22 / 2026-11-23):** `forks/signposts-2026-11-23.md` (`## Taken`: 1a, 3a, 8a); `forks/seed-806.md`, `seed-826.md`, `seed-837.md`.

### Pitfalls and removals

1. **Composer omits `kind` or invents an off-enum string.** *Removed by part of the option + done-criterion:* Gate 12 (`check-candidate-bindings.js`) imports the closed `PropKind` enum from `_shared/schemas/section-shape-contract.ts`, emits `binding-invalid` when any `{ ref }` prop lacks a valid `kind`, and validates the writer markdown against that kind's grammar at composition time.
2. **Literal props forced to carry redundant `kind`.** *Removed by part of the option:* Require `kind` on `{ ref }` bindings only; `{ literal }` values are already typed JSON checked against component props.
3. **Structured multi-field items (`comp-section-office-directory` with `{ name, href, address, phone, phoneHref, hours, rating }`, or `comp-section-tv-appearances`) fail to fit 2-field item kinds.** *Removed by probe before handoff:* Inspect Buffalo's `contact.md` (`location-details`) and `about-us.md` (`tv-appearances`) writer markdown against the candidate closed `PropKind` list before finalizing the enum, so every Buffalo section maps cleanly with no catch-all escape hatch.
4. **Adding `PropKind` to `_shared/schemas/section-shape-contract.ts` breaks `section-contract.js`'s Babel AST scrape or `generate-emdash-block-map.ts`.** *Removed by done-criterion:* Replace the Babel AST scrape in `section-contract.js` with a direct import (or preserve the `SECTION_SHAPE_VOCABULARY` AST shape) and prove `generate-emdash-block-map.ts --check` passes.

### Question the fork should ask but does not

Once every `{ ref }` prop carries an explicit `PropKind`, what does `section.shape` (the 13-role label) still own — only EmDash CMS block-type selection, or should `section.shape` be derived/retired to prevent a second definition that can disagree with `binding.props[].kind`?

---

## Q2. Which declared field decides that a collection item needs a body (#837)?

### Pick, reason, and cost

**Pick:** **The binding's `PropKind` (from Q1's closed enum in `_shared/schemas/section-shape-contract.ts`), where each collection kind declares its required item sub-fields and accepted markdown forms (`requiresBody` is a property of the kind, not a separate field).**

Specifically, the closed collection kinds partition into:
- **Body-required kinds:** `card-list` (`{ title, description }`), `linked-card-list` (`{ title, href, description }`), `ordered-steps` (`{ step, title, description }`), `faq-list` (`{ question, answer }`), `quote-list` (`{ quote, attribution }`), `label-value-list` (`{ label, value }`). On these, a plain bullet with no structural title/body split halts as a copy-shape misfit naming writer file and line; H3 units bound to them produce one item per H3 with its full body intact (nested bullet lists included, never flattened into top-level cards).
- **Title/label-only-by-design kinds:** `checklist` (`string[]`), `link-tiles` (`{ title, href }[]`), `grouped-links` (`{ heading, items: { title, href }[] }[]`). On these, plain bullets or bare markdown links fit without halting.

**Reason:**
- **One executable contract (signpost 3a):** The same `PropKind` table in `_shared/schemas/section-shape-contract.ts` drives composer Gate 12 (`check-candidate-bindings.js`), derivation, `check-review-edit.ts`, and render coverage.
- **Matches Buffalo's actual design split:** Distinguishes `services-grid` pest cards (`linked-card-list`, body required) from `service-area-map` town tiles (`link-tiles`, no body) and `feature-blocks` plain checklists (`checklist`, `string[]`), and catches all 39 `#837` title-only sentence cards (`ticks.json` `pest-signs`, `rodents.json` `trust-signals`) structurally with zero word-count heuristics.

**Cost:** Depends on Q1 option (d): the composer must pick the exact collection kind (e.g. `card-list` vs `checklist`, `linked-card-list` vs `link-tiles`) per section binding.

### Rejected options

- **Using `SECTION_SHAPE_BY_ROLE` (`list-items` `fields` / `required_fields`):** `list-items` declares `items[].title` and `items[].description` with `required_fields: []` and covers body-required trust cards, plain checklists, quotes, and label-value pairs alike. Making `description` mandatory on `list-items` breaks title-only lists by design; keeping it optional lets `#837` ship.
- **Reading `itemFields` from component `interface Props`:** Buffalo's card and tile components (`SectionTrustSignals`, `SectionLocalPests`, `SectionServicesGrid`, `SectionServiceAreaMap`, `SectionLocationDetails`) type `items?: Item[]` (`Item = string | ItemRecord`, all fields optional), so `itemFields` is empty for all of them — and `.astro` files do not exist at composition/review time.
- **Adding a standalone `requires_body: boolean` flag on sections or bindings:** Introduces a second independent knob beside `shape` / item shape (violating signpost 3a) and still fails to distinguish `href`-required `link-tiles`, `attribution`-required `quote-list`, and `answer`-required `faq-list`.
- **Word-count or sentence heuristic on bullets (e.g. 7+ words without description):** Arbitrary threshold — misses short sentence cards ("We answer 24/7.") and falsely halts long checklist items or link labels.

### Evidence

- **Practitioner (direct read, 2026-11-24):** Buffalo `website/src/data/pages/homepage.json` (`services-grid` `{title, href, description}` vs `service-area-map` `{title, href}` vs `location-details` `{label, value}` vs `testimonials` `{quote, attribution}`), `pages/services.json` (`groups` `{heading, items: [{title, href}]}`), `service-location/ticks.json` (`pest-signs`), `service-location/rodents.json` (`trust-signals`), and `_component-map.json` `comp-section-feature-blocks` notes.
- **Practitioner (direct read, 2026-11-24):** Framework `.claude/skills/_shared/schemas/section-shape-contract.ts` (`list-items`, `child-listing`, `related-links`), `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (`splitTitleDescription`), `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (caller of `splitTitleDescription`).
- **Operator (2026-11-22 / 2026-11-23):** `forks/seed-837.md`, `INTAKE.md` (`Source: Tamdoma/tamdoma-framework#837`), `forks/page-data-design.md` (2026-11-24 charting observation: 39 title-only sentence items on main).

### Pitfalls and removals

1. **False splits on mid-sentence em-dash (`—`):** `section-contract.js` `splitTitleDescription` matches `/^([^:—]+)[:—]\s*(.+)$/`, so a plain sentence bullet like *"We inspect attics, basements, and crawlspaces — anywhere rodents hide."* falsely splits into a title and description instead of halting as a `#837` misfit. *Removed by part of the option + done-criterion:* On body-required bullet items, accept only `**Lead** rest` (optional `:`/`—`/`-` after `**`) or `Title: rest` (never splitting an unbolded plain sentence on mid-sentence `—`, or requiring the left side before `—` to carry no comma/sentence punctuation); add a negative fixture with a mid-sentence `—` proving it halts as a copy-shape misfit.
2. **Breaking `check-extracted-entries.js` before `remove-agent-extraction`:** `check-extracted-entries.js` imports `splitTitleDescription` expecting `{ title, description: '' }` (not a throw). *Removed by part of the option:* Implement the strict `PropKind` parser in `_shared/schemas/section-shape-contract.ts` and leave `splitTitleDescription` untouched until `check-extracted-entries.js` is deleted.
3. **Flattening H3 groups whose body is a nested list (or rejecting them as two collection forms):** *Removed by done-criterion:* Specify and test both cases: H3 units bound to `card-list` keep their whole body (nested bullet list included) inside one item; H3 units whose children are child items bound to `grouped-cards` / `grouped-links` emit `{ heading, items[] }` groups.

### Question the fork should ask but does not

Should Gate 12 (`design-create-compositions/scripts/check-candidate-bindings.js`) run the same `PropKind` body-fit check over the writer pages at composition time, so a composer binding a plain bullet list as `card-list` instead of `checklist` fails at composition rather than waiting for the build? (Under `#837`'s lock "Fix it at the step that makes the defect" and signpost 3a, yes.)

---

## Q3. How does the derivation find the status pages and know which status routes are planned?

### Pick, reason, and cost

**Pick:** **Put planned status pages in the one writer census (`manifest.yaml` `units[]`) and secondary list (from `route-facts.yaml` via `write-content` prep and `page-planner.md`), detect status units via `kit/nonindexable-archetypes.json` (`route` terminal segment, excluding `/404`), verify completeness against `route-facts.yaml` at derivation time AND fail closed in `generate-status-pages.mjs` when root `/thank-you` or `/form-error` data is absent.**

Concretely:
1. **Discovery (one home, signpost 1a):** In new walks (signpost 8a), `write-content` prep (`extract-unit-specs.md` + `init-manifest.md`) creates specs and `manifest.yaml` `units[]` rows for planned utility/status routes in `route-facts.yaml` (`/thank-you`, `/form-error`) — closing the pre-#718 gap Buffalo's own `thank-you.md` Handoff Notes recorded. `page-planner.md` includes them in `secondary_pages.pages` (`_secondary-units.txt`), so `family-membership.ts check` keeps every authored page in one closed partition. The derivation never scans `custom-pages/` by hardcoded path; it reads `manifest.yaml` `units[].path` and identifies status units by matching `unit.route` against `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json` (`segments`, excluding `/404`).
2. **Planned-route oracle (two boundaries, zero duplicate lists):**
   - *At derivation time:* Pass `--route-facts <route-facts.yaml>` (earliest producer, written at wireframing — exists before writing, composition, extraction, and build). Every route in `route-facts.yaml` whose terminal segment matches `kit/nonindexable-archetypes.json` (excluding `/404`) must have a writer manifest unit and file on disk, else the derivation halts naming the missing unit/route.
   - *At status-page emission time (`generate-status-pages.mjs`):* Keep `STATUS_COPY` **only** for `/404` (`target.rel === 'src/pages/404.astro'`) and un-authored offer receipts (`target.rel !== 'src/pages/thank-you.astro' && target.rel !== 'src/pages/form-error.astro'`). Remove `STATUS_COPY['form-error']`. If `forms` requests root `src/pages/thank-you.astro` or `src/pages/form-error.astro` and `src/data/pages/{thank-you,form-error}.json` does not exist, `generate-status-pages.mjs` halts (`STATUS_DATA_MISSING:<route>`) instead of seeding placeholder copy — catching any site whose `route-facts.yaml` forgot a status route when forms exist.
3. **Output shape & `meta` fallback:** The framework's fixed status archetype binding emits the exact `StatusPanel.astro` contract (`meta: { title, description }`, `hero: { eyebrow?, title, lead }`, `block: { heading, body }`, `home`, `homeHref?`), populating `home` and `homeHref` from the hero's onward link (`/` on `thank-you.md`, `/contact` on `form-error.md`). When `--meta-lookup` has no entry for the status route, `meta.title` falls back to the writer page's H1 and `meta.description` to its first lead sentence (overridden verbatim by `--meta-lookup` when present), so `generate-status-pages.mjs` never skips with `STATUS_PROP_UNSATISFIED`.

**Reason:** Preserves the writer-manifest census invariant (no folder scan), reuses existing artifacts (`route-facts.yaml`, `manifest.yaml`, `kit/nonindexable-archetypes.json`) under signposts 1a and 3a, works at extraction time before `form-keys.yaml`/`forms.yaml` exist, and matches Buffalo's verified `StatusPanel.astro` and `thank-you.json` 1:1.

**Cost:** Requires adding `SECONDARY` utility status-page spec/manifest generation to `write-content` prep (`extract-unit-specs.md` / `init-manifest.md`) and `page-planner.md`, and adding the two missing rows to the Buffalo snapshot's `manifest.yaml` and `_secondary-units.txt` (matching Buffalo's own Handoff Notes).

### Rejected options

- **Hardcoding `custom-pages/thank-you.md` and `form-error.md` outside `manifest.yaml`:** Breaks `family-membership.ts`'s single-census rule ("folder names never decide membership"), creates a second discovery path, and cannot tell an intentionally form-free site from a missing planned status page.
- **Using `forms.yaml` or `form-keys.yaml` as the derivation's sole planned-status oracle:** `forms.yaml` is written in `finalize/forms-declaration` (after page assembly) and `form-keys.yaml` is written in `page-assembly-prep` (`prep/forms-provision`, after `data-extraction-finalize`), so neither exists when `content-extraction` runs.
- **Rewriting `StatusPanel.astro` and `generate-status-pages.mjs` to consume `data.sections.*` typed props:** Adds migration churn to `StatusPanel.astro`, `generate-status-pages.mjs` self-tests, and `test:lead-trigger` Playwright fixtures without removing any step.
- **Removing `STATUS_COPY['thank-you']` wholesale from `generate-status-pages.mjs`:** Breaks un-authored offer receipts (`/offers/a/thanks`, `/offers/b/thanks`, `generate-status-pages.mjs` self-tests A and G) which share `target.kind === 'thank-you'`.

### Evidence

- **Practitioner (direct read, 2026-11-24):** Buffalo `.spec/workspaces/website/deliverables/writing/pages/buffalo-exterminators/custom-pages/{thank-you,form-error}.md` (Handoff Notes explicitly state prep was not run pending `#718` and must create manifest entries for `/thank-you` and `/form-error`; `form-error.md` links `[Try the form again](/contact)`).
- **Practitioner (direct read, 2026-11-24):** Buffalo `.spec/workspaces/website/deliverables/architecture/evidence/buffalo-exterminators/route-facts.yaml` (`/thank-you` and `/form-error` both carry `page_role: utility`, `template_type: SECONDARY`, `stem: secondary`); Buffalo `website/src/components/StatusPanel.astro` (`data.hero`, `data.block`, `data.home`, `data.homeHref ?? '/'`); Buffalo `website/src/data/pages/thank-you.json`.
- **Practitioner (direct read, 2026-11-24):** Framework `.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json`, `scripts/generate-status-pages.mjs`, `subroutines/finalize/page-assembly-finalize.md` (`Step 8: Emit Status Pages`), `subroutines/prep/compute-batch-assignments.md` (`SCHEMA_FACTS_MISSING`), `SKILL.md` (`routes:` frontmatter showing `prep/forms-provision` runs in `page-assembly-prep`, after `data-extraction-finalize`), `.claude/skills/write-content/subroutines/units/custom-page.md` (Confirmation/Error rules).
- **Operator (2026-11-22 / 2026-11-23):** `forks/seed-807.md`, `forks/page-data-design.md` (`## Taken` Q5), `forks/signposts-2026-11-23.md` (`## Taken`: 1a, 3a, 8a).

### Pitfalls and removals

1. **Hardcoding `homeHref: '/'` loses `form-error.md`'s `[Try the form again](/contact)` link.** *Removed by done-criterion:* Status archetype binding extracts both `home` (link text) and `homeHref` (link target) from the hero's trailing link and proves `form-error.json` carries `homeHref: "/contact"`.
2. **Offer receipts (`offers/<slug>/thanks`) accidentally fail when `STATUS_COPY` is narrowed.** *Removed by part of the option + done-criterion:* Gate the `STATUS_DATA_MISSING` halt on root `src/pages/thank-you.astro` and `src/pages/form-error.astro`, keeping `STATUS_COPY['thank-you']` for non-root `thank-you` targets (`generate-status-pages.mjs` self-tests A, D, G, N stay green).
3. **`family-membership.ts` fails `UNASSIGNED_PAGE` on status units added to `manifest.yaml`.** *Removed by part of the option:* `page-planner.md` emits all `SECONDARY` routes from `route-facts.yaml` (legal + status) into `secondary_pages.pages` (`_secondary-units.txt`).
4. **Offer runs (`--landing-census --offer-slug`) have no `route-facts.yaml` and no `manifest.yaml` on disk.** *Removed by part of the option + done-criterion:* Add `--landing-census <dir> --offer-slug <slug>` to the derivation CLI using `family-membership.ts` `loadCensus`; `--route-facts` is website-lane only, and offer receipts remain un-authored `STATUS_COPY` unless authored.

### Question the fork should ask but does not

When a website has no forms (empty `form-keys.yaml` and no `/thank-you`/`/form-error` in `route-facts.yaml`), do `write-content` prep and the derivation both treat zero status routes as a clean pass?

---

## Q4. Which writers of `src/data` remain after the derivation owns page data, and what happens to each?

### Pick, reason, and cost

**Pick:** **Enforce strict single-owner partitions under `src/data/` by deleting every post-derivation page-data mutator, moving `site-chrome.json` logo lookup into `prep/shared-data-prepass` so `site-media-publisher.ts` `rewriteDataFiles` is deleted completely, keeping `image-prop-wiring.md` strictly for the satellite adapter, and separating framework authoring builds (build entry command) from committed-repo builds (`phases/rebuild.md`, deploy, handover -> plain `astro build`).**

Exact disposition of every writer and build caller:

1. **`site-media-publisher.ts` `rewriteDataFiles` -> DELETE COMPLETELY.**
   - *Why:* Page data images come from the derivation reading `public/site-media-map.json`. The only non-page file `rewriteDataFiles` ever needed to patch was `src/data/shared/site-chrome.json` `logo.src` (`prep/shared-data-prepass.md` `Step 5: Site Chrome Generation`, Logo resolution order item 1). Look at `dev-build-astro/SKILL.md` (`routes:` `data-extraction-prep` and `offer-data-extraction-prep`): **`phases/site-media-map` ALREADY runs immediately before `prep/shared-data-prepass`**, and Logo resolution order item 3 ALREADY resolves `logo.src` from `site-media-map.json`! Resolving item 1 through `site-media-map.json` in `shared-data-prepass` means `site-media-publisher.ts publish` writes ZERO bytes under `src/data/` (owning only `public/media/*` and `public/site-media-map.json`).
2. **`phases/image-prop-wiring.md` Step 5 -> FOLD WEBSITE/OFFER INTO DERIVATION; NARROW SUBROUTINE TO SATELLITE ONLY.**
   - *Why:* Website and offer `SectionImage[]` normalization (`slot`, `src`, `alt`, `source`, `treatment`, `width`, `height`, `candidates`, singular `image` alias, and `IMAGE_PROP_*` / `image-slot-assignment.ts check` guards) moves into the derivation pass. Remove `phases/image-prop-wiring` from `dev-build-astro/SKILL.md` `data-extraction-finalize` route. Keep `image-prop-wiring.md` only for its `Satellite Adapter` (`image_slots_path` set, `image-manifest-v1`), which has no website compositions or derivation pass (`test:image-prop-wiring` `satellite-page-slots` stays green).
3. **`phases/media-asset-integration.md` Steps 4, 4B, 5 (`heroImage`, `backgroundImage`, `galleryImages`) -> FOLD INTO DERIVATION; DELETE PAGE-DATA WRITES.**
   - *Why:* Passing `--media-manifest <path>` into the derivation (with the existing security/path validation and `treatment` passthrough) eliminates post-derivation writes to `src/data/`. Leaving Steps 4/4B/5 as a separate writer recreates `#835`'s two-writer defect and gets wiped out on the next build-entry derivation run.
4. **`phases/team-data-integration.md` Step 5 (`providers`) -> FOLD INTO DERIVATION (OR CANONICAL SHARED DATASET); KEEP STEP 6 (`src/data/shared/team-directory.json`).**
   - *Why:* Step 5 patches `src/data/locations/<slug>.ts` (stale `.ts` path!) after extraction, which the next derivation run would overwrite. Keep Step 6 writing `src/data/shared/team-directory.json` (shared-data owner, PII denylist + safe-path check preserved) and have the derivation read `src/data/shared/team-directory.json` (or `--team-data`) to populate location `providers` deterministically during derivation.
5. **Remaining legitimate `src/data/` writers (disjoint files, zero overlap):**
   - Derivation script -> all template family folders (`src/data/<family>/*.json`), custom pages, legal pages, and authored status pages (`src/data/pages/{thank-you,form-error}.json`), plus offer equivalents under `src/offers/<slug>/data/`.
   - `prep/shared-data-prepass` -> `src/data/shared/{navigation,site-chrome,meta-lookup,<projection>}.json` (plus `team-directory.json` when team data is bound).
   - `analytics/apply-config` -> `src/data/analytics.public.json`.
   - `generate-status-pages.mjs` -> `src/data/pages/404.json` and un-authored offer receipt JSONs only.
6. **Build callers -> EXPLICIT TWO-LANE BOUNDARY:**
   - *Framework authoring & verification phases* (`phases/build-verify.md`, `phases/post-build-gate.md`, `phases/whole-skill-default.md`, `finalize/page-assembly-finalize.md`, `parallel.md` `Selected-page rewrite`): invoke the one framework build entry command (`publish` -> `derive` -> CSP `write-policy.ts` -> `astro build`).
   - *Committed-repo builds without `.spec/` inputs* (`phases/rebuild.md` taking `project_path` alone for redirect-only rebuilds; `dev-cf-workers-deploy` `deploy-core.ts` & `unchanged-output.ts`; Cloudflare Workers Builds; client handover): run the site's plain `npm run build` (`astro build`) over committed `src/data/`.

**Reason:** Achieves literal one-owner-per-byte across all of `src/data/` (signpost 1a), removes whole steps instead of adding sync checks (`#826`, `#834`, `#835` locks), preserves satellite image wiring, and preserves committed-repo deploy/handover/redirect-rebuild flows.

**Cost:** Requires updating `prep/shared-data-prepass.md`, `phases/site-media-publish.md`, `phases/media-asset-integration.md`, `phases/team-data-integration.md`, `phases/image-prop-wiring.md`, `dev-build-astro/SKILL.md` (`routes:`), and pruning the obsolete `rewritten` assertions in `site-media-publisher.test.ts` and `media-intake-spine.test.ts` (a Signpost 5a net test reduction).

### Rejected options

- **Narrowing `site-media-publisher.ts` `rewriteDataFiles` to `src/data/shared/` instead of deleting it:** Keeps a second writer mutating `src/data/shared/site-chrome.json` solely because `shared-data-prepass.md` item 1 skipped the `site-media-map.json` lookup it already performs in item 3.
- **Keeping `media-asset-integration` Steps 4/4B/5 or `team-data-integration` Step 5 as post-derivation writers:** Re-introduces two writers on the same JSON files; every build-entry derivation run overwrites their fields, breaking `page-data-build-entry` criterion 1 and `#835`.
- **Forcing `phases/rebuild.md` or `deploy-core.ts` / `unchanged-output.ts` to call the derivation build entry command:** Breaks redirect-only rebuilds (`phases/rebuild.md` takes `project_path` alone), breaks `unchanged-output.ts` throwaway git worktree builds (`.spec/` is gitignored and absent), and violates `deploy-core.ts`'s `resolved package script must invoke astro build` preflight check.

### Evidence

- **Practitioner (direct read, 2026-11-24):** Framework `.claude/skills/dev-build-astro/SKILL.md` (`routes:` frontmatter: `data-extraction-prep` runs `phases/site-media-map` directly before `prep/shared-data-prepass`; `data-extraction-finalize` runs `media-asset-integration`, `site-media-publish`, `image-prop-wiring`, `team-data-integration`, `finalize/coverage`).
- **Practitioner (direct read, 2026-11-24):** Framework `prep/shared-data-prepass.md` (`Step 5: Site Chrome Generation`), `phases/site-media-publish.md` (`Step 2: What publish does`), `scripts/site-media-publisher.ts` (`rewriteDataFiles`), `phases/image-prop-wiring.md` (`Step 3: Resolve Sources` -> `Satellite Adapter`, `Step 5`), `phases/media-asset-integration.md` (`Steps 4, 4B, 5`), `phases/team-data-integration.md` (`Steps 5, 6`), `phases/rebuild.md` (`Input`, `Step 1`), `phases/build-verify.md` (`Pre-Build CSP Policy Compile`, `Step 1`), `dev-cf-workers-deploy/scripts/deploy-core.ts` (`INVALID_CONFIG`), `dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`buildAtCommit`).
- **Practitioner (direct read, 2026-11-24):** `.claude/hooks/tests/site-media-publisher.test.ts` and `.claude/hooks/tests/media-intake-spine.test.ts` (stage 6 `rewritten` assertions on `shared/site-chrome.json`, `pages/home.json`, `pages/landing.json`, `shot.json`).
- **Operator (2026-11-22 / 2026-11-23):** `forks/seed-835.md`, `forks/seed-826.md`, `forks/page-data-design.md` (`## Taken` Q2), `forks/signposts-2026-11-23.md` (`## Taken`: 1a, 3a, 5a).

### Pitfalls and removals

1. **Deleting `rewriteDataFiles` breaks `site-media-publisher.test.ts` and `media-intake-spine.test.ts` stage 6 (`hooks:selftest`).** *Removed by done-criterion + Signpost 5a deletion:* Update `shared-data-prepass.md` to resolve `logo.src` from `site-media-map.json`, remove `rewritten` from `PublishResult` (or keep empty/drop field) and delete the page-data and `site-chrome.json` rewrite assertions in `site-media-publisher.test.ts` and `media-intake-spine.test.ts`, proving the same end-to-end URL wiring via the derivation + `shared-data-prepass` tests.
2. **Stale `public/media/` bytes vs `site-media-map.json` when the build entry runs.** *Removed by part of the option:* The build entry command runs `site-media-publisher.ts publish` (which verifies map freshness and copies verified bytes to `public/media/`) before running the derivation (which reads `public/site-media-map.json`) and `astro build`, so `verify-composition-coverage.js` (`publicAssetExists`) always sees published bytes on disk.
3. **Dropping `phases/image-prop-wiring` from `data-extraction-finalize` accidentally drops `image-slot-assignment.ts check` (`Step 6: Recheck Declared Slots`).** *Removed by part of the option:* Have the derivation itself enforce assigned slots from `assignment-manifest.json` (and `verify-composition-coverage.js` `runImageSlotRecheck` already runs `image-slot-assignment.ts check` at build verify).
4. **Clearing owned files in derivation accidentally deletes `src/data/shared/`, `src/data/analytics.public.json`, `src/data/pages/404.json`, or un-authored offer receipts.** *Removed by done-criterion:* Derivation clears only family folders declared in `families` and the specific custom/legal/authored-status files resolved from the census, never `shared/`, `analytics.public.json`, `404.json`, or un-authored offer receipts; prove all four survive a derivation run untouched.

### Question the fork should ask but does not

Once `data-extraction-finalize` loses `completion-check`, `media-asset-integration`, `image-prop-wiring`, and `finalize/coverage` — and `development-data-extraction` has zero `dev-extract-batch` units — should the three blueprint phases (`development-data-extraction-prep`, `development-data-extraction`, `development-data-extraction-finalize`) collapse into a single deterministic phase (removing `advance-phase.ts`'s `parallelizable: true` deadlock at the same time)?
