# Planning Brief - Hero H1 Contract (seed import)

Imported from `issues/P-draft-hero-h1-contract.md` (untouched).

## User Intent Snapshot

- **Requested change.** Close the framework-side contract gap that let 29 built pages ship with empty `<h1></h1>` tags, and decide whether to abstract that fix beyond the hero/H1 case to the broader class of "required render-ready field carried by a public role" before committing scope.
- **Outcome sought.** Exactly one layer in the framework guarantees that every required render-ready field on a present composition section is non-empty by the time the build completes, with HALT-stop behavior rather than silent fallback.
- **Why this matters now.** A consumer site shipped ~1/3 of its routes with empty `<h1>` because three framework layers each fail-open. The merged framework (verifier commit `db239432`, 2026-05-23) only adds a post-build verifier wired into website blueprints; the upstream writer-template drift and the extraction-time contract are still unfixed.
- **Constraints and exclusions.** No silent `meta.title` fallback. No consumer-renderer changes. No repair of already-built consumer JSON data. No expansion to non-H1 SEO assertions (lang/robots/OG/structured data). Six unit subroutines that already emit hero H1 (case-study, comparison, category, buying-guide, core-pricing, product) are reference shape, not drift.
- **Decision trigger.** Operator-confirmed abstraction scope (planning grill, 2026-05-27): per-role required-field semantics added to `section-shape-contract.ts`, Render-Ready Field Contract extended with canonical-source declarations referenced from each unit subroutine, hero markdown owns `# [Page Title]`.

## Scope

In scope per the seed:

- `write-content/subroutines/units/{service,location,solution,industry,resource,core-homepage,core-about,core-contact}-page.md` hero sections (eight unit subroutines without an H1 emission line).
- `write-content/kit/contracts.md` §Heading Hierarchy and the Section Markers canonical example (which uses `##` but labels itself "H1 Heading"). Also touches the existing §Render-Ready Field Contract, which already enumerates render-eligible visible-copy fields and forbidden authoring-label prefixes.
- `dev-build-astro/subroutines/phases/content-extraction.md` Mode A composition-driven extraction, which already HALTs on `SECTION_SHAPE_MISMATCH` but does not HALT when a required role-field on a non-conditional composition section resolves empty.
- `_shared/schemas/section-shape-contract.ts` block shape variants; no `hero` role exists today; all shape variants type `heading?: string` and no per-role required-field semantics.
- `dev-build-astro/kit/contracts.md` and `dev-build-astro/subroutines/phases/page-assembly.md` precedence rules (no `meta.title` fallback to add - the contract is "fail-stop, do not paper over").
- `test-verify/subroutines/verify/meta-content-coverage` and the blueprint wiring that gates whether the verifier runs unconditionally vs. opt-in to the three website blueprints.

