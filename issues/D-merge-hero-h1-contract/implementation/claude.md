# Position

The synthesized planning brief is decisive on direction and on every fork the two-round debate surfaced. Implementation phase should not relitigate any of the three resolved forks (enforcement key = role-driven with bounded α/β/γ retrofit; verifier wiring = local gate script; helper-extraction = `_shared/libraries/meta-slice/`). What implementation phase still owes is an execution order that avoids intermediate broken states, six concrete execution-phase risks the planning brief does not name, and a sharpened diff-shape commitment per workstream.

The host-codebase grounding I did this turn confirms three execution-phase facts the synthesized plan implies but does not state:

1. **Scanner-schema atomicity is a real bun-script-level dependency, not a soft convention.** `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 315 imports `SECTION_SHAPE_VOCABULARY` directly and hard-asserts `.length === 12`. The moment the schema gains the 13th `hero` entry, that script's `validateContract` function returns an `ERROR` finding and `bun run sections:scan` exits 2 (`.claude/hooks/scripts/scan-section-shape-alignment.ts`). The fixture loop additionally invokes `roleExists(declaredRole)` against the schema-derived `SECTION_SHAPE_BY_ROLE` map, so any new minimal-contract fixture testing the `hero` role passes through the same code path. The schema change and the scanner update are one atomic commit, not two.

2. **The `_shared/libraries/markdown-leak-walker/` precedent is two files, not one.** The directory carries `index.js` (CommonJS module with named exports) plus `markdown-leak-walker.md` (sibling doc). Consumers `require('../../_shared/libraries/markdown-leak-walker')` from a local `dev-build-astro/scripts/` script and pull `scanDist`, `formatFinding`, `shouldStripBlock`, `MarkdownLeakDistError` from the public API (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`; `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`). `_shared/libraries/meta-slice/` must mirror this exact shape: `index.js` exporting the extraction primitives plus `meta-slice.md` documenting the public API. The existing `test-verify/scripts/extract-meta-slice.js` becomes the thin CLI wrapper.

3. **The HALT placement window is narrow but unambiguous.** `dev-build-astro/subroutines/phases/content-extraction.md` Step 3 has eight numbered sub-steps; the `SECTION_SHAPE_MISMATCH` HALT lives at sub-step 3 line 273 (after content-unit shape detection and role projection); the 3b composition-override merge lives at lines 274-280; the data-file-write begins at Step 4 line 291. `SECTION_FIELD_EMPTY` must go between 3b's last paragraph ("It applies after the content-derived entry exists and before the data file is written") and Step 4. The planning brief's wording ("immediately after the 3b composition-override merge applies but before the data file is written") points to exactly this insertion point (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).

The five-stage execution order in `# Recommended Direction` below derives from these three facts plus a dependency analysis: writer-side and verifier wiring can land before extraction enforcement turns on, but the composition retrofit (α/β/γ) must precede the HALT or the HALT will fire on framework-owned fixtures the moment it activates.

# Recommended Direction

Execute the synthesized plan in five stages. Each stage is a coherent commit boundary; nothing inside a stage breaks `bun run framework:verify`. Stages 1-2 can land in either order; Stages 3-4 can land in either order after Stages 1-2 complete; Stage 5 is post-implementation verification.

## Stage 1 - Foundation (schema + scanner + meta-slice library) - atomic commit

The schema change and the scanner update are inseparable; the meta-slice library extraction is independent but ships in the same stage to land all the inert-by-themselves changes together.

- Update `_shared/schemas/section-shape-contract.ts`:
  - Add `required_fields: readonly string[]` to every existing entry with value `[]` (12 entries, zero behavior change).
  - Append the new `hero` entry at the end of `SECTION_SHAPE_VOCABULARY` (`shape_kind: 'paragraphs'`, `required_fields: ['heading']`, `fields: ['heading', 'body', 'blocks[].shape']`, `writer_pattern: 'H1 plus value-prop prose with optional CTA or stats'`, `extractor_projection: 'Project hero H1 into heading field; project subsequent paragraphs into body and blocks.'`, `component_props: ['heading', 'body', 'blocks']`, `allows_absent_when: 'conditional composition section is absent'`).
