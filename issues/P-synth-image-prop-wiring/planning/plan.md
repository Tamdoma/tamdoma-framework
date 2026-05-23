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

**Decision trigger:** Both planning consultant files contain substantive independent positions plus substantive rebuttal addendums; the synthesis pass picks one canonical contract for image-prop wiring and asset staging that holds across every blueprint that uses `dev-build-astro`.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md` carries an advisory row for `development-page-assembly` / `per-site-build` with `reason_blocking_not_owned: owner created by issue P-draft-image-prop-wiring. Promotion criterion: Runtime owner lands when image-bearing section wiring, asset staging, and missing-source HALTs are implemented for every website-producing blueprint.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

This issue covers the framework contract that runs from the moment a design contract declares "this section is image-bearing" to the moment a page renders that section with a working `<img>`. It also covers the asset-staging convention that copies framework-shared SVG assets and project-shared photographs into the build's static-assets directory.

The contract surface spans:

- `design-create-components` - declares image-bearing components, the `image` prop shape, image variant metadata.
- `design-create-compositions` - emits composition JSON with optional `props` and `images[]` per section.
- `dev-build-astro` `phases/content-extraction` - composition-override merge applies `props` and preserves `images[]` onto the section entry.
- `dev-build-astro` `phases/media-asset-integration` - consumes a `media-manifest-v1` manifest, writes `heroImage`/`galleryImages`/`backgroundImage`, copies files to `public/images/...`, and explicitly does NOT translate raw `.spec/` paths in composition `images[]` arrays.
- `dev-build-astro` `phases/page-assembly` - spreads `{...data.sections[key]}` (CUSTOM) or `{...data[key]}` (template) into the chosen component.
- `design-bootstrap-image-slots` (satellite-network only) - emits `06-images/image-manifest.json` plus deterministic SVG logo, background, and OG-card references.
- `test-verify` - currently has no rule that asserts an image-bearing slot was resolved to a real `<img>` whose `src` exists in `public/`.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md` owns the advisory Phase Contracts row for `development-page-assembly` / `per-site-build`; promotion waits on `owner created by issue P-draft-image-prop-wiring` with `Promotion criterion: Runtime owner lands when image-bearing section wiring, asset staging, and missing-source HALTs are implemented for every website-producing blueprint.`

## Non-Goals

- This issue is not the same as `P-draft-render-image-coverage`. That issue is the verifier-side complement; this issue owns the upstream wiring + staging contract. The two issues must converge in the synthesis, but the verifier rule alone does not fix the wiring.
- No image-optimization pipeline, no responsive `srcset` work, no removal of the fallback-shape pattern.
- No new heavyweight asset pipeline. The staging step is a deterministic file copy + contract, not a new processing engine.

## Deliverables

1. A canonical, blueprint-agnostic image-wiring contract documented in `dev-build-astro/kit/contracts.md` (or a new `image-prop-wiring-contract.md` referenced from there) that resolves the per-section `image` vs `images[]` vocabulary mismatch.
2. A framework-owned step that deterministically populates the resolved section entry with the correct `image` (or `images[]`) value for every image-bearing component invocation, sourced from either the satellite-network image manifest or the website/landing-page media manifest depending on blueprint.
3. A framework-owned asset-staging step that copies shared brand assets (logos, background SVGs, OG card template) plus referenced photographs into `public/` regardless of which blueprint the project uses.
4. A verifier rule (or the explicit handoff to `P-draft-render-image-coverage`) that fails the build when an image-bearing component invocation resolves to a missing or empty image.
5. Updates to `.claude/docs/reference-index.md` for any added, renamed, or removed framework files.
6. Updates to the relevant blueprint phase ordering only if a new staging phase needs an ordered slot.

## Inputs Reviewed

- `issues/P-draft-image-prop-wiring.md` (the imported seed report).
- `.claude/docs/reference-index.md` (top-level lookup for skills, shared, docs, workflow).
- `.claude/skills/design-bootstrap-image-slots/SKILL.md`.
- `.claude/skills/design-create-components/SKILL.md` and `subroutines/build/component-construction.md`.
- `.claude/skills/dev-build-astro/SKILL.md`.
- `.claude/skills/dev-build-astro/kit/contracts.md` Sections A, D, F.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md`.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3b.
- `.claude/skills/_shared/subroutines/media/resolve-assets.md`.
- `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`.
- `.claude/workspaces/seo/blueprints/satellite-network.md`.
- Sibling planning briefs: `issues/P-draft-render-image-coverage.md`, `issues/P-draft-section-shape-alignment.md`, `issues/P-draft-canonical-local-business-sections.md`.

## Findings

### F1. The contract layer already exists, but it is one merge step short of working

`dev-build-astro/kit/contracts.md` Section F documents that composition JSON may carry an `images[]` array, and that `phases/content-extraction` Step 3b merges that array onto the structured section entry as a stable field. Page-assembly then spreads the whole entry into the component. This works in principle but breaks in practice for three reasons:

