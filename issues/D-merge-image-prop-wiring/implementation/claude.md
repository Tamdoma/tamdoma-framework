# Position

The planning synthesis fixed the decision spine on evidence: hybrid `images: SectionImage[]` storage with `image = images[0]` as a derived alias, new sibling subroutine `phases/image-prop-wiring` (not a Section 4B extension), one canonical HALT predicate driven by the resolved variant's `requiresImage`, schema-aligned `source` enum, and extending `verify-composition-coverage.js` with a documented image-prop-wiring predicate rather than silent reuse. The implementation phase inherits that decision verbatim.

Live-surface grounding for this independent position uncovers four refinements the planning brief's text leaves fuzzy. The implementation must (a) pin the `SectionImage.source` literal for satellite against the actual schema, which uses `_schema_version: "1.0.0"` rather than the framework's `*-v1` naming used elsewhere; (b) split the satellite adapter's surface into per-page slots and shared library outputs because the live schema only enumerates per-page slots in `pages[].slots[]` and exposes shared outputs through `_library_version` without a per-page `drop_path`; (c) name a clean ownership boundary between the new subroutine's HALT codes and the existing `phases/media-asset-integration` Steps 3 / 4B disclaimer / 6 HALTs so the same path doesn't get validated twice with different error codes; (d) make the new subroutine consume Step 3C's resolved treatment output instead of recomputing it. These refinements are not new forks against the planning decision — they sharpen execution against the live surfaces (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`).

The new subroutine `phases/image-prop-wiring` is the right unit. The skill-shape contract treats subroutines under their parent skill as the standard placement for new procedures (`.claude/workflow/skill-shape-contract.md`); the disclaimer in `phases/media-asset-integration` Step 4B (lines 239-240) — "It does NOT translate raw `.spec/` paths in composition `images` arrays - that is a separate concern" — is a deliberate scope boundary, and the planning synthesis correctly resolved the placement fork by giving that concern its own sibling.

# Recommended Direction

## A. Contract layer extension (`.claude/skills/dev-build-astro/kit/contracts.md`, Section F)

Extend Section F with the canonical `SectionImage[]` storage contract:

```ts
type SectionImage = {
  slot: string;        // matches the schema slot_id (hero | inline_1 | inline_2 | og_card) for satellite, or an arbitrary kebab-case slot name for media-manifest / composition
  src: string;         // public-rooted path, leading slash, no .spec/ or 06-images/ prefix
  alt: string;         // alt text; empty string permitted only for decorative images
  source: "composition" | "media-manifest-v1" | "image-manifest-v1";
  treatment?: {
    objectFit?: string;
    aspectRatio?: string;
    overlay?: string;
    filter?: string;
    objectPosition?: string;
  };
};
```

Document two derivation rules:

1. **`image = images[0]` derived alias.** When `entry.images.length === 1`, the new subroutine sets `entry.image = entry.images[0]` so components declaring a singular `image` prop receive what they expect. When `entry.images.length > 1`, `entry.image` is left unset.
2. **Source precedence at resolver time.** Composition explicit `images[]` > manifest-derived assignment > component fallback.

Document the canonical HALT predicate inline: HALT fires when the resolved component variant carries `requiresImage: true` (per `.claude/skills/design-create-components/kit/contracts.md`) AND the resolver has no source for the required slot.

## B. New sibling subroutine (`.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`)

Frontmatter follows the existing subroutine pattern in (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`):

```yaml
name: phases/image-prop-wiring
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Normalize section entries to SectionImage[] (and image = images[0] when length === 1).
  Translate composition-derived .spec/... and 06-images/... paths to public/... paths.
  HALT on missing required-slot sources, missing staged files, and unsafe paths.
inputs:
  required:
    - key: data_files_path        # src/data/
    - key: component_map          # parsed _component-map.json (for variant resolution)
    - key: composition_maps_path  # composition JSONs (for source precedence)
  optional:
    - key: media_manifest_path
    - key: image_manifest_path    # satellite: 06-images/image-manifest.json
    - key: media_path             # website / landing-page photos
outputs:
  - key: wired_data_files
  - key: wiring_report            # extends .render-coverage-report.json shape
```

Process — six steps:

