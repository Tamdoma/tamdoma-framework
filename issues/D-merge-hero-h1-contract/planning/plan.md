# Planning Brief - Hero H1 Contract (synthesized)

Imported from `issues/P-draft-hero-h1-contract.md` (untouched). Synthesis merges both consultant independent positions plus two rebuttal rounds (deeper-debate authorized 2026-05-27).

## User Intent Snapshot

- **Requested change.** Close the framework-side contract gap that let 29 built pages ship with empty `<h1></h1>` tags, and abstract that fix beyond the hero-only case to the broader class of "required render-ready field carried by a public role."
- **Outcome sought.** Exactly one layer in the framework guarantees that every required render-ready field on a present composition section is non-empty by the time the build completes, with HALT-stop behavior rather than silent fallback.
- **Why this matters now.** A consumer site shipped ~1/3 of its routes with empty `<h1>` because three framework layers each fail-open. The merged framework (verifier commit `db239432`, 2026-05-23) only adds a post-build verifier wired into website blueprints; the upstream writer-template drift and the extraction-time contract are still unfixed.
- **Constraints and exclusions.** No silent `meta.title` fallback. No consumer-renderer changes. No repair of already-built consumer JSON data. No expansion to non-H1 SEO assertions (lang/robots/OG/structured data). Six unit subroutines that already emit hero H1 (case-study, comparison, category, buying-guide, core-pricing, product) are reference shape, not drift.
- **Decision trigger.** Operator-confirmed abstraction scope (planning grill, 2026-05-27): per-role required-field semantics added to `section-shape-contract.ts`, Render-Ready Field Contract extended with canonical-source declarations referenced from each unit subroutine, hero markdown owns `# [Page Title]`.

## Scope

In scope per the seed plus the synthesized refinements:

- `write-content/subroutines/units/{service,location,solution,industry,resource}-page.md` - five page-kind unit subroutines that already emit `<!-- section: hero -->` without an H1 line. Fix: add `# [render-ready source]` as the first line inside the existing marker.
- `write-content/subroutines/units/{core-homepage,core-about,core-contact}-page.md` - three core unit subroutines that emit neither the marker nor an H1 today. Fix: add `<!-- section: hero -->` plus a first-line H1, sourced from `inputs.business.name` (templates: `# [Business Name]`, `# About [Business Name]`, `# Contact [Business Name]`).
- `write-content/kit/contracts.md` §Heading Hierarchy, §Section Markers canonical example (currently shows `## [Page Title / H1 Heading]`), and §Render-Ready Field Contract (gains the canonical-source clause).
- `_shared/schemas/section-shape-contract.ts` block-shape variants. Today: 12-entry vocabulary, no `hero` role, all shape variants type `heading?: string`, no per-role required-field semantics. Fix: add `required_fields: readonly string[]` per entry (default `[]` for the 12 existing entries), add a new `hero` role with `shape_kind: 'paragraphs'`, `required_fields: ['heading']`, `writer_pattern: 'H1 plus value-prop prose with optional CTA or stats'`.
- `_shared/schemas/section-shape-contract.md` - mirrored markdown sibling.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` - currently asserts `SECTION_SHAPE_VOCABULARY.length === 12`; the scanner's expected-count and its minimal-contract test fixture must update in the same change as the schema or `bun run sections:scan` and `bun run framework:verify` break.
- `dev-build-astro/subroutines/phases/content-extraction.md` Mode A composition-driven extraction. Today HALTs on `SECTION_SHAPE_MISMATCH`, `UNRESOLVED_CONTENT_SOURCE`, `BLOCK_DETECTION_GAP`; no empty-required-field HALT. Fix: add `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT for **non-conditional sections and present conditional sections**; preserve INFO skip for absent conditional sections only.
- `design-create-compositions/kit/contracts.md` plus framework-owned composition fixtures/templates that today either map `comp-hero-*` consumers without declaring `role: 'hero'` or use a closer-fit role such as `body-prose`. Fix: scoped retrofit audit (see §Decision below for the three buckets).
- `dev-build-astro/verification-gates.json` and a new local gate script `dev-build-astro/scripts/verify-h1-meta-content.js`, plus a new shared library `_shared/libraries/meta-slice/` extracted from `test-verify/scripts/extract-meta-slice.js`.
- `test-verify/subroutines/verify/meta-content-coverage.md` and `test-verify/scripts/extract-meta-slice.js` - keep narrow to H1 presence/uniqueness; refactor the H1 slice helper into the new shared library and consume it from both the existing CLI wrapper and the new `dev-build-astro` gate script.

## Non-Goals

- Consumer-owned renderer fallback changes (e.g., `HeroInner.astro` defensive defaults).
- Repair of existing consumer JSON data files that already carry empty headings.
- Adding non-H1 SEO checks to `meta-content-coverage` (lang, robots, OG, structured data).
- Changing the six already-conforming unit subroutines' hero emission shape.
- A silent `meta.title` fallback in content-extraction or page-assembly.
- Moving H1 ownership downstream into page-assembly or `meta.title` injection (rejected Section Markers fork - Option B).
- Duplicating per-role required-field declarations or per-unit-type canonical-source mappings inside each unit subroutine (rejected writer-mechanism fork - Option B/C; the contract clause is the single source of truth and unit subroutines reference it).
- A writer-marker bridge that uses `<!-- section: hero -->` as a second enforcement key alongside the composition `role` (rejected enforcement-key fork - Option B; would split the contract into two surfaces that can disagree).
- Broadening `meta-content-coverage` verifier scope beyond H1 presence/uniqueness; the verifier change is wiring-only.
- Setting `required_fields` on any role other than the new `hero` role in this issue; non-hero roles default to `[]` and inherit the enforcement path only if a later issue explicitly names a required field and canonical source for that role.
- Cross-skill require pointing from `dev-build-astro/scripts/` at `test-verify/scripts/` (rejected helper-extraction Option iii); duplicating `extract-meta-slice.js` into `dev-build-astro/scripts/` (rejected Option i); inventing a new `_shared/scripts/` folder (rejected Option ii). Synthesis adopts Option iv: shared `_shared/libraries/meta-slice/`.
- Retrofitting composition declarations inside consumer projects (out of scope per the seed boundary; the retrofit audit is bounded to framework checkout buckets α/β/γ in §Decision below).