1. The composition author has to put `images[]` on every image-bearing section in every composition JSON. If they do not, no merge happens and the component renders with `image` = null. The framework has no step that auto-generates `images[]` from the design contract.
2. The composition `images[]` entries use raw `.spec/...` paths (see the contracts.md worked example with `media_path: "/.spec/shared/business/media/photos/trust-1.jpg"`). Even if preserved on the section entry, those paths do not resolve in the production build because they live outside `public/`.
3. `phases/media-asset-integration` explicitly disclaims this: "Step 4B adds manifest-driven image fields alongside any existing content in the data file. It does NOT translate raw `.spec/` paths in composition `images` arrays - that is a separate concern." That separate concern is the gap this issue closes.

### F2. The `image` vs `images[]` vocabulary mismatch is real

`design-create-components` builds components with both base and image variants and tags the image variants with `requiresImage: true` and an `imageTreatment` object. The seed report observes that components ship with `image: { src, alt }` as the prop. The contracts.md Section F worked example uses `images: [ { slot, media_path } ]` (multi-slot, photo-grid case). Both shapes are legitimate - some sections have a single hero image, some sections have a multi-image grid - but the framework does not define which shape applies when, nor does it define a single integration step that knows how to populate either one.

### F3. Asset staging is implicit and partially missing

`phases/media-asset-integration` Step 1A invokes `_shared/subroutines/media/resolve-assets` which delegates to `prep/media-asset-preparation` to copy user photos into `public/images/...`. That handles the photograph half. It does NOT handle:

- A site logo that lives at `.spec/shared/...` or hard-coded in a component default like `/logo.svg`.
- The satellite-network `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg` produced by `design-bootstrap-image-slots`.
- Background pattern SVGs from `.claude/shared/background-patterns/`.

The framework assumes those reach `public/` "somehow." For the website blueprints there is no such step; for satellite-network the bootstrap skill builds the assets next to the site state but does not stage them into the production build artifact directory either.

### F4. The contract is identical across all five blueprints; only the manifest source differs

Every website/landing-page blueprint (`local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`) and the satellite-network blueprint (`satellite-network`) terminates in `dev-build-astro`. The wiring gap is the same in all five cases. What differs is the upstream image source:

| Blueprint | Image manifest source | Asset source path |
|---|---|---|
| local-business-website | `media-manifest-v1` from `media/resolve-assets` (auto) or operator-provided | `.spec/shared/business/media/photos/` |
| ecommerce-website | same | same |
| national-brand-website | same | same |
| advertising-landing-page | same | same |
| satellite-network | `06-images/image-manifest.json` from `design-bootstrap-image-slots` | `06-images/` plus shared SVG libraries |

A correct contract names a single image-prop-wiring step that consumes whichever manifest is present, with one resolver per manifest shape if needed.

### F5. The `P-draft-render-image-coverage` sibling issue is the natural verifier counterpart

That issue already proposes the verifier rule: "every `<img>` resolves to a real file; every image-bearing component invocation has a non-null `image`." This planning brief should consume that as the verification step rather than duplicate it. Synthesis must check that the two plans agree.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md` carries an advisory row for `development-page-assembly` / `per-site-build` with `reason_blocking_not_owned: owner created by issue P-draft-image-prop-wiring. Promotion criterion: Runtime owner lands when image-bearing section wiring, asset staging, and missing-source HALTs are implemented for every website-producing blueprint.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Judge Synthesis

Pending until both consultants write independent positions plus rebuttal addendums.

## Decision

Pending synthesis.

## Detailed Checklist

### Workstream 1: Define the wiring contract

- [ ] Decide between `image: { src, alt }` (singular) and `images: [{ slot, src, alt, ...treatment }]` (multi-slot) or a hybrid (singular is sugar for `images[0]`).
- [ ] Document the decision in `.claude/skills/dev-build-astro/kit/contracts.md` (extend Section F) or in a new `image-prop-wiring-contract.md` referenced from there.
- [ ] Specify the per-blueprint manifest the contract consumes and the lookup key from composition section -> manifest entry.
- [ ] Specify the `imageTreatment` precedence (already partially documented in Step 3C of media-asset-integration) and confirm it is preserved through the new step.
- [ ] Add the contract to `.claude/skills/_shared/schemas/` if a JSON Schema is appropriate.
- [ ] Update `.claude/docs/reference-index.md` for any new contract file.

### Workstream 2: Wiring step

- [ ] Decide whether the wiring step is a new subroutine of `dev-build-astro` (for example `phases/image-prop-wiring`) or an extension of the existing `phases/media-asset-integration` Step 4B.
- [ ] The step must, for every composition section whose component is image-bearing (declared via `imageEligible: true`, `requiresImage: true`, or the resolved variant being the `-image` variant), populate the section entry with a `image` and/or `images[]` value drawn from the manifest.
- [ ] The step must translate raw `.spec/...` or `06-images/...` paths into `public/...` paths matching the staged asset location.
- [ ] The step must hold across CUSTOM pages (data shape `data.sections[key]`) and template pages (data shape `data[key]`).
- [ ] The step must respect the documented precedence: composition explicit `images[]` > manifest-derived assignment > component fallback.
- [ ] The step must emit a per-page summary into the execution log: matched, fallback, missing.
- [ ] The step must HALT with a specific code when a section the design contract marked as image-bearing has no manifest source and no composition override.
- [ ] Add fixtures under `dev-build-astro/test/...` that cover a CUSTOM page, a template page, a multi-slot grid, and a missing-source halt.

