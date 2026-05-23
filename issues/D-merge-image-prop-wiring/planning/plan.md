# Planning Plan: Image Prop Wiring

## User Intent Snapshot

**Requested change:** Close the framework-level gap that lets website builds ship with components rendering their fallback shapes because nothing populates the per-section `image` prop. Make the fix valid for every blueprint that runs `dev-build-astro` (local-business-website, ecommerce-website, national-brand-website, advertising-landing-page, satellite-network), not only the local-business case in the seed report.

**Outcome sought:** When a project runs the full blueprint, every image-bearing component invocation on every page receives a resolved `image` prop (or the documented multi-slot equivalent), every referenced asset exists in `public/`, and shared brand assets (logo, background SVGs, OG card) reach `public/` through a documented framework step rather than ad-hoc copies.

**Why this matters now:** The seeded consumer report documents 14 routes shipping with dark fallback rectangles where the design system reserved photographic slots. Adding image props by hand on every route is a generator-level workaround that every new project will need until the framework owns the wiring.

**Constraints and exclusions:**

- Out of scope: image optimization, responsive `srcset` generation, visual regression testing, removal of the documented fallback-shape pattern for genuinely image-less components.
- In scope: making `image` (or `images[]`) arrive at the component, staging the referenced asset to `public/`, and asserting that contract at verify time.
- Must remain compatible with both the per-section `image: { src, alt }` shape advertised by `design-create-components` and the multi-slot `images[]` shape already documented in `dev-build-astro/kit/contracts.md` Section F.
- Must work across blueprints whose image source is `media_path` (website + landing-page blueprints) and across the satellite-network blueprint whose image source is `06-images/` produced by `design-bootstrap-image-slots`.

**Decision trigger:** Both planning consultant files contain substantive independent positions plus substantive rebuttal addendums; the synthesis pass below picks one canonical contract for image-prop wiring and asset staging that holds across every blueprint that uses `dev-build-astro`.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md` must carry an advisory row for `development-page-assembly` / `per-site-build` with `reason_blocking_not_owned: owner created by issue P-draft-image-prop-wiring. Promotion criterion: Runtime owner lands when image-bearing section wiring, asset staging, and missing-source HALTs are implemented for every website-producing blueprint.`. Live inspection (2026-05-23) confirmed these rows are not present on disk yet; implementation must add them in the same change that lands the runtime owner. On promotion, the row becomes blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` extended with an image-prop-wiring predicate (no silent reuse). Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

This issue covers the framework contract that runs from the moment a design contract declares "this section is image-bearing" to the moment a page renders that section with a working `<img>`. It also covers the asset-staging convention that copies framework-shared SVG assets and project-shared photographs into the build's static-assets directory.

The contract surface spans:

- `design-create-components` - declares image-bearing components, the `image` prop shape, image variant metadata (`requiresImage`, `imageTreatment`).
- `design-create-compositions` - emits composition JSON with optional `props` and `images[]` per section.
- `dev-build-astro` `phases/content-extraction` - composition-override merge applies `props` and preserves `images[]` onto the section entry.
- `dev-build-astro` `phases/media-asset-integration` - consumes a `media-manifest-v1` manifest, writes `heroImage`/`galleryImages`/`backgroundImage`, copies files to `public/images/...`, and explicitly does NOT translate raw `.spec/` paths in composition `images[]` arrays.
- `dev-build-astro` `phases/image-prop-wiring` (NEW SIBLING SUBROUTINE) - normalizes section entries to the canonical `SectionImage[]` shape, translates source paths to `public/` paths, and HALTs when a required slot has no resolvable source.
- `dev-build-astro` `phases/page-assembly` - spreads `{...data.sections[key]}` (CUSTOM) or `{...data[key]}` (template) into the chosen component.
- `design-bootstrap-image-slots` (satellite-network only) - emits `06-images/image-manifest.json` plus deterministic SVG logo, background, and OG-card references.
- `test-verify` - the build-time wiring verification lives here for this issue. Post-render `<img>` verification handoff to `P-draft-render-image-coverage`.