- Mirror the change in `_shared/schemas/section-shape-contract.md`.
- Update `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 315: change `SECTION_SHAPE_VOCABULARY.length === 12` to `=== 13`.
- Update the scanner's minimal-contract test fixture (under `.claude/hooks/scripts/fixtures/section-shape-alignment/`) to include the new `hero` role and exercise the new `required_fields` field. Add one fixture case asserting a `hero` role with empty writer markdown produces no scanner-side finding (the scanner does not enforce `required_fields`; that enforcement lives in the extraction HALT, not the scanner).
- Create `_shared/libraries/meta-slice/index.js` mirroring `_shared/libraries/markdown-leak-walker/index.js` shape: export `extractMetaSlice`, `walkHtmlFiles`, `routeFromFile`, `normalizeText`, and a `MetaSliceDistError` class with `MISSING_DIST` / `DIST_NOT_DIRECTORY` / `EMPTY_DIST` codes following the markdown-leak-walker precedent.
- Create `_shared/libraries/meta-slice/meta-slice.md` documenting the public API and the H1 presence/uniqueness contract.
- Refactor `test-verify/scripts/extract-meta-slice.js` to consume `require('../../_shared/libraries/meta-slice')`. Preserve the existing CLI output shape exactly: one JSON record per route on stdout, fields `{ route, title, description, h1_count, h1_first_nonempty_text, robots_content }`. Preserve the existing throw on missing-input behavior (line 54).
- Stage 1 verification gate: `bun run hooks:typecheck` passes; `bun run sections:scan` passes; `bun run test-verify` (or whatever runs the existing meta-slice CLI fixtures) passes.

## Stage 2 - Writer-side + composition retrofit (no extraction behavior change yet) - atomic commit

Writer-side changes do not affect extraction behavior on their own. Composition retrofit (α/β/γ) ships in the same stage because it is what makes the Stage 3 HALT safe to activate.

- Fix `write-content/kit/contracts.md` Section Markers canonical example from `## [Page Title / H1 Heading]` to `# [Page Title]`.
- Extend `write-content/kit/contracts.md` §Render-Ready Field Contract with the eight-entry canonical-source clause: `service-page` -> `inputs.primary_service`; `location-page` -> `inputs.primary_location`; `solution-page` -> `solution_name`; `industry-page` -> `industry_name`; `resource-page` -> `resource_topic`; `core-homepage` / `core-about` / `core-contact` -> `inputs.business.name`.
- Update the five page-kind unit subroutines (`write-content/subroutines/units/service-page.md`, `location-page.md`, `solution-page.md`, `industry-page.md`, `resource-page.md`). Each one already emits `<!-- section: hero -->` followed immediately by markdown that begins with `## Hero...` or similar; insert `# [render-ready source]` as the first non-blank line inside the marker and append the one-line reference `**Render-ready interpolation rule:**` block matching the wording at `service-page.md` line 148 / 169 / 193 / 214 / 235.
- Update the three core unit subroutines (`write-content/subroutines/units/core-homepage.md`, `core-about.md`, `core-contact.md`). Each one currently emits neither the marker nor an H1; add the full block `<!-- section: hero -->` plus `# [Business Name]` / `# About [Business Name]` / `# Contact [Business Name]` plus the same one-line reference.
- Audit and update `design-create-compositions/kit/contracts.md` (bucket α): the composition producer contract declares `role: 'hero'` for hero compositions and the documentation makes clear that hero sections require the new role token rather than mapping to `body-prose`.
- Audit and update every composition fixture under `design-create-compositions/` (bucket β) where a `comp-hero-*` consumer is mapped; replace whatever role the fixture currently declares (likely `body-prose` or empty) with `role: 'hero'`. The scanner's `validateCompositionFixtures` function at `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 364 walks every JSON file under `design-create-compositions/kit/fixtures/`, so any fixture missing the new role would be caught by `bun run sections:scan` once Stage 1 lands.
- Audit framework-owned composition templates or verifier fixtures under `dev-build-astro/`, `_shared/`, and any sibling skill kits (bucket γ) that use `<!-- section: hero -->` writer markers or `comp-hero-*` consumer mappings; declare `role: 'hero'`. Report the bucket γ file count in the implementation `plan.md` for operator visibility per the planning brief's Risk #3 framing.
- Add eight writer fixtures (one per fixed unit subroutine) asserting hero markdown begins with `# <expected-render-ready-source>` and references the §Render-Ready Field Contract clause.
- Add retrofit fixtures for any composition templates/examples updated under buckets α/β/γ.
- Stage 2 verification gate: `bun run sections:scan` passes (composition fixtures now declare `role: 'hero'`); writer fixtures pass; framework-owned composition fixtures pass.