## Deliverables

- Updated `_shared/schemas/section-shape-contract.ts`: `required_fields: readonly string[]` per entry (default `[]` for the 12 existing entries); new `hero` role with `shape_kind: 'paragraphs'`, `required_fields: ['heading']`, `writer_pattern: 'H1 plus value-prop prose with optional CTA or stats'`. Mirror in `_shared/schemas/section-shape-contract.md`.
- Updated `.claude/hooks/scripts/scan-section-shape-alignment.ts` expected-count assertion (12 -> 13) and the matching minimal-contract test fixture, landed in the same change as the schema update.
- Extension to `write-content/kit/contracts.md` §Render-Ready Field Contract with a canonical-source clause naming the per-unit-kind H1 source: `service-page` -> `inputs.primary_service`; `location-page` -> `inputs.primary_location`; `solution-page` -> `solution_name`; `industry-page` -> `industry_name`; `resource-page` -> `resource_topic`; `core-homepage`, `core-about`, `core-contact` -> `inputs.business.name`.
- Fix to the Section Markers canonical example in `write-content/kit/contracts.md` from `## [Page Title / H1 Heading]` to `# [Page Title]`.
- Five updated page-kind unit subroutines (`service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`): hero step emits `# [render-ready source]` as the first line inside the existing `<!-- section: hero -->` marker, with a one-line reference to the §Render-Ready Field Contract canonical-source clause.
- Three updated core unit subroutines (`core-homepage.md`, `core-about.md`, `core-contact.md`): hero step adds `<!-- section: hero -->` plus `# [Business Name]` / `# About [Business Name]` / `# Contact [Business Name]` as the first line inside the new marker, with the same one-line contract-clause reference.
- New `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT in `dev-build-astro/subroutines/phases/content-extraction.md` Mode A Step 3, placed immediately after the `SECTION_SHAPE_MISMATCH` cross-check passes and after the 3b composition-override merge applies but before the data file is written. Fires for **non-conditional sections and present conditional sections**; preserve INFO skip for **absent conditional sections only**. Hero H1 markdown must project into the section entry's required `heading` field before the empty-field check runs.
- Composition retrofit audit deliverable scoped to three framework-checkout buckets:
  - **(α)** `design-create-compositions/kit/contracts.md` - update the composition producer contract so hero compositions declare `role: 'hero'`.
  - **(β)** every composition fixture under `design-create-compositions/` that maps `comp-hero-*` consumers - declare `role: 'hero'`.
  - **(γ)** any framework-owned composition templates or verifier fixtures (under `dev-build-astro/`, `design-create-compositions/`, `_shared/`, or sibling skill kits) that already use `<!-- section: hero -->` writer markers or `comp-hero-*` consumers - declare `role: 'hero'`.
  - Consumer-project compositions stay out of scope per the existing seed boundary.
- New `_shared/libraries/meta-slice/` shared library extracted from `test-verify/scripts/extract-meta-slice.js`, following the live `_shared/libraries/markdown-leak-walker/` precedent that `dev-build-astro/scripts/verify-markdown-leak.js` already consumes via `require('../../_shared/libraries/markdown-leak-walker')`.
- `test-verify/scripts/extract-meta-slice.js` refactored to consume the new shared library while preserving its existing CLI wrapper behavior; `test-verify/subroutines/verify/meta-content-coverage.md` semantics unchanged.
- New local gate script `dev-build-astro/scripts/verify-h1-meta-content.js` consuming the same `_shared/libraries/meta-slice/` helper, registered as a new gate in `dev-build-astro/verification-gates.json` with `phases: ["development"]`, `blocking: true`, `script: "scripts/verify-h1-meta-content.js"`, `args: ["${project_path}"]`, and a description that matches the locality conventions of the four neighboring gates (`composition-coverage`, `data-granularity`, `architecture-compliance`, `markdown-leak-dist`).
- Fixture coverage:
  - eight writer fixtures (one per fixed unit subroutine) asserting hero markdown begins with `# <expected-render-ready-source>` and references the contract clause;
  - one type-shape fixture asserting every entry in `SECTION_SHAPE_VOCABULARY` declares `required_fields` (default `[]` or explicit) and the new `hero` entry declares `required_fields: ['heading']`;
  - one extraction HALT fixture asserting `SECTION_FIELD_EMPTY:<page>/hero:hero:heading` when a non-conditional or present-conditional composition section with `role: 'hero'` resolves an empty heading;
  - one extraction skip fixture asserting an absent conditional hero section produces an INFO skip, not a HALT;
  - one gate-reachability fixture asserting a non-website-blueprint dev-build-astro consumer with an empty `<h1>` trips the new `verify-h1-meta-content.js` gate;
  - retrofit fixtures for any composition templates/examples updated under buckets α/β/γ.
