# Implementation Plan: Image Prop Wiring

## Inherited Intent Snapshot

**Requested change:** Land the framework-level wiring contract that makes every image-bearing component invocation on every page receive a resolved `image` prop (or its multi-slot `images[]` equivalent), with referenced assets present under `public/`, across all five blueprints that terminate in `dev-build-astro` (`local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`, `satellite-network`).

**Execution outcome sought:** A new sibling subroutine `phases/image-prop-wiring` exists under `dev-build-astro`, composes the existing media chain for website/landing-page sources and a narrow satellite adapter for `06-images/` sources, normalizes section entries to canonical `SectionImage[]` with `image = images[0]` derived alias, HALTs deterministically on missing required slots / missing assets / unsafe paths / schema-version drift / component lookup miss, and is verified end-to-end through an extended `verify-composition-coverage.js` predicate plus a fixture set. All five blueprints insert the subroutine into the shared `phases/whole-skill-default.md` execution chain (NOT via blueprint-phase `subroutines:` arrays) and carry blocking Phase Contracts rows backed by the extended verifier evidence path.

**Why this implementation matters now:** The planning brief documents 14 routes shipping with dark fallback rectangles where the design system reserved photographic slots. Without this subroutine, every new project will continue to need page-template hand-edits to populate `image` props; the framework currently has no step that translates composition `images[]` `.spec/...` paths or satellite `06-images/` slots into the `public/...` shape components actually consume.

**Constraints and exclusions:**

- Out of scope: image optimization, responsive `srcset` generation, visual regression, removal of the fallback-shape pattern for genuinely image-less components, any new heavyweight asset pipeline.
- The change MUST NOT widen `_shared/subroutines/prep/media-asset-preparation`'s allowed-source contract beyond `.spec/shared/business/media/`.
- The change MUST NOT duplicate the public-copy primitive across website and satellite adapters; both compose existing primitives.
- The change MUST NOT recompute treatment precedence — Step 3C of `phases/media-asset-integration` remains the sole computer; the new subroutine consumes its resolved output verbatim.
- The change MUST NOT introduce a new top-level skill; the new responsibility lives as a sibling subroutine under `dev-build-astro`.
- The change MUST NOT collapse any blueprint phase to an explicit `subroutines:` array of two targets (this would skip every other phase the whole-skill default carries today).

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The intentional new primitives are: (1) the new subroutine markdown contract, (2) the satellite-only staging primitive (because widening `prep/media-asset-preparation` is forbidden), (3) the verifier predicate extension, (4) the optional `image_slots_path` input plumbing across `dev-build-astro` and the satellite handoff. Everything else composes existing primitives.

**Execution trigger:** User approval of this synthesized brief. The issue root advances from `I-synth-image-prop-wiring` to `I-ready-image-prop-wiring` once approved; `tamdoma-implement-issue` runs against `I-ready`.

## Implementation Scope

The implementation touches six framework surface families, in a single coordinated commit:

1. **Contract layer.** `.claude/skills/dev-build-astro/kit/contracts.md` Section F extension declaring `images: SectionImage[]` canonical with `image = images[0]` derived alias, the `SectionImage` type, source precedence, treatment precedence reference, source-enum literals, and the canonical HALT predicate.

2. **New sibling subroutine.** `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` ordered after `phases/media-asset-integration` and before `phases/page-assembly` in the local-planning default chain.

3. **Source adapters.** (a) Website/landing-page adapter that composes (does not duplicate) `_shared/subroutines/media/resolve-assets` + `prep/media-asset-preparation` reads. (b) Satellite adapter that reads `06-images/image-manifest.json`, validates against the bootstrap schema, and stages per-page slots and shared library outputs into `public/` via its own narrow primitive.

4. **Verifier extension.** `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` extended with a named image-prop-wiring predicate that writes counts to `.render-coverage-report.json` under `report.renderCoverage.imagePropWiring`. TS data files fail closed with `UNVERIFIABLE_IMAGE_PROP_WIRING` in strict mode (mirrors the existing `UNVERIFIABLE_TS_BINDING` pattern in the same script).