### Workstream 3: Asset staging

- [ ] Define a canonical asset-staging step that copies into `public/`:
  - User photographs from `media_path` (already covered via `prep/media-asset-preparation`, confirm parity).
  - Site logo, background SVG, OG-card template from `06-images/` when the satellite-network blueprint is active.
  - Shared brand assets from `.spec/shared/<convention>/` for the website/landing-page blueprints when components reference them by default path.
- [ ] Decide whether the staging step is a new subroutine of `dev-build-astro` (for example `phases/asset-staging`) or an extension of `prep/media-asset-preparation`.
- [ ] The step must be idempotent (re-running it must produce identical output) and must record a manifest of staged paths in the execution log.
- [ ] The step must HALT with a specific code when a referenced asset does not exist at its source path.

### Workstream 4: Blueprint integration

- [ ] Place the new wiring step in every blueprint that runs `dev-build-astro`, after content-extraction and before page-assembly.
- [ ] Place the asset-staging step in every blueprint that runs `dev-build-astro`, before the new wiring step.
- [ ] Update the five blueprint phase orderings: `local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`, `satellite-network`.
- [ ] Confirm the satellite-network blueprint's existing `design-bootstrap-image-slots` phase emits the manifest shape the new step consumes; if a shim is needed, document it in the bootstrap skill rather than the wiring step.

### Workstream 5: Verifier alignment

- [ ] Reconcile with the planning brief at `issues/P-draft-render-image-coverage.md`. The verifier rule must assert the new contract.
- [ ] If the two issues are merged at synthesis time, document that decision. If they remain separate, document the explicit handoff.

### Workstream 6: Documentation and tests

- [ ] Update `.claude/docs/framework-overview.md` if image wiring becomes a named concept.
- [ ] Update `.claude/skills/design-create-components/kit/contracts.md` (or library docs) to clarify the prop shape the contract demands of new components.
- [ ] Add or extend fixtures under each touched skill's `test/` directory.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` per the framework-verify checklist.
- [ ] Update `.claude/docs/reference-index.md` for every added, renamed, or removed file.

## Acceptance Criteria

- A project run through any of the five blueprints (`local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`, `satellite-network`) renders every image-bearing component invocation with a working `<img>`, with zero hand-edits to page templates or composition JSON beyond authoring content.
- Removing or renaming a manifest entry (image manifest for satellite-network, media manifest for the others) produces a deterministic HALT or verifier failure - never a silent fallback to the dark-rectangle shape.
- Shared brand assets (logo, background SVG, OG-card template) reach `public/` through a documented framework step, regardless of blueprint.
- The wiring step is idempotent and produces identical output on re-run when inputs are unchanged.
- `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` all pass on the framework after the change.
- The seeded consumer project, replayed against the updated framework, no longer needs any hand-edits to page templates to ship images.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Done Means

- The contract, the wiring step, and the asset-staging step are committed and documented.
- The five blueprints are updated and re-verifiable.
- The reference index is in sync.
- `P-draft-render-image-coverage` has been either merged into this plan or has an explicit handoff that names the new contract.
- The seeded report's symptom no longer reproduces on a fresh run of the same blueprint.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`, `development-page-assembly` / `per-site-build`, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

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
- `.claude/skills/_shared/subroutines/media/resolve-assets.md`
- `.claude/skills/test-verify/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/phase-lifecycle.md`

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

- `dev-build-astro/kit/contracts.md` Section F documents `images[]` as the per-section image shape, but the seed report and `design-create-components` documentation talk about `image: { src, alt }` (singular). The framework does not pick one canonically. Resolution candidate: declare `images[]` as the storage shape on the section entry, with `image` being a derived alias when `images.length === 1`. To be confirmed in synthesis.
- `phases/media-asset-integration` Step 4B explicitly excludes "translation of raw `.spec/` paths in composition `images` arrays" as a separate concern, while `phases/content-extraction` Step 3b preserves those raw paths on the entry. The two contracts together produce a section entry with a `.spec/...` path that the browser cannot fetch. This is the central wiring tension.
- `design-bootstrap-image-slots` is documented in `reference-index.md` as workspace `seo`-scoped, but its outputs would need to be reachable by `dev-build-astro` for the satellite-network branch of this contract. Confirm whether the bootstrap-step output path is in the dev skill's input contract.

## Addendum Log

- 2026-05-20: Created from `issues/P-draft-image-prop-wiring.md` via portable seed import. Generalized the seed (which named only local-business-website) to all five blueprints that terminate in `dev-build-astro`. Recorded framework-anchor citations and doc/code tensions.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