- Update to `.claude/docs/reference-index.md` for every added or changed framework file: the new `_shared/libraries/meta-slice/` library, the new `dev-build-astro/scripts/verify-h1-meta-content.js` gate script, the new gate row in `verification-gates.json`, and the updated `Related Docs` columns for `section-shape-contract.ts`/`.md` and `content-extraction.md`.

## Inputs Reviewed

- `issues/P-draft-hero-h1-contract.md` - portable seed report (verbatim source).
- `.claude/docs/reference-index.md` - framework reference index.
- `.claude/skills/write-content/kit/contracts.md` - existing Render-Ready Field Contract, Heading Hierarchy clause, Section Markers example.
- `.claude/skills/write-content/subroutines/units/service-page.md` (non-conforming reference), `case-study-page.md` (conforming reference).
- `.claude/skills/_shared/schemas/section-shape-contract.ts` - 12 public role entries; none typed as `hero`; all `heading` declared optional via shape variants.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` - hard-coded 12-entry assertion that breaks on schema expansion.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - Mode A extraction with `SECTION_SHAPE_MISMATCH`, `UNRESOLVED_CONTENT_SOURCE`, `BLOCK_DETECTION_GAP` HALT shapes; no empty-required-field HALT.
- `.claude/skills/dev-build-astro/verification-gates.json` - four existing local gates (`composition-coverage`, `data-granularity`, `architecture-compliance`, `markdown-leak-dist`); all `script:` paths relative to the owning skill.
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` - live precedent (lines 4-9) for `require('../../_shared/libraries/markdown-leak-walker')` from a local gate script.
- `.claude/skills/_shared/libraries/markdown-leak-walker/` - existing shared library consumed cross-skill by a local gate script; precedent for the new `_shared/libraries/meta-slice/` placement.
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` - existing post-build H1 verifier emitting `META_H1_EMPTY:<route>` and `META_H1_DUPLICATE:<route>:<count>`.
- `.claude/skills/test-verify/scripts/extract-meta-slice.js` - built-DOM H1 extractor; first 40 lines confirm the slice logic is straightforward `node-html-parser`-based DOM walking suitable for shared-library extraction.
- `.claude/workflow/skill-shape-contract.md` - skill-shape boundary; cited by Codex's rebuttals as the reason cross-skill subroutine dispatch is the wrong shape and local-gate-script-plus-shared-library is the right one.

## Findings

- The Render-Ready Field Contract at `write-content/kit/contracts.md` already enumerates render-eligible visible-copy fields ("H1 hero text, H2 section headings, anchor text, CTA labels, section labels, any field whose value is interpolated verbatim into a downstream component prop") and binds that field class to a producer contract plus the deterministic `test-content-quality` validator. The hero H1 case fits this existing abstraction; the gap is that the contract does not state which fields are required for which composition role.
- The section-shape vocabulary at `_shared/schemas/section-shape-contract.ts` lists 12 role entries with `fields` per role but no required-vs-optional distinction. Hero is not a role at all today.
- Existing vocabulary already allows multiple public roles to share one internal `shape_kind` (`body-prose` and `section-intro` both project to `paragraphs`), so no new `hero-composite` shape variant is needed for the new `hero` role.
- The eight non-conforming unit subroutines fall into two structural buckets: five page-kind subroutines emit `<!-- section: hero -->` without an H1 line, while three core subroutines emit neither the marker nor an H1. The fix shape differs between the buckets (insert H1 inside an existing marker vs. add both the marker and an H1).
- Mode A content extraction already HALTs on `SECTION_SHAPE_MISMATCH` (declared role vs detected shape_kind). The natural sibling HALT is `SECTION_FIELD_EMPTY` for any present composition section (non-conditional, or conditional once present) whose declared role declares a required field that resolves empty.
- The composition contract treats `role` as the public token; `content-extraction.md` already compares detected content against the composition section's declared public role. Adding a writer-marker-bridge enforcement key would split the contract into two parallel surfaces that could disagree - exactly the failure mode the planning grill rejected when it picked one canonical-source clause over per-unit duplication.
- `dev-build-astro/verification-gates.json` resolves all `script:` paths relative to the owning skill directory. The live precedent for sharing helper logic across skill boundaries is `_shared/libraries/markdown-leak-walker/` consumed by `dev-build-astro/scripts/verify-markdown-leak.js` (lines 4-9). This pattern is reusable for the H1 slice helper.
- `scan-section-shape-alignment.ts` asserts a hard-coded 12-entry vocabulary. Adding `hero` without updating the scanner and its test fixture in the same change will break `bun run sections:scan` and `bun run framework:verify`.
- The Section Markers canonical example in `write-content/kit/contracts.md` shows `## [Page Title / H1 Heading]` (H2 syntax) inside `<!-- section: hero -->`, while the adjacent Heading Hierarchy clause declares H1 belongs in the hero section. The grill confirmed the example is wrong.

## Judge Synthesis

Both consultants converged on the three-layer direction (writer kit + unit subroutines; schema + extraction guard; verifier wiring). Across two rebuttal rounds the remaining decision surface narrowed to five sharpenings and three forks. Synthesis resolves every fork from evidence rather than authorship:

**Five sharpenings — both consultants accept, synthesis records.**