## Stage 3 - Extraction enforcement (`SECTION_FIELD_EMPTY` HALT activation) - atomic commit

Once the composition retrofit lands, the HALT is safe to activate without firing on framework-owned fixtures.

- Update `dev-build-astro/subroutines/phases/content-extraction.md` Step 3 Mode A. Insert a new sub-step between 3b (lines 274-280) and Step 4 (line 291) with this shape:
  - **`3c`. Required-fields enforcement.** After the composition-override merge applies, evaluate the projected entry against the composition section's declared `role`'s `required_fields` from `SECTION_SHAPE_VOCABULARY`. For every required field that resolves empty (null, missing, or whitespace-only) on **non-conditional sections or present conditional sections**, **HALT** with `SECTION_FIELD_EMPTY: [page]/[sectionId]:[role]:[field]`. **Absent conditional sections** keep the existing INFO skip path; the required-fields check does not run for them.
- Confirm the hero H1 projection: when Mode A parses content units and projects the first content unit's `heading` into the section entry's top-level `heading` field, the hero `#` line must become `entry.heading`. The current Mode A produces `sections[id].blocks[]` per content unit (line 259); whether the section entry itself carries a projected top-level `heading` for `role: 'hero'` needs verification in the live `dev-build-astro` script that implements Mode A. If projection is missing, add it as part of this commit (project the first `# ` heading from the section markdown into the entry's top-level `heading` for `role: 'hero'` sections).
- Add the type-shape fixture: every entry in `SECTION_SHAPE_VOCABULARY` declares `required_fields` (default `[]` or explicit); the new `hero` entry declares `required_fields: ['heading']`.
- Add the Mode A HALT fixture: composition declares a non-conditional or present-conditional hero section with `role: 'hero'`; writer hero markdown emits no H1 (or an empty H1); extraction HALTs with `SECTION_FIELD_EMPTY:[page]/hero:hero:heading`.
- Add the Mode A INFO skip fixture: an absent conditional hero section produces an INFO skip, not a HALT.
- Stage 3 verification gate: `bun run framework:verify` passes; the three new extraction fixtures pass.

## Stage 4 - Verifier wiring (local gate script registration) - atomic commit

Independent of Stage 3 once Stage 1 lands; ships separately so a verifier-only regression cannot wedge the extraction commit.

- Create `dev-build-astro/scripts/verify-h1-meta-content.js` mirroring `dev-build-astro/scripts/verify-markdown-leak.js` shape:
  - Resolve dist path from `process.argv[2]`.
  - `const { extractMetaSlice, MetaSliceDistError } = require('../../_shared/libraries/meta-slice');`
  - For each record returned by `extractMetaSlice(distPath)`: emit `META_H1_EMPTY:<route>` to stderr when `h1_count === 0` or `h1_first_nonempty_text === ''`; emit `META_H1_DUPLICATE:<route>:<count>` to stderr when `h1_count > 1`.
  - Exit 1 if any finding; exit 0 if clean.
  - Catch `MetaSliceDistError` per the markdown-leak-walker precedent and exit 1 with the error message.
  - Include a `--self-test` mode following the verify-markdown-leak.js precedent (lines 38-58), running against fixtures `fixtures/h1-meta-content/{pass,fail,missing,empty}`. Required for fixture parity with the four existing local gates.
- Create the four self-test fixture directories under `dev-build-astro/scripts/fixtures/h1-meta-content/`: a `pass` fixture with at least one route carrying a non-empty `<h1>`; a `fail` fixture with at least one route shipping an empty or missing `<h1>`; a `missing` fixture (no dist directory); an `empty` fixture (dist directory with no `.html` files).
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

- Add the gate-reachability fixture: a non-website-blueprint `dev-build-astro` consumer ships an empty `<h1>`; the new `verify-h1-meta-content.js` gate trips and emits `META_H1_EMPTY:<route>`.
- Stage 4 verification gate: the new gate's self-test passes; the gate-reachability fixture trips the gate; gate-runner picks up the new entry without manifest changes.

## Stage 5 - Documentation + cross-cutting verification - atomic commit

- Update `.claude/docs/reference-index.md` with rows for `_shared/libraries/meta-slice/`, `dev-build-astro/scripts/verify-h1-meta-content.js`, the new gate row in `verification-gates.json`, the new `hero` role in `section-shape-contract.ts`/`.md`, and the new HALT in `content-extraction.md`.
- Verify `Related Docs` columns on every changed framework file are accurate after Stages 1-4.
- Run `bun run hooks:typecheck`, `bun run sections:scan`, `bun run framework:verify` end-to-end; confirm clean.
- Run the new gate's `--self-test` mode; confirm clean.

# Risks

## Execution-phase risks

1. **`extract-meta-slice.js` CLI output shape regression.** The existing CLI emits one JSON record per route on stdout (`test-verify/scripts/extract-meta-slice.js` lines 56-60). The refactor must preserve this shape exactly - field order, field names, and per-line newline behavior. The existing `test-verify/subroutines/verify/meta-content-coverage.md` consumer pipes this stdout. Recommended mitigation: write a baseline-capture test before the refactor (record stdout against a known fixture); compare post-refactor stdout byte-for-byte. (`.claude/skills/test-verify/scripts/extract-meta-slice.js`)

2. **Hero H1 projection into section entry's top-level `heading` field is the HALT's only valid input.** The planning brief's Risk #2 names this risk; implementation phase must verify the live `dev-build-astro` Mode A script lifts the first `# ` line from the section markdown into the section entry's top-level `heading` before the empty-field check runs. If the projection is missing, the HALT will fire on every hero section even when the writer emits the H1 correctly - a false positive that would block every consumer build the moment Stage 3 lands. Recommended mitigation: implementation phase must read the live Mode A script (path likely `dev-build-astro/scripts/build-astro-data.*` or similar; will resolve at implementation time), confirm the hero projection path, and add it if missing. This is a Stage 3 prerequisite. (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`)

3. **Composition retrofit bucket γ blast radius.** The synthesized brief scopes retrofit to three buckets but does not enumerate γ in advance. `dev-build-astro/` carries its own composition fixtures under `kit/fixtures/` and `scripts/fixtures/`; `_shared/` may carry composition reference data; sibling skills (`design-create-mockup`, `design-create-design-system`, possibly `test-verify` itself for self-test fixtures) may carry composition stand-ins. If the bucket γ file count exceeds buckets α + β combined, Stage 2 grows materially. Recommended mitigation: implementation phase runs a `grep` for `<!-- section: hero -->` and `comp-hero-` across `.claude/skills/` before starting Stage 2; reports the file count in the implementation `plan.md` for operator visibility per the synthesized brief's Risk #3.

4. **New gate's self-test parity is host-codebase convention, not a documented contract.** The four existing gates each ship `--self-test` fixtures under `dev-build-astro/scripts/fixtures/<gate-id>/` (`verify-markdown-leak.js` lines 38-58). The synthesized brief mentions a gate-reachability fixture but not the four-fixture self-test directory pattern. Without self-test parity the new gate is the only one of five that cannot be exercised standalone. Recommended mitigation: ship the four self-test fixtures in Stage 4 as listed above; this is a small commit-time cost that prevents future drift.

5. **`verification-gates.json` consumer (gate runner) hot-reload behavior is implicit.** The four existing gate entries are picked up by the gate runner without manifest changes elsewhere. Adding a fifth entry should follow the same pattern, but if the gate-runner has any hard-coded gate list elsewhere (e.g., a TypeScript union type listing the four gate IDs), Stage 4 may require that surface to update too. Recommended mitigation: implementation phase greps for the four existing gate IDs across the framework before Stage 4; updates any matching enumeration to include `h1-meta-content`.

6. **Stage ordering is recommended but not enforced.** The five stages are commit-boundary recommendations, not file-level locks. A reviewer could merge Stages out of order, or a contributor could mistakenly combine Stages 2 and 3 into one commit, activating the HALT before composition retrofit lands. Recommended mitigation: the implementation `plan.md` records the stage ordering as a hard prerequisite ("Stage 3 must not land until Stage 2's composition retrofit is verified") rather than a soft suggestion.

## Inherited risks from planning brief

The planning brief's seven risks (HALT placement specifics, hero H1 projection, composition retrofit blast radius, emergency-only two-layer fallback, scanner regression risk, writer-subroutine boilerplate growth, reference-index drift surface) carry forward verbatim. Execution-phase risks above complement, not replace, them.

# Simpler Alternative

The five-stage execution order is the minimum-risk commit boundary set. The simpler alternative is **fewer but larger commits**: Stages 1-2 combined (one foundation+writer+retrofit commit), Stages 3-4 combined (one enforcement+wiring commit), Stage 5 unchanged. This reduces commit count from five to three but increases per-commit blast radius. Not recommended unless review velocity becomes a bottleneck.

A second simpler alternative is to **defer Stage 4 (verifier wiring) to a follow-up issue**: ship Stages 1-3 in this issue; leave the local gate script + registration to a separate issue that can be implemented in parallel with consumer-side verification. Not recommended because the synthesized brief explicitly commits to layer 3 in `## Decision`, and deferring it would leave the defense-in-depth incomplete.

The **emergency-only two-layer fallback** documented in the planning brief's Risk #4 (drop Stage 3; keep Stages 1, 2, 4 only) is recorded as a contingency, not a recommended path. If Stage 3 hits an unrecoverable obstacle during implementation (e.g., the live Mode A script is materially different from what `content-extraction.md` documents and the projection cannot be added safely in this issue's scope), the implementation phase surfaces this to the operator before silently dropping the layer, per the planning brief's risk framing.

# Checklist

The synthesized brief's Detailed Checklist is execution-grade for planning purposes. The implementation `plan.md` synthesized from this consultant round should re-organize it around the five stages above so a reader sees commit boundaries explicitly. The sharpenings below add execution-phase items the planning checklist does not name.

## Stage 1 sharpenings

- [ ] Verify the new `hero` entry in `SECTION_SHAPE_VOCABULARY` is appended at index 12 (the 13th entry); the scanner's order-independent map derivation at `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 116-118 means index doesn't matter functionally, but conventional placement at the end matches the rest of the vocabulary's appending pattern.
- [ ] Confirm `SECTION_SHAPE_BY_ROLE['hero']` resolves correctly after schema change (typecheck-level guarantee from the `as const` plus `Record<SectionRole, SectionShapeEntry>` cast at lines 116-118).
- [ ] Write the baseline-capture test for `extract-meta-slice.js` CLI stdout before refactoring; commit it alongside the refactor.
- [ ] `_shared/libraries/meta-slice/index.js` exports surface matches the markdown-leak-walker public-API style: named exports, CommonJS, no default export.

## Stage 2 sharpenings

- [ ] Implementation `plan.md` records the eight unit subroutines' exact hero-step insertion line for the five page-kind units and the exact location after the front-matter/inputs section for the three core units.
- [ ] The one-line reference appended after the hero markdown block uses identical wording across all eight subroutines: `**Render-ready interpolation rule:** Replace verbatim with the value of [canonical-source field] per kit/contracts.md §Render-Ready Field Contract.`
- [ ] Bucket γ file count is recorded in implementation `plan.md` before Stage 2 begins; if the count exceeds 5 framework files (rough threshold), operator confirmation before proceeding.
- [ ] Verify `bun run sections:scan` passes against the updated composition fixtures (the scanner's `validateCompositionFixtures` at line 364 catches missing or undeclared roles).

## Stage 3 sharpenings

- [ ] Read the live `dev-build-astro` Mode A script before Stage 3 begins; confirm the hero H1 projection path or scope its addition.
- [ ] The `SECTION_FIELD_EMPTY` HALT message format matches the existing HALT-message convention from `SECTION_SHAPE_MISMATCH`: `SECTION_FIELD_EMPTY: [page]/[sectionId]:[role]:[field]` (colon-separated, no extra metadata).
- [ ] The HALT fires unconditionally on non-conditional sections; for conditional sections it fires only when the section is present (per the planning brief's broadened scope language); preserves INFO skip for absent conditional sections only.
- [ ] Mode A HALT fixture and Mode A INFO skip fixture both exercise the conditional-section branch; the HALT fixture additionally exercises a non-conditional hero section.

## Stage 4 sharpenings

- [ ] `dev-build-astro/scripts/verify-h1-meta-content.js` resolves its dist path from `process.argv[2]` (positional) matching the `verify-markdown-leak.js` signature; not from a named flag.
- [ ] The gate's `--self-test` four-fixture directory is created and populated; the gate behaves correctly across pass/fail/missing/empty modes.
- [ ] The new `verification-gates.json` entry sets `timeout_ms: 15000` matching the cost profile of H1 slice extraction (small per-route work; comparable to `composition-coverage` and `data-granularity`).
- [ ] Gate ID `h1-meta-content` does not collide with any existing gate ID or scanner finding kind.

## Stage 5 sharpenings

- [ ] `reference-index.md` updates land in Stage 5 (after all other changes settle) to avoid intermediate-state drift between an index row and a missing file.
- [ ] Final end-to-end run: `bun run hooks:typecheck && bun run sections:scan && bun run framework:verify && bun .claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js --self-test` all pass before declaring the issue ready for check.

## Rebuttal Addendum

Codex's independent implementation position converges with mine on substance: both accept the three resolved planning forks verbatim, both treat scanner-schema atomicity as a real bun-script-level dependency, both order composition retrofit before extraction enforcement, both preserve the existing `extract-meta-slice.js` CLI output shape, both treat reference-index updates as part of the implementation rather than as cleanup. The disagreement is execution-shape, not direction: how many commit boundaries, where the implementation-brief migration belongs, and whether writer + composition retrofit are one atomic commit or two. Three points Codex sharpens that I accept; three risks I named that Codex's position does not; one structural reframing where I think my position is wrong and Codex's is right.

### Where Codex sharpens my position (accepted)

1. **Image-only composition fixtures must be excluded from bucket β retrofit.** Codex Risk #3 separates "content-shape fixtures" from "image-slot fixtures" and warns against over-editing image-only fixtures. My Stage 2 says "audit and update every composition fixture under `design-create-compositions/` where a `comp-hero-*` consumer is mapped" without making this distinction. The scanner's `validateCompositionFixtures` at `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 364 walks every JSON file under `design-create-compositions/kit/fixtures/`, but it only validates fixtures that declare a section-shape role; image-slot fixtures that exist purely to exercise the image-rendering pipeline carry no role declaration and should not gain one (`.claude/hooks/scripts/scan-section-shape-alignment.ts`). The Stage 2 retrofit must filter to fixtures that declare a section-shape role for a hero consumer; image-only fixtures stay untouched. This is a real correction to my Stage 2 scope — adopt verbatim.

2. **Per-unit subroutine wording must reference the central contract, not duplicate the source table.** Codex Slice 3: "Keep the per-unit wording thin and reference the central contract; do not duplicate the full source table into each unit." My Stage 2 specifies the one-line `**Render-ready interpolation rule:**` block matching `service-page.md` line 148/169/193/214/235 boilerplate, but does not explicitly forbid embedding the eight-entry source table into each unit. The boilerplate I named is already a one-line reference, so my edits would not introduce duplication, but the planning brief's preservation constraint against writer-subroutine boilerplate growth (planning brief Risk #6) is real and Codex's phrasing of the rule is sharper. Accept Codex's explicit anti-duplication clause and record it in the implementation `plan.md` as a Stage 2 constraint.

3. **Schema + scanner atomicity is tighter than my Stage 1 framing.** Codex Slice 2 scopes the atomic slice to schema + scanner + scanner test fixture only, excluding the meta-slice library extraction. My Stage 1 bundles all three because they are individually inert, but Codex is right that the meta-slice extraction has a different blast radius (it touches `test-verify/scripts/extract-meta-slice.js` CLI consumers via stdout shape) and benefits from landing as a separate commit so a downstream CLI regression cannot be confused with a schema or scanner regression. Re-scope Stage 1 to schema + scanner + scanner test fixture atomic; meta-slice library extraction + `extract-meta-slice.js` CLI refactor lands as a separate commit (call it Stage 1b) in the same stage but with a discrete commit boundary. The atomicity claim my position made about "Stage 1 is one atomic commit" was too broad.

### Where my position holds (Codex did not name)

1. **Hero H1 projection into the section entry's top-level `heading` field is a Stage 3 prerequisite, not an assumption.** Codex's Slice 5 (extraction required-field enforcement) does not surface that the HALT keys on `entry.heading`, not on `entry.blocks[].heading`. The current Mode A at `dev-build-astro/subroutines/phases/content-extraction.md` Step 3 emits `sections[id].blocks[]` per content unit (line 259); whether the section entry's top-level `heading` field is populated for `role: 'hero'` sections needs verification against the live Mode A implementation script (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`). If projection is missing, the HALT will fire on every hero section even when the writer emits `# [Business Name]` correctly — a false positive that blocks every consumer build the moment the HALT activates. This is the kind of execution-phase fact synthesis-time review must catch before stage 3 lands; my Risk #2 + Stage 3 sharpening must carry forward into the synthesized `plan.md`.

2. **Self-test four-fixture parity (`pass`/`fail`/`missing`/`empty`) is host-codebase convention.** Codex Risk #5 names fixture coverage that proves reachability outside the three website blueprints, but does not call out the four-fixture self-test directory pattern shared by all four existing local gates (`verify-markdown-leak.js` lines 38-58; `dev-build-astro/scripts/fixtures/markdown-leak/{pass,fail,missing,empty}`). Without self-test parity the new gate becomes the only one of five that cannot be exercised standalone — a host-codebase regression in itself (`.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`). My Stage 4 sharpening (ship four self-test fixtures) must carry forward.

3. **Stage ordering enforcement.** Codex Slice 4 ("Run the composition retrofit before extraction enforcement") names the order but does not record it as a hard prerequisite in the implementation `plan.md`. My Risk #6 records the gap: the five stages are commit-boundary recommendations, not file-level locks, and a contributor could combine Stages 2 and 3 into one commit and activate the HALT before composition retrofit lands. The implementation `plan.md` must phrase the Stage 3 prerequisite in hard-prerequisite language ("Stage 3 must not land until Stage 2 composition retrofit is verified") rather than soft-suggestion language. Adopt Codex's "before" wording but tighten it from sequencing recommendation to hard prerequisite.

### One structural reframing where Codex is right

**Codex Slice 1 (migrate the scaffolded implementation brief into a real execution contract) does not belong inside execution — it is the synthesis pass's output.** My position implicitly assumed this. Codex's Slice 1 framing is more accurate to the workflow contract: the synthesis pass rewrites `implementation/plan.md` from scaffold into one coherent execution brief, and execution begins from the synthesized brief (`.claude/workflow/orchestrator.md`). Codex framing this as a slice and not as a synthesis-pass duty is the only place where I think my position was structurally cleaner — but Codex is right that the synthesized `plan.md` must inherit the planning synthesis, restate the non-goals, and list target files with exact acceptance and verification before any execution slice begins, and that this is the unavoidable first deliverable of the implementation synthesizer. The synthesizer will produce that brief; nothing changes in execution-stage count, but the implementation `plan.md` synthesis must absorb Codex's Slice 1 framing as the synthesis-pass deliverable, not as Stage 0 of execution.

### Recommended merged execution order

Given the above:

- **Synthesis-pass deliverable (no execution-stage number):** rewrite `implementation/plan.md` from scaffold into the execution-grade brief inheriting the planning synthesis, restating non-goals, and listing target files with exact acceptance and verification.
- **Stage 1 (schema + scanner + scanner fixture):** atomic commit per Codex Slice 2. Excludes meta-slice library and CLI refactor.
- **Stage 1b (meta-slice library + CLI refactor):** discrete commit; preserves `extract-meta-slice.js` CLI stdout shape exactly via the baseline-capture test from my Stage 1 sharpening.
- **Stage 2 (writer-side + composition retrofit):** my Stage 2 with Codex's accepted sharpenings (image-only fixture exclusion, anti-duplication clause on per-unit subroutine wording). I still recommend bundling writer + composition retrofit into one commit because the planning brief's preservation constraint requires both to land together before extraction enforcement turns on; Codex's Slices 3 + 4 split is also defensible but introduces an intermediate state where writer emits H1 but composition has not yet declared `role: 'hero'`. The synthesizer can choose either; my recommendation stands but I do not block on it.
- **Stage 3 (extraction `SECTION_FIELD_EMPTY` HALT activation):** my Stage 3 with hard-prerequisite stage ordering carried into the implementation `plan.md` per Codex Slice 4 framing.
- **Stage 4 (verifier wiring + local gate registration):** my Stage 4 with the four-fixture self-test parity carried forward.
- **Stage 5 (reference-index updates + cross-cutting verification):** unchanged.

Stage parallelism claim: Stages 1 and 1b can land in either order; Stage 2 depends on Stage 1; Stages 3 and 4 can land in either order after Stages 1-2; Stage 5 lands last.

### Where I have no quarrel with Codex

- Codex's Slice 2 schema + scanner pairing (already adopted into Stage 1 above).
- Codex's Slice 4 composition retrofit ordering (already adopted as hard prerequisite).
- Codex's Slice 5 HALT placement and conditional-section handling (matches my Stage 3 exactly).
- Codex's Slice 6 local-gate + shared-library + `verification-gates.json` registration shape (matches my Stage 4 exactly).
- Codex's simpler-alternative framing: full six-slice path is the minimum acceptable plan; narrower scope via `required_fields: []` defaults on non-hero roles. My position matches.
- Codex's framework-anchor citations (`validation.md`, `framework-overview.md`, `skill-shape-contract.md`) are appropriate for the contracts being asserted.

Net result: the synthesizer rewrites `implementation/plan.md` around six stages (synthesis deliverable + 1 + 1b + 2 + 3 + 4 + 5), adopts Codex's three sharpenings on bucket β filtering, anti-duplication, and schema/scanner atomicity scope, and carries forward my three risks Codex did not name on hero H1 projection, self-test parity, and stage-ordering hard-prerequisite enforcement.

## Addendum Log

- 2026-05-27: Rebuttal addendum written against Codex's independent implementation position. Re-read this turn: `implementation/codex.md` (full independent position; rebuttal addendum left untouched per workflow rule), `implementation/claude.md` (own prior position for grounding), `planning/plan.md` (inherited decision context, already cached from prior turn). Three Codex sharpenings accepted (image-only fixture exclusion from bucket β; per-unit subroutine anti-duplication clause; tighter schema+scanner atomicity scope excluding meta-slice library). Three of my own risks defended (hero H1 projection prerequisite, self-test four-fixture parity, stage-ordering hard-prerequisite enforcement). One structural reframing conceded to Codex: the implementation `plan.md` migration is a synthesis-pass deliverable, not Stage 0 of execution. Merged execution order proposed: synthesis-pass deliverable + Stage 1 (schema+scanner) + Stage 1b (meta-slice library) + Stage 2 (writer+composition retrofit) + Stage 3 (HALT activation) + Stage 4 (verifier wiring) + Stage 5 (reference-index + cross-cutting verification).
- 2026-05-27: First independent implementation position written. Grounded in the synthesized planning brief at `issues/I-draft-hero-h1-contract/planning/plan.md` and in the following live framework surfaces read this turn: `.claude/hooks/scripts/scan-section-shape-alignment.ts` (scanner hard-asserts 12-entry vocabulary, `validateCompositionFixtures` walks `design-create-compositions/kit/fixtures/`), `.claude/skills/_shared/schemas/section-shape-contract.ts` (12 role entries today, none for hero), `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` (precedent for `_shared/libraries/meta-slice/` shape), `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` (precedent for the new local gate script's wrapper shape and `--self-test` mode), `.claude/skills/dev-build-astro/verification-gates.json` (locality conventions of the four existing gate entries), `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Step 3 sub-steps and the 3b/Step 4 insertion window for the new HALT), `.claude/skills/write-content/subroutines/units/service-page.md` (existing per-section "Render-ready interpolation rule" boilerplate the new hero-step reference must match). Position accepts the synthesized planning brief verbatim on direction and decided forks; adds a five-stage commit-boundary execution order; surfaces six execution-phase risks the planning brief does not name; sharpens the per-stage checklist with diff-shape commitments.
