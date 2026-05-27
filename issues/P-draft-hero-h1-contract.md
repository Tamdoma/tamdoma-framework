# Seeded Framework Issue

## User Intent Snapshot

Built website shipped 29 pages with empty `<h1></h1>` tags in the rendered hero. The operator merged the latest framework version after the symptom was found and wants to know exactly where in the pipeline the contract failed and whether the merged framework already closes the gap.

## Observed Symptom

Per-page JSON data files emitted by content-extraction carried `hero.blocks[0].heading: ""` for a large subset of routes spanning service, blog, case-type, specialty, and top-level index unit kinds. The hero-inner component rendered that empty string straight into `<h1>{heading}</h1>`, producing a literal empty `<h1></h1>` in built HTML. The defect spanned roughly one third of pages on one consumer site. The same pipeline shape allows the same defect on any consumer that uses the affected unit kinds.

## Expected Behavior

Every built indexable route must contain exactly one non-empty `<h1>` in the rendered DOM. Upstream, every hero section that resolves to a `comp-hero-*` component must carry a non-empty heading value in its first content block by the time content-extraction finishes, sourced from a canonical writer-controlled surface (primary service / location / solution / unit-type analogue) rather than left blank for the renderer to "default" without any defaulting rule in place.

## Violated Framework Intent

The writer skill's `kit/contracts.md` declares heading hierarchy `H1 - Page title (one per page, inside the hero section)`. That is a normative contract that the hero block is the carrier of the page H1. The per-unit subroutine templates for service, location, solution, industry, resource, core-homepage, core-about, and core-contact violate this contract by emitting hero markdown sections as prose paragraphs only, with no H1 marker line. The render-ready interpolation rule those templates carry governs entity-token substitution inside prose (e.g. `[Service]` inside paragraph copy), not H1 emission. Six other unit templates (case-study-page, comparison-page, category-page, buying-guide, core-pricing, product-page) honor the contract and explicitly emit `# [Page Title]`. The drift is intra-skill: the writer's own kit contract is contradicted by eight of its own unit subroutines.

## Why This Is Framework-Owned

Three of the four layers that propagate the defect live in the framework, not the consumer app:

1. Writer unit subroutines under `write-content/subroutines/units/` decide whether hero markdown carries an H1.
2. The shared section-shape contract at `_shared/schemas/section-shape-contract.ts` and the content-extraction subroutine at `dev-build-astro/subroutines/phases/content-extraction.md` decide whether `blocks[].heading` is required, optional, or backed by a canonical fallback.
3. The post-build verifier `test-verify/subroutines/verify/meta-content-coverage` decides whether an empty rendered `<h1>` HALTs the build.

