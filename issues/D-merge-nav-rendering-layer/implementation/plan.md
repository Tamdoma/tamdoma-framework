# Implementation Plan: Nav Rendering Layer

## Inherited Intent Snapshot

**Requested change:** Materialize the canonical typed-header rendering layer, the typed mobile-nav companion, the design-token-driven panel idiom, the a11y contract, and the render-time verifier so every website-development blueprint produces a built Astro site whose header honors `navigation-spec-v1` end-to-end.

**Execution outcome sought:** After implementation, a consumer running any of `local-business-website`, `national-brand-website`, `ecommerce-website`, or `advertising-landing-page` against a populated `_navigation-spec.json` builds a `dist/` whose HTML contains panel markers for every `type: 'mega-menu' | 'dropdown'` item; the framework's `nav-render-coverage` verifier passes; `framework:verify` is green; and the documentation index reflects every added or changed file.

**Why this implementation matters now:** Planning resolved the contract gap (schema is honored at design-time gates but not at render time) and the consultant forks (placement, dispatch strategy, verifier shape). Execution is the only step left before consumers stop rebuilding the header per project.

**Constraints and exclusions:**
- No new UI library or animation library dependency.
- No edits to `navigation-spec-v1`.
- No replacement of existing HALT gates (`MISSING_NAV_SPEC`, `NAV_COVERAGE_FAILED`, `NAV_PARITY_DRIFT`).
- Svelte islands are not permitted for panel open/close — CSS plus inline ARIA `<script>` only.
- The renderer and verifier must be wired uniformly across every website-development blueprint that produces an Astro header.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: place the typed-header template inside `dev-build-astro/kit/`, place the contract inside `dev-build-astro/libraries/typed-nav-rendering.md`, and add one new `test-verify` subroutine rather than fan out across multiple verifier files.

**Execution trigger:** Planning synthesis is complete, the issue root is `I-ready-...`, and both implementation consultant files contain substantive independent positions plus substantive rebuttal addendums culminating in an implementation synthesis.

## Implementation Scope

- New: `.claude/skills/dev-build-astro/kit/typed-header.astro`.
- New: `.claude/skills/dev-build-astro/kit/typed-mobile-nav.astro`.
- New: `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`.
- New: `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`.
- Edited: `.claude/skills/dev-build-astro/SKILL.md` (Universal Rules row referencing the new library).
- Edited: `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (header generation points at the canonical typed template).
- Edited: `.claude/skills/dev-build-astro/libraries/islands-patterns.md` (cross-reference to the new library for completeness).
- Edited: `.claude/skills/test-verify/SKILL.md` (advertised subroutine list update if applicable).
- Edited: `.claude/skills/design-create-components/kit/contracts.md` and `.claude/skills/design-create-components/SKILL.md` (cross-reference the new render-time contract; do not duplicate it).
- Edited: each of the four website-development blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`) — add the post-build `nav-render-verify` phase wired to `test-verify` with `subroutines: [verify/nav-render-coverage]`. Skip and document the landing-page blueprint if it does not consume a typed-nav header.
- Edited: `.claude/docs/reference-index.md` — add rows for every new file and update related-docs columns for affected existing files.
- Edited: `.claude/docs/validation.md` — list the new verifier alongside existing nav-pipeline HALT codes.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` owns the advisory Phase Contracts row for `development-render-verify`; promotion waits on `owner created by issue P-draft-nav-rendering-layer` with `Promotion criterion: Runtime owner lands when the typed header/mobile-nav renderer and `nav-render-coverage` verifier are wired into every website-development blueprint.`

## Non-Goals

- Editing the `navigation-spec-v1` schema.
- Replacing any of the existing nav-pipeline HALT gates.
- Producing a JS-driven dropdown or adding a Svelte island for panel open/close.
- Generating a separate mobile data source.
- Touching unrelated blueprints (satellite-network, pitch, technical-seo, backlink-portfolio-audit).

## Deliverables

- The new kit templates, the new library contract, the new verifier subroutine, and the blueprint wiring all merged into `main`.
- A regression-clean run of `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.
- A documented manual smoke recipe in the new library that a consumer can use to confirm the renderer end-to-end.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Renderer drift between Strategy A (standalone components) and Strategy B (inline dispatch).** Mitigation: the new library prescribes a single hybrid path — dispatch on `item.type` first, then mount the named `comp-dropdown-*` / `comp-mega-menu-*` Astro component when `_component-map.json` lists it, otherwise render the typed shape inline.
- **Verifier false positives on consumers using the legacy flat-fallback path.** Mitigation: the verifier reads the upstream `_navigation-spec.json` and exits PASS when the spec is absent or empty; it only enforces typed items it actually sees in the spec.
- **Blueprint wiring drift across the four blueprints.** Mitigation: write the wiring once, paste-in identically, regression-check each blueprint.
- **`prefers-reduced-motion` rule getting silently overridden by consumer CSS.** Mitigation: define the rule against a design-token-named transition variable so it composes with the consumer's design system rather than fighting it.

