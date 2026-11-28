# Exploration Report: design-create-components lane + docs/specimens

Repo root: /home/ivan/.akrogon/worktrees/framework/thin-states-declared
Date: 2026-11-25. All paths repo-relative unless absolute. Line numbers from current worktree.

---

## 1. kit/contracts.md — the _component-map.json contract today

File: `.claude/skills/design-create-components/kit/contracts.md` (435 lines).

The `_component-map.json` contract lives at lines 166-202 under `## _component-map.json Schema`:

```
166  ## _component-map.json Schema
167
168  ```json
169  {
170    "$schema": "component-map-v1",
171    "components": {
172      "comp-section-{root}": {
173        "astroComponent": "Section{PascalRoot}.astro",
174        "status": "matched | inline | needs-creation",
175        "source": "variant | content | ia",
176        "category": "<taxonomy-category>",
177        "notes": "Optional notes"
178      }
179    }
180  }
181  ```
```

### Field documentation format

Lines 183-201: a single markdown table `### Field Definitions` with columns `| Field | Type | Required | Description |`. One row per field. Optional fields use Required = `No`; `consumes_shape` uses `Conditional`. Verbatim rows showing the exact format:

```
| `mount` | string | No | `"layout"` marks a component the kit layout mounts once on every page — ... |
| `notes` | string | No | Freeform notes |
| `imageVariant` | string | No | For base components: ID of the image variant (e.g., `"comp-hero-home-image"`) |
| `requiresImage` | boolean | No | `true` for image variant components that need a photo to render correctly |
| `contentArea` | object | No | Content rendering specs for section-level components that render writer markdown (see below) |
| `consumes_shape` | string[] | Conditional | Public section roles consumed by this component. ... (line 200, one very long row) |
| `markdownFields` | string[] | No | Props on this component interface that contain writer-authored markdown ... (line 201, last row) |
```

### Where thin_form documentation would land

- The Field Definitions table row: after `consumes_shape` (line 200) / around `markdownFields` (line 201). `thin_form` is the last currently-undocumented optional field; a natural row: `| `thin_form` | string | No | ...` appended after line 201 or before `markdownFields`.
- The optional-fields note at line 335 enumerates accepted optional fields by name and would need `thin_form` added:

```
335  **Note:** Optional fields (`imageVariant`, `imageVariantOf`, `requiresImage`, `imageTreatment`, `contentArea`, `mount`) are accepted when present or absent. `consumes_shape` is schema-optional but verifier-required for content-rendering `comp-section-*` and `comp-block-*` entries. Missing, non-array, empty, `unknown`, or unregistered values halt with `COMPONENT_SHAPE_UNDECLARED`.
```

- Larger prose contracts are written as subsections after the table (`### Layout Mount Contract` line 203, `### Image Prop Contract` line 209). A thin-state contract prose section would follow this pattern if a table row is too small.
- The example JSON at lines 168-181 shows only the required baseline; optional fields are not in the example (image fields appear only in the table). `thin_form` does not need to enter the example JSON by precedent.

Adjacent context: `### Validation Criteria` (line 307), `### What Passes` (309) and `### What Fails` (317) enumerate pass/fail conditions; nothing there rejects unknown fields.

---

## 2. subroutines/build/component-construction.md — construction + specimens today

File: `.claude/skills/design-create-components/subroutines/build/component-construction.md` (257 lines). Frontmatter lines 1-41.

### How components are built (Step 2, lines 76-137)

Per-component loop in gap-table priority order, three branches: `source: variant` (lines 87-96), `source: content` (lines 98-115), `source: ia` (lines 124-137). Content rule:

```
95   6. **Use real content** read from `content_path` files (never lorem ipsum)
96   7. **Paragraph census:** Count paragraphs in the source content for this section. After building the component HTML, verify at least as many `<p>` elements appear ...
```

"Real members" today means real content read from `content_path` writer files — there is no member-sampling instruction in this file. The only member-aware instruction repo-wide is in `subroutines/phases/whole-skill-default.md` line 275: `Read `block_shapes` from `_section-inventory.yaml` to see the written block shapes across every member of each stem when deciding what a component can render and declare in `consumes_shape`. Use it as evidence only.` — evidence for the map, not for specimen HTML.