The fourth layer (the consumer's hero component file rendering `<h1>{heading}</h1>` with no fallback) is consumer-owned but downstream and irrelevant to root-cause: even with a defensive renderer fallback, every other framework consumer would still ship empty-heading JSON data files and depend on every renderer to defend itself. Defense at the rendering edge is the wrong layer for a contract this systemic.

## Broken Systemic Contract

The framework currently has no single layer that guarantees the hero block carries a non-empty heading by the time the build completes. Three layers each fail open:

1. Writer subroutines for 8 unit kinds emit hero markdown without an H1 line; the kit contract that says hero owns the H1 is unenforced inside the writer's own per-unit templates.
2. Content-extraction parses hero markdown into `{heading, content, shape}` with `heading` optional. No HALT fires when a hero block heading resolves to the empty string. No fallback ties `hero.blocks[0].heading` to `meta.title` or to the writer `inputs.primary_service` / unit-type analogue.
3. `test-verify/subroutines/verify/meta-content-coverage` (added 2026-05-23) does enforce one non-empty `<h1>` per built indexable route via `META_H1_EMPTY:<route>` and `META_H1_DUPLICATE:<route>:<count>`. But it runs only in the `development-render-verify` phase of blueprint-driven website runs (local-business-website, national-brand-website, ecommerce-website). It does nothing for consumer sites that bypass `test-verify` (direct edits to per-page JSON data files, ad-hoc rebuilds, or hand-authored data) and it does nothing to prevent the upstream empty heading from entering the JSON data file in the first place.

The systemic contract that should exist - "the hero block carries a non-empty heading and the build halts otherwise" - is split across three skills, each implementing only part of the guard, with the strongest guard (the verifier) being opt-in to a specific phase.

## Scope Of The Framework Problem

In scope:

- `write-content/subroutines/units/service-page.md` Step 4 "Write Hero Section" and the equivalent hero-section steps in `location-page.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`, `core-homepage.md`, `core-about.md`, `core-contact.md` (eight unit subroutines that do not emit an H1).
- `write-content/kit/contracts.md` §Heading Hierarchy and the canonical Section Markers example, which currently states the contract but is not enforced by the per-unit templates.
- `dev-build-astro/subroutines/phases/content-extraction.md` Level-2 block parser, which emits `heading: ""` without HALT.
- `_shared/schemas/section-shape-contract.ts` block shape variants, which type `heading?: string` everywhere with no hero-specific required-ness override.
- `dev-build-astro/kit/contracts.md` and `dev-build-astro/subroutines/phases/page-assembly.md` precedence rules, which do not declare a `meta.title` fallback for an empty hero heading.
- `test-verify/subroutines/verify/meta-content-coverage` and the blueprint wiring that determines whether the verifier runs unconditionally vs. opt-in.

Out of scope:

- Consumer-owned renderer fallback logic.
- Repair of already-built consumer sites that carry empty heading JSON data.
- SEO-tooling additions beyond H1 presence (lang, robots, OG, structured data).

## Recommended Direction

Single cohesive fix at three layers, all framework-side, in this order of upstream-ness:

1. **Writer kit + unit subroutines.** Add a render-ready H1 emission rule to `write-content/kit/contracts.md` §Heading Hierarchy that names the canonical source per unit kind (e.g., `inputs.primary_service` for service-page, `inputs.location_name` for location-page, the unit-type analogue from §Render-Ready Field Contract for every other unit). Update the eight non-conforming unit subroutines to include a `# [Unit-Type Analogue]` line as the first line inside `<!-- section: hero -->` and add the same boilerplate render-ready interpolation rule that already governs other section headings. Cross-check: the six already-conforming unit subroutines (case-study, comparison, category, buying-guide, core-pricing, product) become reference examples, not drift.

2. **Section-shape contract + content-extraction guard.** Promote `hero` to a named shape role in `_shared/schemas/section-shape-contract.ts` with `heading: string` (required, non-empty). Add a HALT in `dev-build-astro/subroutines/phases/content-extraction.md` Step 3 - Mode A: when a composition section resolves to a `comp-hero-*` component and the projected block has an empty heading, HALT with a structured error referencing the writer unit kind and the canonical source field that should have produced it. Do not add a silent fallback to `meta.title` - silent fallbacks paper over writer drift and let the kit contract decay again.

3. **Verifier wiring.** Move `verify/meta-content-coverage` out of blueprint-opt-in territory into a verifier that runs unconditionally after `phases/page-assembly` for any consumer that runs `dev-build-astro`, not only the three website blueprints. Either register it in `dev-build-astro/verification-gates.json` directly, or make the blueprint phase mandatory rather than opt-in. The verifier code already enforces the right contract (`META_H1_EMPTY:<route>`); the gap is wiring, not logic.

Together, layer 1 fixes the writer drift at source, layer 2 fail-stops the build if writer drift slips through, and layer 3 fail-stops the build if extraction drift slips through. Three orthogonal guards for one contract.

## Acceptance Criteria

- The eight non-conforming writer unit subroutines emit `# [render-ready unit-type analogue]` as the first line inside `<!-- section: hero -->` and carry the same render-ready interpolation rule already used for other section headings.
- `write-content/kit/contracts.md` §Heading Hierarchy explicitly names the canonical source field per unit kind and links to each unit subroutine; the `## [Page Title]` example in the Section Markers section is reconciled with the actual contract (H1 vs H2).
- `_shared/schemas/section-shape-contract.ts` carries a `hero` shape with non-empty heading required-ness, or otherwise typed so an empty heading cannot satisfy the `comp-hero-*` parser contract.
- `dev-build-astro/subroutines/phases/content-extraction.md` HALTs with a structured code (e.g. `HERO_HEADING_EMPTY:<page>:<unit_kind>`) when a hero-component-bound block emits an empty heading. No silent fallback is added.
- `test-verify/subroutines/verify/meta-content-coverage` runs unconditionally for any `dev-build-astro` consumer, not only the three website blueprints. The verifier's existing `META_H1_EMPTY:<route>` failure path is reachable without blueprint opt-in.
- Fixture coverage added: one writer fixture per fixed unit kind (eight new fixtures) asserting hero markdown carries an H1; one content-extraction fixture asserting the new HALT fires; one `meta-content-coverage` fixture asserting empty `<h1></h1>` is caught when the verifier runs from a non-website blueprint path.

## Constraints And Exclusions

- Do not add a silent `meta.title` fallback in content-extraction or page-assembly. Fail-stop, do not paper over.
- Do not modify the consumer-owned `HeroInner.astro` rendering pattern. The framework should make consumer-side defensive fallbacks unnecessary, not enshrine them.
- Do not repair existing consumer JSON data files as part of the framework fix. Affected consumers run a one-time data-side patch outside the framework issue (already completed for the originating consumer).
- Do not expand `meta-content-coverage` to other SEO assertions (lang, robots, OG, structured data) in this issue. Keep the contract scope to H1 presence and uniqueness.
- Six unit subroutines (case-study-page, comparison-page, category-page, buying-guide, core-pricing, product-page) already emit a hero H1 and must not be changed defensively; treat them as the reference shape the eight non-conforming subroutines align to.

## Sanitized Evidence Summary

- Eight of fourteen `write-content` per-unit subroutines emit hero markdown as prose paragraphs with no H1 line, contradicting the writer's own `kit/contracts.md` §Heading Hierarchy.
- Content-extraction Level-2 block parser stores `{heading, content, shape}` with `heading` optional and has no rule, HALT, or fallback that fires when a hero-bound block resolves to the empty string.
- The shared section-shape schema has no `hero` role; all shape variants type `heading?: string`.
- A post-build DOM verifier exists in `test-verify` (`verify/meta-content-coverage`) and emits `META_H1_EMPTY:<route>` and `META_H1_DUPLICATE:<route>:<count>`, but only the three website blueprints wire it into a phase that runs after page-assembly. Consumers outside those blueprints, and consumers that bypass the verify phase, never run the check.
- The recent framework merge introduced the verifier (commit `db239432`, 2026-05-23) but did not touch the upstream writer-template drift or the extraction-time contract. Two of the three needed layers remain unfixed after merge; the third (verifier) is wired only into blueprint-driven website runs.
- The pipeline locator for the originating bug: writer unit subroutine omits H1 → content-extraction emits `heading: ""` without HALT → page-assembly passes empty string into hero component → consumer renderer interpolates empty string into `<h1></h1>` → no unconditional post-build gate catches the empty DOM H1 for this consumer's build path.

## Framework Context Anchors

### Skills

- `.claude/skills/write-content/subroutines/units/service-page.md` (Step 4 hero template, no H1)
- `.claude/skills/write-content/subroutines/units/location-page.md` (hero template, no H1)
- `.claude/skills/write-content/subroutines/units/solution-page.md` (hero template, no H1)
- `.claude/skills/write-content/subroutines/units/industry-page.md` (hero template, no H1)
- `.claude/skills/write-content/subroutines/units/resource-page.md` (hero template, no H1)
- `.claude/skills/write-content/subroutines/units/core-homepage.md` (hero step, no H1)
- `.claude/skills/write-content/subroutines/units/core-about.md` (hero step, no H1)
- `.claude/skills/write-content/subroutines/units/core-contact.md` (hero step, no H1)
- `.claude/skills/write-content/subroutines/units/case-study-page.md` (hero H1 reference)
- `.claude/skills/write-content/subroutines/units/comparison-page.md` (hero H1 reference)
- `.claude/skills/write-content/subroutines/units/category-page.md` (hero H1 reference)
- `.claude/skills/write-content/subroutines/units/buying-guide.md` (hero H1 reference)
- `.claude/skills/write-content/subroutines/units/core-pricing.md` (hero H1 reference)
- `.claude/skills/write-content/subroutines/units/product-page.md` (product-title H1 reference)
- `.claude/skills/write-content/kit/contracts.md` (§Heading Hierarchy contract surface)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Level-2 block parser)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (no fallback rule)
- `.claude/skills/dev-build-astro/kit/contracts.md` (precedence rules)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (block shape variants)
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (existing post-build H1 verifier)
- `.claude/skills/test-verify/scripts/extract-meta-slice.js` (built-DOM H1 extractor)
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (markdown-only heading checks; no DOM)

