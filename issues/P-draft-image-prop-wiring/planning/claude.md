# Position

The framework already builds 80% of the image pipeline. The remaining 20% is a single missing join step: a deterministic mapping from "this section is image-bearing per the design contract" to "this section entry has a resolved, staged-asset-pointing image value" - applied uniformly across every blueprint that terminates in `dev-build-astro`. The seed report frames this as four separate gaps (wiring missing, prop-wiring template incomplete, asset-staging missing, manifest contract undefined). I read it as one structural gap: the framework has a manifest layer (`media-manifest-v1` and `image-manifest.json`), a content-merge layer (composition `images[]` merged by Step 3b), and an asset-copy layer (`prep/media-asset-preparation`), but no connective layer that joins them together into the per-section prop the components actually consume.

The fix is not to invent new contracts. The fix is to (a) declare `images[]` (already documented in `dev-build-astro/kit/contracts.md` Section F) as the single canonical storage shape on every image-bearing section entry, (b) add one new blueprint-agnostic `phases/image-prop-wiring` subroutine to `dev-build-astro` that joins the existing manifest with the resolved composition entries, and (c) promote asset staging from "implicit work inside `media-asset-integration` Step 1A" to a first-class `phases/asset-staging` subroutine so logo, background, OG-card, and photo assets all reach `public/` through the same idempotent contract. `design-bootstrap-image-slots` adapts its `image-manifest.json` output to the `media-manifest-v1` schema so the new wiring step has one input shape, not two.

This holds across all five blueprints that consume `dev-build-astro`: `local-business-website`, `ecommerce-website`, `national-brand-website`, `advertising-landing-page`, `satellite-network`. The contract is identical in every blueprint; only the manifest producer upstream differs.

# Recommended Direction

## 1. Lock `images[]` as the canonical storage shape on every section entry

`dev-build-astro/kit/contracts.md` Section F already documents `images[]` as a stable structured field on the section entry, preserved by `phases/content-extraction` Step 3b. The seed report's `image: { src, alt }` is the component-side prop signature, not the data-file shape. Resolve the vocabulary mismatch by:

- Declaring `entry.images` (array) as the storage shape. Each entry: `{ slot: string, src: string, alt: string, treatment?: ImageTreatment }`.
- Declaring `entry.image` (singular) as a derived alias equal to `entry.images[0]` when present. Page-assembly spreads the entire entry into the component via `{...data.sections[key]}`, so components that take `image` and components that take `images[]` both receive what they need with no additional ceremony.
- For single-image components (most heroes, CTA banners, owner photos), composition JSON authors and the new wiring step both write a one-entry `images[]` array. The component reads `image` (alias) without knowing the storage shape.

This is the smallest vocabulary change that closes the seed's `image` vs `images[]` gap without forcing `design-create-components` to rewrite its prop conventions.

## 2. Add `phases/image-prop-wiring` to `dev-build-astro`

A new subroutine with one job: walk every page's resolved composition, find every section whose component is image-bearing, and populate `entry.images[]` from the manifest. Process:

1. Build a list of `(page, section)` pairs where the section's component carries `requiresImage: true` (from `_component-map.json` image variants) or `imageEligible: true` and the resolved composition picks the image variant, or where the composition section itself includes a non-empty `images[]` array (composition author intent).
2. For each pair, resolve `images[]` from:
   - Composition explicit `images[]` if present (highest precedence; matches Section F precedence rule).
   - Manifest assignment otherwise. Manifest source resolution:
     - Website + landing-page blueprints: `media-manifest-v1` produced by `phases/media-asset-integration` (already runs upstream).
     - Satellite-network blueprint: `06-images/image-manifest.json` produced by `design-bootstrap-image-slots`, normalized to `media-manifest-v1` shape during that skill's emit step (see point 4).
   - Component fallback dark-rectangle styling otherwise, only when the manifest explicitly declares `needs_photography: true` for the slot. Any other absence is a HALT.
3. Translate raw `.spec/...` or `06-images/...` paths into `public/...` paths matching the asset-staging step's destination convention.
4. Write back to `entry.images[]` on the section entry in `src/data/...`.
5. Emit a per-page summary into the execution log: matched, fallback (needs_photography), missing (halt).

Placement in blueprint phase order: after `phases/content-extraction` (which produces the section entries with composition overrides merged), after `phases/media-asset-integration` (which builds and validates the manifest), and before `phases/page-assembly` (which renders).

## 3. Promote asset staging to `phases/asset-staging`

`prep/media-asset-preparation` already copies user photos to `public/images/...`. Promote that capability to a first-class `phases/asset-staging` subroutine whose contract takes a list of `{ source, target, kind }` and copies each pair into `public/`, with:

- Idempotency: re-running with unchanged inputs produces a byte-identical `public/` tree.
- Security: inherit the existing prep security rules (path boundary checks, symlink rejection, extension allowlist).
- HALT codes: `MISSING_ASSET` if the source path does not exist, `STAGING_COLLISION` if two source paths target the same `public/` destination with different content.
- Sources:
  - User photographs: `.spec/shared/business/media/photos/...` (all five blueprints). Already handled by current prep.
  - Site logo, background SVG, OG-card template: from `06-images/...` for satellite-network, from a documented `.spec/shared/<convention>/...` location for the website + landing-page blueprints.
  - Shared brand assets referenced by component defaults (the seed report's hard-coded `/logo.svg` case).

Placement: before `phases/image-prop-wiring`, after `phases/media-asset-integration`. The current `Step 1A` self-invocation inside `media-asset-integration` becomes a no-op once `phases/asset-staging` is the canonical lane, but the existing self-invocation stays in place for backwards compatibility during the migration.

## 4. Normalize `design-bootstrap-image-slots` output to `media-manifest-v1`

The satellite-network bootstrap skill currently emits its own `image-manifest.json`. Have it also emit (or rename) its output as a `media-manifest-v1`-shaped file that `phases/image-prop-wiring` consumes uniformly. This is a contract adapter, not a rewrite - the bootstrap step still owns SVG generation and slot rules; only the manifest filename / schema label changes. Net effect: the wiring step has one input shape regardless of blueprint.

## 5. Blueprint integration

Add `phases/image-prop-wiring` and `phases/asset-staging` to all five blueprints:

- `local-business-website`, `ecommerce-website`, `national-brand-website`: insert both phases between the current `development-content-extraction` and `development-page-assembly` phases.
- `advertising-landing-page`: same placement.
- `satellite-network`: same placement, with the implicit understanding that `design-bootstrap-image-slots` is the manifest producer for this branch.

The blueprint integration is intentionally additive. Existing blueprint phases keep their names and order; the two new phases insert between content-extraction and page-assembly.

## 6. Verifier alignment with `P-draft-render-image-coverage`

The sibling planning brief at `issues/P-draft-render-image-coverage.md` proposes the verifier rule. Synthesis must reconcile the two issues so the verifier asserts exactly the contract this issue defines: every image-bearing component invocation has a resolved `images[0]` whose `src` exists in `public/`. My recommendation is to keep the issues separate (each has a different surface to touch) but have the implementation phase of this issue produce the verifier contract spec, and have `P-draft-render-image-coverage` consume that spec.

# Risks

| risk | severity | owner |
|---|---|---|
| Existing satellite-network sites have an `image-manifest.json` shape that diverges from `media-manifest-v1`. Normalization may break the existing PBN audit chain. | High. Mitigate by writing both files during a deprecation window. | `design-bootstrap-image-slots`, `test-audit-pbn-network` |
| Components currently accept `image: { src, alt }` (singular). The alias rule has to be visible and tested or future components will skip writing `images[]` and only set `image`. | Medium. Mitigate by adding a `verify-image-prop-shape` rule that fails when a component invocation receives `image` but no `images[]`. | `dev-build-astro/kit/contracts.md`, verifier |
| Asset-staging staging step may collide with existing project-local `public/` content. | Medium. Mitigate with `STAGING_COLLISION` HALT and an idempotent target-path convention. | `phases/asset-staging` |
| Composition authors currently put `images[]` arrays on composition sections by hand. The new wiring step takes ownership of that field; precedence must put author intent first or those existing compositions silently change. | Medium. Mitigate by preserving the documented precedence "composition explicit > manifest > component fallback" exactly as it appears in `dev-build-astro/kit/contracts.md` Section F. | `phases/image-prop-wiring` |
| `media-asset-integration` and `phases/image-prop-wiring` overlap in responsibility during the transition. | Low. Mitigate with explicit boundary docs: media-asset-integration owns top-level `heroImage` / `galleryImages` / `backgroundImage` (legacy data shape) and `phases/image-prop-wiring` owns per-section `images[]`. The legacy fields can be deprecated later. | `dev-build-astro/SKILL.md`, both subroutine files |
| Five blueprint edits must land atomically. | Low. Mitigate by landing all five edits in the same implementation PR. | implementation phase |

# Simpler Alternative

Skip the new wiring subroutine. Instead, extend `phases/media-asset-integration` Step 4B to also write `images[]` onto every image-bearing section entry it already touches. Then drop the seed report's separate asset-staging step request and let `prep/media-asset-preparation` continue owning copies, just expanded to copy from a broader set of source paths.

This is one fewer subroutine and one fewer blueprint edit. Drawbacks: `media-asset-integration` keeps growing and its documented exclusion ("Step 4B does NOT translate raw `.spec/` paths in composition `images` arrays - that is a separate concern") gets contradicted by inlining that translation. The separation in my recommended direction reflects real responsibility boundaries; the simpler alternative collapses them.

I recommend the multi-subroutine direction. The simpler alternative is the fallback if synthesis decides separation is over-engineering for the current consumer base.

# Checklist

## Workstream 1: Contract documentation

- [ ] Extend `dev-build-astro/kit/contracts.md` Section F to declare `entry.images` as the canonical per-section storage shape with `entry.image = entry.images[0]` as the derived alias.
- [ ] Document the `ImageTreatment` shape on each `images[]` entry and the precedence rules: composition explicit > manifest assignment > component fallback.
- [ ] Add a worked example showing one CUSTOM page and one template page receiving images.
- [ ] Update `design-create-components/kit/contracts.md` (or its libraries) to clarify that new image-bearing components MUST consume `images[]` (with `image` accepted as alias for back-compat).
- [ ] Update `.claude/docs/reference-index.md` for any new contract file.

## Workstream 2: `phases/image-prop-wiring` subroutine

- [ ] Create `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` with the per-section join logic described in section 2 above.
- [ ] Register the subroutine in `dev-build-astro/SKILL.md`.
- [ ] Add fixtures covering CUSTOM single-image, CUSTOM multi-slot grid, template-page single-image, manifest-missing HALT, `needs_photography: true` fallback, and composition-explicit-wins precedence.
- [ ] Add execution-log shape documentation.

## Workstream 3: `phases/asset-staging` subroutine

- [ ] Create `.claude/skills/dev-build-astro/subroutines/phases/asset-staging.md`.
- [ ] Define the input contract: list of `{ source, target, kind }` plus per-blueprint defaults (logo, background, OG-card, photos).
- [ ] Reuse `_shared/subroutines/prep/media-asset-preparation` for the security primitives.
- [ ] Add HALT codes `MISSING_ASSET` and `STAGING_COLLISION`.
- [ ] Add fixtures for each blueprint's default staging set.

## Workstream 4: `design-bootstrap-image-slots` adapter

- [ ] Extend `design-bootstrap-image-slots/SKILL.md` Step 5 to also emit a `media-manifest-v1`-shaped manifest at the canonical path that `dev-build-astro` consumes.
- [ ] Keep the existing `image-manifest.json` for the satellite-network audit chain during a deprecation window.
- [ ] Document the dual-emit in the bootstrap skill's contracts.

## Workstream 5: Blueprint phase ordering

- [ ] Edit `.claude/workspaces/website/blueprints/local-business-website.md` to insert `phases/asset-staging` and `phases/image-prop-wiring` between `development-content-extraction` and `development-page-assembly`.
- [ ] Same for `ecommerce-website.md`.
- [ ] Same for `national-brand-website.md`.
- [ ] Same for `advertising-landing-page.md`.
- [ ] Same for `satellite-network.md`.

## Workstream 6: Verifier handoff

- [ ] Cross-reference `issues/P-draft-render-image-coverage.md` and confirm in synthesis whether to merge or keep separate.
- [ ] If kept separate, write the verifier contract spec (matching the new `entry.images[]` shape) and link it from both planning briefs.
- [ ] If merged, fold the verifier work into this issue's implementation plan as Workstream 7.

## Workstream 7: Framework verification

- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
- [ ] Confirm `test-audit-pbn-network` still passes against the satellite-network blueprint after `design-bootstrap-image-slots` dual-emit lands.
- [ ] Confirm `.claude/docs/reference-index.md` is in sync per the docs index audit gate.

## Workstream 8: Migration record

- [ ] Add a deprecation note in `media-asset-integration` Step 4B explaining the boundary with `phases/image-prop-wiring` and a removal date for the legacy `heroImage`/`galleryImages`/`backgroundImage` top-level fields (or keep them indefinitely if that turns out to be cheaper).
- [ ] Add an addendum entry to this issue's `planning/plan.md` and `implementation/plan.md` capturing the migration plan.

## Rebuttal Addendum

Pending. Will be written after Codex's independent planning position exists. The rebuttal will respond only to Codex's independent position, not to any future rebuttal Codex writes against this position.

## Addendum Log

- 2026-05-20: Initial independent planning position written. Grounded in `dev-build-astro/kit/contracts.md` Section F (canonical `images[]` storage), `phases/content-extraction` Step 3b (composition-override merge), `phases/media-asset-integration` Step 1A and Step 4B (existing manifest + explicit exclusion), `design-bootstrap-image-slots/SKILL.md` (satellite-network manifest producer), and the five blueprint files that terminate in `dev-build-astro`.