1. **Inventory:** Walk every entry under `data.sections[*]` (CUSTOM) and `data[*]` (template) that carries a `component: comp-*-image*` reference, OR whose composition section provided `images[]`. Other entries are inventoried as "no-image" and skipped in step 4.
2. **Resolve variant requiresImage:** For each inventoried entry, look up `entry.component` in `_component-map.json`. Read the variant's `requiresImage` and `imageTreatment` fields. The selection that wrote `entry.component` already happened upstream in (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`) Step 0.5; this step only READS the result.
3. **Resolve sources (precedence: composition > media-manifest > image-manifest):**
   - If the composition section had `images[]`, the existing composition-override merge in (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`) Step 3b already left them on `entry.images` verbatim. The new subroutine translates each entry's raw `.spec/...` or `06-images/...` path to a `public/...` path that matches the staged asset.
   - Else if a media manifest is in play, derive `images[]` from the manifest's `heroImage`/`galleryImages` entries already written by Step 4 / Step 4B onto the entry (the existing fields don't disappear; they coexist as legacy aliases the components without an `images[]` prop continue to use).
   - Else if a satellite image manifest is in play, invoke the satellite adapter (see C below) to produce `SectionImage[]` from the manifest's `pages[].slots[]`.
   - Else: no source available.
4. **Apply HALT predicate:** When `requiresImage: true` on the resolved variant and step 3 produced no source for the required slot → HALT with `IMAGE_PROP_SOURCE_MISSING: page <route> section <key> slot <slot>: no source resolved`.
5. **Normalize and write back:**
   - For each resolved source, build a `SectionImage` with `slot`, translated `src`, `alt`, `source` literal, and `treatment` copied verbatim from Step 3C's resolved output (the manifest-resolved treatment object is the source of truth; do not recompute). For composition-explicit `images[]` whose source did NOT pass through Step 3C, fall back to the variant's `imageTreatment`.
   - Set `entry.images = SectionImage[]`. If `entry.images.length === 1`, set `entry.image = entry.images[0]`.
   - Validate every produced `src`: if the path escapes `public/` → HALT `IMAGE_PROP_UNSAFE_PATH: <path>`. (Step 3 of media-asset-integration validates manifest paths; this subroutine validates the post-translation set, which covers composition-derived paths the existing Step 3 does NOT see.)
   - Verify every produced `src` exists in `public/`: if not → HALT `IMAGE_PROP_ASSET_MISSING: <path>`. (Step 6 of media-asset-integration covers manifest-derived paths; this subroutine covers composition-derived and satellite-derived paths that Step 6 does NOT iterate.)
6. **Report:** Emit `WIRING_REPORT: page <route>: <n> normalized images, <m> required slots filled, <k> base-variant sections skipped` per page, and extend `.render-coverage-report.json` (already written by `verify-composition-coverage.js`) with `imagePropWiring: { perPage: { … } }`.

Subroutine MUST be idempotent — re-running on a wired data file produces identical output.

## C. Source adapters

### C1. Website / landing-page adapter (composes existing primitives, does NOT duplicate)

The existing chain `media/resolve-assets` → `prep/media-asset-preparation` (`.claude/skills/_shared/subroutines/media/resolve-assets.md`, `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`) already stages user photographs into `public/images/...` and produces a `media-manifest-v1` manifest. The new subroutine does NOT widen `prep/media-asset-preparation`'s allowed-source contract beyond `.spec/shared/business/media/`. It only READS the manifest after Step 5 (media-asset-integration) has produced it, and reads the per-entry `heroImage` / `galleryImages` fields Step 4 / 4B already wrote to the data files.

Translation rule: manifest paths are already public-rooted (Step 6 of media-asset-integration validates them); the adapter just lifts them into `SectionImage[]` form with `source: "media-manifest-v1"`.

### C2. Satellite adapter (narrow, schema-aligned)

The schema (`.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`) declares two surfaces:

1. **Per-page slots** at `pages[].slots[]` with `slot_id` enum `hero | inline_1 | inline_2 | og_card`. Each slot carries its own `drop_path`, `format_preferred`, `format_fallback`, `aspect_ratio`, and optional `text_safe_area` (required for `og_card`).
2. **Shared library outputs** declared by `_library_version: { logo-templates, background-patterns }`. The schema does NOT pin per-asset drop paths for these.

The satellite adapter implementation:

- Read `06-images/image-manifest.json`. Validate against the schema using the existing schema-validation primitive in `_shared/` (do not invent a new validator).
- For each page entry (`pages[]`), produce `SectionImage[]` for each slot the consuming composition references. The slot's `drop_path` is the source location; the adapter copies the file at `drop_path` into `public/images/<slug>/<slot_id>.<ext>` via a narrow satellite-only staging primitive (NOT `prep/media-asset-preparation`, which would widen its allowed-source contract). Set `source: "image-manifest-v1"`, `slot: slot_id`, `alt` from a documented fallback rule (descriptive_prompt truncated, or composition-provided alt when present).
- For shared library outputs, stage from the deterministic locations the bootstrap skill produces. The planning brief named `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`; the bootstrap skill is the authoritative source for those paths. Verify against (`.claude/skills/design-bootstrap-image-slots/SKILL.md`) at implementation time; if the live skill produces different filenames or locations, update the adapter to match the skill, not the brief.
- The `SectionImage.source` literal `"image-manifest-v1"` is selected as follows: the live schema uses `_schema_version: "1.0.0"` (SemVer), while the framework's `*-v1` naming is the established `media-manifest-v1` precedent (`.claude/skills/_shared/subroutines/media/resolve-assets.md`). To honor the established framework precedent without renaming the schema's `_schema_version` field, the adapter MUST coerce the schema's `_schema_version` major version (`1.x.x`) into the source literal `"image-manifest-v1"` at read time and HALT with `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` when the major version increments to 2 without a corresponding adapter update. This keeps the framework's `*-v1` naming convention while making the version coupling explicit.

## D. Verifier extension (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`)

