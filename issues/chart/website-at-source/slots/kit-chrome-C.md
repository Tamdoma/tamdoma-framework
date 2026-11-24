# Kit Chrome and Section Contracts — Slot C Notes

Systems view: Q1–Q3 share one pattern — a **late-sensor loop** fed by **duplicate truth**. The producer omits an invariant or splits ownership; downstream gates stay quiet; operator review or post-build `c1-dom-census.ts` catches it and triggers a rebuild. Each pick fixes the producer, deletes duplicate declarations (1a), shares one executable contract (3a), and adds no browser launch or redundant test (5a, 8a).

---

## Q1 (#842b, #845, #846): Site-Wide Chrome Mounting, Multi-Office Data, and Drawer Nav

**Systems trace:**
- **#842b:** Producer = `design-create-compositions` (`contracts.md:188-192`, `template-composition.md:76-93`), which models `chrome` as 4 per-template keys (`header`, `footer`, `sidebar`, `breadcrumbs`), pushing site-wide overlays (`comp-action-bar`, `comp-contact-popup`) into per-page `sections[]`, while `dev-build-astro/kit/pattern-layout-template.astro:159-190` and `phases/layouts.md:71-77` mount only header/footer. Late sensor = operator review (item 15: action bar absent on 18–51/134 routes) and C1 `recount.item15_action_bar`.
- **#845:** Producer = `dev-build-astro/subroutines/prep/shared-data-prepass.md:207-244` (prose Step 5 emits one scalar `contact`, duplicated at `footer.contact`, ignoring `locations/*/info.md` and `facts/gbp-profiles.yaml`). Late sensor = operator review (item 2: 1 of 3 offices).
- **#846:** Producer = `dev-build-astro/kit/typed-mobile-nav-template.astro:52,66,138-184` (declares `strategy: 'accordion' | 'drawer'` with zero `.typed-mobile-nav--drawer` CSS, backdrop, transform slide, or a11y script). Late sensor = operator review (item 14).