Per-role required-field semantics added to `_shared/schemas/section-shape-contract.ts` (operator-confirmed 2026-05-27): every role entry carries `required_fields`, a new `hero` role declares `required_fields: ['heading']`, and a generic `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT in `content-extraction.md` Mode A replaces the seed's hero-only `HERO_HEADING_EMPTY:<page>:<unit_kind>` HALT. Hero heading is today's instance; future required role-fields (`cta` headline/ctaText/ctaHref, `callout` quote/attribution, `faq` item question/answer, `stats` value/label, `process-steps` step/title, `list-items` title) inherit the same enforcement path with no new mental model.

## Non-Goals

- Consumer-owned renderer fallback changes (e.g., `HeroInner.astro` defensive defaults).
- Repair of existing consumer JSON data files that already carry empty headings.
- Adding non-H1 SEO checks to `meta-content-coverage` (lang, robots, OG, structured data).
- Changing the six already-conforming unit subroutines' hero emission shape.
- A silent `meta.title` fallback in content-extraction or page-assembly.
- Moving H1 ownership downstream into page-assembly or `meta.title` injection (rejected Section Markers fork - Option B).
- Duplicating per-role required-field declarations or per-unit-type canonical-source mappings inside each unit subroutine (rejected writer-mechanism fork - Option B/C; the contract clause is the single source of truth and unit subroutines reference it).
- Broadening `meta-content-coverage` verifier scope beyond H1 presence/uniqueness; the verifier change is wiring-only.

## Deliverables

- Updated `_shared/schemas/section-shape-contract.ts` with `required_fields` metadata per role entry plus a new `hero` role (`required_fields: ['heading']`); mirrored in `_shared/schemas/section-shape-contract.md`.
- Extension to `write-content/kit/contracts.md` §Render-Ready Field Contract that declares the canonical source field per role's required field (hero heading sourced from `inputs.primary_service`, `inputs.primary_location`, `solution_name`, `industry_name`, `resource_topic`, etc. per unit kind, in line with the display-label inputs already enumerated in the existing contract paragraph).
- Thin per-unit references in the eight non-conforming unit subroutines' hero step that emit `# [render-ready source]` and point to the contract clause without duplicating its text.
- Fix to the Section Markers canonical example in `write-content/kit/contracts.md` from `## [Page Title / H1 Heading]` to `# [Page Title]`.
- New `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT in `dev-build-astro/subroutines/phases/content-extraction.md` Mode A Step 3, paralleling the existing `SECTION_SHAPE_MISMATCH` HALT and firing only on non-conditional composition sections.
- Verifier wiring change so `test-verify/subroutines/verify/meta-content-coverage` runs unconditionally for any `dev-build-astro` consumer (either registered in `dev-build-astro/verification-gates.json` directly or the blueprint phase made mandatory rather than opt-in).
- Fixture coverage: eight per-unit writer hero fixtures, one per-role `required_fields` type-shape fixture, one `SECTION_FIELD_EMPTY` HALT fixture for extraction, one non-website-blueprint reachability fixture for `meta-content-coverage`.
- Update to `.claude/docs/reference-index.md` for any added, renamed, or removed framework files per `tamdoma-implement-issue` rule.

## Inputs Reviewed

- `issues/P-draft-hero-h1-contract.md` - portable seed report (verbatim source).
- `.claude/docs/reference-index.md` - framework reference index.
- `.claude/skills/write-content/kit/contracts.md` - existing Render-Ready Field Contract, Heading Hierarchy clause, Section Markers example.
- `.claude/skills/_shared/schemas/section-shape-contract.ts` - 13 public role entries; none typed as `hero`; all `heading` declared optional via shape variants.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - Mode A extraction with `SECTION_SHAPE_MISMATCH`, `UNRESOLVED_CONTENT_SOURCE`, `BLOCK_DETECTION_GAP` HALT shapes; no empty-required-field HALT.
- Sanitized evidence in the seed: 8 of 14 writer unit subroutines emit hero markdown without H1; section-shape schema has no `hero` role; post-build verifier exists but is wired only into the three website blueprints' `development-render-verify` phase.

## Findings (carried from seed)

- The Render-Ready Field Contract at `write-content/kit/contracts.md` already enumerates render-eligible visible-copy fields ("H1 hero text, H2 section headings, anchor text, CTA labels, section labels, any field whose value is interpolated verbatim into a downstream component prop") and binds the full render-eligible field class to a producer contract plus the deterministic `test-content-quality` validator. The hero H1 case fits this existing abstraction; the gap is that the contract does not state which fields are required for which composition role.
- The section-shape vocabulary at `_shared/schemas/section-shape-contract.ts` lists `fields` per role but does not distinguish required vs optional fields per role. Hero is not a role at all.
- Mode A content extraction already HALTs on `SECTION_SHAPE_MISMATCH` (declared role vs detected shape_kind). The natural sibling HALT would be `SECTION_FIELD_EMPTY` for non-conditional composition sections with empty required fields.
- The Section Markers canonical example in `write-content/kit/contracts.md` shows `## [Page Title / H1 Heading]` (H2 markdown) while the adjacent Heading Hierarchy clause declares H1 is page-title in the hero section. Either the example is wrong or the contract is wrong; the grill needs to pin which.

## Decision Framing

Three forks resolved via the planning grill gate (2026-05-27):

1. **Abstraction scope** - per-role required-field semantics. The schema declares `required_fields` per role entry; extraction HALTs on any empty required field on a non-conditional composition section. Hero heading is the first instance; future required role-fields inherit the same enforcement path with no new mental model.
2. **Writer-side mechanism** - extend `write-content/kit/contracts.md` §Render-Ready Field Contract with canonical-source declarations per role's required field. Unit subroutines carry a thin reference line in the hero step (`# [render-ready source]`), not duplicated prose. One contract surface, eight thin references, no per-unit drift surface.
3. **Section Markers example** - fix the canonical example to `# [Page Title]`. H1 ownership stays in writer hero markdown, matching the six already-conforming unit subroutines and the existing Heading Hierarchy clause.