### Documentation

- `.claude/docs/reference-index.md` (skill purpose rows for write-content, dev-build-astro, test-verify, test-content-quality)
- `.claude/docs/validation.md` (referenced by every verifier, no H1 contract surface)

### Workflow

- `.claude/workflow/skill-shape-contract.md` (skill-shape boundary for all touched skills)

### Principles

- None directly relevant; no `_principles/principles-*.md` declares an H1 contract.

### Root Artifacts

- `website/src/data/services/malpractice-experts.json` and 28 sibling JSON data files (evidence; not in framework scope)
- `website/src/components/heroes/HeroInner.astro` (consumer-owned renderer; not in framework scope)

## Doc/Code Tensions

- `write-content/kit/contracts.md` §Heading Hierarchy declares "H1 - Page title (one per page, inside the hero section)" as a normative contract. Eight of fourteen per-unit subroutines under `write-content/subroutines/units/` contradict this contract by emitting hero markdown with no H1 line. The contract is documented but unenforced inside the writer's own per-unit templates.
- `write-content/kit/contracts.md` Section Markers canonical example shows `## [Page Title / H1 Heading]` (H2 syntax) inside `<!-- section: hero -->`. The label says "H1 Heading" but the markdown syntax used is `##` (H2). Either the example syntax is wrong or the label is wrong; resolve in lockstep with the H1 contract update.
- `test-verify/subroutines/verify/meta-content-coverage` enforces one non-empty `<h1>` per indexable route via `META_H1_EMPTY:<route>` failures, but the contract is wired only into the three website blueprints' `development-render-verify` phase. `dev-build-astro/verification-gates.json` does not register it. Live wiring contradicts the implicit framework intent that "one non-empty H1 per page" is a universal contract rather than a website-blueprint convention.