### How _component-library.html is built (Step 3, lines 139-141)

```
139  ### Step 3: Build _component-library.html
140
141  Isolated component definitions with `comp-*` IDs — same components as Tab 2 but without the tab wrapper. This is the authoritative reference for component internal structure.
```

That is the entire instruction: no specimen mechanism, no state specimens, nothing about multiple states per wrapper in any build doc. The library structure contract is in contracts.md `## Component Spec Format` (lines 132-153): one `comp-wrapper` div per component with `comp-label` child and one `data-section` root.

### Where the specimen concept actually exists: the verifier, not the build docs

`.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` lines 332-372 already implement a "state specimen" reading of the library. Verbatim comment block (lines 332-340):

```
332        // The contract puts comp-* ids on a div.comp-wrapper showcase container
333        // around the real root (design-create-components kit/contracts.md): the
334        // authority is the descendant carrying data-section="<root>", never the
335        // wrapper's own tag or showcase classes. A wrapper may show the
336        // component in several states, each carrying data-section="<root>"
337        // (#641): the built component passes when it matches any one specimen,
338        // and a no-match compares against the first tag-matching specimen (or
339        // the first specimen when no tag matches). Elements without the
340        // comp-wrapper class keep the legacy direct comparison.
```

Mechanism details:
- `descendantDataSections(lib, libraryElements)` (line 95, used at line 345) collects every descendant element inside the wrapper carrying `data-section="<root>"`; `roots.length === 0` is an error; multiple roots = multiple specimens.
- The built component passes when it matches ANY ONE specimen on tag + class (lines 353-363).
- `data-state` is never read by verify-mockup-fidelity.js (grep: zero hits). A thin specimen carrying `data-state` inside the wrapper is structurally supported today as just another `data-section` root; the verifier compares tag/class only.
- Fixture proving the mechanism: `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-multi-specimen/fixture.json` — a wrapper with two roots `<div data-section="duo" class="a">state one</div>` and `<section data-section="duo" class="b">state two</section>`, build matching specimen two passes. Sibling fixtures: `fidelity-library-multi-specimen-pass`, `fidelity-library-wrap-synth` (same directory).

### Where thin-form guidance and the specimen rule would land

In this file, by position:
- Thin-form construction guidance: inside Step 2's per-component loop — after the dual-variant bullet (line 92) for variant-extracted, or as a new numbered step applying to all three source branches (the branches duplicate instructions 1:1; a single shared rule would sit in the container+block preamble lines 78-83 or as a new bullet beside "Use real content").
- The specimen rule (one thin specimen per declaring component, built from longest and shortest real thin member): Step 3 (lines 139-141) is the natural home — it is currently one sentence and owns what the library HTML contains. Note Step 3 says "same components as Tab 2 but without the tab wrapper" — a Tab 2 reference with no other mention of tabs in the file.
- The parallel file `subroutines/phases/whole-skill-default.md` Step 6 "Build Component Library" (line 272) is the other live construction path (bundled-phase mode); its Step 8 "Add Content Specimen" (line 341) is the only existing "specimen" build step — but that specimen is the md() element reference, unrelated to thin states. Both files carry duplicate generation instructions; any rule added to one has a twin location in the other.

The map generation instructions: Step 4 (lines 143-170) with example JSON at lines 146-165. Optional-field prose follows at lines 168-170. `thin_form` would enter the example or the trailing prose here, plus whole-skill-default.md Step 7 "Build Component Map" (line 296, example JSON lines 297-337, optional-field prose line 339).

---

## 3. libraries/canonical-sections/comp-section-note.md — full read

File: `.claude/skills/design-create-components/libraries/canonical-sections/comp-section-note.md` — 64 lines total, no frontmatter.

Structure: `# Section Note` / `## Purpose` (3-5) / `## Prop Interface` (7-16) / `## Accessibility Contract` (18-22) / `## Responsive Layout` (24-28) / `## Composition Example` (30-55) / `## Verifiers` (57-60) / `## Migration Note` (62-64).