5. **Blueprint integration.** Insertion of `phases/image-prop-wiring` into `phases/whole-skill-default.md` between media-asset-integration and page-assembly (NOT into blueprint-phase `subroutines:` arrays — all five blueprints' relevant phases currently omit `subroutines:` and delegate to local planning, so the correct insertion surface is the shared default chain). Phase Contracts blocking rows added to all five blueprint files in the same change.

6. **Input plumbing and documentation.** Optional `image_slots_path` input added to `dev-build-astro/SKILL.md`, `phases/whole-skill-default.md`, the new `phases/image-prop-wiring.md`, and the satellite-network handoff wrapper. Reference index and component-contract clarifications.

## Non-Goals

- No image optimization, `srcset`, responsive variants, or new processing engines.
- No removal of the fallback-shape pattern; base (non-image) variants must continue to render without HALT and without normalized `images[]`.
- No widening of `_shared/subroutines/prep/media-asset-preparation`'s allowed-source contract.
- No duplication of public-copy primitives across adapters.
- No top-level skill creation; the subroutine pattern is the correct placement per `.claude/workflow/skill-shape-contract.md`.
- No blueprint-phase `subroutines:` array additions on any of the five blueprints; the dispatch contract treats those arrays as exact-target execution lists, which would collapse the whole build to two targets and skip content extraction, component build, media integration, and finalization.
- No recomputation of treatment precedence; the new subroutine reads Step 3C's resolved output and falls back to the variant's `imageTreatment` only for composition-explicit `images[]` that did not pass through Step 3C.
- No post-render `<img>` verification — that is the explicit handoff to `P-draft-render-image-coverage`. Both plans must cross-reference each other in Done Means.

## Deliverables

1. **Section F contract extension** in `.claude/skills/dev-build-astro/kit/contracts.md` with the `SectionImage` type, derivation rules, source/treatment precedence, HALT predicate, source-enum literals, and the documented coupling between the live schema's `_schema_version: "1.0.0"` SemVer and the framework's `"image-manifest-v1"` source literal (via the `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` HALT).

2. **New subroutine markdown** at `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` with frontmatter naming the new optional `image_slots_path` input, the six-step process (inventory → resolve variant → resolve sources → apply HALT → normalize and write back → emit report), idempotency contract, and the `IMAGE_PROP_*` error taxonomy with explicit ownership split against `phases/media-asset-integration` Step 3/Step 6 HALTs.

3. **Satellite-only staging primitive** that copies `06-images/<page>/<slot>.*` and shared library outputs to `public/images/<slug>/<slot_id>.<ext>` without invoking `prep/media-asset-preparation`. Lives inside the new subroutine; not extracted to `_shared/`.

4. **Verifier extension** in `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` with the inline-documented image-prop-wiring predicate, TS data file heuristic, `UNVERIFIABLE_IMAGE_PROP_WIRING` strict-mode failure, and `.render-coverage-report.json` extension under `report.renderCoverage.imagePropWiring`.

5. **Fixture set** at `.claude/skills/dev-build-astro/test/image-prop-wiring/` with ten fixture subdirectories covering CUSTOM singular, CUSTOM multi-slot, template singular, composition-override precedence, missing-source HALT, missing-asset HALT, unsafe-path HALT, satellite per-page slots, base-variant skip, and idempotent re-run.

6. **Blueprint updates** inserting `phases/image-prop-wiring` into `phases/whole-skill-default.md` (single insertion point; affects all five blueprints uniformly) and adding the blocking Phase Contracts row to all five blueprint files (`local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`, `advertising-landing-page.md`, `satellite-network.md`).

7. **Input plumbing** adding the optional `image_slots_path` input to `dev-build-astro/SKILL.md`, `phases/whole-skill-default.md`, `phases/image-prop-wiring.md`, and the satellite-network handoff wrapper at `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`.

8. **Documentation sync.** `.claude/docs/reference-index.md` entries for every added file (subroutine, fixtures, schema if any). `.claude/skills/design-create-components/kit/contracts.md` clarification of singular `image` vs `images[]` prop shape and `requiresImage` semantics. `.claude/docs/framework-overview.md` updated only if "image-prop wiring" warrants a named framework concept per the overview editorial pattern.

9. **Sibling handoff.** `issues/P-draft-render-image-coverage` (any state prefix) updated to reference this issue's contract name and assert only the post-render half.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The intentional new primitives are: (1) the new subroutine markdown contract, (2) the satellite-only staging primitive (because widening `prep/media-asset-preparation` is forbidden), (3) the verifier predicate extension, (4) the optional `image_slots_path` input plumbing across `dev-build-astro` and the satellite handoff. Everything else composes existing primitives. The SectionImage JSON Schema under `.claude/skills/_shared/schemas/` is DEFERRED — added only if the implementation discovers an existing consumer pattern (e.g., a hook that validates entries against a schema registry).

## Risks

- **Schema-version literal drift (medium).** The live schema at `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` uses `_schema_version: "1.0.0"` (SemVer), while the framework's `*-v1` precedent is established in `media-manifest-v1`. The adapter encodes a coupling between the schema's major version and the source-enum literal. If the schema increments to `2.0.0` without an adapter update, `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` fires. Mitigation: the HALT is loud; the version-bump scenario is a fixture.
- **Treatment double-application (medium).** Step 3C of media-asset-integration already applies treatment with explicit precedence (manifest > component-map > tokens > CSS defaults). If the new subroutine re-applies treatment, components could receive double-overlay or wrong object-fit. Mitigation: the subroutine consumes Step 3C's resolved output verbatim; fixtures include a treatment-precedence test that fails on recomputation.
- **HALT-code overlap with media-asset-integration (medium).** Step 6 of media-asset-integration HALTs `MISSING_ASSET` for manifest paths; the new subroutine HALTs `IMAGE_PROP_ASSET_MISSING` for composition/satellite-derived paths. Two error codes for "file missing in public/" is a small smell, but the ownership split is clean: Step 6 owns manifest paths; new subroutine owns post-translation paths the manifest never saw. Mitigation: the ownership split is documented inline in both error messages and in the contract section.
- **Component variant lookup divergence (low).** Step 0.5 of media-asset-integration writes the selected variant ID into `_component-map.json`. The new subroutine reads `requiresImage` from the same map by `entry.component`. If `entry.component` doesn't resolve in the component map, the lookup returns null. Mitigation: HALT `IMAGE_PROP_COMPONENT_NOT_FOUND` when the lookup misses. Entries without a `component` field are already a verifier failure mode upstream; this subroutine does not double-fail.
- **Satellite shared-asset path uncertainty (medium).** The schema does not pin per-asset drop paths for `_library_version` outputs (logo, background, og-card template). The bootstrap skill's actual output filenames must be verified at implementation time. Mitigation: open `.claude/skills/design-bootstrap-image-slots/SKILL.md` BEFORE writing the satellite adapter; pin paths to what the skill actually produces, not what the planning brief speculates.
- **Idempotency contract (low).** Re-running the subroutine on already-wired data files must produce byte-identical output. The risk is treatment-key ordering on the `treatment` object. Mitigation: canonical key ordering on serialize; idempotent-rerun fixture.
- **TS data file blind spot (medium).** Template data surfaces include TypeScript modules; the verifier's existing JSON-only path would silently pass any TS file. Mitigation: TS data files run through the existing `UNVERIFIABLE_TS_BINDING` heuristic pattern, fail closed with `UNVERIFIABLE_IMAGE_PROP_WIRING` in strict mode, downgrade to warning in non-strict mode.
- **Blueprint dispatch collapse (high if mishandled).** Adding `subroutines: [phases/image-prop-wiring, phases/page-assembly]` to any of the five blueprints' relevant phases would, per `.claude/workflow/skill-shape-contract.md`, collapse that phase to exactly those two targets and skip everything else the whole-skill default carries. Mitigation: the insertion is into `phases/whole-skill-default.md`, NOT into any blueprint-phase `subroutines:` array. The regression checklist forbids the latter explicitly.
- **`P-draft-render-image-coverage` coordination (low).** The build-time / post-render verification split is a documented handoff. If the sibling lands first and asserts post-render resolution without the wiring layer existing, every post-render test fails. Mitigation: this issue lands before or jointly with the sibling; Done Means in both plans cross-reference.

## Ordered Execution Structure

The change ships as a single coordinated commit. Within that commit, the ordered surfaces are:

### Step 1 — Contract layer

1. Open `.claude/skills/dev-build-astro/kit/contracts.md`. Locate Section F.
2. Add the `SectionImage` type declaration, including `slot`, `src`, `alt`, `source` enum (`"composition" | "media-manifest-v1" | "image-manifest-v1"`), and optional `treatment` shape.
3. Add the `image = images[0]` derivation rule (applied when `entry.images.length === 1`).
4. Add the source precedence rule: composition explicit `images[]` > manifest-derived assignment > component fallback.
5. Reference (do not duplicate) the existing Step 3C treatment precedence rule from `phases/media-asset-integration`.
6. Add the canonical HALT predicate documentation: HALT fires when the resolved component variant carries `requiresImage: true` AND the resolver has no source for the required slot.
7. Add the schema-version coupling note: the satellite source literal `"image-manifest-v1"` is coerced from the schema's `_schema_version` major version (`1.x.x`); a major bump to `2.x.x` HALTs `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` until the adapter is updated.
8. Add the HALT-code ownership split note: `IMAGE_PROP_ASSET_MISSING` / `IMAGE_PROP_UNSAFE_PATH` cover post-translation paths the new subroutine introduces; `phases/media-asset-integration` Step 3 (security) and Step 6 (`MISSING_ASSET`) continue to own manifest paths.

### Step 2 — New sibling subroutine

1. Create `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` with frontmatter:
   ```yaml
   name: phases/image-prop-wiring
   parent_skill: dev-build-astro
   version: "1.0.0"
   description: |
     Normalize section entries to SectionImage[] (and image = images[0] when length === 1).
     Translate composition-derived .spec/... and 06-images/... paths to public/... paths.
     HALT on missing required-slot sources, missing staged files, unsafe paths,
     schema-version major-version drift, and component lookup misses.
   inputs:
     required:
       - key: data_files_path        # src/data/
       - key: component_map          # parsed _component-map.json
       - key: composition_maps_path  # composition JSONs
     optional:
       - key: media_manifest_path
       - key: image_slots_path       # satellite: project's 06-images/ directory
       - key: media_path             # website / landing-page photos
   outputs:
     - key: wired_data_files
     - key: wiring_report            # extends .render-coverage-report.json shape
   ```
2. Write the six-step process body:
   - **2a. Inventory.** Walk every entry under `data.sections[*]` (CUSTOM) and `data[*]` (template) that carries a `component: comp-*-image*` reference, OR whose composition section provided `images[]`. Other entries are inventoried as "no-image" and skipped from step 2d onward.
   - **2b. Resolve variant `requiresImage`.** Look up `entry.component` in the parsed `_component-map.json`. Read the variant's `requiresImage` and `imageTreatment`. If lookup misses → HALT `IMAGE_PROP_COMPONENT_NOT_FOUND: <component>`.
   - **2c. Resolve sources (precedence: composition > media-manifest > image-manifest).** If composition `images[]` is present on the entry (already preserved by `phases/content-extraction` Step 3b), translate each `.spec/...` or `06-images/...` path to a `public/...` path matching the staged asset. Else, if a media manifest is in play, derive from existing `heroImage` / `galleryImages` fields written by Step 4 / Step 4B. Else, if `image_slots_path` is set, invoke the satellite adapter (Step 3 below) to produce `SectionImage[]` from `pages[].slots[]`. Else, no source available.
   - **2d. Apply HALT predicate.** When variant `requiresImage: true` AND step 2c produced no source → HALT `IMAGE_PROP_SOURCE_MISSING: page <route> section <key> slot <slot>: no source resolved`.
   - **2e. Normalize and write back.** Build `SectionImage[]` with `slot`, translated `src`, `alt`, `source` literal, and `treatment` copied verbatim from Step 3C's resolved output (for manifest-derived sources). For composition-explicit `images[]` that did not pass through Step 3C, fall back to the variant's `imageTreatment`. Validate every produced `src`: post-translation unsafe (`../`, `//`, `data:`, `javascript:`, anything not under `public/`) → HALT `IMAGE_PROP_UNSAFE_PATH: <path>`. Verify every produced `src` exists under `public/`: missing → HALT `IMAGE_PROP_ASSET_MISSING: <path>`. Set `entry.images = SectionImage[]`. If `entry.images.length === 1`, also set `entry.image = entry.images[0]`.
   - **2f. Report.** Emit per-page `WIRING_REPORT: page <route>: <n> normalized images, <m> required slots filled, <k> base-variant sections skipped`. Append counts to `.render-coverage-report.json` under `report.renderCoverage.imagePropWiring.perPage[<route>]`.
3. Document idempotency contract: re-run on already-wired data files MUST produce byte-identical output. Canonical key ordering on `treatment` object serialization.
4. Document the explicit ownership split inline at the top of the HALT-code section: `IMAGE_PROP_ASSET_MISSING` and `IMAGE_PROP_UNSAFE_PATH` cover post-translation paths only; `phases/media-asset-integration` Step 3 (security) and Step 6 (`MISSING_ASSET`) continue to own manifest paths.

### Step 3 — Source adapters

1. **Website / landing-page adapter (composes, does not duplicate).** No new file. Inside the new subroutine, when `media_manifest_path` is set: read the manifest, lift per-entry `heroImage` / `galleryImages` fields already written by Step 4 / Step 4B onto `SectionImage[]` form with `source: "media-manifest-v1"`. Translation is a no-op because Step 6 of media-asset-integration already wrote public-rooted paths. The adapter does NOT call `prep/media-asset-preparation` again; staging authority for these lanes stays with media-asset-integration.

2. **Satellite adapter (narrow, schema-aligned).** Inside the new subroutine, when `image_slots_path` is set:
   - Open the project's `06-images/image-manifest.json` (resolved via the new `image_slots_path` input).
   - Validate against `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` using the existing schema-validation primitive in `_shared/` (do not invent a new validator).
   - Check `_schema_version` major version. If `1.x.x` → coerce source literal to `"image-manifest-v1"`. If anything else → HALT `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH`.
   - For each `pages[]` entry, iterate `slots[]`. For each slot the consuming composition references, copy the file at `drop_path` into `public/images/<slug>/<slot_id>.<ext>` via a narrow satellite-only staging primitive defined inline in the subroutine. Emit `SectionImage` with `source: "image-manifest-v1"`, `slot: slot_id`, `alt` from the documented fallback rule (composition-provided alt > `descriptive_prompt` truncated to a reasonable length).
   - For shared library outputs (logo, background, og-card template): open `.claude/skills/design-bootstrap-image-slots/SKILL.md` at implementation time and pin the adapter to the bootstrap skill's actual output filenames. The planning brief named `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`; if the live skill differs, the adapter follows the skill.

3. The satellite staging primitive is co-located with the satellite adapter inside `phases/image-prop-wiring.md`, NOT extracted to `_shared/`. Rationale: it is the only satellite-specific copy path; extracting it would create a second `_shared/` primitive parallel to `prep/media-asset-preparation` with a narrower allowed-source contract.

### Step 4 — Verifier extension

1. Open `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`.
2. Add the inline predicate documentation block above the new code:
   ```js
   // IMAGE-PROP WIRING PREDICATE:
   // For every CUSTOM data.sections[key] entry and every TEMPLATE data[key] entry where
   // the resolved component carries requiresImage: true (looked up in component_map):
   //   1. entry.images MUST be a non-empty SectionImage[] array
   //   2. when entry.images.length === 1, entry.image MUST equal entry.images[0]
   //   3. every entry.images[i].src MUST exist at <projectPath>/public<src>
   //   4. every entry.images[i].src MUST NOT contain "../", "//", "data:", "javascript:"
   //      (post-translation safety; manifest paths are validated upstream by
   //       phases/media-asset-integration Step 3)
   //   5. entry.images[i].source MUST be one of "composition", "media-manifest-v1",
   //      "image-manifest-v1"
   // For TS data files where deterministic inspection is not possible, the predicate
   // applies the existing UNVERIFIABLE_TS_BINDING heuristic-extraction pattern and
   // emits UNVERIFIABLE_IMAGE_PROP_WIRING. Strict mode treats this as a violation;
   // non-strict mode downgrades to a warning. (Mirrors the existing UNVERIFIABLE_TS_BINDING
   // behavior in this same script.)
   // Counts append to .render-coverage-report.json under
   // report.renderCoverage.imagePropWiring.
   ```
3. Hook the predicate into the existing per-data-file loops for `customDir` and `templatesDir`. Reuse `parsedData`, `expectedTemplateKeys`, and `componentMapResult.componentIds` already loaded.
4. Extend `.render-coverage-report.json` under `report.renderCoverage.imagePropWiring` with `perPage`, `totalRequiredSlots`, `filledRequiredSlots`, `missingSourceCount`, `missingAssetCount`, `unsafePathCount`, `unverifiableTsCount`.
5. Honor the existing strict / non-strict mode policy: violations append to `violations[]` in strict mode and `warnings[]` in non-strict mode.

### Step 5 — Blueprint integration (single insertion point)

1. Open `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`.
2. Locate the Bundled Phase Order. Insert `phases/image-prop-wiring` between step 6 ("Content extraction, media integration, and team data integration") and step 7 ("Tailwind, content collections, components, fidelity, layouts, islands, pages"). The new ordering is: content extraction → media integration → image-prop-wiring → page assembly and downstream.
3. Add `image_slots_path` (optional) to the inputs frontmatter of `phases/whole-skill-default.md`. Also add `media_path` if it is referenced by `phases/media-asset-integration` but not declared — verify against the live frontmatter at implementation time before deciding whether to add it.
4. Do NOT add `subroutines:` arrays to any of `local-business-website.md` `development-page-assembly`, `ecommerce-website.md` `development-page-assembly`, `national-brand-website.md` `development-page-assembly`, `advertising-landing-page.md` `development-page-assembly`, or `satellite-network.md` `per-site-build`. All five currently omit `subroutines:` and delegate to local planning; the local-planning default is `phases/whole-skill-default.md`, which is the surface that gets the insertion.
5. Add the Phase Contracts blocking row (NOT advisory-then-promoted) to each of the five blueprint files in the same change:
   ```
   | development-page-assembly / per-site-build | skill-gate-script | skill-gate-script | .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js (image-prop-wiring predicate) | meta-update-skill-subroutines | Image-prop wiring owner. Created by issue P-draft-image-prop-wiring. |
   ```
6. Run `bun run contracts:verify` and confirm no malformed-row findings (unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion).

### Step 6 — Input plumbing for satellite

1. Open `.claude/skills/dev-build-astro/SKILL.md`. Add `image_slots_path` (optional) to the advertised inputs surface. Document it as "satellite-network: the project's `06-images/` directory; ignored for other blueprints."
2. Open `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`. Locate the `dev-build-astro` handoff invocation. Add `image_slots_path: <project>/06-images` to the handoff inputs payload.
3. Verify the satellite-network blueprint's `satellite-content-build-runtime-script` handoff already advertises a `06-images` artifact (per planning rebuttal: `satellite-network.md` lines 140-141 reference `06-images`); if not, add the input contract row in the same change.

### Step 7 — Fixture coverage

1. Create `.claude/skills/dev-build-astro/test/image-prop-wiring/` mirroring the `canonical-data-source-fixtures/` pattern.
2. Each fixture is a self-contained subdirectory with:
   - `data/` — input data files (JSON for most, TS for the unverifiable-ts case)
   - `composition/` — input composition JSON
   - `component-map.json` — input component metadata
   - `manifest/` — input manifest file (media-manifest or image-manifest) where applicable
   - `expected.json` — expected post-wiring data shape OR expected HALT code
3. Required fixtures:
   - `custom-singular/` — verifies `entry.image = entry.images[0]` derived alias.
   - `custom-multi-slot/` — verifies no `entry.image` derived alias when `length > 1`.
   - `template-singular/` — verifies template-page flat-key path.
   - `composition-override-precedence/` — verifies composition `images[]` overrides manifest-derived assignment.
   - `treatment-passthrough/` — verifies Step 3C resolved treatment survives verbatim into `SectionImage.treatment` (NO recomputation).
   - `missing-source-halt/` — verifies `IMAGE_PROP_SOURCE_MISSING`.
   - `missing-asset-halt/` — verifies `IMAGE_PROP_ASSET_MISSING`.
   - `unsafe-path-halt/` — verifies `IMAGE_PROP_UNSAFE_PATH`.
   - `schema-version-mismatch-halt/` — verifies `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` on a `2.0.0` schema version.
   - `component-not-found-halt/` — verifies `IMAGE_PROP_COMPONENT_NOT_FOUND` on an unknown `entry.component`.
   - `satellite-page-slots/` — verifies `SectionImage[]` emission with `source: "image-manifest-v1"` and `slot: slot_id` for each of `hero | inline_1 | inline_2 | og_card`.
   - `base-variant-skip/` — verifies non-image variant emits no normalized `images[]` and triggers no HALT.
   - `idempotent-rerun/` — verifies byte-identical re-run output.
   - `unverifiable-ts-data/` — verifies `UNVERIFIABLE_IMAGE_PROP_WIRING` strict-mode failure on a TS data file.
3. Wire the fixtures into `bun run hooks:verify` via the existing test runner pattern.

### Step 8 — Documentation sync

1. Update `.claude/docs/reference-index.md`:
   - new entry for `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`
   - new entry for `.claude/skills/dev-build-astro/test/image-prop-wiring/` fixture directory
   - update `.claude/skills/dev-build-astro/kit/contracts.md` row to reference the new Section F extension
   - update `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` row to reference the new predicate
2. Update `.claude/skills/design-create-components/kit/contracts.md`:
   - Clarify that components declaring a singular `image: { src, alt }` prop receive `entry.image`; components declaring `images: SectionImage[]` receive `entry.images`.
   - Clarify `requiresImage: true` on an image variant is the downstream HALT predicate consumed by `phases/image-prop-wiring`.
3. Update `.claude/docs/framework-overview.md` only if "image-prop wiring" warrants a named framework concept per the existing overview editorial pattern.
4. Update `issues/P-draft-render-image-coverage` (whatever state prefix it carries) so its plan references this issue's contract name and asserts only the post-render `<img>` half. Cross-reference Done Means.

### Step 9 — Verification gate

1. `bun run skills:scan --json` — confirm no skill-shape contract violations.
2. `bun run hooks:typecheck` — confirm the verifier-script extension type-checks.
3. `bun run hooks:verify` — confirm all fixtures pass.
4. `bun run framework:verify` — end-to-end gate.
5. `bun run contracts:verify` — confirm the five blueprint rows are well-formed and the evidence path resolves.

## Review Addendum

- Last review date: 2026-05-23 (second pass by Claude)
- First pass: Codex GPT-5, no contract findings, advanced to D-merge.
- Second pass: Claude Opus 4.7 re-check confirmed all gates pass (`bun run hooks:typecheck`, `bun run test:image-prop-wiring`, `bun run contracts:verify`). Two Low-severity documentation divergences surfaced that the first pass did not flag.
- Issue state: D-merge-image-prop-wiring
- Summary: The implementation substantively delivers every step in the synthesized brief and all gates pass. Two Low-severity doc-drift items remain as non-blocking follow-ups for the merge audit or a separate doc-touch-up.

### Fix Checklist

- [x] First-pass (Codex) verification: `verify-image-prop-wiring-fixtures.js`, `node --check verify-composition-coverage.js`, `node --check verify-image-prop-wiring-fixtures.js`, `bun run contracts:verify`, `bun run hooks:typecheck`, `bun run framework:verify`.
- [x] Second-pass (Claude) verification: re-ran `bun run hooks:typecheck`, `bun run test:image-prop-wiring`, `bun run contracts:verify`. All pass; `contracts:verify` reports only the pre-existing `test-audit-backlink-portfolio` warnings.
- [x] **F1 (Low, doc): DAG-vs-phase-body ordering drift in `phases/whole-skill-default.md`.** The "Development Sub-Phase DAG" (lines 78-99) ordered `5.2.5 Plugin dependency setup` -> `5.2.6 Image prop wiring` -> `5.3 Page assembly`, while `Phase 4D.5: Image Prop Wiring` sits between media integration and team data. Resolved by keeping Phase 4D.5 early, updating the DAG to place image-prop wiring after media asset integration, and documenting that it reads `_component-map.json` from Phase 3B rather than Phase 7 component files or Phase 7C plugin setup.
  - [x] If keeping Phase 4D.5 early, re-verify `_component-map.json`'s `requiresImage` and `imageTreatment` are populated at that point (Phase 3B loads it from `design-create-components` output) and document the dependency explicitly.
  - [x] Not applicable: Phase 4D.5 stayed early, so no relocation before the Pre-Page-Assembly checkpoint gate was performed.
- [x] **F2 (Low, doc): Verifier rejects empty `alt`, but the inherited contract permits it for decorative images.** Resolved by choosing the current verifier contract: `SectionImage.alt` MUST be a non-empty string. Decorative empty-alt semantics require a future explicit flag before the verifier can allow them.

## Regression Checklist

- [x] `_shared/subroutines/prep/media-asset-preparation` allowed-source contract unchanged (only `.spec/shared/business/media/`).
- [x] No second public-copy primitive duplicating `prep/media-asset-preparation`'s body; the satellite primitive is narrow, satellite-only, and lives inside the new subroutine.
- [x] Treatment precedence remains owned by Step 3C of `phases/media-asset-integration`. The new subroutine reads, never recomputes.
- [x] `phases/media-asset-integration` Step 4B disclaimer continues to assert "does NOT translate raw `.spec/` paths in composition `images` arrays - that is a separate concern."
- [x] `phases/content-extraction` Step 3b composition-override merge continues to preserve `entry.images` verbatim.
- [x] No blueprint-phase `subroutines:` array additions on any of the five blueprints; insertion is into `phases/whole-skill-default.md` only.
- [x] Existing `verify-composition-coverage.js` predicates (composition-data-v1 entry shape, orphan-key detection, alias-shadow detection, canonical-projection coverage) continue to pass.
- [x] Base-variant (non-image) sections continue to render without HALT and without normalized `images[]` — `base-variant-skip/` fixture asserts this.
- [x] `IMAGE_PROP_ASSET_MISSING` and `IMAGE_PROP_UNSAFE_PATH` error messages document the ownership split against Step 6 (`MISSING_ASSET`) and Step 3 (security) of media-asset-integration.
- [x] `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify`, and `bun run contracts:verify` all pass.

## Rollout Notes

- Single coordinated commit. Partial rollouts produce: (a) a `phases/whole-skill-default.md` referencing a non-existent subroutine, or (b) Phase Contracts blocking rows whose evidence predicate is not yet wired into the verifier script.
- The Phase Contracts row goes from "no row" → "blocking row" in one change; no advisory-then-promoted two-step.
- Expect `framework:verify` to add 5-10 seconds for the new fixture set.
- Coordinate with `P-draft-render-image-coverage`: this issue lands before or jointly with the sibling. Both plans' Done Means cross-reference each other.

## Done Means

- All deliverables in `## Deliverables` are committed.
- The seeded report's symptom (14 routes shipping dark fallback rectangles) no longer reproduces on a fresh run of the same blueprint.
- All five blueprints insert `phases/image-prop-wiring` via `phases/whole-skill-default.md` and carry the blocking Phase Contracts row.
- The verifier predicate is wired into `verify-composition-coverage.js` with inline documentation; `.render-coverage-report.json` carries `report.renderCoverage.imagePropWiring`.
- All ten core fixtures plus the four HALT/edge fixtures pass through `bun run hooks:verify`.
- `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify`, and `bun run contracts:verify` all pass.
- `.claude/docs/reference-index.md` is in sync for every added file.
- `issues/P-draft-render-image-coverage` references this issue's contract name and asserts only the post-render `<img>` half.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/kit/contracts.md` (Section F)
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` (Step 0.5, Step 3, Step 3C, Step 4, Step 4B, Step 6)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Step 3b)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (Bundled Phase Order, inputs frontmatter)
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (existing predicates + `UNVERIFIABLE_TS_BINDING` pattern)
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-components/kit/contracts.md` (image variant `requiresImage`, `imageTreatment`)
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` (shared library outputs)
- `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` (`_schema_version`, `slot_id` enum, `_library_version`)
- `.claude/skills/_shared/subroutines/media/resolve-assets.md`
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/validation.md`
- `.claude/docs/llm-context.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md` (Mode-Independent Dispatch)

### Principles

- `.claude/skills/_principles/principles-dev.md`

### Root Artifacts

- `.claude/workspaces/website/blueprints/local-business-website.md` (development-page-assembly, line 124-128)
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md` (per-site-build, line 53-57; satellite-content-build-runtime-script, line 140-141)
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`

## Doc/Code Tensions

- Inherited from planning: `phases/media-asset-integration` Step 4B disclaims composition `images[]` path translation as "a separate concern." The new sibling subroutine honors this boundary by owning the concern as a separate phase rather than expanding Step 4B.
- Inherited from planning: `dev-build-astro/kit/contracts.md` Section F documented `images[]` while `design-create-components` documented singular `image: { src, alt }`. Resolved by canonical `images: SectionImage[]` storage with `image = images[0]` derived alias.
- Inherited from planning: live `image-manifest.schema.json` uses `_schema_version: "1.0.0"` (SemVer) rather than the framework's `*-v1` convention. Resolved by deliberate adapter coercion of major version `1.x.x` to source literal `"image-manifest-v1"`, plus `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` HALT on future major bumps.
- New tension surfaced during implementation independent positions: blueprint-phase `subroutines:` semantics. Per `.claude/workflow/skill-shape-contract.md`, non-empty `subroutines:` arrays are exact-target execution lists with no whole-skill fallback. All five blueprints currently omit `subroutines:` on their `dev-build-astro`-bound phases (`development-page-assembly` for website/landing-page; `per-site-build` for satellite). The correct insertion surface is therefore `phases/whole-skill-default.md`, not any blueprint-phase array. Resolved in this implementation plan with no widening or splitting of the dispatch contract.
- New tension surfaced during implementation independent positions: `dev-build-astro` does not currently advertise a `06-images` input. Resolved by adding optional `image_slots_path` input to `dev-build-astro/SKILL.md`, `phases/whole-skill-default.md`, the new subroutine, and the satellite-network handoff wrapper in the same change.

## Addendum Log

- 2026-05-20: File seeded as part of the portable-report import. Awaiting planning synthesis before implementation planning begins.
- 2026-05-23: Codex independent implementation position written from this brief, the synthesized `planning/plan.md`, framework docs, and live `dev-build-astro` / blueprint surfaces.
- 2026-05-23: Claude independent implementation position written from the same inputs without reading Codex's file. Surfaced four live-surface refinements (schema-version literal coupling, satellite adapter per-page-vs-shared-library split, HALT-code ownership split, treatment passthrough).
- 2026-05-23: Codex rebuttal addendum written against Claude's independent implementation position.
- 2026-05-23: Claude rebuttal addendum written against Codex's independent implementation position. Conceded blueprint dispatch semantics (with one correction: uniform `phases/whole-skill-default.md` insertion across all five blueprints), satellite input plumbing, TS data file fail-closed verifier, SectionImage JSON Schema YAGNI deferral; carried forward four own-position sharpenings (schema-version drift HALT, HALT-code ownership split, treatment passthrough, base-variant-skip fixture).
- 2026-05-23: Implementation synthesis pass. Both consultant files carried substantive independent positions plus substantive rebuttal addendums. Five real forks judged on evidence (blueprint wiring approach, satellite input plumbing scope, TS data file handling, schema-version drift defense, HALT-code ownership documentation). All forks resolved without user escalation. `plan.md` rewritten as one coherent execution brief; issue advanced from `I-draft-image-prop-wiring` to `I-synth-image-prop-wiring`. Issue stays at `I-synth` pending user approval before advancing to `I-ready`.
- 2026-05-23: Second check-issue pass (Claude Opus 4.7) re-inspected the implementation after Codex's first pass routed the issue to D-merge. Verified the new subroutine, verifier extension, Section F contract, Phase 4D.5 insertion, five blueprint Phase Contracts rows, `image_slots_path` input plumbing (SKILL.md, whole-skill-default.md frontmatter, orchestrator-wrapper.ts with its updated test), reference index entries, design-create-components clarification, sibling `P-draft-render-image-coverage` cross-reference, and 15 fixtures (14 planned + QA-added `unsafe-backslash-path-halt`). Re-ran `bun run hooks:typecheck`, `bun run test:image-prop-wiring`, and `bun run contracts:verify` — all pass. Recorded two Low-severity documentation findings (F1, F2) in the active Review Addendum as non-blocking follow-ups; left the D-merge state intact since the findings are doc-drift, not regressions, and Codex's first-pass approval stands.
- 2026-05-23: Codex review pass by Codex GPT-5 session. No contract findings; full verification passed and issue advanced to `D-merge-image-prop-wiring`.
- 2026-05-23: Codex repair pass addressed Claude's two Low-severity documentation findings. `phases/whole-skill-default.md` now keeps the DAG and Phase 4D.5 body aligned, and `SectionImage.alt` is explicitly non-empty in the live contract and subroutine rules.
- 2026-05-23: QA reviewer pass after the Codex repair found no remaining findings, no stale unchecked Review Addendum items, and no needed edits.