## Ordered Execution Structure

1. **Read planning anchors.** Re-read `planning/plan.md` and the framework anchors it cites. Confirm the synthesized plan still matches the live framework surfaces.
2. **Write `libraries/typed-nav-rendering.md`.** Document the renderer contract, the panel idiom, the a11y contract, and the verifier's marker grammar.
3. **Write `kit/typed-header.astro`.** Implement the dispatch-on-`item.type` template with hybrid (mount-or-inline) strategy and the documented marker attributes.
4. **Write `kit/typed-mobile-nav.astro`.** Implement the `<details>/<summary>` accordion template that reads the same typed data and respects `mobile.strategy`.
5. **Edit `dev-build-astro/SKILL.md`.** Add the Universal Rules row.
6. **Edit `dev-build-astro/subroutines/phases/whole-skill-default.md`.** Point header generation at the canonical template.
7. **Edit `dev-build-astro/libraries/islands-patterns.md`.** Add a single cross-reference sentence to the new library (no duplicate policy).
8. **Edit `design-create-components/kit/contracts.md` and `design-create-components/SKILL.md`.** Cross-reference the new render-time contract from the existing Navigation Coverage Contract section.
9. **Write `test-verify/subroutines/verify/nav-render-coverage.md`.** Implement the read-spec → grep-dist verifier with explicit PASS / FAIL citations.
10. **Edit `test-verify/SKILL.md`.** Add the new subroutine to any advertised list.
11. **Edit the four website-development blueprints.** Insert the `nav-render-verify` phase identically.
12. **Edit `.claude/docs/reference-index.md`.** Add rows for every new file; update related-docs columns where they touch existing entries.
13. **Edit `.claude/docs/validation.md`.** List the new verifier alongside `NAV_PARITY_DRIFT`, `NAV_COVERAGE_FAILED`, `MISSING_NAV_SPEC`.
14. **Run verifiers.** `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
15. **Hand off to `check-issue`.** Rename root to `C-ready-nav-rendering-layer`.

## Review Addendum

(Populated during single-rebuttal round and synthesis.)

## Regression Checklist

- [ ] `composition-validator` still HALTs with `MISSING_NAV_SPEC` when `navigation.md` exists and `_navigation-spec.json` does not.
- [ ] `design-create-components/gap-analysis` still HALTs with `NAV_COVERAGE_FAILED` when typed nav items have no component coverage.
- [ ] `dev-build-astro/component-library-analysis` still HALTs (strict mode) with `NAV_COVERAGE_FAILED` when neither Strategy A nor Strategy B is present.
- [ ] `dev-build-astro/content-extraction` still HALTs with `NAV_PARITY_DRIFT` when the typed structure does not survive into `navigation.json`.
- [ ] Legacy flat-fallback consumers (no `_navigation-spec.json`, `allow_flat_navigation_fallback: true`) still build cleanly with no false `nav-render-coverage` failure.
- [ ] `pattern-layout-template.astro` still contains `<header class="site-header" transition:persist="header">`.
- [ ] The four edited blueprints still validate against `.claude/schemas/blueprint.schema.yaml`.
- [ ] `framework:verify` passes.

- [ ] Phase Contracts refresh literals remain present in this implementation brief: enforced_by: test-verify, blocks_at_kind: verification-phase, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, meta-skill upkeep gate meta-update-skill-subroutines.

## Rollout Notes

- No schema version bump.
- No migration script.
- Consumers running any website-development blueprint pick up the new renderer automatically on the next `framework-fetchmerge`.
- The verifier is additive; consumers without `_navigation-spec.json` see no behavioral change.

## Done Means

- Every file in `## Implementation Scope` is created or updated.
- The regression checklist is green.
- `framework:verify` is green.
- The reference-index audit at merge time is clean.
- Both implementation consultants have a substantive independent position plus a substantive rebuttal addendum and `plan.md` has been synthesized.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `development-render-verify`, `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/libraries/islands-patterns.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

### Principles

- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-test.md`

### Root Artifacts

- `package.json` (only if a new verification script gets added; default expectation is no change).

## Doc/Code Tensions

- Inherited from `planning/plan.md`. None observed during the implementation grounding pass beyond those already recorded in the planning brief.

## Addendum Log

- 2026-05-20 — Seeded implementation skeleton from `planning/plan.md`. Execution structure ordered, no edits performed yet.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