The verifier citing the nonexistent rule, line 59 verbatim:

```
59  - `heading` and `body` are writer refs; a member that leaves either unwritten renders the thin state per the `_component-notes.md` thin-state rule, never placeholder copy.
```

The `## Migration Note` section, lines 62-64 verbatim:

```
62  ## Migration Note
63
64  For a hand-rolled heading-over-paragraphs section, or a member set that writes fewer than two items for a planned card section, bind `comp-section-note` instead of the collection component and declare `consumes_shape: ["section-intro"]`. Bind `heading` and `body` by ref to the one writer section.
```

The line to remove per the issue design is the middle clause `or a member set that writes fewer than two items for a planned card section, bind `comp-section-note` instead of the collection component` — the per-member swap. The hand-rolled-section half of the sentence is a separate migration case in the same sentence; removal needs care since both cases share one sentence.

Stacking text: none. Zero occurrences of "stack" in this file (verified by grep). The design.md Correction 3 says note stacking is canonical ("two or more thin notes in a row close into one stack on one surface"), so stacking text for this doc is new content, not existing content.

Other thin-related content: line 5 "every member writes the bound section as a heading and body with zero cards (census `zero_card_grid`)"; line 39 rationale echoes it. Line 16: `a section-intro carries no item collection` — relevant because thin_form applies to collection props, which this component does not have.

---

## 4. libraries/canonical-sections/comp-section-text-units.md — full read

File: `.claude/skills/design-create-components/libraries/canonical-sections/comp-section-text-units.md` — 70 lines total, no frontmatter.

Same skeleton as comp-section-note.md. The verifier citing the nonexistent rule, line 64 verbatim:

```
64  - `heading`, `intro`, and `items` are writer refs; a member that leaves any of them unwritten renders the thin state per the `_component-notes.md` thin-state rule, never placeholder copy.
```

This file ALSO has a `## Migration Note` section (lines 67-70), but with different content — it does not mention member counts or swapping thin members:

```
67  ## Migration Note
68
69  For a hand-rolled section that pairs an intro with repeated sub-headed paragraphs, drop the bespoke markup, declare `consumes_shape: ["body-prose"]` on `comp-section-text-units`, and bind `heading`, `intro`, and `items` by ref to the one writer section. Keep the component on `variant: "base"` unless the stem names otherwise.
```

Per design.md, only the verifier line changes here; the Migration Note stays (it carries no per-member swap instruction).

---

## 5. How _component-map.json is produced + schema strictness

### Production

No script writes `_component-map.json` in production. It is authored by the agent executing the skill instructions, per two parallel instruction sets:

1. `.claude/skills/design-create-components/subroutines/build/component-construction.md` Step 4 (lines 143-170), example JSON lines 146-165.
2. `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` Step 7 "Build Component Map" (line 296), example JSON lines 297-337.

Grep hits for `_component-map` inside design-create-components (non-test): SKILL.md (115, 117, 140, 153, 182, 204), kit/contracts.md, kit/quickref.md:20, libraries/component-taxonomy.md:22, subroutines/analysis/gap-analysis.md:175, subroutines/build/component-construction.md, subroutines/phases/whole-skill-default.md, subroutines/targeted/apply-change.md:26, subroutines/validation/markdown-field-coverage.md.

The only repo code that WRITES a file named `_component-map.json` is the fixture harness inside `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` lines 814, 857, 882, 899, 949, 974 — test scaffolding, not production.

### Schema validation — nothing rejects unknown fields

Every loader/validator reads specific keys and ignores the rest:

- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` lines 389-473: validates `$schema === 'component-map-v1'` (line 401), `status` enum (417), `source` enum (425), strict-mode needs-creation/matched rules (433, 438), `category` enum (445), `consumes_shape` presence/resolution for shape-required entries (454-462). No unknown-key rejection. An unknown `thin_form` field passes silently today.
- `.claude/skills/design-create-compositions/scripts/check-section-shape-membership.js`: reads only `consumes_shape` per entry.
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` `validateComponentMaps` (line 394): walks `design-create-components/**` for files named `_component-map.json` (line 397), reads per-entry `consumes_shape`, `content_rendering`, `astroComponent`, `source`, `contentArea`, `category` (lines 410-419). Unknown keys ignored.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` lines 908, 927-929: `readJson`, then `components = componentMap.components || componentMap`. No validation.
- `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts`: reads `markdownFields`, `source`, `category` only.

Conclusion: no strict schema validation exists anywhere. A component map without `thin_form` stays valid trivially, and adding `thin_form` breaks nothing mechanically — the contract is documentation-only.

---

## 6. Every consumer of _component-map.json across the repo

Grep `_component-map` excluding node_modules and `.claude/hooks/tests/fixtures/` recording artifacts (those are captured transcripts/manifests, not live readers). Live consumers:

### Code consumers (read the file)

1. `.claude/skills/dev-build-astro/scripts/lib/component-map.js` — `loadComponentMap(componentLibraryPath, mockupPath)`: finds the map beside the library or mockup; returns `{mapPath, components}` raw. Used by verify-mockup-fidelity lane.
2. `.claude/skills/dev-build-astro/scripts/lib/composition/component-map.js` — `loadComponentMap(candidatePaths)`: returns `{mapPath, componentIds, components, error}`. Used by verify-composition-coverage.js.
3. `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` lines 389-473 — full validation per section 5 above; reads status/source/category/consumes_shape/astroComponent.
4. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` line 253 — loads via lib/composition/component-map.js; uses `componentIds` for atom existence (template-atoms.js line 65) and passes `components` into image-prop wiring (`requiresImage` lookup, lib/composition/image-prop-wiring.js lines 74-81).
5. `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` lines 908, 927-929 — required `--component-map` CLI arg; resolves `astroComponent` under `--component-root` for props reading (lines 1014-1020).
6. `.claude/skills/dev-build-astro/scripts/lib/architecture/project-setup-checks.js` lines 56-59 — discovers the map to scan catalogued `proseClasses` for plugin checks.
7. `.claude/skills/design-create-compositions/scripts/check-section-shape-membership.js` — CLI arg; reads `consumes_shape` per entry for the membership gate.
8. `.claude/hooks/scripts/scan-section-shape-alignment.ts` line 397 — repo scanner, reads consumes_shape + template linkage.
9. `.claude/skills/design-create-components/scripts/verify-markdown-field-coverage.ts` — fixture-driven verifier reading `markdownFields`.

### Documentation/skill-text consumers (agent reads the file by instruction)