1. Hero role gets `shape_kind: 'paragraphs'`, `required_fields: ['heading']`, `writer_pattern: 'H1 plus value-prop prose with optional CTA or stats'`. The existing precedent that `body-prose` and `section-intro` both project to `paragraphs` means no new `hero-composite` shape variant is needed.
2. `scan-section-shape-alignment.ts` expected-count and its minimal-contract test fixture must update in the same change as the schema; otherwise `bun run sections:scan` and `bun run framework:verify` break the moment the new role lands.
3. The five page-kind and three core unit subroutines have structurally different fix shapes; deliverable language must distinguish them.
4. The three core unit subroutines source their H1 from `inputs.business.name` with templates `# [Business Name]`, `# About [Business Name]`, `# Contact [Business Name]`. This removes the only planning-phase loose end on canonical-source mapping.
5. The `SECTION_FIELD_EMPTY` HALT scope is "non-conditional sections and present conditional sections"; INFO skip is preserved for **absent** conditional sections only. Both consultants agree this is the correct scope after Codex's Round 2 sharpening.

**Three forks — synthesis resolves.**

- **Fork A: Enforcement key (role-driven vs. writer-marker bridge).** Both consultants converged on role-driven enforcement after Codex's Round 1 rebuttal cited that "Using `<!-- section: hero -->` as a second enforcement key would create exactly the parallel contract this issue is trying to remove." Claude conceded option (a) in Round 2 with a scoped retrofit caveat. **Decision: role-driven.** New hero compositions declare `role: 'hero'`; implementation runs a bounded retrofit audit across three framework-checkout buckets (α composition producer contract, β composition fixtures, γ framework-owned composition templates/verifier fixtures that use `<!-- section: hero -->` markers or `comp-hero-*` consumers). Consumer projects stay out of scope per the seed boundary. Why: role is the public token in the schema; the composition contract already treats it as the single enforcement surface; bridging through writer markers would re-introduce the parallel-contract failure mode this issue exists to remove.

- **Fork B: Verifier wiring (cross-skill `verification-gates.json` entry vs. new `phases/post-build-meta-verify` subroutine vs. local gate script).** Three options on the table after Round 1. Codex's framework-purity argument against Claude's `phases/post-build-meta-verify` subroutine ("framework subroutines are leaf execution procedures; canonical gate surface is `verification-gates.json` plus local scripts resolved under the owning skill directory") cites `skill-shape-contract.md` and `dev-build-astro/subroutines/phases/verification-gates.md` as host-codebase contracts. Claude conceded the wiring shape in Round 1. **Decision: local gate script.** Add `dev-build-astro/scripts/verify-h1-meta-content.js`, register it in `verification-gates.json` alongside the four existing local gates, scope its phase to `"development"` and `blocking: true` matching neighboring gates' shape. Why: this is the only shape that fits the gate runner's locality contract without inventing a new dispatch primitive.

- **Fork C: Helper-extraction (i duplicate / ii new `_shared/scripts/` / iii cross-skill require / iv `_shared/libraries/meta-slice/`).** Round 1 surfaced three options (Claude's i/ii/iii); Round 2 surfaced a fourth (Codex's iv) citing the live `_shared/libraries/markdown-leak-walker/` precedent. Verification confirmed the precedent exists: `dev-build-astro/scripts/verify-markdown-leak.js` lines 4-9 already require `../../_shared/libraries/markdown-leak-walker` from a local gate script. Claude's Round 2 recommendation of (iii) was grounded in the host-codebase belief that "`_shared/` carries schemas only today; there is no `_shared/scripts/` or `_shared/verifiers/` placement convention" - but that belief is wrong. `_shared/libraries/` is populated, live, and already cross-skill-consumed by exactly the pattern this issue needs. **Decision: option (iv).** Extract the H1/meta slice logic to `_shared/libraries/meta-slice/`; refactor `test-verify/scripts/extract-meta-slice.js` to be the CLI wrapper consuming it; add `dev-build-astro/scripts/verify-h1-meta-content.js` as the local gate wrapper consuming the same library. Why: this is the only option that reuses an existing host-codebase pattern rather than inventing a new placement convention, duplicating logic, or adding a cross-skill require edge that no other gate script carries today.

**Two-layer fallback placement.** Claude's Round 1 documented a two-layer fallback (drop the schema `required_fields` layer; keep writer-side + verifier-wiring) as a retreat path under `## Decision Framing`. Codex's Round 1 and Round 2 rebuttals argued the operator's grill choice is the controlling decision and a documented co-equal retreat path would undercut that choice. Claude's Round 2 conceded the placement. **Decision: not retained in this brief.** The fallback's substance is captured as a `## Risks` entry below (emergency-only contingency framing); the `## Decision` section commits unambiguously to the three-layer plan. Why: a documented co-equal retreat path in `## Decision Framing` would weaken the operator's grill commitment and re-open a fork the planning grill closed.

## Decision

Adopt the three-layer fix with all synthesized refinements:

1. **Writer kit + unit subroutines** (upstream-most). Fix Section Markers canonical example to `# [Page Title]`. Extend §Render-Ready Field Contract with the eight-entry canonical-source clause. Update the five page-kind unit subroutines to emit `# [render-ready source]` inside their existing `<!-- section: hero -->` markers; update the three core unit subroutines to emit both the marker and the H1 sourced from `inputs.business.name`. Each updated subroutine carries one reference line to the §Render-Ready Field Contract canonical-source clause - no duplicated prose.

