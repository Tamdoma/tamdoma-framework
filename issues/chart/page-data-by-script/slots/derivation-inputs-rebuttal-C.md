# Rebuttal, slot C (page-data-by-script, derivation-inputs, 2026-11-24)

## Misstatements

- **Q1 ("Differ" line):** The merge narrows C's polymorphism case to "only if item structure comes from somewhere other than the kind." C's case against `(a)` is two-part: (1) the same `(role, prop)` (`list-items.items`) carries distinct **projection types**, not merely card-vs-checklist item shapes (plain checklists, structured cards, markdown link-tiles with `href`, quotes/testimonials, label-value records), and (2) bespoke site components use component-specific prop names that are absent from `SECTION_SHAPE_BY_ROLE` (39 of 53 `(role, prop)` pairs in Buffalo).
- No other misstatements of slot C's notes.

## Q1 Differ: `(a)` role-keyed (A, B) vs `(d)` composer-written (C)

- **Why A's `(a)` is wrong:** Keying by section `shape` against `SECTION_SHAPE_BY_ROLE[shape].fields` cannot resolve most real bindings.
  - *Evidence:* 324 of 569 Buffalo bindings (57%) and 39 of 53 `(role, prop)` pairs do not exist in `SECTION_SHAPE_BY_ROLE[shape].fields` (agreed by B E2 and C), and a single role (`list-items`) carries testimonials, trust cards, checklists, label-value pairs, season cards, office records, and link tiles.
  - *Consequence:* Derivation either halts on more than half of a real site's bindings or falls back to prop-name/markdown heuristics (re-introducing `(c)` and `#837`).

- **Why B's `(a)` is wrong:** B tries to rescue `(a)` by rewriting `SECTION_SHAPE_BY_ROLE` (`component_props` becomes a typed `prop_name -> kind` map; `fields` renamed to `content`/`heading`/`items`), reversing the settled signpost "`SECTION_SHAPE_BY_ROLE` stays", waiting on N3, and pushing item structure to Q2 (`Props` via `propsMisfit`). That fails on three independent grounds:
  1. **Circularity with Q1's own rejection of `(b)`:** The merge itself concedes `(a)` answers polymorphism *only* if item structure comes from Q2. B's Q2 source is component `Props` (`propsMisfit` via `componentPropsFor`) — the exact source A, B, and C just rejected as `(b)` in Q1 because `component-loader` reads 1 of 22 Buffalo components, `Item` erases item shapes behind 15 optional fields (`62 of 85` bound props are `string`), and `.astro` files do not exist during `development-data-extraction`.
  2. **Per-site vocabulary churn:** A role-keyed `prop_name -> kind` table in framework core (`section-shape-contract.ts`) breaks whenever a future site's bespoke Astro component introduces a prop name not already registered under that role (Buffalo alone needed 39 pairs not in the vocabulary).
  3. **Mischaracterization of B E5 (`437 copies of a role fact`, `435 of 437 refs equal the section id`):** `ref` says *which section* supplies markdown; `kind` says *which typed projection* the component prop expects from that section. Because one role (`list-items`) hosts 7 distinct shapes and even testimonials (B P2), `kind` is a binding fact, not a role fact.
  - *Consequence:* B's `(a)` forces a framework-core schema rewrite blocked on N3, couples bespoke component prop naming to edits in `section-shape-contract.ts`, and still cannot distinguish cards from checklists, quotes, or link tiles without resurrecting `(b)` in Q2.

## Q2 Differ: `Props` (B) vs `consumes_shape` (A) vs `PropKind` (C)

- **Why B (`Props` / `propsMisfit`) is wrong:**
  1. **Phase-ordering impossibility:** In `local-business-website.md` (`development-component-build` runs `parallel-with: development-data-extraction`), `.astro` components do not exist yet at composition Gate 12, copy review, or data derivation. Derivation cannot read `.astro` `Props` without turning parallel extraction into a post-component-build phase.
  2. **Type erasure defeats `propsMisfit` on real components:** Buffalo's `website/src/utils/section-content.ts` types `Item = string | ItemRecord` (with 15 optional fields on `ItemRecord`), and `component-loader` returns `null` on 21 of 22 Buffalo components (`extends SectionEntryProps` or union `type Props`, agreed in Q1). When a card component types `items?: Item[]` (or optional `description?: string`), `listItems` downgrading plain bullets to `string[]` passes `propsMisfit` cleanly — zero error, bodiless card shipped.
  3. **Silent downgrade under `listItems` alone:** Without a declared body-required kind, a writer omitting bold lead on one or all bullets of a card section silently flips the derived payload to `string[]` instead of halting on `#837`.
  - *Consequence:* Enforcing `#837` via `propsMisfit` either misses real `#837` failures on any component using a shared `Item` union (B P6) or forces building a full TypeScript type-resolver in `component-loader` plus banning shared `Item` unions across every client build — while still failing to check before component build finishes.