The existing script already walks compositions and data files, validates entry shapes (sectionId, parseStatus, component, blocks[]), and emits `.render-coverage-report.json` with `perPage` diagnostics. Extend it with one named predicate plus inline documentation:

```js
// IMAGE-PROP WIRING PREDICATE (added 2026-05-DD by issue P-draft-image-prop-wiring):
// For every CUSTOM data.sections[key] entry and every TEMPLATE data[key] entry where
// the resolved component carries requiresImage: true (looked up in component_map):
//   1. entry.images MUST be a non-empty SectionImage[] array
//   2. when entry.images.length === 1, entry.image MUST equal entry.images[0]
//   3. every entry.images[i].src MUST exist at <projectPath>/public<src>
//   4. every entry.images[i].src MUST NOT contain "../", "//", "data:", "javascript:"
//      (a separate predicate from Step 3 of media-asset-integration, which validates
//       manifest paths upstream; this predicate covers post-translation paths)
//   5. entry.images[i].source MUST be one of "composition", "media-manifest-v1", "image-manifest-v1"
// Failures append to violations[] (strict mode) or warnings[] (non-strict).
// Counts are added to .render-coverage-report.json under report.renderCoverage.imagePropWiring.
```

Predicate output is added to the existing `.render-coverage-report.json` under `report.renderCoverage.imagePropWiring: { perPage, totalRequiredSlots, filledRequiredSlots, missingSourceCount, missingAssetCount, unsafePathCount }`. The script does NOT spawn a second report file.

The predicate runs per data file in the existing loops over `customDir` and `templatesDir`, reusing `parsedData`, `expectedTemplateKeys`, and the `componentMapResult.componentIds` set already loaded by the script.

## E. Blueprint integration (five files, one change)