### Pick, Reason, Cost, Buffalo → Canonical, Leaves & Fixtures
1. **Site-wide chrome (#842b):**
   - *Verified Buffalo fix:* `BaseLayout.astro:13-16,51-59,102-111` mounts `SiteHeader` (+ `MobileNav` at `SiteHeader.astro:62`), `SiteFooter`, `ActionBar` (`ActionBar.astro:18-19`), and `ContactPopup` (`ContactPopup.astro:15`) once; `ActionBar` deleted from template compositions; `page.js:54-58,85-90` wires popup and scroll-shown bar.
   - *Canonical framework files:* Add `mount: "layout"` to `_component-map.json` (`design-create-components/kit/contracts.md`) as the single home for site-wide chrome (header, footer, mobile-nav, action-bar, contact-popup). **Delete** per-template `chrome` zones from `design-create-compositions/kit/contracts.md:108,188-192` and `subroutines/build/template-composition.md:76-93` (page-varying sidebar/breadcrumbs live in `contentArea.sections[]`). Update `design-create-compositions/scripts/check-candidate-bindings.js:605-610` — the **only** script consumer of `composition.chrome` on HEAD (`dev-build-astro/scripts/*` has zero) — to resolve template fragment anchors and `id-collision` from `_component-map.json` `mount === 'layout'` entries, and emit a `chrome-in-section` finding if any `mount === 'layout'` component appears in `sections[]`/`contentArea.sections[]`. Update `dev-build-astro/kit/pattern-layout-template.astro` + `phases/layouts.md` to mount every `mount: "layout"` component once in `BaseLayout.astro`.
2. **Multi-office chrome data (#845):**
   - *Verified Buffalo fix:* `data/shared/footer.json:1-39` (`offices[]` with `id`, `name`, `address`, `phone`, `phoneHref`, `map`), `SiteFooter.astro:8-15,47-60`, `BaseLayout.astro:51-52,105,109-110`, `utils/page-office.ts:10-22`.
   - *Canonical framework files:* Do **not** add a sidecar `footer.json` — `dev-build-emdash/scripts/build-seed.ts:483-494` and `dev-build-astro/kit/emdash/adapters.ts:156-160` enforce the exact 4-key contract of `src/data/shared/site-chrome.json` (`header`, `footer`, `logo`, `contact`). Add one shared reader in `admin-add-business-records/scripts/business-facts.ts` (alongside `readGbpProfiles()`) that reads `locations/*/info.md` + `facts/gbp-profiles.yaml` and feeds `shared-data-prepass` to emit `contact.offices[]` (`{ id, name, address, phone, phoneHref, office_type, map? }`) inside `site-chrome.json`, deriving scalar `contact.phone`/`address` from `offices[0]` and **deleting** the duplicate `footer.contact` (`shared-data-prepass.md:218,232`). Add a deterministic check in `dev-build-astro/subroutines/phases/post-build-gate.md` (and script) verifying every `locations/*/info.md` address is in `contact.offices[]` and renders verbatim inside `<footer>`.
3. **Drawer mobile nav (#846):**
   - *Verified Buffalo fix:* `MobileNav.astro:20-51` (`#mobile-nav[data-state]`, fading `[data-nav-backdrop]`, sliding `#mobile-nav-panel` `role="dialog" aria-modal="true"`, explicit `[transform:translateX(100%)]` → `[transform:none]` so Tailwind v4 transitions animate, `motion-reduce:transition-none`, `<details>` accordions keeping `data-nav-panel-type`/`data-nav-panel-label`) + `page.js:23-50` (MPA `AbortController`, `aria-expanded`, scroll lock, focus move/trap/return, Escape/backdrop/link/breakpoint close).
   - *Canonical framework files:* Port into `dev-build-astro/kit/typed-mobile-nav-template.astro` (wrap the existing accordion `<ul>` in the drawer shell when `strategy === 'drawer'`, using design-system CSS tokens, `@media (prefers-reduced-motion: reduce)`, and exclusive media bounds per `LESSONS.md:119`), plus `libraries/typed-nav-rendering.md:59-62` and `phases/layouts.md:85`.
- **Cost:** Small–medium; net deletes per-template `chrome` blocks and `footer.contact`.
- **Leaves & dependencies:** Two independent leaves, **no `blocked-by`** on each other or Q2/Q3: `layout-chrome-and-offices` (#842b + #845) and `kit-drawer-mobile-nav` (#846).
- **Recorded fixtures:** Update 8 static JSONs in `design-create-compositions/test/action-check-fixtures/cases/template-anchor-*` to set `mount: "layout"` (**no paid launch**). `.claude/hooks/tests/fixtures/composition-spine/recordings/design-compose-batch` carries legacy `"chrome"`; ignoring unknown top-level keys keeps it green (**no paid launch**). `dev-build-emdash/test/*` and `dev-build-astro/test/offer-scoping/*` stay green (4-key `site-chrome.json` preserved).

### Rejected Options
- **Expand `composition.chrome` with `actionBar`/`contactPopup`/`mobileNav`:** Repeats site-wide chrome in every template JSON (violates 1a) and leaves custom `composition-v1` without `chrome`.
- **Canonicalize Buffalo's separate `footer.json`:** `dev-build-emdash` (`build-seed.ts:483`, `adapters.ts:156`) ignores `footer.json`, dropping offices on CMS conversion.
- **Delete `'drawer'` strategy (opening map B):** Violates locked seed decision `forks/seed-846.md`.

### Evidence (read 2026-11-23)
- `operator` — `forks/seed-842.md`, `seed-845.md`, `seed-846.md` `## Taken`.
- `practitioner` — Buffalo `BaseLayout.astro:13-16,51-59,105-111`, `SiteFooter.astro:8-60`, `footer.json:1-39`, `MobileNav.astro:20-51`, `page.js:23-58,85-90`, `ActionBar.astro:18-19`, `ContactPopup.astro:15`, `qa-reports/2026-11-22-dev-build-astro.md:33,44-45`.
- `better-than-training` — HEAD `check-candidate-bindings.js:605-610`; `dev-build-emdash/scripts/build-seed.ts:483-494`; `kit/emdash/adapters.ts:156-160`; `typed-mobile-nav-template.astro:52,138-184`; `shared-data-prepass.md:207-244`; `LESSONS.md:119`.

### Pitfalls & Removals
- **Popup form ID/GTM collision (Buffalo R35/R55, `admin-design-mini-blueprint/...md:339`):** *Removed by* leaf done-criterion: layout popup parameterizes `formId`/`idPrefix` and keeps the same `form=` redirect value in `forms.yaml`.
- **SAB street-address visibility (Buffalo `.temp/fixes15-merged.md:65` D4):** *Removed by* option design: emit `office_type` and include `address` only when `locations/*/info.md` records one; footer check asserts only non-blank recorded addresses.
- **CSP `frame-src` blocking map iframes (`qa-reports/...:33`):** *Removed by* leaf done-criterion: when `contact.offices[].map` is present, verify CSP `frame-src` permits its origin.
- **Stripping nav coverage markers (`nav-render-coverage.md:46`):** *Removed by* leaf done-criterion: unit proof renders `typed-mobile-nav-template.astro` (`strategy: 'drawer'`) and asserts `data-nav-panel-type`/`data-nav-panel-label`.

### Questions Not Asked by the Fork
1. Should `contact.offices[].map` embed URLs be auto-derived for PLB offices in `shared-data-prepass`, or opt-in per design?
2. Should Buffalo's route-to-office phone helper (`utils/page-office.ts`) live in `dev-build-astro/kit/` for multi-office sites?

---

## Q2 (#842a, #840): Section Container Ownership and Writer Shape Coverage

**Systems trace:**
- **#842a:** Producer = `design-create-components` (`kit/contracts.md:161-163,341-348` prose only; `verify-mockup-fidelity.js:19-23` strips padding and never verifies container ownership) + `dev-build-astro/kit/pattern-section-container.astro:20` (no band/container wrapper). Route assembly workers dropped `AreaBand.astro`, breaking 28 `/bed-bugs` pages (`fixes15-merged.md:16`). Late sensor = operator review (item 8) and C1 `section_no_container`.
- **#840:** Producers = (1) `design-create-components/subroutines/phases/whole-skill-default.md:155-188` (`verify-stem-sampling.ts:174-191`) reads **only page 1 per stem**, missing shapes on members 2..N; (2) `_shared/schemas/section-shape-contract.ts:3-18` conflates flat prose and multi-H3 prose under `body-prose`, `scan-section-shape-alignment.ts:152-160` runs only on repo fixtures, and `check-candidate-bindings.js` never checks `consumes_shape` against each member page's actual writer markdown shape. Late sensor = operator review (items 5, 11) and C1 `zero_card_grid`/`item5_process_prose_box_with_h3`.

### Pick, Reason, Cost, Buffalo → Canonical, Leaves & Fixtures
1. **Self-contained section components (#842a):**
   - *Verified Buffalo fix:* `SectionLocalArea.astro:20-31` owns `<div class="band ..."><div class="wrap ..."><section ...>` internally (optional `<slot />` for co-banding).
   - *Canonical framework files:* Require every `comp-section-*` to own both band padding and inner container width unless marked `full_bleed: true` in `_component-map.json` (`design-create-components/kit/contracts.md` `Wrapper Rules`/`Section Padding Rule`, `build/component-construction.md`, `dev-build-astro/kit/pattern-section-container.astro` per `LESSONS.md:95`, `phases/component-build.md` Step 4). Enforce via **computed layout geometry** (not fragile `.band`/`py-*` class greps, which split Tailwind vs carried-CSS sites): check isolated `comp-section-*` blocks in `_component-library.html` and non-`full_bleed` `<section>`s inside `measure-text-contrast.ts`'s existing headless Chromium pass — require non-zero vertical padding (`paddingTop > 0 || paddingBottom > 0`) and horizontal containment (`innerWidth < viewportWidth` or non-zero horizontal inset at 1440 px). Zero extra browser launch.
2. **Full-corpus deterministic shape census + `text-units` role (#840):**
   - *Verified Buffalo fix:* `SectionTextUnits.astro:1-38` + `BlockTextUnit.astro:1-13` (`comp-section-text-units`) for multi-H3 prose; `SectionNote.astro:1-31` (`comp-section-note`) for 0–1 item sections (`templates/service-location-bed-bugs-sanborn.json:156,187`).
   - *Canonical framework files:* In `_shared/schemas/section-shape-contract.ts` (sole executable contract, 3a), add role `text-units` (`shape_kind: 'heading-units'`, `writer_pattern: 'Two or more non-question H3 subheadings with prose/list bodies'`, `fields: ['heading', 'intro', 'items[].heading', 'items[].content', 'outro', 'blocks[].shape']`, `component_props: ['heading', 'intro', 'items', 'outro', 'blocks']`). Move `detectShapeKind()` from `.claude/hooks/scripts/scan-section-shape-alignment.ts:152-160` into `section-shape-contract.ts` (deleting the duplicate) and detect `heading-units` (≥ 2 non-question `###` headings). Update `section-shape-contract.md`, `design-create-compositions/kit/contracts.md:203-222`, and deterministically regenerate `dev-build-astro/kit/emdash/block-map.json`. In `design-create-components` Step 4b, keep stem sampling for LLM reads **and** run `detectShapeKind()` over **100% of `content_path` completed pages**, appending the first page carrying any shape missed by stem-1 to `_sample-list.yaml` and failing `WRITER_SHAPE_UNCOVERED` if any writer `shape_kind` lacks a `_component-map.json` component covering it. In `design-create-compositions/scripts/check-candidate-bindings.js`, compare `detectShapeKind(memberMarkdown)` against the bound component's `consumes_shape` across every `pages[]` member, failing `shape-mismatch` on zero-card/unmatched `heading-units` bindings.
- **Cost:** Medium; removes duplicate classifier and stem-1 blind spot without enlarging LLM context.
- **Leaves & dependencies:** Two independent leaves, **no `blocked-by`** on Q1, Q3, or each other: `section-container-ownership` (#842a) and `writer-shape-coverage-and-text-units` (#840).
- **Recorded fixtures:** `dev-build-astro/kit/emdash/block-map.json` (`block-map.test.ts:216`) regenerated deterministically via `generate-emdash-block-map.ts` (**no paid launch**). `.claude/hooks/scripts/fixtures/section-shape-alignment/*`: static (**no paid launch**). `.claude/hooks/tests/fixtures/composition-spine/recordings/*`: run a charting probe before handoff to verify no recorded writer page triggers `shape-mismatch` on `body-prose` (clean → **no paid launch**).

### Rejected Options
- **Drop stem sampling and feed all 134 pages to the LLM:** Explodes `design-create-components` context; deterministic scan gets 100% shape recall in ~50 ms.
- **Static grep for `.band`/`.wrap` or `py-*`/`max-w-*`:** Breaks across Tailwind vs carried-CSS builds.
- **Keep C1 `section_no_container`/`zero_card_grid` as the primary guard:** Late sensor; violates seed decisions #840/#842.

### Evidence (read 2026-11-23)
- `operator` — `forks/seed-840.md`, `seed-842.md` `## Taken`.
- `practitioner` — Buffalo `SectionLocalArea.astro:20-31`, `SectionTextUnits.astro:1-38`, `BlockTextUnit.astro:1-13`, `SectionNote.astro:1-31`, `templates/service-location-bed-bugs-sanborn.json:156,187`, `_component-map.json`, `qa-reports/2026-11-22-dev-build-astro.md:36,39,42`, `.temp/fixes15-merged.md:13,16,20`.
- `better-than-training` — HEAD `_shared/schemas/section-shape-contract.ts:1-214`; `scan-section-shape-alignment.ts:152-160`; `verify-stem-sampling.ts:174-191`; `verify-mockup-fidelity.js:19-23,461-466`; `pattern-section-container.astro:20`; `dev-build-astro/test/emdash-kit/block-map.test.ts:216-223`; `LESSONS.md:95`.

### Pitfalls & Removals
- **Full-bleed heroes/maps failing container geometry check:** *Removed by* option design: `full_bleed: true` opt-out in `_component-map.json`.
- **Single-H3 `body-prose` misclassified as `text-units`:** *Removed by* threshold + done-criterion: `heading-units` requires ≥ 2 non-question `###` headings; all 6 `section-shape-alignment` fixtures stay green.
- **Seam with #805 (`page-data-by-script`):** *Removed by* leaf brief scope: composition-time `shape-mismatch` owns binding; extraction-time zero-card handling stays with #805.

### Questions Not Asked by the Fork
1. When 1 member of a 28-page family has 0 cards while 27 have 4 (the Kenmore case), should template compositions declare `empty_component: "comp-section-note"` or split the family?

---

## Q3 (#841): Body-Copy Link Style and Inline-Link Visibility Check

**Systems trace:**
- **Producer:** `design-create-mockup/kit/pattern-mockup-template.html:112-155` defines `--role-link` with **no `a` rule outside `.prose`**, and `dev-build-astro/subroutines/phases/tailwind-setup.md:45-57` emits `app.css` with no body-copy link rule (nor `@utility text-role-*`). Tailwind Preflight + carried `variant.css:32` (`a { color: inherit; }`) strip color and underline from every `mdInline()` link outside `.prose` (~77–82 Buffalo pages, `fixes15-merged.md:17`), while `wcag-contrast.md:68` (*"Links | 4.5:1 | Must also have underline OR 3:1 vs surrounding text"*) goes unenforced.
- **Late sensor:** Operator review (items 9, 11) and Buffalo's ad-hoc C1 `invisible_inline_link` (`c1-dom-census.ts:307-325`).

### Pick, Reason, Cost, Buffalo → Canonical, Leaf & Fixtures
- *Verified Buffalo fix:* `variant.css:38-41` (`:where(main p, main td, main .trust-card > span) a:not([class])` with `color: var(--role-link); text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 3px;`), `app.css:181-185` (`@utility text-role-*`), `c1-dom-census.ts:307-325`.
- *Canonical framework files:*
  1. **Mockup producer:** Add `:where(main p, main li, main dd, main td, main th, main blockquote, main figcaption) a:not([class]) { color: var(--role-link, currentColor); text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 3px; }` to `design-create-mockup/kit/pattern-mockup-template.html` (after `:124`) and require it in `design-create-mockup/kit/contracts.md` (`Variant HTML Requirements` & checklist).
  2. **Build producer:** In `dev-build-astro/subroutines/phases/tailwind-setup.md`, emit the exact same `:where(...) a:not([class])` rule in `@layer components` **after** `@import "./variant.css" layer(components)` (critical: `variant.css:32` `a { color: inherit; }` sits in `layer(components)` and defeats `@layer base`), plus `@utility text-role-*` so Tailwind v4 `[&_a]:text-role-link` compiles. `:not([class])` leaves `.btn`/`.nav-link`/classed links untouched.
  3. **Executable check (3a, zero new browser process):** Extend `test-verify/scripts/measure-text-contrast.ts` (and `subroutines/verify/text-contrast-measurement.md`) — which already runs Chromium on every route at 360/1440 px light/dark, imports `contrastRatio` from `contrast-core.ts`, attributes `producer` components, and caches passes via `openRouteVerdicts` — with `wcag-contrast.md:68`: fail (`state: 'fail'`, `reason: 'inline-link-indistinguishable'`) any rendered `a[href]` inside `p,li,dd,td,th,blockquote,figcaption` (excluding headings, `.btn`, `role="button"`, and whole-block links where `blockText.length <= linkText.length`) lacking underline/border-bottom **and** having `contrastRatio(linkFg, blockFg) < 3`. Catches low-contrast non-equal colors (e.g., 1.2:1) that `color === blockColor` misses, at ~0 ms extra cost.
- **Cost:** Very small; reuses existing contrast script and `contrast-core.ts`.
- **Leaf & dependencies:** Own leaf `body-copy-link-style-and-check` (#841); **no `blocked-by`** on Q1 or Q2.
- **Recorded fixtures:** `test-verify/scripts/fixtures/text-contrast/{mixed,unresolved-only,overlay}` have **0 `<a>` elements**; no recorded fixture goes stale (**no paid launch**). `measure-text-contrast.ts:417` (`dependsOn`) auto-invalidates cached route verdicts.

### Rejected Options
- **Standalone C1 census in `finished-site-review`:** Adds a second full-site browser walk (worsens host-load reds) and catches the defect too late.
- **Rule only in `pattern-mockup-template.html`:** Line 1 marks it optional; variants skipping it ship invisible links.
- **Rule in `@layer base` in `app.css`:** Overridden by `a { color: inherit; }` in `variant.css` (`layer(components)`).
- **Check only `sameColor && !underlined`:** Misses un-underlined links with 1.1:1–2.9:1 contrast vs body text (`wcag-contrast.md:68`).

### Evidence (read 2026-11-23)
- `operator` — `forks/seed-841.md` `## Taken`.
- `practitioner` — Buffalo `variant.css:32,38-41`, `app.css:181-185`, `c1-dom-census.ts:307-325`, `qa-reports/2026-11-22-dev-build-astro.md:40,42`, `.temp/fixes15-merged.md:17`.
- `better-than-training` — HEAD `pattern-mockup-template.html:1,112-155`; `wcag-contrast.md:68`; `tailwind-setup.md:45-57`; `measure-text-contrast.ts:17-23,120-244,412-433` (0 `<a>` tags in `fixtures/text-contrast/`).

### Pitfalls & Removals
- **False positives on link-only `<li><a>` or card titles:** *Removed by* option design: exclude headings, `.btn`/`role="button"`, and `blockText.length <= linkText.length` (`c1-dom-census.ts:311-316`).
- **Dark photo heroes with unset `--role-link`:** *Removed by* `var(--role-link, currentColor)` + underline (passes WCAG 1.4.1 even without a surface token).
- **Regression in inline-link logic:** *Removed by* leaf done-criterion: add positive + negative inline-link cases to `measure-text-contrast.ts --self-test`.

### Questions Not Asked by the Fork
1. Should `design-create-components/subroutines/build/component-construction.md` also ban blanket `a { color: inherit; }` resets in `_variant-code/styles/`?