- Phase Contracts refresh: the five website-producing blueprint files own the advisory row for `development-page-assembly` / `per-site-build`. Implementation adds the advisory rows AND lands the runtime owner in the same change, then promotes to blocking with the extended verifier predicate.

## Non-Goals

- This issue is not the same as `P-draft-render-image-coverage`. That issue is the verifier-side complement; this issue owns the upstream wiring + staging contract. The synthesis below resolves the relationship as a handoff (not a merge): build-time wiring verification lives here; rendered-`<img>` verification lives there.
- No image-optimization pipeline, no responsive `srcset` work, no removal of the fallback-shape pattern.
- No new heavyweight asset pipeline. The staging step is a deterministic file copy + contract, not a new processing engine.
- No new top-level skill. The new responsibility lives as a sibling subroutine inside `dev-build-astro`.

## Deliverables

1. **Canonical contract.** A blueprint-agnostic image-wiring contract documented in `dev-build-astro/kit/contracts.md` (extends Section F) that resolves the per-section `image` vs `images[]` vocabulary mismatch by declaring `images: SectionImage[]` canonical on entries with `image = images[0]` as a derived alias when `images.length === 1`.
2. **New sibling subroutine.** `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` (and supporting test fixtures under `dev-build-astro/test/image-prop-wiring/`) that, for every image-bearing section, normalizes the section entry to `SectionImage[]`, translates source paths to public paths, and HALTs on missing sources.
3. **Satellite adapter.** A narrow adapter inside the new subroutine that reads `06-images/image-manifest.json`, validates against the bootstrap schema, stages `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, and `06-images/pages/<slug>/<slot>.*` into `public/`, and emits the same `SectionImage[]` shape. The adapter composes the existing public-copy primitive but does NOT widen `prep/media-asset-preparation`'s allowed-source contract.
4. **Asset staging coverage.** Shared brand assets (logo, background SVGs, OG card) reach `public/` through the new subroutine for satellite, and through the existing `media/resolve-assets` + `prep/media-asset-preparation` chain for website / landing-page blueprints (no parallel copier).
5. **Verifier handoff.** Build-time wiring verification (normalized entries exist, unsafe paths rejected, every normalized `src` exists in `public/`, no empty required slot on a selected image variant) lives in this issue; post-render `<img>` verification stays in `P-draft-render-image-coverage`. Both issues document the handoff explicitly.
6. **Blueprint phase orderings.** Each of the five blueprint files inserts `image-prop-wiring` after `media-asset-integration` and before `page-assembly`.
7. **Phase Contracts rows.** Each of the five blueprint files gets the advisory row added (in the same implementation change), then promoted to blocking with extended verifier evidence.
8. **Reference index sync.** `.claude/docs/reference-index.md` updated for the new subroutine file, contract section, fixtures, and any extended verifier scripts.

## Inputs Reviewed

- `issues/P-draft-image-prop-wiring.md` (the imported seed report).
- `.claude/docs/reference-index.md` (top-level lookup for skills, shared, docs, workflow).
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` and `schemas/image-manifest.schema.json`.
- `.claude/skills/design-create-components/SKILL.md`, `kit/contracts.md`, and `subroutines/build/component-construction.md`.
- `.claude/skills/dev-build-astro/SKILL.md`.
- `.claude/skills/dev-build-astro/kit/contracts.md` Sections A, D, F.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3b.
- `.claude/skills/_shared/subroutines/media/resolve-assets.md`.
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`.
- `.claude/workflow/skill-shape-contract.md`.
- `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- `.claude/workspaces/seo/blueprints/satellite-network.md`.
- Sibling planning briefs: `issues/P-draft-render-image-coverage.md`, `issues/P-draft-section-shape-alignment.md`, `issues/P-draft-canonical-business-sections.md`.

## Findings

### F1. The contract layer already exists, but it is one merge step short of working

`dev-build-astro/kit/contracts.md` Section F documents that composition JSON may carry an `images[]` array, and that `phases/content-extraction` Step 3b merges that array onto the structured section entry as a stable field. Page-assembly then spreads the whole entry into the component. This breaks in practice for three reasons:

1. The composition author must put `images[]` on every image-bearing section in every composition JSON. If they do not, no merge happens and the component renders with `image` = null. The framework has no step that auto-generates `images[]` from the design contract.
2. The composition `images[]` entries use raw `.spec/...` paths. Even if preserved on the section entry, those paths do not resolve in the production build because they live outside `public/`.
3. `phases/media-asset-integration` Step 4B explicitly disclaims this: "Step 4B adds manifest-driven image fields alongside any existing content in the data file. It does NOT translate raw `.spec/` paths in composition `images` arrays - that is a separate concern." That deliberate scope boundary is the gap this issue closes by naming a new sibling subroutine to own the concern.

### F2. The `image` vs `images[]` vocabulary mismatch is real and resolves to a hybrid

`design-create-components` builds components with both base and image variants and tags the image variants with `requiresImage: true` and an `imageTreatment` object. Some components advertise `image: { src, alt }`; the contracts.md Section F worked example uses `images: [ { slot, media_path } ]`. Both shapes are legitimate. The synthesis decision is: `images: SectionImage[]` is canonical on the section entry, and `image = images[0]` is a derived alias the page-assembly spread exposes when `images.length === 1`. Components declaring a singular `image` prop receive `entry.image`; components declaring `images[]` receive `entry.images`. No synthetic prop names are invented.

### F3. The HALT trigger is one canonical predicate, not many

The runtime check for "this slot must be filled" collapses to one predicate: the variant selected for the section's component (after content-extraction resolves the component variant) carries `requiresImage: true` per `design-create-components/kit/contracts.md`. Adjacent signals are inputs, not independent triggers:

- `imageEligible: true` is a library-level eligibility hint (the component CAN have an image variant), not a runtime requirement.
- Composition `variant: "image"` is the source selection that drives the resolver toward a variant whose `requiresImage` may be true.
- Explicit composition `images[]` is override data for the resolver, not an independent HALT trigger.

Naming three or four parallel HALT triggers would drift; one runtime predicate fed by multiple inputs is the canonical shape.

### F4. Asset staging is implicit and partially missing

`phases/media-asset-integration` Step 1A invokes `_shared/subroutines/media/resolve-assets` which delegates to `prep/media-asset-preparation` to copy user photos into `public/images/...`. That handles the photograph half for the website / landing-page blueprints. It does NOT handle:

- A site logo that lives at `.spec/shared/...` or hard-coded in a component default like `/logo.svg`.
- The satellite-network `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg` produced by `design-bootstrap-image-slots`.
- Background pattern SVGs from `.claude/shared/background-patterns/`.

The framework assumes those reach `public/` "somehow." The synthesis closes this through the new subroutine's satellite adapter (for `06-images/`) and through documented reuse of the existing `media/resolve-assets` chain for the website/landing-page brand assets. Critically, the satellite adapter does NOT widen `prep/media-asset-preparation`'s allowed-source contract; it composes a separate, narrow staging primitive.

### F5. The contract is identical across all five blueprints; only the manifest source differs

Every website/landing-page blueprint (`local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`) and the satellite-network blueprint (`satellite-network`) terminates in `dev-build-astro`. The wiring gap is the same in all five cases. What differs is the upstream image source:

| Blueprint | Image manifest source | Asset source path |
|---|---|---|
| local-business-website | `media-manifest-v1` from `media/resolve-assets` (auto) or operator-provided | `.spec/shared/business/media/photos/` |
| ecommerce-website | same | same |
| national-brand-website | same | same |
| advertising-landing-page | same | same |
| satellite-network | `image-manifest-v1` from `design-bootstrap-image-slots` | `06-images/` plus shared SVG libraries |

The new subroutine ships one normalization core plus two narrow source adapters, one per manifest shape. The `SectionImage.source` enum field on each emitted entry pins provenance to schema-aligned literals: `"composition"`, `"media-manifest-v1"`, `"image-manifest-v1"` (the satellite literal is verified against the live schema name in `design-bootstrap-image-slots/schemas/image-manifest.schema.json` at implementation time; the synthesized name is provisional until that check completes).