Insert `phases/image-prop-wiring` in phase order in every blueprint that runs `dev-build-astro`:

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`

Phase order: `phases/media-asset-integration` → `phases/image-prop-wiring` → `phases/page-assembly`.

In the same change, add the Phase Contracts row to each of the five blueprint files. The 2026-05-23 doc/code tension recorded in the planning brief confirmed the advisory tables are presently empty; this change creates them. The row is added as blocking (not as advisory-then-promoted) because the runtime owner lands in the same change:

```
| development-page-assembly / per-site-build | skill-gate-script | skill-gate-script | .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js (image-prop-wiring predicate) | meta-update-skill-subroutines | This sibling owns image-prop wiring across all five website-producing blueprints. Created by issue P-draft-image-prop-wiring. |
```

## F. Fixture coverage (`.claude/skills/dev-build-astro/test/image-prop-wiring/`)

New fixture directory, mirroring the `canonical-data-source-fixtures/` pattern. Minimum fixture set:

- `custom-singular/` — CUSTOM page with one image-bearing section; verifies `entry.image` derived alias.
- `custom-multi-slot/` — CUSTOM page with a multi-slot section (e.g., a gallery); verifies no `entry.image` derived alias when length > 1.
- `template-singular/` — service-template page with one image-bearing section under flat key shape.
- `composition-override-precedence/` — composition `images[]` overrides a manifest-derived assignment.
- `missing-source-halt/` — `requiresImage: true` variant with no manifest entry; verifies `IMAGE_PROP_SOURCE_MISSING`.
- `missing-asset-halt/` — manifest entry references a `public/` path the staging step did not produce; verifies `IMAGE_PROP_ASSET_MISSING`.
- `unsafe-path-halt/` — composition `images[]` entry with a `../`-escaping path; verifies `IMAGE_PROP_UNSAFE_PATH`.
- `satellite-page-slots/` — `06-images/image-manifest.json` with valid `pages[].slots[]`; verifies `SectionImage[]` emission with `source: "image-manifest-v1"`.
- `base-variant-skip/` — CUSTOM page with a base (non-image) variant; verifies no normalized `images[]` emitted, no HALT.
- `idempotent-rerun/` — second invocation against already-wired data files produces identical output.

## G. Documentation and registry updates

- `.claude/docs/reference-index.md`: add entries for `phases/image-prop-wiring.md`, the contracts.md Section F extension, the fixture directory, and the verifier-script extension.
- `.claude/docs/framework-overview.md`: add a one-line entry naming "image-prop wiring" as a framework concept if it warrants a name in the overview surface; defer to the framework-overview editorial pattern.
- `.claude/skills/design-create-components/kit/contracts.md`: clarify the component-prop shape the contract demands (singular `image` vs multi-slot `images[]`) and the `requiresImage` semantics the new subroutine reads.

# Risks

- **Schema-version literal drift (medium).** The schema uses `_schema_version: "1.0.0"` (SemVer) while the framework's `*-v1` precedent is established in `media-manifest-v1`. The adapter encodes a coupling between the schema's major version and the source-enum literal. If the schema increments to `2.0.0` without an adapter update, the HALT `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` fires. Mitigation: the HALT is loud and the test fixtures include a version-bump scenario.
- **Treatment double-application (medium).** Step 3C of media-asset-integration already applies treatment with explicit precedence (manifest > component-map > tokens > CSS defaults). If the new subroutine re-applies treatment, components could receive double-overlay or wrong object-fit. Mitigation: the new subroutine consumes Step 3C's resolved output verbatim and does NOT recompute. Fixtures include a treatment-precedence test.
- **HALT-code overlap (medium).** Step 6 of media-asset-integration HALTs `MISSING_ASSET` for manifest paths; the new subroutine HALTs `IMAGE_PROP_ASSET_MISSING` for composition/satellite-derived paths. Two error codes for "file missing in public/" is a small smell but the ownership split is clean: Step 6 owns manifest paths; new subroutine owns post-translation paths the manifest never saw. Mitigation: document the ownership split inline in both error messages.
- **Component variant lookup divergence (low).** Step 0.5 of media-asset-integration writes the selected variant ID into the component build output via `_component-map.json`. The new subroutine looks up `requiresImage` from the same map by `entry.component`. If Step 0.5 changes its selection logic, the new subroutine inherits the change for free — but if `entry.component` ever doesn't match a known component ID, the lookup returns null. Mitigation: HALT with `IMAGE_PROP_COMPONENT_NOT_FOUND` when `entry.component` doesn't resolve in the component map. Skips for entries without a `component` field on the entry (already a verifier-script failure mode, so we don't double-fail).
- **Satellite shared-asset path uncertainty (medium).** The schema does not pin per-asset drop paths for `_library_version` outputs (logo, background, og-card template). The bootstrap skill's actual output filenames must be verified at implementation time. Mitigation: open `.claude/skills/design-bootstrap-image-slots/SKILL.md` BEFORE writing the satellite adapter; pin the paths to what the skill actually produces, not what the planning brief speculates.
- **Idempotency contract (low).** Re-running the new subroutine on already-wired data files must produce identical output. The risk is treatment normalization producing different orderings of keys on the `treatment` object. Mitigation: serialize `treatment` keys in canonical order in the fixture-assertion comparator.
- **`P-draft-render-image-coverage` coordination (low).** The build-time / post-render split is a documented handoff. If `P-draft-render-image-coverage` lands first and asserts post-render `<img>` resolution without the wiring layer existing, every test fails. Mitigation: this issue lands before or jointly with the sibling. Cross-reference both plans' Done Means sections.

# Simpler Alternative

The simpler alternative is to inline the new logic as `Step 4C` of `phases/media-asset-integration` rather than as a sibling subroutine. The planning synthesis explicitly rejected this on evidence (the Step 4B disclaimer is a deliberate scope boundary). I do not recommend revisiting the placement fork in the implementation phase.

A genuinely simpler implementation-phase compression is possible only on the satellite adapter: if `design-bootstrap-image-slots` already produces files under `public/images/<slug>/<slot>.<ext>` (rather than under `06-images/...`), the satellite adapter's staging primitive collapses to a no-op and the adapter becomes a pure reader. Implementation MUST verify the bootstrap skill's output paths before deciding whether the staging primitive is needed. If staging is a no-op, drop it from the subroutine and document the bootstrap skill's responsibility for landing assets at the public path directly.

# Checklist

## Workstream 1 — Contract layer

- [ ] Open `.claude/skills/dev-build-astro/kit/contracts.md` Section F. Add the `SectionImage` type definition, the `image = images[0]` derivation rule, the source precedence rule, and the canonical HALT predicate description.
- [ ] If the framework's schema pattern calls for it, add a JSON Schema for `SectionImage` under `.claude/skills/_shared/schemas/`.
- [ ] Update `.claude/docs/reference-index.md` to reference the contract addition.

## Workstream 2 — New sibling subroutine

- [ ] Create `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` with the frontmatter and six-step process described in Recommended Direction B.
- [ ] Implement the variant lookup against `_component-map.json` by `entry.component`. HALT with `IMAGE_PROP_COMPONENT_NOT_FOUND` on miss.
- [ ] Implement source resolution with precedence composition > media-manifest > image-manifest.
- [ ] Implement path translation for `.spec/...` and `06-images/...` → `public/...`.
- [ ] Implement the HALT predicate per Recommended Direction A.
- [ ] Implement post-translation safety check (HALT `IMAGE_PROP_UNSAFE_PATH`).
- [ ] Implement post-translation existence check (HALT `IMAGE_PROP_ASSET_MISSING`).
- [ ] Implement treatment passthrough (consume Step 3C resolved output; fall back to variant `imageTreatment` for composition-explicit images).
- [ ] Implement `entry.image = entry.images[0]` derived alias when `length === 1`.
- [ ] Implement per-page wiring report emission.
- [ ] Implement idempotency: re-run on wired data must produce byte-identical output.

## Workstream 3 — Source adapters

- [ ] Website / landing-page adapter: compose `_shared/subroutines/media/resolve-assets` and `prep/media-asset-preparation` as readers (NOT widening their contract). Path translation is a no-op because manifest paths are already public-rooted.
- [ ] Satellite adapter: open `.claude/skills/design-bootstrap-image-slots/SKILL.md` and pin the actual library output paths (logo, background, og-card) against the live skill. Update the adapter spec to match.
- [ ] Satellite adapter: implement the per-page slot iteration from `pages[].slots[]`. Copy each `drop_path` into `public/images/<slug>/<slot_id>.<ext>` via a narrow satellite-only staging primitive.
- [ ] Satellite adapter: implement the `_schema_version` major-version check. HALT `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` on mismatch.
- [ ] Verify the source enum literal `"image-manifest-v1"` is accepted by the contract documentation, the verifier predicate, the fixtures, and the subroutine spec.

## Workstream 4 — Blueprint integration

- [ ] Insert `phases/image-prop-wiring` in phase order in `.claude/workspaces/website/blueprints/local-business-website.md`.
- [ ] Same in `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] Same in `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Same in `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- [ ] Same in `.claude/workspaces/seo/blueprints/satellite-network.md`.
- [ ] Add the Phase Contracts row to each of the five blueprint files as blocking (not advisory-then-promoted) since the runtime owner lands in the same change.
- [ ] Run `bun run contracts:verify` and confirm no malformed-row findings (unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail).

