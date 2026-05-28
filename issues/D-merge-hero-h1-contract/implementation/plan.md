# Implementation Brief - Hero H1 Contract (synthesized)

Synthesized from the planning brief at `planning/plan.md` plus both consultant independent positions (`claude.md`, `codex.md`) and both rebuttal addendums. The two consultants converged on substance; this synthesis resolves execution-shape forks (commit boundary count, brief migration placement, writer + composition retrofit split, scanner test fixture target, gate-script argument shape, self-test parity boundary, stage-ordering enforcement strength).

## Inherited Intent Snapshot

- **Requested change.** Execute the three-layer fix decided in `planning/plan.md`: writer kit + unit subroutines (upstream-most), schema + extraction guard (deterministic mid-build HALT), verifier wiring (post-build local gate). The class abstraction beyond the hero-only case is per-role `required_fields` semantics on `SECTION_SHAPE_VOCABULARY`; hero is the only role with a non-empty `required_fields` in this issue.
- **Execution outcome sought.** Six discrete stage commits land in order; each stage commit is independently green under `bun run hooks:typecheck`, `bun run sections:scan`, and `bun run framework:verify`; the `SECTION_FIELD_EMPTY` HALT activates only after the composition retrofit has declared `role: 'hero'` on every framework-owned hero composition; the new `h1-meta-content` dev-build gate is registered alongside the four existing local gates and ships with four self-test fixtures matching the host-codebase precedent.
- **Why this implementation matters now.** Planning resolved every fork with operator approval; the implementation brief was a scaffold and could not be executed against. The synthesis pass migrates the scaffold into an execution-grade brief so any implementing agent (this consultant or `tamdoma-implement-issue` in a separate runner) starts from the same execution contract.
- **Constraints and exclusions.** Carried forward from `planning/plan.md` verbatim. No silent `meta.title` fallback. No consumer-renderer changes. No repair of existing consumer JSON data. No expansion to non-H1 SEO assertions. No `required_fields` on any role other than `hero`. No writer-marker bridge as a second enforcement key. No duplication of the eight-entry canonical-source clause inside unit subroutines. No new `_shared/scripts/` placement convention; the helper lives at `_shared/libraries/meta-slice/` per the live `_shared/libraries/markdown-leak-walker/` precedent. No retrofit inside consumer-project compositions; the retrofit audit is bounded to framework-checkout buckets α/β/γ.
- **Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Operator instruction: "Don't increase complexity, stick to the framework rules and don't increase the mental model if not necessary." Net complexity change: +1 schema field (`required_fields`), +1 vocabulary entry (`hero`), +1 extraction HALT shape (`SECTION_FIELD_EMPTY`), +1 shared library (`_shared/libraries/meta-slice/`), +1 local gate script and gate entry (`h1-meta-content`). Net mental model change: one new abstraction (per-role required-field semantics) reachable through the existing `role` token; no new enforcement key, no new dispatch primitive, no new placement convention.
- **Execution trigger.** Operator approval of this synthesized `plan.md` advances the issue root `I-synth -> I-ready`. Execution then proceeds stage by stage with the stage-ordering hard prerequisites in `## Ordered Execution Structure`.

## Implementation Scope

The eighteen surfaces named in `planning/plan.md` §Scope carry forward verbatim. Implementation organizes them into six ordered stages; nothing inside a stage breaks `bun run framework:verify`, and Stage 3 (extraction HALT activation) and Stage 4 (verifier wiring) both depend on Stage 2 (composition retrofit) landing first.

- `_shared/schemas/section-shape-contract.ts` + `.md`: add `required_fields: readonly string[]` per entry (default `[]` for the 12 existing entries); add the new `hero` role.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 315: change `SECTION_SHAPE_VOCABULARY.length === 12` to `=== 13`.
- `.claude/hooks/tests/test-scan-section-shape-alignment.ts`: update the test file's hard-coded 12-entry minimal-contract regression suite to include the new `hero` role and exercise the new `required_fields` field. Codex's rebuttal correction: this test file is the live hard-coded 12-entry contract surface, not the `fixtures/section-shape-alignment/` directory under `scripts/`.
- `.claude/hooks/scripts/fixtures/section-shape-alignment/` (if applicable): update any minimal-contract fixture JSON under this directory that exercises role coverage which must now include `hero`.
- `write-content/kit/contracts.md`: Section Markers canonical example fixed to `# [Page Title]`; §Render-Ready Field Contract extended with the eight-entry canonical-source clause.
- `write-content/subroutines/units/{service,location,solution,industry,resource}-page.md` (five page-kind units): hero step emits `# [render-ready source]` as the first line inside the existing `<!-- section: hero -->` marker plus a one-line reference to the central contract clause. No duplication of the eight-entry source table.
- `write-content/subroutines/units/{core-homepage,core-about,core-contact}-page.md` (three core units): hero step adds `<!-- section: hero -->` plus first-line H1 sourced from `inputs.business.name`, with the same one-line contract reference.
- `design-create-compositions/kit/contracts.md` (bucket α): producer contract declares `role: 'hero'` for hero compositions.
- Composition fixtures under `design-create-compositions/` (bucket β, filtered): declare `role: 'hero'` only on fixtures that already declare a section-shape role AND map a `comp-hero-*` consumer. Image-only fixtures (those that carry no role declaration and exercise only the image-rendering pipeline) stay untouched per Codex's rebuttal sharpening.
- Framework-owned composition templates and verifier fixtures (bucket γ): declare `role: 'hero'` on any fixture/template under `dev-build-astro/`, `_shared/`, or sibling skill kits that uses `<!-- section: hero -->` markers or `comp-hero-*` consumers AND declares a content-shape role.
- `dev-build-astro/subroutines/phases/content-extraction.md`: add `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` HALT to Mode A Step 3 immediately after sub-step 3b (composition-override merge) and before Step 4 (data-file-write). Confirm hero H1 markdown projects into the section entry's top-level `heading` field before the empty-field check runs.
- `_shared/libraries/meta-slice/` (new): two-file shape mirroring `_shared/libraries/markdown-leak-walker/`: `index.js` (CommonJS named exports) plus `meta-slice.md` (sibling doc).
- `test-verify/scripts/extract-meta-slice.js`: refactor into a thin CLI wrapper consuming `_shared/libraries/meta-slice/`; preserve the existing stdout JSON output shape exactly (one record per route, fields `{ route, title, description, h1_count, h1_first_nonempty_text, robots_content }`).
- `dev-build-astro/scripts/verify-h1-meta-content.js` (new): local gate script consuming `_shared/libraries/meta-slice/`. Resolves `project_path` from `process.argv[2]` (positional) matching the `verify-markdown-leak.js` precedent; derives `dist` internally.
- `dev-build-astro/verification-gates.json`: register `h1-meta-content` as the fifth local gate alongside `composition-coverage`, `data-granularity`, `architecture-compliance`, `markdown-leak-dist`. `phases: ["development"]`, `blocking: true`, `args: ["${project_path}"]`, `timeout_ms: 15000`.
- `dev-build-astro/scripts/fixtures/h1-meta-content/{pass,fail,missing,empty}/` (new): four self-test fixture directories matching the host-codebase convention shared by all four existing local gates. Host-codebase convention discovered from `verify-markdown-leak.js` lines 38-58; adopted for this gate only, not promoted to a new general framework contract.
- `.claude/docs/reference-index.md`: rows for `_shared/libraries/meta-slice/`, `dev-build-astro/scripts/verify-h1-meta-content.js`, the new gate row in `verification-gates.json`, plus `Related Docs` column updates for `section-shape-contract.ts`/`.md` and `content-extraction.md`.