- `.claude/skills/design-create-compositions/SKILL.md` lines 52, 161, 205, 215, 365, 412 — compositions read the map for available components; contracts.md:73,337,347,353 (existence + shape membership).
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` lines 52, 58, 232; `build/template-composition.md` lines 52, 57, 120, 246, 252 — `component_map` input object.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` lines 83, 148, 189-190, 217-218, 364 — validator; line 364 is also where `--component-map` flows into check-candidate-bindings.
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` lines 13, 74.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` lines 16, 56, 77 — reads category/source/image variant/contentArea per component.
- `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md` lines 58, 63 — loads the map if co-located; proceeds without it otherwise.
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` lines 19, 72, 210 — `requiresImage` HALT predicate.
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` lines 19, 78 — passes the map path as `--component-map` to check-extracted-entries.js.
- `.claude/skills/dev-build-astro/libraries/mockup-to-components-guide.md` line 118.
- `.claude/skills/dev-build-astro/kit/contracts.md` line 341 — HALT predicate text naming the map.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — mentions the map (layout mount consumption).
- `.claude/workflow/skill-dependencies.yaml` lines 95-108 — declares `component_library_path`/`component_map` as pipeline inputs; line 99-100 note lists optional image fields explicitly: `component-map-v1 schema, with optional image fields: imageVariant, imageVariantOf, requiresImage, imageTreatment` — this enumeration is a doc-level place `thin_form` visibility could matter.
- Blueprints: `.claude/workspaces/website/blueprints/{local-business,ecommerce,national-brand}-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — path references only.
- `.claude/workflow/orchestrator/{handoff-schema.md,kit/input-verification-prompts.md,parallel.md}` — path/wiring references; parallel.md:119 shows the `--component-map` CLI forwarding.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` and `image-coverage.md` — read the map during review.
- `.claude/skills/test-audit-deliverable/libraries/rules/design.md`, `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — audit rules referencing it.
- `.claude/skills/_shared/libraries/image-slot-coverage/` (extract-image-slots.md, scripts/lib/handoff.ts) — reads the map for image slots.

### Which need to tolerate/read thin_form

Tolerate: all of them do today (no strict validation anywhere — see section 5). Read: per design.md, the gates that judge blank collection props — `check-extracted-entries.js` (already required-arg), `candidate-binding.js checkBinding` via `check-candidate-bindings.js`, `section-contract.js shownFieldErrors` via `verify-composition-coverage.js`, `lib/page-data/derive.ts` (outside this lane) — plus dev-build-astro component-build guidance for rendering. None currently reads any per-entry field beyond those enumerated above, so each new reader is a code change, not a tolerance change.

---

## 7. Existing thin / data-state / thin_form mentions

### thin_form

Zero occurrences anywhere in the repo (the only grep hit is my own command log under `.pi-command-logs/`, noise). The field does not exist yet.

### thin / thin-state in skills+scripts (noise filtered)

Only two live citations, both the dangling verifier lines:

```
.claude/skills/design-create-components/libraries/canonical-sections/comp-section-note.md:59
.claude/skills/design-create-components/libraries/canonical-sections/comp-section-text-units.md:64
```

No file named or templated as `_component-notes.md` exists in the skill tree — it is a per-project output artifact, and no thin-state rule exists anywhere in the framework. Grep for "thin" in design-create-compositions and dev-build-astro (excluding "within/nothing/everything/something"): only `apply-change.md` "thin wrapper" boilerplate (unrelated).

### data-state

- `.claude/skills/_shared/libraries/page-measure.mjs` line 705 — the ONLY production reader/writer-adjacent code, inside `EXPR_STRUCTURE`:

```
705    sections: secs.map((s) => ({ section: s.getAttribute('data-section'), layout_shape: shape(s), ...(s.getAttribute('data-state') ? { state: s.getAttribute('data-state') } : {}) })),
```

Empty `data-state` records no state key: the ternary checks attribute-string truthiness, an empty string is falsy, so the `state` key is skipped — matching the design rule "an empty data-state counts as absent".

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` lines 696-740 — `minimalCover` unions (section, state) pairs from `structure_signature.sections[].state` (lines 712-719): the capture sampling already treats state-carrying members as distinct coverage units.
- Tests pinning this: `.claude/skills/test-verify/test/site-capture-by-unit.test.ts` lines 389-564 (`thin-state-in-capture: data-state in the signature and the cover union` — test HTML uses `data-state="single"` on a thin member) and `.claude/skills/test-verify/test/site-capture-reuse.test.ts` line 243.
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mobile-nav.spec.ts` — unrelated `data-state` open/closed on mobile nav (UI state, different feature).
- Nothing writes `data-state` today — no component-build guidance, no kit pattern. The write side is entirely unbuilt.

---

## 8. kit/quickref.md and kit/fixtures/

### quickref.md (38 lines)

`.claude/skills/design-create-components/kit/quickref.md`. Component-map-relevant content:
- Line 20-21 output tree: `|-- _component-map.json        # comp-* -> Astro mapping` and `\-- _component-notes.md        # Decisions, taxonomy, handoff`.
- Line 35 key rule: `Content Specimen section required in library HTML` — refers to the md() element reference specimen (whole-skill-default.md Step 8), not thin specimens.
- Lines 28-38 Key Rules: naming convention, 10 taxonomy categories, library-is-authoritative, real content only, dual-variant independence, content gap analysis, contentArea specs. No thin content; no field enumeration. A thin-form one-liner could land in Key Rules but quickref has no per-field detail precedent.

### kit/fixtures/ (5 fixture groups)