## Workstream 5 — Verifier extension

- [ ] Open `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. Add the image-prop-wiring predicate block as documented in Recommended Direction D, inline above the predicate code.
- [ ] Hook the predicate into the existing per-data-file loops for `customDir` and `templatesDir`.
- [ ] Extend `.render-coverage-report.json` under `report.renderCoverage.imagePropWiring` with `perPage, totalRequiredSlots, filledRequiredSlots, missingSourceCount, missingAssetCount, unsafePathCount`.
- [ ] Add a `--no-strict` downgrade path consistent with the existing strict-mode policy.

## Workstream 6 — Fixtures and tests

- [ ] Create `.claude/skills/dev-build-astro/test/image-prop-wiring/` with the ten fixture subdirectories listed in Recommended Direction F.
- [ ] Each fixture includes `expected.json` for snapshot comparison and `manifest.{json,svg,webp}` source files.
- [ ] Wire the fixtures into `bun run hooks:verify` via the existing test runner pattern.

## Workstream 7 — Verification gate

- [ ] Run `bun run skills:scan --json` and confirm no skill-shape contract violations (the new subroutine has valid frontmatter, the new schema if added has a registered location).
- [ ] Run `bun run hooks:typecheck` with the verifier-script extension in place.
- [ ] Run `bun run framework:verify` end-to-end.
- [ ] Run `bun run contracts:verify` on the touched blueprint files.

## Workstream 8 — Sibling handoff

- [ ] Update `issues/P-draft-render-image-coverage` (any state prefix it carries) so its plan references this issue's contract name and asserts only the post-render half.
- [ ] Cross-reference Done Means in both plans.

## Workstream 9 — Reference index and documentation sync

- [ ] Update `.claude/docs/reference-index.md` for every added, renamed, or removed framework file (new subroutine, new schema if added, new fixture directory, contracts.md Section F changes, verifier-script extension).
- [ ] Update `.claude/skills/design-create-components/kit/contracts.md` to clarify the component-prop shape and the `requiresImage` semantics.
- [ ] Update `.claude/docs/framework-overview.md` only if "image-prop wiring" warrants a named framework concept per the overview editorial pattern.

## Regression preservation

- [ ] No widening of `_shared/subroutines/prep/media-asset-preparation` allowed-source contract.
- [ ] No duplication of the public-copy primitive across website and satellite adapters; both compose existing primitives.
- [ ] No recomputation of treatment precedence in the new subroutine; Step 3C of media-asset-integration remains the sole computer.
- [ ] No removal of the documented fallback-shape pattern for genuinely image-less components (base variants must still render without HALT).
- [ ] The existing `verify-composition-coverage.js` predicates (composition-data-v1 entry shape, orphan-key detection, alias-shadow detection, canonical-projection coverage) continue to pass.
- [ ] `phases/media-asset-integration` Step 4B continues to disclaim composition `images[]` path translation as a separate concern; the new subroutine honors this.

## Rollout notes

- The change spans the new subroutine, the contracts.md extension, the verifier-script extension, five blueprint files, the design-bootstrap-image-slots / design-create-components contract cross-references, and the reference index. It is a single coordinated commit; partial rollouts produce blueprint files whose phase order references a non-existent subroutine.
- The Phase Contracts row goes from "advisory empty" → "blocking populated" in one change; there is no two-step rollout.
- Test fixtures run synchronously; expect the verification gate to add 5-10 seconds to `framework:verify`.

## Rebuttal Addendum

Codex's independent implementation position is solid on the substantive spine (subroutine placement, `requiresImage` as sole HALT predicate, narrow satellite adapter, deferred SectionImage JSON Schema, named verifier predicate) and adds two genuinely important refinements my independent position underweighted: (1) blueprint-phase dispatch semantics, and (2) satellite input plumbing through `dev-build-astro`. The rebuttal accepts those refinements with one correction to Codex's recommendation 4 (the split is internally inconsistent against its own dispatch argument) and carries forward four sharpenings my position contributes that Codex's does not.

**Strong concede with correction: blueprint-phase dispatch semantics.** Codex correctly cites the skill-shape contract: when a blueprint phase has `subroutines:` non-empty, the orchestrator MUST carry that array verbatim into the spawned handoff and the skill MUST execute exactly those targets in order with no substitution, no reorder, no fallback (`.claude/workflow/skill-shape-contract.md`). My Workstream 4 phrasing "Insert phases/image-prop-wiring in phase order in every blueprint" was imprecise about the placement surface and a literal reading would have introduced a regression. Live inspection confirms the concrete shape of the gap: `local-business-website.md` `development-page-assembly` (lines 124-128) omits `subroutines:` and delegates to local planning; same for `ecommerce-website.md`, `national-brand-website.md`, `advertising-landing-page.md`, and `satellite-network.md` `per-site-build` (lines 53-57). The local-planning default for all five today is `phases/whole-skill-default.md`, whose "Bundled Phase Order" step 6 names "Content extraction, media integration, and team data integration" and step 7 names "Tailwind, content collections, components, fidelity, layouts, islands, pages" (`.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`). The correct insertion surface is therefore `phases/whole-skill-default.md` between steps 6 and 7 (after `phases/media-asset-integration` and before `phases/page-assembly`), NOT explicit `subroutines:` arrays on the blueprint phases. My checklist needs that correction.

**Correction to Codex's recommendation 4 split.** Codex proposes a split treatment: website and landing-page `development-page-assembly` phases get explicit `subroutines: [phases/image-prop-wiring, phases/page-assembly]` arrays, while satellite `per-site-build` stays on the whole-skill default path. That split is internally inconsistent against Codex's own dispatch argument. The same evidence that makes the explicit-array list unsafe for satellite (it would collapse the whole build to two targets and skip content extraction, component build, media integration, and everything else dev-build-astro would have run) applies identically to website and landing-page: those phases ALSO currently delegate to whole-skill local planning today, so adding a two-item explicit array to them would collapse them the same way. The correct uniform answer for all five blueprints is to leave the blueprint phase frontmatter untouched and insert the new subroutine into `phases/whole-skill-default.md`'s ordered execution. If the implementation later wants to formalize a scope-specific default chain (e.g., a `scope: page-assembly` subset of the whole-skill default that runs only after the data/component barrier), that is a separate refactor; the in-scope move is the single insertion into the existing default chain.

**Strong concede: satellite input plumbing gap.** Codex's point that `dev-build-astro` does not currently advertise a `06-images` input is correct, and the gap is broader than my position acknowledged. `phases/whole-skill-default.md` inputs frontmatter (lines 9-39) declares `composition_maps_path`, `mockup_path`, `design_system_path`, `writer_content_path`, `component_library_path` — and does not declare `media_path` either, even though downstream `phases/media-asset-integration` references it (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`). The implementation must add an optional `image_slots_path` input both to `dev-build-astro/SKILL.md` and to `phases/whole-skill-default.md` (and to the new `phases/image-prop-wiring.md` subroutine), and the satellite-network blueprint's `satellite-content-build-runtime-script` handoff (lines 140-141 of `satellite-network.md`) must be updated to pass the project's `06-images/` directory through as that input. The orchestrator-wrapper at `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` is the natural plumbing point and should be touched in the same commit. My implementation checklist needs to add explicit items for these surfaces.