Verifier-scope question (implicit Q4 not asked) defaults to narrow: keep `meta-content-coverage` focused on H1 presence/uniqueness; only fix the wiring. Broader required-slot DOM verification is out of scope for this issue.

## Recommended Direction

Single cohesive fix at three layers, upstream-most first:

1. **Writer kit + unit subroutines.** Fix the Section Markers canonical example in `write-content/kit/contracts.md` from `## [Page Title / H1 Heading]` to `# [Page Title]`. Extend §Render-Ready Field Contract with a canonical-source clause that names the per-role required-field source per unit kind (hero heading from `inputs.primary_service` for service-page, `inputs.primary_location` for location-page, `solution_name`, `industry_name`, `resource_topic`, `customer_name`, etc. - terms already enumerated in the existing Render-Ready Field Contract paragraph). Update the eight non-conforming unit subroutines' hero step to emit `# [render-ready source]` as the first line inside `<!-- section: hero -->`, with a one-line reference to the contract clause instead of duplicated prose.
2. **Section-shape contract + content-extraction guard.** Add per-role `required_fields` metadata to `_shared/schemas/section-shape-contract.ts` and mirror in the markdown sibling. Add a `hero` role with `required_fields: ['heading']` and a `comp-hero-*` consumer expectation. Add a generic `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT in `dev-build-astro/subroutines/phases/content-extraction.md` Mode A, paralleling the existing `SECTION_SHAPE_MISMATCH` HALT. The HALT fires when a non-conditional composition section's required role-field resolves empty. No silent fallback to `meta.title` or any other surface.
3. **Verifier wiring.** Move `verify/meta-content-coverage` out of blueprint-opt-in territory so it runs unconditionally after `page-assembly` for any `dev-build-astro` consumer. Either register it in `dev-build-astro/verification-gates.json` directly, or make the blueprint phase mandatory rather than opt-in. Verifier logic already enforces `META_H1_EMPTY` / `META_H1_DUPLICATE`; the gap is wiring, not logic. Verifier scope stays narrow to H1 presence/uniqueness.

Together: layer 1 fixes writer drift at source via the contract clause; layer 2 fail-stops the build when any required role-field is empty (hero heading is today's instance, future role-fields inherit); layer 3 fail-stops the build when the empty-DOM-H1 symptom reaches the built artifact. Three orthogonal guards, one contract, one new mental concept (`required_fields` on existing role entries).

## Detailed Checklist

**Writer-side workstream:**

- [ ] Fix Section Markers canonical example in `write-content/kit/contracts.md` from `## [Page Title / H1 Heading]` to `# [Page Title]`.
- [ ] Extend §Render-Ready Field Contract in `write-content/kit/contracts.md` with a per-role canonical-source clause naming the unit-kind → render-ready field mappings (service-page → `inputs.primary_service`; location-page → `inputs.primary_location`; solution-page → `solution_name`; industry-page → `industry_name`; resource-page → `resource_topic`; core-homepage, core-about, core-contact → operator-decided in implementation phase per kit convention).
- [ ] Update each of the eight non-conforming unit subroutines' hero step (`write-content/subroutines/units/{service,location,solution,industry,resource,core-homepage,core-about,core-contact}-page.md`) to emit `# [render-ready source]` as the first line inside `<!-- section: hero -->`, referencing the §Render-Ready Field Contract canonical-source clause.
- [ ] Audit the six already-conforming unit subroutines (`case-study-page.md`, `comparison-page.md`, `category-page.md`, `buying-guide.md`, `core-pricing.md`, `product-page.md`); confirm they need no defensive change.

**Schema + extraction workstream:**