2. **Schema + extraction guard.** Add `required_fields: readonly string[]` to every entry in `SECTION_SHAPE_VOCABULARY` (default `[]` for the existing 12); add a new `hero` role with `shape_kind: 'paragraphs'`, `required_fields: ['heading']`, `writer_pattern: 'H1 plus value-prop prose with optional CTA or stats'`. Mirror in the markdown sibling. Update `scan-section-shape-alignment.ts` expected-count (12 -> 13) and its minimal-contract test fixture in the same change. Add `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT to `content-extraction.md` Mode A Step 3 immediately after `SECTION_SHAPE_MISMATCH` passes and after the 3b composition-override merge applies, before the data file is written; firing for non-conditional sections and present conditional sections; preserving INFO skip for absent conditional sections only. Ensure hero H1 markdown projects into the `heading` field before the empty-field check runs. Run the bounded retrofit audit across buckets α/β/γ so new hero compositions declare `role: 'hero'`.

3. **Verifier wiring.** Extract H1/meta slice logic to `_shared/libraries/meta-slice/` following the `_shared/libraries/markdown-leak-walker/` precedent. Refactor `test-verify/scripts/extract-meta-slice.js` to be the CLI wrapper. Add `dev-build-astro/scripts/verify-h1-meta-content.js` as a local gate wrapper; register it in `verification-gates.json` alongside the four existing local gates (`phases: ["development"]`, `blocking: true`). Verifier scope stays narrow to H1 presence/uniqueness; broader required-slot DOM verification stays out.

Together: layer 1 fixes writer drift at source via one contract clause and eight thin references; layer 2 fail-stops the build when any required role-field is empty (hero heading is today's instance; future required role-fields inherit the same enforcement path); layer 3 fail-stops the build when the empty-DOM-H1 symptom reaches the built artifact for any consumer, not just the three website blueprints.

## Risks

1. **`SECTION_FIELD_EMPTY` HALT placement.** The HALT must fire on the projected entry's `heading` field after the 3b composition-override merge - not on raw `blocks[].heading`. Wrong placement (before override merge) would fire on entries the override would have populated. (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3 / 3b)

2. **Hero H1 markdown must project into the `heading` field.** If the extractor only checks `blocks[].heading` after normal H2/H3 parsing, it may still miss the hero H1. Implementation must verify the hero `#` line becomes the section entry's top-level `heading` before the empty-field check runs. (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Mode A)

3. **Composition retrofit audit blast radius.** Bucket γ ("framework-owned composition templates or verifier fixtures that use `<!-- section: hero -->` markers or `comp-hero-*` consumers") may surface more files than expected if multiple skills carry hero composition templates. If the audit count is materially higher than the buckets α and β alone, implementation should surface the count in the implementation `plan.md` and confirm scope before retrofitting. The seed boundary (no consumer-project compositions) remains firm.

4. **Emergency-only two-layer fallback.** If the schema/extraction layer hits unexpected complexity during implementation (composition retrofit blast radius, projection-time semantics for hero H1, scanner test coverage gaps), the operator-recoverable path is: surface the blast radius in implementation planning or block for scope approval, not silently drop the layer. Dropping the layer would leave the composition/extraction boundary unfixed, contradicting the operator-confirmed abstraction. The writer-side fix plus mandatory verifier wiring would still close the seed's reported gap one round-trip later than extraction-time HALT, but this path is emergency-only - not a documented retreat.

5. **`scan-section-shape-alignment.ts` regression risk.** The schema and the scanner must update atomically. If the schema lands first or the scanner test fixture is missed, `bun run framework:verify` fails immediately. Implementation should treat the scanner update as a hard prerequisite, not a follow-up.

6. **Writer-subroutine boilerplate growth.** The existing per-section "Render-ready interpolation rule" boilerplate already lives in five sections of each unit subroutine. Adding a sixth (hero) is +1 boilerplate block per subroutine × 8 subroutines = 8 new blocks of repeated reference language. The brief calls for "thin per-unit references"; implementation must hold the line on one-line references (e.g., `<!-- Hero H1 source: see write-content/kit/contracts.md §Render-Ready Field Contract -->`) rather than copying full clauses. (`.claude/skills/write-content/subroutines/units/service-page.md` lines 148, 169, 193, 214, 235)

7. **Reference-index drift surface.** The drift surface is modest: one row for `_shared/libraries/meta-slice/`, one row for `dev-build-astro/scripts/verify-h1-meta-content.js`, plus `Related Docs` column updates on `section-shape-contract.ts`/`.md` and `content-extraction.md`. (`.claude/docs/reference-index.md`)

## Detailed Checklist

**Writer-side workstream:**

- [ ] Fix Section Markers canonical example in `write-content/kit/contracts.md` from `## [Page Title / H1 Heading]` to `# [Page Title]`.
- [ ] Extend §Render-Ready Field Contract in `write-content/kit/contracts.md` with the eight-entry canonical-source clause: service-page -> `inputs.primary_service`, location-page -> `inputs.primary_location`, solution-page -> `solution_name`, industry-page -> `industry_name`, resource-page -> `resource_topic`, core-homepage / core-about / core-contact -> `inputs.business.name`.
- [ ] Update each of the five page-kind unit subroutines (`service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`) hero step to emit `# [render-ready source]` as the first line inside the existing `<!-- section: hero -->` marker, with a one-line reference to the contract clause.
- [ ] Update each of the three core unit subroutines (`core-homepage.md`, `core-about.md`, `core-contact.md`) hero step to add `<!-- section: hero -->` plus `# [Business Name]` / `# About [Business Name]` / `# Contact [Business Name]` as the first line inside the new marker, with the same one-line reference.
- [ ] Audit the six already-conforming unit subroutines (`case-study-page.md`, `comparison-page.md`, `category-page.md`, `buying-guide.md`, `core-pricing.md`, `product-page.md`); confirm they need no defensive change.