**Concede with sharpening: TS data file fail-closed in the verifier predicate.** Codex correctly observes that some template data surfaces are TypeScript modules, and that an image-validation predicate which only JSON-parses page data will miss the template lanes. The existing `verify-composition-coverage.js` handles this via heuristic regex extraction with `UNVERIFIABLE_TS_BINDING` strict-mode failure (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`). The image-prop-wiring predicate must follow the same pattern: scan TS data files with a documented heuristic, and HALT in strict mode with `UNVERIFIABLE_IMAGE_PROP_WIRING` when the heuristic cannot inspect image fields deterministically. Non-strict mode downgrades the same finding to a warning. My Workstream 5 needs an explicit item for the TS data file lane.

**Concede with sharpening: SectionImage JSON Schema deferral.** My checklist already conditions the JSON Schema addition on "if the framework's schema pattern calls for it." Codex's sharper YAGNI framing is "defer unless the implementation actually finds an existing schema-registration pattern that will consume it." Adopt Codex's framing: the contract for `SectionImage` lives in `dev-build-astro/kit/contracts.md` Section F and the verifier fixtures first; a separate JSON Schema file under `.claude/skills/_shared/schemas/` is only added if the implementation discovers an existing consumer pattern (e.g., a hook that validates entries against a schema registry).

**Sharpen back (where my position contributes more than Codex's): schema-version drift defense.** Codex flags the literal mismatch (live schema uses `_schema_version: "1.0.0"`, not `"image-manifest-v1"`) and proposes to "pin it deliberately" without a runtime guard against future drift. My position's `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` HALT detects the case where `_schema_version` increments to `2.x.x` without a corresponding adapter update, and is a concrete drift-defense the adapter encodes once and never thinks about again. Carry the HALT into the merged plan alongside Codex's pin-deliberately framing — they are complementary, not alternatives.

**Sharpen back: HALT-code ownership split with the existing media-asset-integration surface.** My Risk section names the concrete overlap between the new HALTs (`IMAGE_PROP_ASSET_MISSING`, `IMAGE_PROP_UNSAFE_PATH`) and the existing `phases/media-asset-integration` Step 6 (`MISSING_ASSET` for manifest paths) and Step 3 (security rejection for `../`, `//`, `data:`, `javascript:`, `https?:` in manifest paths) (`.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`). Codex's position does not name this boundary. Without the explicit split, two error codes would compete for the same failure mode. Carry forward as a documentation requirement on both error messages.

**Sharpen back: treatment passthrough.** My Workstream 2 explicitly forbids the new subroutine from recomputing the manifest > component-map > tokens > CSS-defaults treatment precedence that Step 3C of `phases/media-asset-integration` already computes. Codex's position does not call this out, and a literal reading of the planning brief's "treatment field on each emitted entry" leaves room for an implementer to re-derive treatment and double-apply overlays or wrong object-fit values. Carry forward as a regression preservation item.

**Sharpen back: base-variant-skip fixture.** My fixture set includes `base-variant-skip/` — a CUSTOM page with a non-image variant whose `requiresImage` is false. The fixture verifies that the new subroutine emits no normalized `images[]` and triggers no HALT. Without this fixture, the implementation has no test against false-positive regressions where every CUSTOM section gets force-promoted to image-bearing. Codex's checklist mentions verifier fixtures but does not enumerate this guard. Carry forward.

**Push back: "placeholder implementation plan" framing is not a disagreement.** Codex's opening paragraph frames the still-pending `implementation/plan.md` as a critique. It is not a critique; it is the expected workflow state. Both independent positions exist precisely so the implementation synthesis pass can integrate them into a rewritten `implementation/plan.md` that becomes the canonical execution brief. The synthesizer's job is to do that rewrite; the consultant's job is to provide grounded input. Treating the placeholder as a finding inverts the workflow's gate.

**Bottom line.** The merged implementation plan should adopt: (a) Codex's blueprint-dispatch refinement applied uniformly to all five blueprints via `phases/whole-skill-default.md` insertion (rejecting Codex's website-vs-satellite split); (b) Codex's explicit `image_slots_path` input plumbing across `dev-build-astro/SKILL.md`, `phases/whole-skill-default.md`, the new `phases/image-prop-wiring.md`, and the satellite-network handoff wrapper; (c) Codex's TS data file fail-closed verifier predicate via `UNVERIFIABLE_IMAGE_PROP_WIRING`; (d) Codex's YAGNI deferral of the SectionImage JSON Schema; (e) my schema-version drift HALT; (f) my HALT-code ownership split with `phases/media-asset-integration`; (g) my treatment-passthrough regression preservation; and (h) my base-variant-skip fixture.