- [ ] Add `required_fields: readonly string[]` (or equivalent typed shape) to each entry in `SECTION_SHAPE_VOCABULARY` at `_shared/schemas/section-shape-contract.ts`. Default `[]` for roles with no required field; explicit required fields decided per role in implementation phase.
- [ ] Add a `hero` role entry to `SECTION_SHAPE_VOCABULARY` with `required_fields: ['heading']`, `shape_kind` and writer pattern operator-decided in implementation phase, and a `comp-hero-*` consumer-component expectation.
- [ ] Mirror the change in the markdown sibling `_shared/schemas/section-shape-contract.md`.
- [ ] Add the `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT to `dev-build-astro/subroutines/phases/content-extraction.md` Mode A Step 3, paralleling the existing `SECTION_SHAPE_MISMATCH` HALT. Fire on non-conditional composition sections only; preserve the existing INFO skip path for absent conditional sections.

**Verifier wiring workstream:**

- [ ] Register `verify/meta-content-coverage` in `dev-build-astro/verification-gates.json` so it runs unconditionally after `phases/page-assembly` for every consumer, or make the blueprint phase mandatory rather than opt-in. Operator-decide between the two wiring shapes in implementation phase based on host-codebase fit.
- [ ] Confirm verifier code at `test-verify/subroutines/verify/meta-content-coverage.md` and `test-verify/scripts/extract-meta-slice.js` needs no logic change; existing `META_H1_EMPTY:<route>` failure path is reachable.

**Fixture workstream:**

- [ ] Add one writer fixture per fixed unit kind (eight new fixtures) asserting hero markdown carries `# [render-ready source]` and references the contract clause.
- [ ] Add a `SECTION_FIELD_EMPTY` HALT fixture for `dev-build-astro/subroutines/phases/content-extraction.md` Mode A, paralleling existing `SECTION_SHAPE_MISMATCH` fixtures.
- [ ] Add a `meta-content-coverage` fixture asserting the verifier reaches the `META_H1_EMPTY:<route>` failure path from a non-website-blueprint dispatch context.
- [ ] Add a type-shape fixture for `_shared/schemas/section-shape-contract.ts` per-role `required_fields` coverage.

**Documentation workstream:**

- [ ] Update `.claude/docs/reference-index.md` for any added, renamed, or removed framework files per `tamdoma-implement-issue` rule.
- [ ] Update `_shared/schemas/section-shape-contract.md` to reflect the new `required_fields` field and the new `hero` role.

## Acceptance Criteria

- The eight non-conforming writer unit subroutines emit `# [render-ready source]` as the first line inside `<!-- section: hero -->` and carry a thin reference to the §Render-Ready Field Contract canonical-source clause (no duplicated prose).
- `write-content/kit/contracts.md` §Render-Ready Field Contract declares the canonical source field per unit kind for every role with required fields. The Section Markers canonical example uses `# [Page Title]` (not `##`). The Heading Hierarchy clause and the canonical example are mutually consistent.
- `_shared/schemas/section-shape-contract.ts` carries `required_fields` metadata per role entry and a new `hero` role with `required_fields: ['heading']`. The markdown sibling `_shared/schemas/section-shape-contract.md` mirrors the change. An empty heading on a hero-bound composition section cannot satisfy the per-role required-fields type contract.
- `dev-build-astro/subroutines/phases/content-extraction.md` HALTs with `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` when a non-conditional composition section's required role-field resolves empty. No silent fallback to `meta.title` or any other surface added.
- `test-verify/subroutines/verify/meta-content-coverage` runs unconditionally for any `dev-build-astro` consumer; the existing `META_H1_EMPTY:<route>` failure path is reachable without blueprint opt-in.
- Fixture coverage exists: one writer fixture per fixed unit kind (eight); one content-extraction `SECTION_FIELD_EMPTY` HALT fixture; one `meta-content-coverage` fixture reaching `META_H1_EMPTY:<route>` from a non-website-blueprint dispatch context; one type-shape fixture for per-role `required_fields` coverage.
- `.claude/docs/reference-index.md` is updated for any added, renamed, or removed framework files per `tamdoma-implement-issue` rule.

## Done Means

- One judged synthesis plan exists at `planning/plan.md`.
- Both consultant files contain substantive independent positions plus substantive rebuttal addendums.
- Operator-approved synthesis advances the issue root to `P-synth` then `I-draft`.

## Framework Anchors

### Skills