## Non-Goals

Carried forward from `planning/plan.md` §Non-Goals verbatim. Implementation-specific additions:

- Do not bundle Stages 1 and 1b into one commit. Schema + scanner + scanner test file is the schema-atomic surface; meta-slice library + CLI refactor has a different blast radius (`test-verify` CLI stdout shape regression) and ships as a separate discrete commit per Codex's rebuttal sharpening on atomicity scope.
- Do not split Stage 2 into separate writer-side and composition-retrofit commits. Writer-side and composition retrofit ship in the same commit so the intermediate state where writer emits H1 but composition has not yet declared `role: 'hero'` does not exist on any reviewable branch (planning-brief preservation constraint; Claude's rebuttal notes the synthesizer can pick either bundling and the synthesis picks the bundled shape to minimize intermediate states; Codex's split is acknowledged as also defensible but not adopted).
- Do not activate the `SECTION_FIELD_EMPTY` HALT before Stage 2 retrofit verification passes. Stage 3 has a hard prerequisite on Stage 2; the implementation `plan.md` records this as a hard prerequisite, not a soft sequencing suggestion (Claude's rebuttal Risk #6 carried forward verbatim).
- Do not add image-slot fixture role declarations during the bucket β retrofit. Filter to fixtures that already declare a section-shape role.
- Do not duplicate the eight-entry canonical-source clause inside any unit subroutine. Each updated subroutine carries one reference line to `write-content/kit/contracts.md` §Render-Ready Field Contract.
- Do not expand the `--self-test` four-fixture pattern beyond `h1-meta-content` in this issue. The fixture shape is host-codebase convention, not a new framework contract; future gates must adopt it independently or a separate issue must promote it to contract.
- Do not introduce a flag-based or named-argument shape on `verify-h1-meta-content.js`. The argument is positional `process.argv[2]` matching the four existing local gates.

## Deliverables

Re-organized from `planning/plan.md` §Deliverables around the six stages in `## Ordered Execution Structure`. Per-stage acceptance + verification lives in that section.

- Stage 1: schema + scanner + scanner test file commit.
- Stage 1b: meta-slice library + `extract-meta-slice.js` CLI refactor commit.
- Stage 2: writer-side + composition retrofit (buckets α, β filtered, γ) commit.
- Stage 3: `SECTION_FIELD_EMPTY` HALT activation + hero H1 projection confirmation commit.
- Stage 4: `verify-h1-meta-content.js` local gate script + `verification-gates.json` registration + four self-test fixtures commit.
- Stage 5: `reference-index.md` updates + cross-cutting verification commit.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

- `_shared/libraries/meta-slice/` reuses the live `_shared/libraries/markdown-leak-walker/` two-file shape; no new placement convention.
- `verify-h1-meta-content.js` reuses the live `verify-markdown-leak.js` wrapper shape (positional `process.argv[2]` project path; internal `dist` derivation; `--self-test` mode against four-fixture directory).
- The new `hero` role reuses the existing `paragraphs` `shape_kind` already used by `body-prose` and `section-intro`; no new `hero-composite` shape variant.
- `required_fields` defaults to `[]` on the 12 existing entries; no behavior change for any non-hero role.
- The `SECTION_FIELD_EMPTY` HALT slots into the existing Mode A HALT family (`SECTION_SHAPE_MISMATCH`, `UNRESOLVED_CONTENT_SOURCE`, `BLOCK_DETECTION_GAP`); no new HALT-emission infrastructure.

## Ordered Execution Structure

Six stage commits in dependency order. Hard prerequisites are stated explicitly; stage parallelism (within prerequisites) is stated explicitly.

### Stage 1 - Schema + scanner + scanner test file (atomic commit)

Scope tightened per Codex's rebuttal point 2: this stage is exactly schema + scanner + scanner test file. Meta-slice library extraction ships as the discrete Stage 1b.

- Update `_shared/schemas/section-shape-contract.ts`:
  - Add `required_fields: readonly string[]` to every existing entry in `SECTION_SHAPE_VOCABULARY` with value `[]` (12 entries, zero behavior change).
  - Append the new `hero` entry at the end of `SECTION_SHAPE_VOCABULARY` with `shape_kind: 'paragraphs'`, `required_fields: ['heading']`, `fields: ['heading', 'body', 'blocks[].shape']`, `writer_pattern: 'H1 plus value-prop prose with optional CTA or stats'`, `extractor_projection: 'Project hero H1 into heading field; project subsequent paragraphs into body and blocks.'`, `component_props: ['heading', 'body', 'blocks']`, `allows_absent_when: 'conditional composition section is absent'`.
- Mirror the change in `_shared/schemas/section-shape-contract.md`.
- Update `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 315: change `SECTION_SHAPE_VOCABULARY.length === 12` to `=== 13`.
- Update `.claude/hooks/tests/test-scan-section-shape-alignment.ts` (Codex's rebuttal point 3): update the hard-coded 12-entry minimal-contract regression suite to include the new `hero` role; add one regression case asserting a `hero` role declares `required_fields: ['heading']`; add one regression case asserting every entry declares `required_fields` (default `[]` or explicit).
- Update minimal-contract fixture JSON under `.claude/hooks/scripts/fixtures/section-shape-alignment/` if any existing case exercises role coverage that must now include `hero`.

Stage 1 acceptance: `bun run hooks:typecheck` passes; `bun run sections:scan` passes; the updated test file's `bun test` or equivalent passes.

### Stage 1b - Meta-slice library + CLI refactor (discrete commit; can land before or after Stage 1)

Scoped per Codex's rebuttal point 2: meta-slice library extraction has a different blast radius than schema + scanner and ships as a discrete commit so a downstream CLI regression cannot be confused with a schema or scanner regression.

- Create `_shared/libraries/meta-slice/index.js` (CommonJS named exports matching `_shared/libraries/markdown-leak-walker/index.js` shape): export `extractMetaSlice(distPath)`, `walkHtmlFiles(distPath)`, `routeFromFile(file)`, `normalizeText(text)`, and `MetaSliceDistError` class with `MISSING_DIST` / `DIST_NOT_DIRECTORY` / `EMPTY_DIST` error codes following the `MarkdownLeakDistError` precedent.
- Create `_shared/libraries/meta-slice/meta-slice.md` documenting the public API surface and the H1 presence/uniqueness contract.
- Refactor `test-verify/scripts/extract-meta-slice.js` to be the thin CLI wrapper: `const { extractMetaSlice } = require('../../_shared/libraries/meta-slice');` and emit one JSON record per route on stdout with the existing fields `{ route, title, description, h1_count, h1_first_nonempty_text, robots_content }`. Preserve the existing throw-on-missing-input behavior at line 54.
- Write a baseline-capture test before the refactor lands: record the existing CLI stdout against a known fixture; commit it alongside the refactor; assert post-refactor stdout matches byte-for-byte. This is Claude's Stage 1 sharpening carried forward; it prevents the `meta-content-coverage.md` consumer (which pipes this stdout) from breaking.

Stage 1b acceptance: `bun run hooks:typecheck` passes; the baseline-capture test passes; `meta-content-coverage` verifier passes against its existing fixtures unchanged.

Stage parallelism: Stage 1b can land before or after Stage 1; both are individually inert against `bun run framework:verify`.

### Stage 2 - Writer-side + composition retrofit (atomic commit, bundled)

Writer-side fixes and composition retrofit ship in the same commit so the intermediate state where writer emits H1 but composition has not declared `role: 'hero'` does not exist on any reviewable branch. Codex's rebuttal acknowledged this bundling preference is defensible alongside its own split-slice alternative; synthesis picks the bundle for intermediate-state minimization.

- Fix `write-content/kit/contracts.md` Section Markers canonical example from `## [Page Title / H1 Heading]` to `# [Page Title]`.
- Extend `write-content/kit/contracts.md` §Render-Ready Field Contract with the eight-entry canonical-source clause: `service-page` -> `inputs.primary_service`; `location-page` -> `inputs.primary_location`; `solution-page` -> `solution_name`; `industry-page` -> `industry_name`; `resource-page` -> `resource_topic`; `core-homepage` / `core-about` / `core-contact` -> `inputs.business.name`.
- Update each of the five page-kind unit subroutines (`write-content/subroutines/units/service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`): hero step emits `# [render-ready source]` as the first line inside the existing `<!-- section: hero -->` marker; append one identical one-line reference block matching the per-section "Render-ready interpolation rule" boilerplate already at `service-page.md` lines 148/169/193/214/235.
- Update each of the three core unit subroutines (`write-content/subroutines/units/core-homepage.md`, `core-about.md`, `core-contact.md`): hero step adds `<!-- section: hero -->` plus `# [Business Name]` / `# About [Business Name]` / `# Contact [Business Name]` as the first line inside the new marker; append the same one-line reference block.
- Anti-duplication constraint (Codex's rebuttal point on per-unit wording): the one-line reference is identical across all eight subroutines. No subroutine duplicates the eight-entry canonical-source table. Synthesizer-recommended reference wording: `**Render-ready interpolation rule:** Replace verbatim with the value of [canonical-source field] per kit/contracts.md §Render-Ready Field Contract.`
- Audit and update `design-create-compositions/kit/contracts.md` (bucket α): the composition producer contract declares `role: 'hero'` for hero compositions and removes any documentation that maps hero to `body-prose` or similar closer-fit role tokens.
- Audit composition fixtures under `design-create-compositions/` (bucket β, filtered): for each fixture JSON that declares a section-shape role AND maps a `comp-hero-*` consumer, replace whatever role it currently declares with `role: 'hero'`. Skip image-only fixtures (those that carry no role declaration and exercise only the image-rendering pipeline) per Codex's rebuttal sharpening. The scanner's `validateCompositionFixtures` at `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 364 walks every JSON under `design-create-compositions/kit/fixtures/`, but only validates fixtures that declare a section-shape role.
- Audit and update framework-owned composition templates and verifier fixtures under `dev-build-astro/`, `_shared/`, and sibling skill kits (bucket γ): for any fixture/template that uses `<!-- section: hero -->` markers OR `comp-hero-*` consumers AND already declares a content-shape role, declare `role: 'hero'`. Skip any image-only fixture; skip any non-framework-owned (consumer-project) composition.
- Pre-Stage-2 audit deliverable: implementation runs the equivalent of `rg "<!-- section: hero -->" .claude/skills/` and `rg "comp-hero-" .claude/skills/` to enumerate bucket γ files before retrofit. If the bucket γ file count exceeds five framework files (rough threshold), surface the count in this `plan.md` under `## Review Addendum` and request operator confirmation before proceeding (Claude's Stage 2 sharpening).
- Fixture coverage added in this stage:
  - Eight writer fixtures (one per fixed unit subroutine) asserting hero markdown begins with `# <expected-render-ready-source>` and references the §Render-Ready Field Contract clause.
  - Retrofit fixtures for any composition templates/examples updated under buckets α/β/γ.

Stage 2 acceptance: `bun run hooks:typecheck` passes; `bun run sections:scan` passes (the schema's `hero` role now resolves through `SECTION_SHAPE_BY_ROLE` and composition fixtures pass the scanner's `validateCompositionFixtures` walk); writer fixtures pass; retrofit fixtures pass.

Stage prerequisites: Stage 1 must land before Stage 2 (the scanner cannot resolve `role: 'hero'` until the schema includes the `hero` entry).

### Stage 3 - Extraction `SECTION_FIELD_EMPTY` HALT activation (atomic commit)

**Hard prerequisite**: Stage 2 retrofit verification must pass before this stage lands. If Stage 3 lands before Stage 2, the HALT fires on framework-owned fixtures the moment it activates. The implementation `plan.md` records this as a hard prerequisite, not a soft sequencing recommendation (Claude's rebuttal Risk #6 carried forward).

- Update `dev-build-astro/subroutines/phases/content-extraction.md` Step 3 Mode A. Insert new sub-step `3c` between current 3b (composition-override merge, lines 274-280) and Step 4 (data-file-write, line 291):
  - **`3c`. Required-fields enforcement.** After the composition-override merge applies, evaluate the projected entry against the composition section's declared `role`'s `required_fields` from `SECTION_SHAPE_VOCABULARY`. For every required field that resolves empty (null, missing, or whitespace-only) on **non-conditional sections or present conditional sections**, **HALT** with `SECTION_FIELD_EMPTY: [page]/[sectionId]:[role]:[field]`. **Absent conditional sections** keep the existing INFO skip path; the required-fields check does not run for them.
- HALT message format: colon-separated `SECTION_FIELD_EMPTY: [page]/[sectionId]:[role]:[field]` matching the existing `SECTION_SHAPE_MISMATCH` convention; no extra metadata fields beyond the four positional segments.
- **Hero H1 projection confirmation (Claude's rebuttal point 1, carried forward as Stage 3 prerequisite).** Before Stage 3 activates the HALT, implementation must verify the live `dev-build-astro` Mode A script lifts the first `# ` line from the section markdown into the section entry's top-level `heading` field for `role: 'hero'` sections. Current Mode A emits `sections[id].blocks[]` per content unit (line 259); whether the section entry's top-level `heading` field is populated for `role: 'hero'` sections needs verification against the live implementation script. Implementation steps:
  1. Read the live Mode A implementation script (resolve at implementation time; likely `dev-build-astro/scripts/build-astro-data.*` or the script that `content-extraction.md` documents).
  2. Confirm hero H1 projection path. If the projection exists, no code change required.
  3. If projection is missing, add it as part of this stage: when Mode A parses content units for a `role: 'hero'` section, lift the first `# ` heading from the section markdown into the section entry's top-level `heading` field before the empty-field check runs.
  4. If projection cannot be added safely in this issue's scope (e.g., the live Mode A script is materially different from what `content-extraction.md` documents), surface to operator under `## Review Addendum` before proceeding. Do not silently activate the HALT against a missing projection.
- Fixture coverage added in this stage:
  - Type-shape fixture: every entry in `SECTION_SHAPE_VOCABULARY` declares `required_fields` (default `[]` or explicit); the new `hero` entry declares `required_fields: ['heading']`.
  - Mode A HALT fixture: composition declares a non-conditional hero section (and a separate fixture case for a present conditional hero section) with `role: 'hero'`; writer hero markdown emits no H1 or an empty H1; extraction HALTs with `SECTION_FIELD_EMPTY:[page]/hero:hero:heading`.
  - Mode A INFO skip fixture: an absent conditional hero section produces an INFO skip, not a HALT.

Stage 3 acceptance: `bun run framework:verify` passes; the three new extraction fixtures pass; no framework-owned fixture trips the new HALT (verified by Stage 2 retrofit's completeness).

Stage prerequisites: Stage 1 and Stage 2 must both land before Stage 3.

### Stage 4 - Verifier wiring (local gate script + registration + self-test fixtures) (atomic commit)

Can land in either order with Stage 3 once Stages 1, 1b, and 2 have landed. Ships separately from Stage 3 so a verifier-only regression cannot wedge the extraction-enforcement commit.

- Create `dev-build-astro/scripts/verify-h1-meta-content.js` mirroring `dev-build-astro/scripts/verify-markdown-leak.js` shape (Codex's rebuttal point 4 + Claude's Stage 4 sharpening combined):
  - Resolve `project_path` from `process.argv[2]` (positional, matching `verify-markdown-leak.js`).
  - Derive `dist` internally as `path.join(projectPath, 'dist')`. The `${project_path}` token in `verification-gates.json` resolves to the positional argument; the script does not consume a separate `dist` arg.
  - `const { extractMetaSlice, MetaSliceDistError } = require('../../_shared/libraries/meta-slice');`
  - For each indexable record returned by `extractMetaSlice(distPath)` (skip records whose `robots_content` contains `noindex`): emit `META_H1_EMPTY:<route>` to stderr when `h1_count === 0` or `h1_first_nonempty_text === ''`; emit `META_H1_DUPLICATE:<route>:<count>` to stderr when `h1_count > 1`.
  - Exit 1 if any finding; exit 0 if clean.
  - Catch `MetaSliceDistError` per the markdown-leak-walker precedent and exit 1 with the error message.
  - Include `--self-test` mode following the `verify-markdown-leak.js` precedent (lines 38-58), running against `dev-build-astro/scripts/fixtures/h1-meta-content/{pass,fail,missing,empty}`.
- Create the four self-test fixture directories under `dev-build-astro/scripts/fixtures/h1-meta-content/`:
  - `pass/`: dist directory with at least one indexable route carrying a non-empty `<h1>` and one `noindex` route without an H1. Self-test asserts gate exits 0.
  - `fail/`: dist directory with at least one route shipping an empty or missing `<h1>`. Self-test asserts gate exits 1 and emits the expected `META_H1_EMPTY:<route>` finding.
  - `missing/`: no dist directory. Self-test asserts gate exits 1 with `MetaSliceDistError` MISSING_DIST.
  - `empty/`: dist directory with no `.html` files. Self-test asserts gate exits 1 with `MetaSliceDistError` EMPTY_DIST.
- Self-test parity is host-codebase convention discovered from `verify-markdown-leak.js` lines 38-58; not a new framework contract. The synthesized brief adopts the four-fixture shape for this gate only; future gates adopt it independently or a separate issue promotes it to contract.
- Register the new gate in `dev-build-astro/verification-gates.json` matching the locality conventions of the four neighboring gates:

  ```json
  {
    "id": "h1-meta-content",
    "phases": ["development"],
    "blocking": true,
    "script": "scripts/verify-h1-meta-content.js",
    "args": ["${project_path}"],
    "description": "Verifies every indexable route in the built dist carries exactly one non-empty <h1>. Emits META_H1_EMPTY:<route> and META_H1_DUPLICATE:<route>:<count>. Consumes _shared/libraries/meta-slice/ to keep H1 slice logic single-sourced with the test-verify CLI wrapper.",
    "timeout_ms": 15000
  }
  ```

- Fixture coverage added in this stage:
  - Gate-reachability fixture: a non-website-blueprint `dev-build-astro` consumer ships an empty `<h1>`; the new `verify-h1-meta-content.js` gate trips and emits `META_H1_EMPTY:<route>`.
- Gate-ID collision check: `h1-meta-content` must not collide with any existing gate ID across `dev-build-astro/verification-gates.json` or any other gate manifest in the framework. Verify before commit.
- Gate-runner hot-reload check (Claude's Stage 4 sharpening): grep for the four existing gate IDs across the framework before commit; update any matching enumeration (e.g., a TypeScript union type listing gate IDs) to include `h1-meta-content`. If no such enumeration exists, the gate-runner picks up `verification-gates.json` entries dynamically and no other surface needs updating.

Stage 4 acceptance: `bun run hooks:typecheck` passes; the new gate's `--self-test` mode passes against all four fixture directories; the gate-reachability fixture trips the gate; the gate-runner picks up the new entry without manifest changes elsewhere.

Stage prerequisites: Stage 1, Stage 1b (the gate consumes `_shared/libraries/meta-slice/`), and Stage 2 (the gate-reachability fixture exercises a composition that must declare `role: 'hero'`) must all land before Stage 4. Stage 4 does not depend on Stage 3.

### Stage 5 - Reference-index updates + cross-cutting verification (atomic commit)

Lands last so the index rows match the final state of all preceding stages.

- Update `.claude/docs/reference-index.md`:
  - Add a row for `_shared/libraries/meta-slice/` with `Related Docs` linking to `meta-slice.md`, `test-verify/scripts/extract-meta-slice.js`, and `dev-build-astro/scripts/verify-h1-meta-content.js`.
  - Add a row for `dev-build-astro/scripts/verify-h1-meta-content.js` with `Related Docs` linking to `verification-gates.json`, `_shared/libraries/meta-slice/`, and `test-verify/subroutines/verify/meta-content-coverage.md`.
  - Update the existing row for `_shared/schemas/section-shape-contract.ts`/`.md` to mention the new `hero` role and the `required_fields` field.
  - Update the existing row for `dev-build-astro/subroutines/phases/content-extraction.md` to mention the new `SECTION_FIELD_EMPTY` HALT.
  - Update the existing row for `dev-build-astro/verification-gates.json` to mention the new `h1-meta-content` gate.
- Verify every changed framework file's `Related Docs` column in `reference-index.md` reflects the final state after Stages 1-4.
- Run cross-cutting verification end-to-end: `bun run hooks:typecheck && bun run sections:scan && bun run framework:verify && bun .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test`. All four commands must exit 0.

Stage 5 acceptance: all four end-to-end verification commands pass; `reference-index.md` is consistent with the live framework state.

Stage prerequisites: Stages 1, 1b, 2, 3, and 4 all landed.

## Risks

Carried forward from `planning/plan.md` §Risks plus the six execution-phase risks from `implementation/claude.md` `# Risks > ## Execution-phase risks`. Merged risk surface:

1. **`SECTION_FIELD_EMPTY` HALT placement.** The HALT must fire on the projected entry's `heading` field after the 3b composition-override merge - not on raw `blocks[].heading`. Mitigation: Stage 3's sub-step `3c` is explicitly placed between 3b and Step 4; fixture coverage exercises a present conditional hero section to verify HALT timing. (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3 / 3b)

2. **Hero H1 markdown must project into the section entry's top-level `heading` field.** If the extractor only checks `blocks[].heading` after normal H2/H3 parsing, the hero H1 will be missed and the HALT will fire on every hero section. Mitigation: Stage 3 has an explicit prerequisite step to read the live Mode A script and confirm or add the projection before the HALT activates. (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Mode A)

3. **Composition retrofit bucket γ blast radius.** Bucket γ may surface more files than expected. Mitigation: pre-Stage-2 audit produces a file count; counts above five framework files trigger operator confirmation under `## Review Addendum` before retrofit proceeds. (`planning/plan.md` Risk #3 carried forward.)

4. **Emergency-only two-layer fallback.** If Stage 3 hits an unrecoverable obstacle (live Mode A script materially diverges from `content-extraction.md` and projection cannot be added safely), the implementation phase surfaces the blast radius under `## Review Addendum` and blocks for operator scope approval rather than silently dropping the layer. The two-layer fallback (writer-side + verifier wiring only, skip extraction layer) is recorded as emergency-only contingency, not a recommended path. (`planning/plan.md` Risk #4 carried forward.)

5. **`scan-section-shape-alignment.ts` regression risk.** The schema and the scanner must update atomically. Mitigation: Stage 1 is one atomic commit covering schema + scanner + scanner test file; the stage acceptance includes `bun run sections:scan` passing. (`planning/plan.md` Risk #5 carried forward.)

6. **Writer-subroutine boilerplate growth.** Eight subroutines × one new reference block each = 8 new blocks of repeated reference language. Mitigation: implementation holds the line on one-line references (no embedded copies of the eight-entry source table per Codex's anti-duplication rebuttal); each updated subroutine uses identical wording. (`planning/plan.md` Risk #6 carried forward.)

7. **Reference-index drift surface.** Mitigation: Stage 5 updates `reference-index.md` after all preceding stages settle, so an intermediate state where an index row points at a missing file does not exist on any reviewable branch. (`planning/plan.md` Risk #7 carried forward.)

8. **`extract-meta-slice.js` CLI output shape regression.** The refactor must preserve byte-for-byte stdout output. Mitigation: Stage 1b ships a baseline-capture test before the refactor; post-refactor stdout is compared byte-for-byte against the baseline. (Claude execution-phase risk #1.)

9. **New gate's self-test parity is host-codebase convention, not a documented contract.** Without self-test parity the new gate is the only one of five that cannot be exercised standalone. Mitigation: Stage 4 ships the four self-test fixtures matching the `verify-markdown-leak.js` convention. (Claude execution-phase risk #4.)

10. **`verification-gates.json` consumer hot-reload behavior is implicit.** If the gate-runner has a hard-coded gate enumeration elsewhere (e.g., a TypeScript union type), Stage 4 may require that surface to update too. Mitigation: pre-Stage-4 grep for the four existing gate IDs; update any matching enumeration. (Claude execution-phase risk #5.)

11. **Stage ordering is recommended but not enforced at file level.** A contributor could merge stages out of order or combine Stages 2 and 3, activating the HALT before composition retrofit lands. Mitigation: this `plan.md` records stage prerequisites in hard-prerequisite language under `## Ordered Execution Structure`. Implementation reviewer enforces stage ordering at commit-review time. (Claude execution-phase risk #6.)

## Review Addendum

- Last review date: 2026-05-28
- Checked by agent: Claude (independent re-check; confirms the prior Codex check)
- Issue state: D-merge-hero-h1-contract
- Summary: Independent re-check confirms merge-ready. The prior Claude indentation finding in `design-create-compositions/kit/contracts.md` is repaired, both substantive hero additions survive, and all verification passes end-to-end.

### Fix Checklist

- [x] No required fixes found.
- [x] Prior indentation finding repaired in `.claude/skills/design-create-compositions/kit/contracts.md`: composition-v1 JSON example (lines 22-50) now uses consistent 2-space-per-level indentation; substantive additions preserved (`"shape": "hero"` at line 29; `hero` public role token at line 208).
- [x] Verification passed (Claude re-check, 2026-05-28):
  - [x] `bun run hooks:typecheck`
  - [x] `bun run sections:scan` (COMPLIANT, 0 violations)
  - [x] `bun .claude/hooks/tests/test-scan-section-shape-alignment.ts` (7/7)
  - [x] `node .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test`
  - [x] `node .claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`
  - [x] `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts`
  - [x] `bun run framework:verify` (exit 0)
- [x] Residual risk recorded: duplicate-H1 detection is implemented in `verify-h1-meta-content.js`, but the four-fixture self-test shape exercises the empty/missing negative branch rather than a dedicated duplicate-H1 fixture.

## Regression Checklist

- [ ] `bun run hooks:typecheck` passes after each stage commit.
- [ ] `bun run sections:scan` passes after Stage 1 and Stage 2.
- [ ] `bun run framework:verify` passes after Stage 3.
- [x] `bun run framework:verify` passes end-to-end after Stage 5.
- [x] `bun .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test` passes after Stage 4 and again after Stage 5.
- [x] `meta-content-coverage` verifier passes against its existing test-verify fixtures unchanged after Stage 1b (preserves CLI byte-for-byte).
- [x] No framework-owned composition fixture trips `SECTION_FIELD_EMPTY` after Stage 3 (Stage 2 retrofit completeness verified).
- [x] Custom absent conditional hero sections skip required-field validation and do not trip `COMPOSITION_IGNORED` or missing `content_source`.
- [x] `content_atoms[].role` required-field enforcement has a section-required-fields fixture, not only legacy top-level `shape` coverage.
- [x] No image-only composition fixture under `design-create-compositions/kit/fixtures/` gains a `role` declaration during Stage 2 retrofit.
- [x] All eight updated unit subroutines carry identical one-line reference wording; no subroutine duplicates the eight-entry canonical-source clause.
- [x] Gate-ID `h1-meta-content` does not collide with any existing gate ID across the framework.
- [x] Gate-runner enumeration (if any) updated to include `h1-meta-content`.
- [x] `reference-index.md` rows for new files exist; `Related Docs` columns on changed files reflect the final state.

## Rollout Notes

- Each stage commit lands as an independent reviewable commit; no stage commit leaves `bun run framework:verify` red on its own (Stage 1 and Stage 1b are individually inert; Stages 2-4 each maintain green; Stage 5 is documentation + final cross-cutting verification).
- Stage parallelism: Stages 1 and 1b can land in either order; Stage 2 requires Stage 1; Stage 3 requires Stages 1 and 2; Stage 4 requires Stages 1, 1b, and 2; Stage 5 requires all prior stages.
- The hard prerequisite on Stage 3 (composition retrofit must land first) is the only sequencing constraint with consumer-build-blocking consequences if violated. The other prerequisites are framework-internal (`bun run sections:scan` exits 2 if violated).
- Operator-recoverable contingency: if Stage 3 cannot land safely (Mode A projection material divergence), the writer-side fix + Stage 4 verifier wiring still close the seed's reported gap one round-trip later than extraction-time HALT. This is the emergency-only two-layer fallback from planning Risk #4; not a recommended path, and the implementation phase surfaces it under `## Review Addendum` before adopting it.

## Done Means

- Six stage commits land in dependency order; each is individually green under the relevant verification command set listed under that stage's acceptance.
- Final cross-cutting verification (`bun run hooks:typecheck && bun run sections:scan && bun run framework:verify && bun .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test`) exits 0.
- `reference-index.md` is consistent with the live framework state.
- The bounded retrofit audit completes across buckets α/β (filtered)/γ; consumer-project compositions remain untouched.
- `## Review Addendum` carries either both audit results (bucket γ count, Mode A projection confirmation) with no operator escalation required, or operator-approved deviations recorded inline.
- Issue root advances `I-ready -> C-ready` (next operation is `tamdoma-check-issue`).

## Framework Anchors

### Skills

- `.claude/skills/write-content/kit/contracts.md` - Heading Hierarchy, Section Markers canonical example (currently broken at `## [Page Title / H1 Heading]`), §Render-Ready Field Contract (gains the eight-entry canonical-source clause).
- `.claude/skills/write-content/subroutines/units/service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, `resource-page.md` - five page-kind unit subroutines updated in Stage 2.
- `.claude/skills/write-content/subroutines/units/core-homepage.md`, `core-about.md`, `core-contact.md` - three core unit subroutines updated in Stage 2.
- `.claude/skills/write-content/subroutines/units/case-study-page.md`, `comparison-page.md`, `category-page.md`, `buying-guide.md`, `core-pricing.md`, `product-page.md` - six reference subroutines confirmed unchanged.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - Mode A Step 3 / 3b / Step 4; new sub-step 3c lands here in Stage 3.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - precedence rules; no `meta.title` fallback added.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - gate-runner locality contract cited by the local-gate-script decision.
- `.claude/skills/dev-build-astro/kit/contracts.md` - dev-build-astro data and component contracts.
- `.claude/skills/dev-build-astro/verification-gates.json` - four existing local gates; new `h1-meta-content` gate registered in Stage 4.
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` - live precedent for the new gate script's wrapper shape (positional `process.argv[2]`, internal `dist` derivation, `--self-test` mode at lines 38-58).
- `.claude/skills/_shared/schemas/section-shape-contract.ts` + `.md` - schema updated in Stage 1.
- `.claude/skills/_shared/libraries/markdown-leak-walker/` - two-file precedent (`index.js` + `markdown-leak-walker.md`) for the new `_shared/libraries/meta-slice/`.
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` - existing post-build H1 verifier; semantics unchanged after Stage 1b refactor.
- `.claude/skills/test-verify/scripts/extract-meta-slice.js` - refactored in Stage 1b to consume `_shared/libraries/meta-slice/`; CLI output preserved byte-for-byte.
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts` - markdown-only heading checks (no DOM coverage).
- `.claude/skills/design-create-compositions/kit/contracts.md` - composition producer contract (bucket α of Stage 2 retrofit).
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` - hard-coded 12-entry assertion at line 315; `validateCompositionFixtures` at line 364; updated in Stage 1.
- `.claude/hooks/tests/test-scan-section-shape-alignment.ts` - hard-coded 12-entry minimal-contract regression test; updated in Stage 1 (Codex's rebuttal point 3).

### Documentation

- `.claude/docs/reference-index.md` - updated in Stage 5.
- `.claude/docs/validation.md` - cited by both consultants for HALT-over-fallback posture and deterministic verification model.
- `.claude/docs/framework-overview.md` - vocabulary surface; cited by Codex's independent position on framework-engine boundary.
- `.claude/docs/llm-context.md` - vocabulary surface.

### Workflow

- `.claude/workflow/skill-shape-contract.md` - cited by Codex's independent position on local-gate + shared-library shape and on gate-script argument-shape parity.
- `.claude/workflow/orchestrator.md` - cited by Codex's rebuttal point on synthesis-pass deliverable framing for `plan.md` migration.

### Principles

- None directly relevant; no `_principles/principles-*.md` declares an H1 or required-field contract today.

### Root Artifacts

- `issues/P-draft-hero-h1-contract.md` - seed report (untouched).
- `issues/I-synth-hero-h1-contract/planning/plan.md` - synthesized planning brief (inherited verbatim on direction and decided forks).
- `website/src/data/services/malpractice-experts.json` and 28 sibling JSON data files - evidence cited in seed; not in framework scope.
- `website/src/components/heroes/HeroInner.astro` - consumer-owned renderer; not in framework scope.

## Doc/Code Tensions

Carried forward from `planning/plan.md` §Doc/Code Tensions verbatim; all five tensions are resolved by this implementation brief through the six-stage execution structure. Implementation-grounding pass did not surface additional tensions beyond what planning recorded.

## Addendum Log

- 2026-05-28: Claude check-issue independent re-check (Checker LLM: Claude). Re-verified the prior F1 repair: `design-create-compositions/kit/contracts.md` composition-v1 JSON example (lines 22-50) now uses consistent 2-space-per-level indentation with both substantive additions intact (`"shape": "hero"` line 29; `hero` public role token line 208). Independently re-ran the full gate set in the active worktree: `bun run hooks:typecheck`, `bun run sections:scan` (COMPLIANT, 0 violations), `bun .claude/hooks/tests/test-scan-section-shape-alignment.ts` (7/7), `node .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test`, `node .claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`, `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts`, `bun run framework:verify` - all exit 0. No required fixes; agrees with the prior Codex check that the issue is merge-ready. On entry the worktree briefly read `C-ready`, then a concurrent check pass advanced it to `D-merge`; filesystem and staged index agree on one canonical `D-merge-hero-h1-contract/` root in both the worktree and main checkout, so no rename was applied. Next operation is `tamdoma-merge-issue`.
- 2026-05-28: Codex check review (Checker LLM: Codex (GPT-5); Addendum author: Codex) found no required fixes after the indentation repair, refreshed the active Review Addendum, verified focused gates plus `framework:verify`, and advanced issue root `C-ready -> D-merge` in both the active worktree and main checkout.
- 2026-05-27: Codex repair QA pass verified the `design-create-compositions/kit/contracts.md` indentation repair, found no remaining same-drift hunks, reran the focused verification lane plus `framework:verify`, checked off the active repair checklist, and advanced issue root `C-fix -> C-ready` in both the active worktree and main checkout.
- 2026-05-27: Claude check-issue re-check. Verified all stage surfaces against the synthesized brief: schema (13 entries, hero with required_fields), scanner (line 315 -> 13), test file (T01b/T01c hero assertions), meta-slice library (two-file shape), CLI thin wrapper (byte-for-byte stdout preserved), 8 unit subroutines (identical reference wording, no source-table duplication), composition contracts (hero role token added at line 207), content-extraction.md (sub-step 3c added), verify-composition-coverage.js (runtime SECTION_FIELD_EMPTY enforcement + conditional skip + content_atoms[].role resolution), verify-h1-meta-content.js (positional argv[2], noindex skip, 4-fixture self-test), verification-gates.json (gate entry shape matches plan), six section-required-fields fixtures, four h1-meta-content self-test fixtures, reference-index.md (comprehensive Stage 5 coverage). Ran end-to-end: `bun run hooks:typecheck`, `bun run sections:scan`, `bun .claude/hooks/tests/test-scan-section-shape-alignment.ts`, `node .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test`, `node .claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`, `bun .claude/skills/test-verify/scripts/test-meta-content-coverage.ts`, `bun run framework:verify` - all exit 0. One finding: `design-create-compositions/kit/contracts.md` lines 22-50 carry a JSON-example indentation regression in the composition-v1 schema block (substantive additions correct; only indentation needs revert). Issue root rolled back `D-merge -> C-fix` in both the worktree and the main checkout because the indentation fix is required before merge. Next operation is `tamdoma-implement-issue` to apply the indentation fix, followed by a re-check pass.
- 2026-05-27: Codex check review (Checker LLM: Codex (GPT-5); Addendum author: Codex) found no required fixes, refreshed the active Review Addendum, verified focused gates plus `framework:verify`, and advanced issue root `C-ready -> D-merge` in both the active worktree and main checkout.
- 2026-05-27: Operator approved synthesis. Issue root advanced `I-synth -> I-ready` in both the worktree and the main checkout. Next operation is `tamdoma-implement-issue` starting at Stage 1.
- 2026-05-27: Codex repair QA follow-ups fixed: custom absent conditional sections now keep the documented skip path in `verify-composition-coverage.js`, and section-required-fields fixtures include `content_atoms[].role` enforcement.
- 2026-05-27: Codex repair QA review recorded two remaining Stage 3 repair items: custom absent conditional sections still fail the composition verifier instead of using the documented skip path, and required-field fixture coverage does not exercise the `content_atoms[].role` role-resolution path.
- 2026-05-27: Implementation synthesis written. Both consultants converged on substance and on all three resolved planning forks. Synthesis resolves execution-shape disagreements: (A) six stages (Stage 1 + 1b + 2 + 3 + 4 + 5), with Stage 1 atomicity scoped to schema + scanner + scanner test file per Codex's rebuttal point 2, and Stage 1b shipping meta-slice library + CLI refactor as a discrete commit; (B) Stage 2 bundles writer-side and composition retrofit into one commit to minimize intermediate states (Claude's preference; Codex's split also defensible but not adopted); (C) Stage 4 uses `process.argv[2]` = `project_path` positional argument matching `verify-markdown-leak.js` per Codex's rebuttal point 4; (D) self-test four-fixture parity adopted as host-codebase convention per Claude's rebuttal Risk #4 and Codex's qualifying note. Three Codex sharpenings adopted verbatim: image-only fixture exclusion from bucket β; per-unit subroutine anti-duplication clause; tighter Stage 1 atomicity scope. Three Claude-defended risks carried forward: hero H1 projection as Stage 3 prerequisite; self-test four-fixture parity convention; stage-ordering hard prerequisite. Codex's correction on scanner test fixture target adopted: `.claude/hooks/tests/test-scan-section-shape-alignment.ts` is the live hard-coded 12-entry contract surface. Issue root advanced `I-draft -> I-synth` in both the worktree and the main checkout. Awaiting operator approval to advance `I-synth -> I-ready`.
- 2026-05-27: Implementation scaffold created. Awaiting planning synthesis.
