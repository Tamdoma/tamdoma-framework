# Intake: rewrite-sibling-check

## Scope

Tamdoma/tamdoma-framework#617, split out by A at the mirrored-seeds-617-630 opening map (2026-11-13, autopilot; issues/chart/mirrored-seeds-617-630/slots/map-merged.md, Split adopted). The website batch rewrite throws `SIBLING_HERO_MISSING` when a route-parent sibling has no `hero` section. Handed by the operator's 2026-11-13T20:29:43Z changed list. Destination and grouping: pending map by fresh A.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#617 (moved from issues/chart/mirrored-seeds-617-630/INTAKE.md, 2026-11-14)
- Operator: 2026-11-13T20:29:43Z, door t3k, changed list (form-delivery signposts `## Needs`, C1)

## Source: Tamdoma/tamdoma-framework#617

# batch-lane.ts rewrite refuses ecommerce units with SIBLING_HERO_MISSING because product and category pages have no `hero` section

Source: Tamdoma/tamdoma-framework#617
URL: https://github.com/Tamdoma/tamdoma-framework/issues/617

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`batch-lane.ts rewrite` stops before writing any handoff with `SIBLING_HERO_MISSING:<unit_id>` on an ecommerce site, so the documented selected-page rewrite lane cannot batch new pages added to a finished site.

- With `--units` set to 76 new units (66 products, 7 categories, 3 brand pages), it exits with `SIBLING_HERO_MISSING:kuharski-nozevi`.
- With `--units` restricted to the 66 product units, it exits with `SIBLING_HERO_MISSING:kuharski-noz-20-5-cm-xinzuo-b5s`.
- In a second attempt, a local fallback used each sibling's first non-breadcrumb section in place of `hero`. That fails `batch-lane: reason=context-over-limit skill=write-batch batch=8 size=321994 pages_needed=12 max_pages=10`, because every product under the flat `/proizvodi/` parent has about 140 siblings and each one carries its full `product-detail` block.

## Location

- `.claude/skills/_shared/scripts/batch-size-fit.ts:165`, `siblingHeroes()` as called from `rewriteBatchItems()`.
- Reached through `bun .claude/skills/_shared/scripts/batch-lane.ts rewrite` (selected-page rewrite, `.claude/workflow/orchestrator/parallel.md:98-108`).
- Project Korvat (ecommerce-website blueprint), Linux.

## Reproduction

1. Finished ecommerce site with 120 written pages. Run a full write-content prep to 196 units: the 120 existing pages plus 76 new ones.
2. Run `bun .claude/skills/_shared/scripts/batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> 2026-11-12-korvat-fox-cw 1 <objective> <log-dir> content-writing write-batch --units <76 new ids>`.
3. It exits with `SIBLING_HERO_MISSING:kuharski-nozevi` every time.

Seen once on 2026-11-12. The same result is expected for any ecommerce site whose pages follow the ecommerce wireframes.

## Expected behavior

`rewrite` emits handoffs for the selected units on ecommerce sites, as it does on service sites, and the sibling payload stays within the batch size limit for flat product routes.

## Urgency

This blocks adding new pages to any finished ecommerce site through the documented rewrite lane. Plain `create` is no alternative, because it would also emit the untouched written pages.

Workaround used once: a temporary local patch at line 165 made a sibling without a `hero` section be skipped (`return []`), the same way a sibling without a page file is already skipped. `rewrite` then produced 21 handoffs covering exactly the 76 selected units, with empty `sibling_heroes`. The file was restored afterwards (git clean). The sibling repeat check for those pages then falls to the later write-review-copy pass.

## Suspected cause

- **Main condition:** `siblingHeroes()` reads `parseSections(page).get('hero')` for every route-parent sibling and throws `SIBLING_HERO_MISSING` when that key is absent. It assumes every written page has a section named `hero`.
- **Contributing condition 1:** ecommerce pages written to the framework's own wireframes never have a `hero` section.
  - `arch-create-wireframe/libraries/ecommerce-section-patterns.md:10` names the PDP lead section `product-detail`.
  - The Korvat category and brand pages open with `breadcrumb-trail` and then `listing-intro`.
  - write-content takes canonical section names from `wireframes_path`, which overrides the `<!-- section: hero -->` template in `write-content/subroutines/units/category-page.md:173`.
- **Contributing condition 2:** `.claude/hooks/tests/batch-lane-rewrite.test.ts` uses only service-page fixtures (sports-injury, pelvic-floor, post-surgical-rehab) that carry `hero` sections, so the ecommerce shape is not covered.
- **Contributing condition 3:** sibling scope is the route parent. Flat product routes give each product every other product as a sibling, so any lead-section substitute multiplies the payload.

Whose view: both, the reporter and the agent.

Files read:
- `.claude/skills/_shared/scripts/batch-size-fit.ts` (lines 130-185)
- `.claude/skills/_shared/scripts/batch-lane.ts` (rewrite, selectUnits, validatePartition)
- `.claude/workflow/orchestrator/parallel.md`
- `.claude/skills/write-batch/SKILL.md:73`
- `.claude/skills/write-content/subroutines/units/category-page.md`
- `.claude/skills/arch-create-wireframe/libraries/ecommerce-section-patterns.md`
- `.claude/hooks/tests/batch-lane-rewrite.test.ts` (headers and test names)
- Korvat pages `category-pages/kuharski-nozevi.md`, `category-pages/xinzuo.md`, `product-pages/kuharski-noz-20-5-cm-xinzuo-b5s.md`

These are the framework copies vendored into the consumer repo, not the framework source.

Not inspected: whether other ecommerce or national blueprints' wireframes ever emit a `hero` section, and whether `write-batch` relies on non-empty `sibling_heroes` for rewrite units beyond the log section at `write-batch/SKILL.md:73`.

Related reports: Tamdoma/tamdoma-framework#187 (closed), about sibling-block repetition in write-content service copy. It is the likely origin of the sibling repeat check, a different defect. Searched Tamdoma/tamdoma-framework, all states: the filing account's reports since 2026-11-10 (limit 30), "SIBLING_HERO_MISSING" (limit 10, none), and "sibling heroes rewrite" (limit 10).