**Schema + extraction workstream:**

- [ ] Add `required_fields: readonly string[]` to each entry in `SECTION_SHAPE_VOCABULARY` at `_shared/schemas/section-shape-contract.ts`. Default `[]` for the 12 existing entries; do not set required fields on any non-hero role in this issue.
- [ ] Add a new `hero` role entry with `shape_kind: 'paragraphs'`, `required_fields: ['heading']`, `writer_pattern: 'H1 plus value-prop prose with optional CTA or stats'`, and a `comp-hero-*` consumer-component expectation.
- [ ] Mirror the change in `_shared/schemas/section-shape-contract.md`.
- [ ] Update `.claude/hooks/scripts/scan-section-shape-alignment.ts`: change the hard-coded expected count from 12 to 13; update its minimal-contract test fixture to include the new `hero` role and the new `required_fields` field.
- [ ] Add the `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT to `dev-build-astro/subroutines/phases/content-extraction.md` Mode A Step 3, placed immediately after `SECTION_SHAPE_MISMATCH` passes and after 3b composition-override merge applies. Fire for non-conditional sections and present conditional sections; preserve INFO skip for absent conditional sections only.
- [ ] Confirm in the content-extraction documentation that hero H1 markdown projects into the section entry's required `heading` field before the empty-field check runs.

**Composition retrofit workstream (bounded audit):**

- [ ] Audit and update `design-create-compositions/kit/contracts.md` (bucket α) so the composition producer contract declares `role: 'hero'` for hero compositions.
- [ ] Audit and update composition fixtures under `design-create-compositions/` (bucket β) that map `comp-hero-*` consumers; declare `role: 'hero'`.
- [ ] Audit framework-owned composition templates and verifier fixtures under `dev-build-astro/`, `_shared/`, and sibling skill kits (bucket γ) that use `<!-- section: hero -->` writer markers or `comp-hero-*` consumers; declare `role: 'hero'`.
- [ ] Confirm consumer-project compositions remain untouched; report the audit file count in the implementation `plan.md` for operator visibility.

**Verifier wiring workstream:**

- [ ] Create `_shared/libraries/meta-slice/` following the `_shared/libraries/markdown-leak-walker/` placement and shape (module entry plus any necessary sub-libraries; exports the H1/meta slice walker and any helpers the existing `test-verify/scripts/extract-meta-slice.js` provides today).
- [ ] Refactor `test-verify/scripts/extract-meta-slice.js` to be the CLI wrapper consuming `_shared/libraries/meta-slice/`. Preserve its existing CLI behavior and output shape; do not change `test-verify/subroutines/verify/meta-content-coverage.md` semantics.
- [ ] Add `dev-build-astro/scripts/verify-h1-meta-content.js` consuming `_shared/libraries/meta-slice/`; emit `META_H1_EMPTY:<route>` and `META_H1_DUPLICATE:<route>:<count>` failure shapes matching the existing verifier's contract.
- [ ] Register the new gate in `dev-build-astro/verification-gates.json` with `id: "h1-meta-content"` (or equivalent), `phases: ["development"]`, `blocking: true`, `script: "scripts/verify-h1-meta-content.js"`, `args: ["${project_path}"]`, and a description naming the H1 presence/uniqueness contract.

**Fixture workstream:**

- [ ] Add one writer fixture per fixed unit kind (eight new fixtures) asserting hero markdown begins with `# <expected-render-ready-source>` and references the contract clause.
- [ ] Add a type-shape fixture asserting every entry in `SECTION_SHAPE_VOCABULARY` declares `required_fields` (default `[]` or explicit) and the new `hero` entry declares `required_fields: ['heading']`.
- [ ] Add a `SECTION_FIELD_EMPTY` HALT fixture for Mode A extraction: a composition declares a non-conditional or present-conditional hero section with `role: 'hero'`; writer hero markdown emits no H1 (or an empty H1); extraction HALTs with `SECTION_FIELD_EMPTY:<page>/hero:hero:heading`.
- [ ] Add an INFO skip fixture for Mode A: an absent conditional hero section produces an INFO skip, not a HALT.
- [ ] Add a gate-reachability fixture: a non-website-blueprint `dev-build-astro` consumer ships an empty `<h1>`; the new `verify-h1-meta-content.js` gate trips and emits `META_H1_EMPTY:<route>`.
- [ ] Add retrofit fixtures for any composition templates/examples updated under buckets α/β/γ.

**Documentation workstream:**

- [ ] Update `.claude/docs/reference-index.md` with rows for `_shared/libraries/meta-slice/` and `dev-build-astro/scripts/verify-h1-meta-content.js`; update `Related Docs` columns on `section-shape-contract.ts`/`.md`, `content-extraction.md`, and `verification-gates.json` to mention the new role, the new HALT, and the new gate.
- [ ] Update `_shared/schemas/section-shape-contract.md` to mirror the new `required_fields` field and the new `hero` role.

**Verification workstream (post-implementation):**

- [ ] Run `bun run hooks:typecheck` (must pass with the new `required_fields` field).
- [ ] Run `bun run sections:scan` (must pass with the new 13-entry vocabulary).
- [ ] Run `bun run framework:verify` (must pass end-to-end).
- [ ] Confirm the new gate runs in a non-website-blueprint dispatch context and fails on the gate-reachability fixture.