- **Why A (`consumes_shape`) is wrong:**
  - *Evidence:* Both body-required card grids and title-only checklists / link tiles / quotes share the exact same section `shape` (`list-items`). Even a single component (`_component-map.json` `comp-section-feature-blocks`) declares `list-items` and handles both card items and checklist items.
  - *Consequence:* `shape in consumes_shape` passes when a plain bullet list is bound to a card grid under `list-items`, so `#837` is never caught by `consumes_shape`.

## Q3 disagreements

- **A's `route-facts.yaml` as the primary oracle:**
  - *Why wrong:* `manifest.yaml` `units[]` is the single contract carrying each unit's writer markdown path, and main already maps `SECONDARY` page-plan rows to `custom-page` units (B E14). Making `route-facts.yaml` the primary locator invents a second file-finding path and breaks when `route-facts.yaml` lags or omits file paths.
  - *Consequence:* Two unit discovery paths that drift on Buffalo and future sites.
- **B dropping any derivation-time completeness check against planned status routes (`route-facts.yaml` / page plan):**
  - *Why wrong:* Relying solely on "a unit with no file halts" only catches a *present* unit whose markdown file is missing; it cannot catch a *planned* status route whose unit was dropped from `manifest.yaml` (the exact Buffalo state before `#718`, where `route-facts.yaml` recorded `/thank-you` and `/form-error` as `page_role: utility`, `template_type: SECONDARY` while `manifest.yaml` had neither).
  - *Consequence:* A silently omitted status unit produces zero derived JSONs without halting derivation; failure is delayed to `generate-status-pages.mjs` (or skipped silently if a site lacks a hard check).
- **B's route-to-kind function exported from `generate-status-pages.mjs` vs `kit/nonindexable-archetypes.json` (C):**
  - *Why wrong:* `kit/nonindexable-archetypes.json` already exists as the declarative nonindexable-archetype table in `dev-build-astro/kit/`. Exporting a second hardcoded route-to-kind list from an executable generator CLI (`generate-status-pages.mjs`) keeps two lists alive or forces non-generator readers (derivation, secondary-set exclusion in B P10, SEO/noindex checks) to import a generator script.
  - *Consequence:* Continued list drift between `kit/nonindexable-archetypes.json` and `generate-status-pages.mjs`.
- **B's `meta` from `--meta-lookup` with no H1/lead fallback:**
  - *Why wrong:* `/thank-you` and `/form-error` are `noindex` utility pages outside SEO snippet authoring; `--meta-lookup` may omit them or not be passed.
  - *Consequence:* Derivation either halts spuriously on valid `noindex` utility pages or forces the SEO meta step to author search snippets for pages excluded from indexing.

## Q4 disagreement: `rewriteDataFiles` unchanged (B) / limited (A) vs deleted (C)

- **Why B ("unchanged") is wrong:**
  - *Evidence:* Keeping `rewriteDataFiles` scanning all of `src/data/` leaves a second writer mutating derived page-data JSON files. In the build-entry sequence (`publish -> derive -> write-policy -> astro build`), `rewriteDataFiles` runs before `derive` overwrites page data, and if run after `derive` it silently patches over any derivation bug that failed to resolve a URL from `site-media-map.json`. Meanwhile, in `dev-build-astro/SKILL.md` (`Subroutines`), `phases/site-media-map` already runs immediately before `prep/shared-data-prepass`, and `subroutines/prep/shared-data-prepass.md` (`Step 5: Site Chrome Generation`, item 3) already reads `site-media-map.json` — only item 1 (`logo.src`) still emits an unmapped path.
  - *Consequence:* Preserves a second writer over derived files that masks URL-resolution bugs in derivation instead of failing verification, solely to patch one field (`logo.src`) whose generator already reads the map.
- **Why A ("limited to non-derived files") is wrong:**
  - *Evidence:* Same as above — once `Step 5: Site Chrome Generation` item 1 resolves `logo.src` from `site-media-map.json` (matching item 3), zero files in `src/data/` need post-hoc regex rewriting.
  - *Consequence:* Maintains an unnecessary exclusion filter and a second URL-resolution codepath (`site-media-publisher.ts` + its rewrite tests) for a single field that already has the map in hand.