`.claude/skills/design-create-components/kit/fixtures/`:
- `ecommerce-coverage/` — shop-positive/shop-negative: handoff.json + content/*.md + variant.html + expected.json. Tests the E-commerce Coverage Contract row injection into gap analysis.
- `local-business-coverage/` — 6 cases (b2b-negative-scope, plb-cleaning-positive-gallery, plb-no-industry-positive, plb-pest-control-positive, plb-plumbing-negative-no-detail, plb-plumbing-positive): handoff.json + expected.json per case.
- `markdown-piping/` — `_component-library.html`, `positive-component-map.json` (verbatim sample of a real map with markdownFields entries, shown in section 5 above), `negative-missing-markdown-fields.json`, `negative-unrendered-markdown-field.json`. This is the only fixture group that contains a component-map-shaped fixture file.
- `section-root-band/` — HTML fixtures for the band-inside-root gate.
- `stem-sampling/` — content/ + handoff.json + expected.json + README.md.

None covers thin states, `data-state`, or multi-specimen wrappers.

---

## 9. verify-composition-coverage.js "without a component library"

File: `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`.

CLI (usage line 91): `--project-path` and `--composition-maps-path` required; `--component-library-path` optional:

```
const libIdx = args.indexOf('--component-library-path');
const componentLibraryPath = libIdx >= 0 ? path.resolve(args[libIdx + 1]) : null;
```

Loading (line 253): `loadComponentMap([componentLibraryPath, projectPath])` — candidate dirs are the library path AND the project root. So even with no flag, a `_component-map.json` sitting at the project root would still load. "No component library" in practice = neither location has the file.

Behavior when nothing loads — `lib/composition/component-map.js` returns `{mapPath: null, componentIds: null, components: null, error: null}`:
- No violation, no error. Nothing in the main script even warns on total absence (the only message paths are the success log line 256 and the parse-error warning line 259).
- Template atoms: `validateTemplateSectionAtoms` (lib/composition/template-atoms.js lines 67-71) — when `componentIds` is null, atom existence is unverifiable and a per-template WARNING is emitted: `_component-map.json was not available, so atom component existence could not be verified beyond comp-* format`.
- Image-prop wiring (lib/composition/image-prop-wiring.js lines 74-83): `components` null → `componentMeta` null → `requiresImage` false → entries without images count as `baseVariantSkipped` and pass. A map-present but missing entry is `IMAGE_PROP_COMPONENT_NOT_FOUND` only when the map loaded.

So "no component library" degrades to warnings/skips everywhere — matching the design statement that "verify-composition-coverage.js without a component library declares no thin form" (treating no component as declaring would be a stricter behavior than today's atom/image lanes, which skip rather than fail).

Contrast: the required-map CLIs halt without one — `check-extracted-entries.js` requires `--component-map` (line 893: `for (const key of ['data', 'writer', 'component-map', 'manifest'])` presence enforcement) and `check-candidate-bindings.js`/`extract-template-family.ts` write mode halt `INVALID_INPUT` per design.md Correction 5.

---

## 10. Tests for design-create-components

### In-skill tests: `.claude/skills/design-create-components/test/` (2 files)

1. `coverage-runner-aggregation.test.ts` — asserts the coverage verifier scripts (verify-local-business-coverage, verify-ecommerce-coverage) name every failing fixture and exit non-zero. Copies the skill into a temp .claude tree and seeds broken fixtures.
2. `section-root-band.test.ts` — tests `scripts/lib/section-root-band.js` `findSectionRootViolations` over committed fixture HTML, AND walks the repo for committed `_component-library.html` files asserting violation-free (`committedLibraries` walk, lines 29-42). This is the only test that touches `_component-library.html` shape at all, and it reads fixture/committed HTML — it does not test generation.

Verifier scripts with fixtures (fixture-driven, run by the tests above or directly): `verify-ecommerce-coverage.ts`, `verify-local-business-coverage.ts`, `verify-markdown-field-coverage.ts`, `verify-section-root-band.ts`, `verify-stem-sampling.ts` — all fixture-assertion harnesses, none testing library HTML generation.

### Hooks tests touching component maps: `.claude/hooks/tests/`

- `scan-section-shape-alignment.test.ts` — fixture-tree tests for the repo scanner including `validateComponentMaps` behavior.
- `section-shape-membership-gate.test.ts` — drives `check-section-shape-membership.js` with committed composition-rules fixtures + a written `_component-map.json`.
- `page-data-guidance.test.ts`, `shape-membership-contract.test.ts` — mention comp-section-note/text-units (canonical sections in contract text).
- `declared-surfaces.test.ts`, `composition-spine.test.ts`, others — recording-replay spine tests whose transcripts mention the map but test orchestration, not the map contract.

### _component-library.html generation testing: none

No test generates or validates generation of `_component-library.html`. The nearest coverage: (a) fidelity fixtures in `.claude/skills/dev-build-astro/test/internal-gate-function/fidelity-library-multi-specimen*` which embed library HTML as inline fixture strings (consumption-side), (b) section-root-band.test.ts walking committed libraries. The library is agent-authored per skill docs; correctness is checked downstream by verify-mockup-fidelity.js at build time.

---

## 11. finalize/coverage.md — check-extracted-entries.js in the offer lane

File: `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md`.

Correction on numbering: the invocation is in **Step 4** (line 92) under `#### Offer lane` (line 100), not Step 5 — Step 5 (line 139) is just the DONE/Log return. The design.md text saying "finalize/coverage.md Step 5" refers loosely to this subroutine.

Lines 100-120 verbatim:

```
100  #### Offer lane
101
102  When `offer_slug` is bound, run the post-extraction function check across the resolved member set after media and team integrations. It checks source inventory, relationships, N:1 bindings, Props fit and the [required-field rule](../../kit/contracts.md#g-required-section-fields). Use the landing census and the offer's component root:
103
104  ```
105  bun .claude/skills/dev-build-astro/scripts/check-extracted-entries.js --data <output_path> --writer <landing_copy_path> --landing-census <landing_copy_path> --offer-slug <offer_slug> --component-map <component_map> --manifest <manifest_path> --asset-root <output_path> --component-root <output_path>/src/offers/<offer_slug>/components
106  ```
```

Key facts:
- `--component-map <component_map>` comes from the subroutine input `component_map` (declared required in frontmatter line 19 and input table line 78: `Path to _component-map.json`). This lane already passes the map — the thin blank-collection judgment in check-extracted-entries.js reads a map it already receives.
- Line 120: after evidence records are written, the same command is rerun with `--coverage-log <log_path>`.
- Website lane (line 96-98) does NOT run check-extracted-entries.js — derivation misfits gate in `prep/derive-page-data` instead; the website-side thin judgment lives in `lib/page-data/derive.ts` (outside this report's lane).
- Producer-defect branch lines 122-124: findings naming another producer (`design-create-compositions` or `dev-build-astro`) halt with `HALT: BLOCKING_ERROR: producer <producer>` written into the log.

---

## Cross-cutting notes for the change

1. Duplicate instruction paths: everything in `subroutines/build/component-construction.md` has a parallel in `subroutines/phases/whole-skill-default.md` (bundled-phase mode). Thin guidance and the specimen rule must land in both or the two modes diverge. Specifically: component-construction.md Steps 2/3/4 ↔ whole-skill-default.md Steps 6/7 (library line 272, map line 296).
2. The multi-specimen wrapper mechanism already exists verifier-side (verify-mockup-fidelity.js #641, lines 332-372) with passing fixtures. A thin specimen inside the wrapper as a second `data-section` root is structurally compatible today; the verifier ignores `data-state` entirely.
3. The `data-state` write side does not exist anywhere; only the capture read side exists (page-measure.mjs:705, site-capture.ts minimalCover).
4. `thin_form` is a documentation-only contract addition — zero code validates the map strictly.
5. comp-section-note.md line 64's migration sentence mixes two cases (hand-rolled section + thin member swap) in one sentence; removing the swap case requires rewording, not deleting the whole Migration Note section, unless the intent is full section removal — design.md says "that line is removed" referring to the swap clause.
6. `skill-dependencies.yaml` lines 99-100 enumerate optional map fields for the `component_library_path` note — a doc-level spot that may or may not need `thin_form` depending on how complete the enumeration is meant to be.