## Acceptance Criteria

- The five page-kind unit subroutines emit `# [render-ready source]` as the first line inside their existing `<!-- section: hero -->` markers and carry a thin reference to the §Render-Ready Field Contract canonical-source clause (no duplicated prose).
- The three core unit subroutines emit `<!-- section: hero -->` plus `# [Business Name]` / `# About [Business Name]` / `# Contact [Business Name]` as the first line inside the new marker, with the same thin reference.
- `write-content/kit/contracts.md` §Render-Ready Field Contract declares the eight-entry canonical-source clause. The Section Markers canonical example uses `# [Page Title]` (not `##`). The Heading Hierarchy clause and the canonical example are mutually consistent.
- `_shared/schemas/section-shape-contract.ts` carries `required_fields: readonly string[]` per role entry (default `[]` for the existing 12) and a new `hero` role with `shape_kind: 'paragraphs'`, `required_fields: ['heading']`, `writer_pattern: 'H1 plus value-prop prose with optional CTA or stats'`. The markdown sibling mirrors the change. An empty heading on a hero-bound composition section cannot satisfy the per-role required-fields type contract.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` and its test fixture are updated atomically with the schema; `bun run sections:scan` passes.
- `dev-build-astro/subroutines/phases/content-extraction.md` HALTs with `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` when a non-conditional section or present conditional section's required role-field resolves empty. Absent conditional sections produce INFO skip. Hero H1 markdown projects into the section entry's `heading` field before the empty-field check runs.
- The bounded retrofit audit completes for buckets α/β/γ: `design-create-compositions/kit/contracts.md` declares `role: 'hero'` for hero compositions; composition fixtures under `design-create-compositions/` declare `role: 'hero'` where they map `comp-hero-*`; framework-owned composition templates and verifier fixtures using `<!-- section: hero -->` markers or `comp-hero-*` consumers declare `role: 'hero'`. Consumer-project compositions remain untouched.
- `_shared/libraries/meta-slice/` exists; `test-verify/scripts/extract-meta-slice.js` is refactored to consume it without behavior change; `dev-build-astro/scripts/verify-h1-meta-content.js` consumes it and emits `META_H1_EMPTY:<route>` and `META_H1_DUPLICATE:<route>:<count>` matching the existing verifier contract.
- `dev-build-astro/verification-gates.json` carries a new entry for the H1 meta-content gate with `phases: ["development"]`, `blocking: true`, `script: "scripts/verify-h1-meta-content.js"`, `args: ["${project_path}"]`. The gate runs unconditionally for any `dev-build-astro` consumer, not just the three website blueprints.
- Fixture coverage exists: eight writer fixtures; one type-shape fixture for per-role `required_fields`; one Mode A HALT fixture for `SECTION_FIELD_EMPTY` on present non-conditional and present conditional sections; one Mode A INFO skip fixture for absent conditional sections; one gate-reachability fixture from a non-website-blueprint dispatch context; retrofit fixtures for buckets α/β/γ.
- `.claude/docs/reference-index.md` carries rows for the new shared library and the new gate script; `Related Docs` columns on changed framework files are updated.
- `bun run hooks:typecheck`, `bun run sections:scan`, and `bun run framework:verify` all pass against the merged change.

## Done Means

- One judged synthesis plan exists at `planning/plan.md` (this document).
- Both consultant files contain substantive independent positions plus substantive Round 1 rebuttal addendums plus substantive Round 2 deeper-debate addendums.
- Operator-approved synthesis advances the issue root from `P-synth` to `I-draft`.

## Framework Anchors

### Skills

- `.claude/skills/write-content/kit/contracts.md` - Heading Hierarchy, Section Markers example, Render-Ready Field Contract.
- `.claude/skills/write-content/subroutines/units/service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, `resource-page.md` - five page-kind unit subroutines with existing `<!-- section: hero -->` marker but no H1.
- `.claude/skills/write-content/subroutines/units/core-homepage.md`, `core-about.md`, `core-contact.md` - three core unit subroutines with neither the marker nor an H1 today.
- `.claude/skills/write-content/subroutines/units/case-study-page.md`, `comparison-page.md`, `category-page.md`, `buying-guide.md`, `core-pricing.md`, `product-page.md` - six reference subroutines that already emit hero H1.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - Mode A composition-driven extraction; existing `SECTION_SHAPE_MISMATCH`, `UNRESOLVED_CONTENT_SOURCE`, `BLOCK_DETECTION_GAP` HALT shapes.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - precedence rules; no current `meta.title` fallback.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - gate runner locality contract cited by Codex's verifier-wiring argument.
- `.claude/skills/dev-build-astro/kit/contracts.md` - dev-build-astro data and component contracts.
- `.claude/skills/dev-build-astro/verification-gates.json` - four existing local gates; new H1 meta-content gate added here.
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` - live precedent (lines 4-9) for `require('../../_shared/libraries/markdown-leak-walker')` from a local gate script.
- `.claude/skills/_shared/schemas/section-shape-contract.ts` - 12 public role entries; no `hero`; no required-field semantics per role today.
- `.claude/skills/_shared/schemas/section-shape-contract.md` - markdown mirror of the section-shape contract.
- `.claude/skills/_shared/libraries/markdown-leak-walker/` - existing shared library cross-skill-consumed by a local gate script; precedent for the new `_shared/libraries/meta-slice/`.
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` - existing post-build H1 verifier emitting `META_H1_EMPTY:<route>` and `META_H1_DUPLICATE:<route>:<count>`.
- `.claude/skills/test-verify/scripts/extract-meta-slice.js` - built-DOM H1 extractor refactored here to consume the new shared library.
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` - markdown-only heading checks; no DOM coverage.
- `.claude/skills/design-create-compositions/kit/contracts.md` - composition producer contract; bucket α of the retrofit audit.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` - hard-coded 12-entry assertion; must update atomically with the schema.