### F6. The `P-draft-render-image-coverage` sibling is a verifier handoff, not a merge

That issue proposes the post-render verifier rule: "every `<img>` resolves to a real file; every image-bearing component invocation has a non-null `image`." This issue owns the build-time wiring verification (normalized entries exist, no unsafe paths, every normalized `src` exists in `public/`, no empty required slot on a selected image variant). The two issues touch different runtime surfaces (wiring vs. rendered HTML); the synthesis treats them as a documented handoff rather than collapsing them. Implementation of either side must reference the other.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Live inspection (2026-05-23) shows the claimed `P-draft-image-prop-wiring` advisory rows are NOT present in the five blueprint files; implementation must add them. On promotion, the advisory row becomes blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` extended with an image-prop-wiring predicate (no silent reuse), and meta-skill upkeep gate `meta-update-skill-subroutines`. Expected `contracts:verify` malformed-row findings include unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.

## Judge Synthesis

Both consultants converged on the substantive spine: hybrid `images[]`-canonical / `image`-derived storage, owner stays inside `dev-build-astro` as a subroutine, satellite adapter is narrow and does not widen the shared prep boundary, HALT codes for missing required sources, two-layer verification split with `P-draft-render-image-coverage` as a handoff, Phase Contracts advisory row is implementation work (not "already present"). The four real forks the synthesis judged:

**Fork A: Sibling subroutine vs Section 4B extension.** Codex's independent position preferred extending `phases/media-asset-integration` with a "named normalization subsection" and treated a sibling `phases/image-prop-wiring` as the larger fallback. Claude's rebuttal argued the reverse: Step 4B's disclaimer ("does NOT translate raw `.spec/` paths in composition `images` arrays - that is a separate concern") is a deliberate scope boundary, and the new logic deserves its own contract entry, its own HALT codes (with the `IMAGE_PROP_` prefix), its own fixture directory, and a clean ownership story. Codex's rebuttal acknowledged that the runtime workstream belongs in `dev-build-astro` and did not push back on a sibling subroutine. Decision: **a new sibling subroutine `phases/image-prop-wiring`** wins. The new subroutine still COMPOSES the existing `media/resolve-assets` and `prep/media-asset-preparation` primitives, honoring Codex's reuse intent without violating Step 4B's disclaimer.

**Fork B: One canonical HALT predicate vs multiple parallel triggers.** Codex's independent position named three triggers (`requiresImage: true`, composition `variant: "image"`, explicit composition `image`/`images`); the brief's Workstream 2 named a fourth (`imageEligible: true`). Claude's rebuttal argued these collapse to one runtime predicate: the resolved variant's `requiresImage: true`. Codex's rebuttal did not contest this collapse. Decision: **one canonical predicate** wins. `imageEligible` is a library-level eligibility hint, composition `variant` is resolver input, and composition `images[]` is override data. The HALT fires when the resolved variant's `requiresImage` is true and the resolver has no source for the required slot.

**Fork C: `SectionImage.source` enum naming.** Codex's independent position used free-form labels (`"satellite-image-manifest"`). Claude's rebuttal proposed schema-name alignment (`"media-manifest-v1"`, `"image-manifest-v1"`, `"composition"`) so future verifiers can cite provenance without parsing free text. Codex's rebuttal did not contest this. Decision: **schema-name alignment** wins. The satellite literal `"image-manifest-v1"` is provisional pending implementation verification against the live schema name in `design-bootstrap-image-slots/schemas/image-manifest.schema.json`.

**Fork D: Verifier evidence path for the Phase Contracts promotion.** Claude's original position pinned the evidence script as `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. Codex's rebuttal accepted that script as the evidence target IF its predicate is extended to cover image wiring; the plan must not silently reuse the script. Decision: **merged** — the evidence path stays at `verify-composition-coverage.js`, but the implementation must extend it with a named image-prop-wiring predicate and document the predicate inline so reviewers can trace what the script asserts.

All four forks resolved on evidence. No user choice required.

## Decision

Approved synthesis path:

1. **Canonical storage shape.** Section entries store `images: SectionImage[]`. When `images.length === 1`, the new subroutine also writes `entry.image = entry.images[0]` so components declaring a singular `image` prop continue to receive what they expect. The `SectionImage` shape is:
   ```ts
   type SectionImage = {
     slot: string;
     src: string;
     alt: string;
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
2. **Owner.** A new sibling subroutine `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` ordered after `phases/media-asset-integration` and before `phases/page-assembly`.
3. **Source adapters.** The new subroutine composes (does not duplicate) the existing `media/resolve-assets` + `prep/media-asset-preparation` chain for website / landing-page blueprints, and adds a narrow satellite adapter that reads `06-images/image-manifest.json` and stages SVG/raster assets to `public/` through its own staging primitive.
4. **HALT predicate.** One runtime check: the resolved component variant carries `requiresImage: true` AND the resolver has no source for the required slot. HALT codes use the `IMAGE_PROP_` prefix: `IMAGE_PROP_SOURCE_MISSING`, `IMAGE_PROP_ASSET_MISSING`, `IMAGE_PROP_UNSAFE_PATH`.
5. **Verifier split.** Build-time wiring verification (normalized entries, public-file existence, unsafe-path rejection, no empty required slot) belongs to this issue. Post-render `<img>` resolution stays in `P-draft-render-image-coverage`. The handoff is documented in both plans.
6. **Phase Contracts rows.** Implementation adds the advisory row to all five blueprint files AND lands the runtime owner in the same change. Promotion to blocking happens in the same change once the verifier script extension lands. No two-phase rollout.

## Detailed Checklist

### Workstream 1: Define the wiring contract

- [ ] Extend `.claude/skills/dev-build-astro/kit/contracts.md` Section F to declare `images: SectionImage[]` canonical and `image = images[0]` derived when length === 1.
- [ ] Document the `SectionImage` type including the `source` enum (`"composition"`, `"media-manifest-v1"`, `"image-manifest-v1"`).
- [ ] Document source precedence: composition explicit `images[]` > manifest-derived assignment > component fallback.
- [ ] Document treatment precedence (per the existing media-asset-integration Step 3C semantics) and confirm it survives into the normalized entry.
- [ ] Add a JSON Schema for `SectionImage` under `.claude/skills/_shared/schemas/` if the framework's schema patterns call for it.
- [ ] Update `.claude/docs/reference-index.md` for any new contract file.
- [ ] Document the canonical HALT predicate (resolved variant's `requiresImage: true` + missing source) in the contract.

### Workstream 2: Build the new sibling subroutine

- [ ] Create `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` as a sibling to `phases/media-asset-integration.md`.
- [ ] The subroutine MUST, for every composition section whose resolved component variant carries `requiresImage: true`, populate `entry.images: SectionImage[]` (and `entry.image` when length === 1) from the appropriate manifest.
- [ ] The subroutine MUST translate raw `.spec/...` and `06-images/...` paths to `public/...` paths matching the staged asset location.
- [ ] The subroutine MUST hold across CUSTOM pages (`data.sections[key]`) and template pages (`data[key]`).
- [ ] The subroutine MUST respect documented precedence: composition explicit `images[]` > manifest-derived assignment > component fallback.
- [ ] The subroutine MUST emit a per-page summary into the execution log: matched, fallback, missing.
- [ ] The subroutine MUST HALT with `IMAGE_PROP_SOURCE_MISSING` when no manifest source resolves a required slot.
- [ ] The subroutine MUST HALT with `IMAGE_PROP_ASSET_MISSING` when the staged file does not exist in `public/`.
- [ ] The subroutine MUST HALT with `IMAGE_PROP_UNSAFE_PATH` when a composition path escapes the staged-public boundary.
- [ ] The subroutine MUST be idempotent on re-run with unchanged inputs.
- [ ] Add fixtures under `.claude/skills/dev-build-astro/test/image-prop-wiring/` covering: CUSTOM-page singular, template-page singular, multi-slot grid, composition override precedence, missing-source HALT, missing-public-file HALT, unsafe-path HALT, satellite `06-images` staging, AND a base-variant non-image case that must NOT emit normalized images.

### Workstream 3: Source adapters

- [ ] Website / landing-page adapter: compose `_shared/subroutines/media/resolve-assets` + `prep/media-asset-preparation` from inside the new subroutine. Do NOT duplicate the copy primitive. Do NOT widen `prep/media-asset-preparation`'s allowed-source contract beyond `.spec/shared/business/media/`.
- [ ] Satellite adapter: read `06-images/image-manifest.json`, validate against the bootstrap schema, stage `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, and `06-images/pages/<slug>/<slot>.*` into `public/` through a narrow satellite-only staging primitive.
- [ ] Verify the satellite source enum literal: open `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` and confirm the schema's identifier. Pin `SectionImage.source` to that literal (provisionally `"image-manifest-v1"`). If the schema uses a different name, update the contract and fixtures.
- [ ] Confirm the satellite-network blueprint's existing `design-bootstrap-image-slots` phase emits the manifest shape the new subroutine consumes; if a shim is needed, document it in the bootstrap skill rather than the new subroutine.