## Addendum Log

- 2026-05-23: Claude independent implementation position written. Read implementation plan placeholder, sibling planning/plan.md (synthesized), and did not read implementation/codex.md. Grounded in live surfaces: `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`, `.claude/docs/reference-index.md`, `.claude/workflow/skill-shape-contract.md`. Surfaced four live-surface refinements against the planning brief's text: schema-version literal coupling, satellite adapter per-page-vs-shared-library split, HALT ownership split with existing Step 3/4B/6 surface, and Step 3C treatment passthrough.
- 2026-05-23: Claude implementation rebuttal addendum written against Codex's independent implementation position. Read `implementation/plan.md` (placeholder), sibling `planning/plan.md` (synthesized), `implementation/claude.md` (own independent position), and only the independent-position sections of `implementation/codex.md` (# Position through # Checklist); did not read Codex's pending rebuttal addendum. Verified Codex's dispatch-semantics point against live blueprints (`local-business-website.md`, `satellite-network.md`) and `phases/whole-skill-default.md` inputs frontmatter. Conceded blueprint dispatch with one correction (uniform whole-skill-default insertion, not Codex's website-vs-satellite split), conceded satellite input plumbing, conceded TS data file fail-closed verifier predicate, conceded SectionImage JSON Schema YAGNI deferral; carried forward four own-position sharpenings (schema-version drift HALT, HALT-code ownership split, treatment passthrough, base-variant-skip fixture); pushed back on the placeholder-plan critique as workflow-state misframing.