### Documentation

- `.claude/docs/reference-index.md` - lookup map for framework grounding; updated for the new library and the new gate script.
- `.claude/docs/validation.md` - referenced by every verifier; no H1 contract surface today.
- `.claude/docs/llm-context.md` - vocabulary surface cited by Codex's independent position on framework-engine vs. consumer-output boundary.
- `.claude/docs/framework-overview.md` - vocabulary surface cited by Codex's independent position on the same boundary.

### Workflow

- `.claude/workflow/skill-shape-contract.md` - skill-shape boundary; cited by Codex's verifier-wiring rebuttal as the reason cross-skill subroutine dispatch is the wrong shape.

### Principles

- None directly relevant; no `_principles/principles-*.md` declares an H1 or required-field contract today.

### Root Artifacts

- `issues/P-draft-hero-h1-contract.md` - seed report (untouched).
- `website/src/data/services/malpractice-experts.json` and 28 sibling JSON data files - evidence cited in seed; not in framework scope.
- `website/src/components/heroes/HeroInner.astro` - consumer-owned renderer; not in framework scope.

## Doc/Code Tensions

- `write-content/kit/contracts.md` §Heading Hierarchy declares "H1 - Page title (one per page, inside the hero section)" while eight of fourteen per-unit subroutines emit hero markdown without an H1 line. Contract is unenforced inside the writer's own templates. **Resolved by this plan:** Section Markers canonical example fixed to `# [Page Title]`; §Render-Ready Field Contract gains an eight-entry canonical-source clause; the eight non-conforming subroutines emit `# [render-ready source]`.
- `write-content/kit/contracts.md` Section Markers canonical example shows `## [Page Title / H1 Heading]` (H2 markdown) inside `<!-- section: hero -->`. The label says "H1 Heading" but the syntax is `##`. **Resolved by this plan:** example fixed to `# [Page Title]`.
- `_shared/schemas/section-shape-contract.ts` has no `hero` role; all 12 listed roles type `heading?: string` and carry no per-role required-field metadata. The schema cannot enforce hero-heading required-ness today. **Resolved by this plan:** `required_fields` per-entry field added; new `hero` role declares `required_fields: ['heading']`.
- `dev-build-astro/subroutines/phases/content-extraction.md` Mode A already HALTs on `SECTION_SHAPE_MISMATCH`, `UNRESOLVED_CONTENT_SOURCE`, and `BLOCK_DETECTION_GAP`, but emits `{ heading, content, shape }` blocks with no HALT when a present composition section's required field resolves empty. **Resolved by this plan:** `SECTION_FIELD_EMPTY` HALT added for non-conditional and present conditional sections.
- `test-verify/subroutines/verify/meta-content-coverage` enforces one non-empty `<h1>` per indexable route, but `dev-build-astro/verification-gates.json` does not register it. The contract is wired only into the three website blueprints' `development-render-verify` phase. Live wiring contradicts the implicit framework intent that "one non-empty H1 per page" is a universal contract. **Resolved by this plan:** new `dev-build-astro/scripts/verify-h1-meta-content.js` registered in `verification-gates.json`, consuming the same `_shared/libraries/meta-slice/` helper as the refactored `test-verify/scripts/extract-meta-slice.js`.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` asserts `SECTION_SHAPE_VOCABULARY.length === 12` while the live vocabulary is 12 entries. The scanner is correct today but will break the moment the schema is expanded. **Resolved by this plan:** scanner expected-count and minimal-contract test fixture updated atomically with the schema change.

## Addendum Log

- 2026-05-27: Seed report imported from `issues/P-draft-hero-h1-contract.md` (untouched). Issue scaffold materialized at `issues/P-draft-hero-h1-contract/`. Planning grill gate fired on operator signal "Grill me if needed"; three forks queued for operator answers before initial planning positions are written.
- 2026-05-27: Planning grill pass closed. Three forks resolved: per-role `required_fields` semantics in `_shared/schemas/section-shape-contract.ts`; `write-content/kit/contracts.md` §Render-Ready Field Contract extension with thin per-unit references; Section Markers canonical example fixed to `# [Page Title]`. Verifier scope stays narrow to H1 presence/uniqueness (implicit Q4 default).
- 2026-05-27: Both consultants completed initial independent positions and Round 1 rebuttal addendums. Round 2 deeper-debate addendums written on operator's explicit "rebuttal of rebuttal" signal.
- 2026-05-27: Planning synthesis written. Three forks resolved from evidence: (A) enforcement key = role-driven with bounded retrofit audit across buckets α/β/γ; (B) verifier wiring = local `dev-build-astro/scripts/verify-h1-meta-content.js` gate; (C) helper-extraction = `_shared/libraries/meta-slice/` (option iv) following the live `_shared/libraries/markdown-leak-walker/` precedent that `dev-build-astro/scripts/verify-markdown-leak.js` already consumes. Two-layer fallback moved out of `## Decision Framing` into `## Risks` as emergency-only contingency. Synthesis surface closed; awaiting operator approval to advance to `I-draft`.