### Workstream 4: Blueprint integration

- [ ] Insert the new subroutine in every blueprint that runs `dev-build-astro`, ordered after `phases/media-asset-integration` and before `phases/page-assembly`:
  - `.claude/workspaces/website/blueprints/local-business-website.md`
  - `.claude/workspaces/website/blueprints/ecommerce-website.md`
  - `.claude/workspaces/website/blueprints/national-brand-website.md`
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
  - `.claude/workspaces/seo/blueprints/satellite-network.md`
- [ ] Add the Phase Contracts advisory row for `development-page-assembly` / `per-site-build` to each of the five blueprint files in the same change that lands the runtime owner.
- [ ] Promote the advisory row to blocking in the same change, with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate `meta-update-skill-subroutines`.

### Workstream 5: Verifier alignment

- [ ] Extend `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` with a named image-prop-wiring predicate: every section with `requiresImage: true` on its resolved variant has non-empty `entry.images[]` (and `entry.image` when length === 1); every `entry.images[i].src` exists in `public/`; no entry path escapes the staged-public boundary.
- [ ] Document the predicate inline in the verifier script so reviewers can trace what the script asserts.
- [ ] Reconcile with `issues/P-draft-render-image-coverage.md` as a documented handoff (not a merge). Both plans reference the contract name. The verifier-side plan asserts post-render `<img>` resolution; this plan asserts build-time wiring.

### Workstream 6: Documentation and tests

- [ ] Update `.claude/docs/framework-overview.md` if "image-prop wiring" becomes a named framework concept.
- [ ] Update `.claude/skills/design-create-components/kit/contracts.md` (or library docs) to clarify the prop shape the contract demands of new components.
- [ ] Add or extend fixtures under each touched skill's `test/` directory.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- [ ] Update `.claude/docs/reference-index.md` for every added, renamed, or removed framework file.

## Acceptance Criteria

- A project run through any of the five blueprints renders every image-bearing component invocation with a working `<img>`, with zero hand-edits to page templates or composition JSON beyond authoring content.
- Removing or renaming a manifest entry (media manifest for website / landing-page blueprints, image manifest for satellite-network) produces a deterministic HALT (`IMAGE_PROP_SOURCE_MISSING` or `IMAGE_PROP_ASSET_MISSING`) or verifier failure - never a silent fallback to the dark-rectangle shape.
- An unsafe composition path that escapes the staged-public boundary HALTs with `IMAGE_PROP_UNSAFE_PATH`.
- Shared brand assets (logo, background SVG, OG-card template) reach `public/` through the new subroutine for satellite-network, and through the existing `media/resolve-assets` + `prep/media-asset-preparation` chain for website / landing-page blueprints.
- The new subroutine is idempotent and produces identical output on re-run when inputs are unchanged.
- A base-variant (non-image) section does NOT trigger the HALT and does NOT emit normalized `images[]`.
- `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` pass on the framework after the change.
- The seeded consumer project, replayed against the updated framework, no longer needs any hand-edits to page templates to ship images.
- `contracts:verify` passes once the advisory row exists in all five blueprint files; then passes again as blocking after promotion. The implementation lands the advisory row, the runtime owner, and the promotion in the same change.
- The verifier-script extension is documented inline so the image-prop-wiring predicate is human-traceable from the script itself.