- `.claude/skills/write-content/kit/contracts.md` - Heading Hierarchy, Section Markers example, Render-Ready Field Contract.
- `.claude/skills/write-content/subroutines/units/service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`, `core-homepage.md`, `core-about.md`, `core-contact.md` - eight non-conforming unit subroutines per seed.
- `.claude/skills/write-content/subroutines/units/case-study-page.md`, `comparison-page.md`, `category-page.md`, `buying-guide.md`, `core-pricing.md`, `product-page.md` - six reference subroutines that already emit hero H1.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - Mode A composition-driven extraction; existing `SECTION_SHAPE_MISMATCH`, `UNRESOLVED_CONTENT_SOURCE`, `BLOCK_DETECTION_GAP` HALT shapes.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - precedence rules; no current `meta.title` fallback.
- `.claude/skills/dev-build-astro/kit/contracts.md` - dev-build-astro data and component contracts.
- `.claude/skills/_shared/schemas/section-shape-contract.ts` - 13 public role entries; no `hero`; no required-field semantics per role.
- `.claude/skills/_shared/schemas/section-shape-contract.md` - markdown mirror of the section-shape contract.
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` - existing post-build H1 verifier emitting `META_H1_EMPTY:<route>` and `META_H1_DUPLICATE:<route>:<count>`.
- `.claude/skills/test-verify/scripts/extract-meta-slice.js` - built-DOM H1 extractor.
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` - markdown-only heading checks; no DOM coverage.

### Documentation

- `.claude/docs/reference-index.md` - lookup map for framework grounding.
- `.claude/docs/validation.md` - referenced by every verifier; no H1 contract surface today.

### Workflow

- `.claude/workflow/skill-shape-contract.md` - skill-shape boundary for every touched skill.

### Principles

- None directly relevant; no `_principles/principles-*.md` declares an H1 or required-field contract today.

### Root Artifacts

- `issues/P-draft-hero-h1-contract.md` - seed report (untouched).
- `website/src/data/services/malpractice-experts.json` and 28 sibling JSON data files - evidence cited in seed; not in framework scope.
- `website/src/components/heroes/HeroInner.astro` - consumer-owned renderer; not in framework scope.

## Doc/Code Tensions

- `write-content/kit/contracts.md` §Heading Hierarchy declares "H1 - Page title (one per page, inside the hero section)" while eight of fourteen per-unit subroutines emit hero markdown without an H1 line. Contract is unenforced inside the writer's own templates.
- `write-content/kit/contracts.md` Section Markers canonical example shows `## [Page Title / H1 Heading]` (H2 markdown) inside `<!-- section: hero -->`. The label says "H1 Heading" but the syntax is `##`. Either the example or the label is wrong.
- `_shared/schemas/section-shape-contract.ts` has no `hero` role; all 13 listed roles type `heading?: string` and carry no per-role required-field metadata. The schema cannot enforce hero-heading required-ness today.
- `dev-build-astro/subroutines/phases/content-extraction.md` Mode A already HALTs on `SECTION_SHAPE_MISMATCH`, `UNRESOLVED_CONTENT_SOURCE`, and `BLOCK_DETECTION_GAP`, but emits `{ heading, content, shape }` blocks with no HALT when a present composition section's required field resolves empty.
- `test-verify/subroutines/verify/meta-content-coverage` enforces one non-empty `<h1>` per indexable route via `META_H1_EMPTY:<route>` failures, but `dev-build-astro/verification-gates.json` does not register it. The contract is wired only into the three website blueprints' `development-render-verify` phase. Live wiring contradicts the implicit framework intent that "one non-empty H1 per page" is a universal contract.

## Addendum Log

- 2026-05-27: Seed report imported from `issues/P-draft-hero-h1-contract.md` (untouched). Issue scaffold materialized at `issues/P-draft-hero-h1-contract/`. Planning grill gate fired on operator signal "Grill me if needed"; three forks queued for operator answers before initial planning positions are written.
- 2026-05-27: Planning grill pass closed. Three forks resolved: per-role `required_fields` semantics in `_shared/schemas/section-shape-contract.ts`; `write-content/kit/contracts.md` §Render-Ready Field Contract extension with thin per-unit references; Section Markers canonical example fixed to `# [Page Title]`. Verifier scope stays narrow to H1 presence/uniqueness (implicit Q4 default).