## Done Means

- The contract section, the new sibling subroutine, the two source adapters, and the verifier-script extension are committed and documented.
- The five blueprints are updated (new subroutine in phase order, advisory row added, then promoted to blocking).
- `.claude/docs/reference-index.md` is in sync for every added, renamed, or removed file.
- `P-draft-render-image-coverage` references this issue's contract name and asserts the post-render half.
- The seeded report's symptom no longer reproduces on a fresh run of the same blueprint.
- Phase Contracts refresh done: the relevant planning and Claude consultant surfaces name the five blueprint files, `development-page-assembly` / `per-site-build`, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (with documented image-prop-wiring predicate), and meta-skill upkeep gate `meta-update-skill-subroutines`.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-components/subroutines/build/component-construction.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-compositions/SKILL.md`
- `.claude/skills/design-bootstrap-image-slots/SKILL.md`
- `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`
- `.claude/skills/_shared/subroutines/media/resolve-assets.md`
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`
- `.claude/skills/test-verify/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-design.md`

### Root Artifacts

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`

## Doc/Code Tensions

- The pre-synthesis brief claimed the five website-producing blueprints already carry advisory Phase Contracts rows for `P-draft-image-prop-wiring`. Live inspection (2026-05-23) found no such rows and empty `### Advisory` tables. Resolution: implementation MUST add the advisory rows in the same change that lands the runtime owner; the brief language has been rewritten to describe this as work-to-do, not as work-already-done.
- `dev-build-astro/kit/contracts.md` Section F documented `images[]` while the seed report and `design-create-components` documentation talked about `image: { src, alt }`. Resolution: synthesis decision adopts `images[]` as canonical storage on the section entry with `image = images[0]` as a derived alias when length === 1, matching the existing component-prop variation without inventing synthetic prop names.
- `phases/media-asset-integration` Step 4B explicitly excludes "translation of raw `.spec/` paths in composition `images` arrays" while `phases/content-extraction` Step 3b preserves those raw paths on the entry. The two contracts together produced a section entry with a `.spec/...` path that the browser cannot fetch. Resolution: a new sibling subroutine `phases/image-prop-wiring` owns the translation step, honoring Step 4B's deliberate scope boundary rather than expanding it.
- `design-bootstrap-image-slots` is documented as workspace `seo`-scoped, but its outputs must reach `dev-build-astro` for the satellite branch of this contract. Resolution: confirmed via the bootstrap skill's published output path; the satellite adapter in the new subroutine reads `06-images/image-manifest.json` as published. Implementation must verify the schema identifier literal (provisionally `"image-manifest-v1"`) against the live schema file before pinning the source enum.
- The `SectionImage.source` enum literal for satellite is provisional. Implementation MUST verify the literal against `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` and adjust the contract and fixtures if the live schema name differs.

## Addendum Log

- 2026-05-20: Created from `issues/P-draft-image-prop-wiring.md` via portable seed import. Generalized the seed (which named only local-business-website) to all five blueprints that terminate in `dev-build-astro`. Recorded framework-anchor citations and doc/code tensions.
- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-23: Codex independent planning pass recorded a live Phase Contracts doc/code tension: the brief claimed advisory rows were present, but the inspected blueprint advisory tables did not contain the issue row.
- 2026-05-23: Claude planning rebuttal addendum written against Codex's independent planning position.
- 2026-05-23: Codex planning rebuttal addendum written against Claude's independent planning position.
- 2026-05-23: Planning synthesis pass. Both consultant files carried substantive independent positions plus substantive rebuttal addendums. Four real forks judged on evidence (subroutine placement, canonical HALT predicate, source-enum naming, verifier evidence path). All forks resolved without user escalation. `plan.md` rewritten as one coherent decision brief; issue advanced from `P-draft-image-prop-wiring` to `P-synth-image-prop-wiring`.
