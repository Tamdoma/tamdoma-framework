# Planning Plan: Nav Rendering Layer

## User Intent Snapshot

**Requested change:** Make the framework's canonical site header actually honor the `navigation-spec-v1` schema it ships. When a top-level nav item declares `type: 'mega-menu' | 'dropdown' | 'cta' | 'link'`, the rendered Astro header (and its mobile companion) must dispatch on `item.type` and emit the appropriate panel shape — not collapse every item to a flat link. Make this universal across every website-development blueprint that ships an Astro header (local-business, national-brand, ecommerce, advertising landing page), not just the local-business website blueprint.

**Outcome sought:** A consumer project running any website-development blueprint with a populated `_navigation-spec.json` produces a built Astro site whose `Header.astro` and `MobileNav.astro` render mega-menu panels, dropdown groups, CTA buttons, and flat links based purely on `item.type` and the spec's `categories[]`, `groups[]`, `featured`, `headerHref`, and `headerClickable` fields. Crawlers see panel HTML server-rendered; keyboard users can open and dismiss panels; `prefers-reduced-motion` is honored; the mobile view collapses the same data into accordions from the same data source.

**Why this matters now:** Two halves of the `navigation-spec-v1` contract — schema definition and schema rendering — are framework-owned, but only one half is implemented. The producer (`design-create-compositions`) emits typed navigation; the design-time coverage gate (`design-create-components` `NAV_COVERAGE_FAILED`) demands standalone nav components; the dev step (`dev-build-astro/content-extraction`) preserves the typed JSON with `NAV_PARITY_DRIFT`. After that pipeline runs, the runtime header silently collapses everything back to flat links because the framework ships no canonical typed-header Astro implementation and no end-to-end render-time gate. Consumers rebuild the renderer per project, drift accumulates, and the design-time gates become false confidence. Every website-development blueprint inherits the same gap.

**Constraints and exclusions:**
- No new UI library dependency (no headless UI, no Radix, no Floating UI).
- The fix lives in canonical component templates plus design-token CSS plus a minimal inline `<script>` for ARIA and Escape behavior.
- `navigation-spec-v1` is not edited; the schema is already correct.
- The flat top-row layout is preserved as the always-visible surface — only the panel rendering is added.
- No client-side framework or animation library for panel open/close. Svelte islands are reserved for genuine JS-dependent interactivity (search, forms) per `dev-build-astro/libraries/islands-patterns.md`, not for CSS-doable hover and focus.
- Applies uniformly to every website-development blueprint that produces an Astro header: `local-business-website`, `national-brand-website`, `ecommerce-website`, and `advertising-landing-page`.

**Decision trigger:** Both planning consultant files contain substantive independent positions plus substantive rebuttal addendums, and a synthesized `plan.md` resolves any real fork before execution begins.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` carries an advisory row for `development-render-verify` with `reason_blocking_not_owned: owner created by issue P-draft-nav-rendering-layer. Promotion criterion: Runtime owner lands when the typed header/mobile-nav renderer and `nav-render-coverage` verifier are wired into every website-development blueprint.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, and evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

- Specify and ship a canonical Astro header rendering layer that dispatches on `item.type` from the typed `navigation.json` (derived in `dev-build-astro/content-extraction` from `_navigation-spec.json`).
- Specify and ship the canonical Astro mobile-nav rendering layer that consumes the same data and collapses panels into accordions.
- Specify the design-token-driven visual idiom (positioning, color, spacing, transition) for mega-menu and dropdown panels at the framework level, parameterized so each consumer's design system feeds it.
- Specify the keyboard, focus, ARIA, and reduced-motion behavior once, at the framework level.
- Add a render-time verifier rule so that nav data declaring `type: 'mega-menu' | 'dropdown'` produces panel structure in the built HTML.
- Generalize the spec so every website-development blueprint inherits the renderer, not only `local-business-website`.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` owns the advisory Phase Contracts row for `development-render-verify`; promotion waits on `owner created by issue P-draft-nav-rendering-layer` with `Promotion criterion: Runtime owner lands when the typed header/mobile-nav renderer and `nav-render-coverage` verifier are wired into every website-development blueprint.`

## Non-Goals

- Editing the `navigation-spec-v1` schema (no new fields, no renames).
- Replacing or rewriting the design-time `NAV_COVERAGE_FAILED` gate in `design-create-components` — it stays.
- Replacing or rewriting `dev-build-astro/content-extraction`'s `NAV_PARITY_DRIFT` gate — it stays.
- Adding a UI library or animation library.
- Shipping a JS-driven dropdown — CSS handles open/close via `:hover` + `:focus-within`, JS only sets ARIA state and closes on `Escape`.
- Changing how `_navigation-spec.json` is produced (still owned by `design-create-compositions`).
- Producing a separate mobile-only data source.

## Deliverables

1. **Canonical Astro header template** under `.claude/skills/dev-build-astro/` (kit or libraries) that consumes the typed `navigation.json` and dispatches on `item.type`. Imports `comp-dropdown-*` and `comp-mega-menu-*` Astro components where the component library has produced them; falls back to inline rendering of the typed shape when the component library has not.
2. **Canonical Astro mobile-nav template** that consumes the same typed `navigation.json` and uses `<details>/<summary>` accordion semantics for nested panels.
3. **Framework-owned panel idiom** specified in `dev-build-astro/libraries/islands-patterns.md` (or a new sibling library) covering positioning, color tokens, spacing tokens, transition tokens, and the `prefers-reduced-motion` rule.
4. **Framework-owned a11y rule** in the same library covering `focus-within` open, `Escape` close, `aria-expanded` toggling, and focus management on panel open/close.
5. **Render-time verifier subroutine** under `.claude/skills/test-verify/subroutines/verify/` (e.g., `nav-render-coverage.md`) that grep-checks the built HTML for panel markers whenever `_navigation-spec.json` declares typed items. Wired into every website-development blueprint's verification phase that follows `dev-build-astro` execution.
6. **Blueprint wiring** in `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, and `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` to add the verifier phase and any required subroutine reference list updates.
7. **Reference-index updates** in `.claude/docs/reference-index.md` for every framework file added, renamed, or materially changed.

## Inputs Reviewed

- Seed report (this file's source): `issues/P-draft-nav-rendering-layer.md` (now migrated; retained reference only).
- `.claude/skills/design-create-compositions/kit/contracts.md` — `navigation-spec-v1` schema with desktop `type` discriminator (`link | cta | mega-menu | dropdown`), `groups[]`, `categories[]`, `featured`, `headerClickable`, mobile `strategy`, footer `columns[]`, validation rules.
- `.claude/skills/design-create-compositions/SKILL.md` — production contract for `_navigation-spec.json` (mandatory when `navigation.md` exists; HALT otherwise).
- `.claude/skills/design-create-components/SKILL.md` — canonical component library skill; the standalone-principle rule and Navigation Coverage Contract.
- `.claude/skills/design-create-components/kit/contracts.md` — Navigation Coverage Contract (HALT on `NAV_COVERAGE_FAILED`); standalone principle that requires `comp-dropdown-*`, `comp-mega-menu-*`, and `comp-mobile-nav` as independent entries rather than embedded inside `comp-header`.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — Step 3.5 "Navigation Coverage Check" and the `NAV_COVERAGE_FAILED` HALT.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — IA navigation-originated components (`source: ia`) build instructions: CSS `:hover`/`:focus-within` for desktop, `<details>/<summary>` for mobile, design-token spacing/typography.
- `.claude/skills/dev-build-astro/SKILL.md` — optional `composition_maps_path` and `component_library_path` inputs; consumption boundary for the typed nav data.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` — Step 2.5 "Navigation Structure Extraction" and Step 1.6 "Verify Navigation Parity" with the `NAV_PARITY_DRIFT` HALT; legacy flat-fallback path is opt-in only.
- `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md` — Step 3 "Navigation hierarchy coverage" (Strategy A standalone vs. Strategy B embedded) and `NAV_COVERAGE_FAILED` strict-mode HALT.
- `.claude/skills/dev-build-astro/libraries/islands-patterns.md` — explicit rule that nav dropdowns/mega-menus stay static (CSS only), islands reserved for genuine JS-dependent interactivity.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — the framework's Astro layout template containing `<header class="site-header">`.
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`, `render-coverage.md` — existing verifier shape and PASS/FAIL conventions.
- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — every website-development blueprint that today consumes the typed-nav pipeline.
- `.claude/docs/reference-index.md` — required pre-merge audit map.

## Findings

1. **The typed-nav pipeline is intact up to the build boundary, then collapses.** `design-create-compositions` produces `_navigation-spec.json` with discriminated `type`, `categories[]`, `groups[]`, `featured`, `headerClickable`. `design-create-components` HALTs on `NAV_COVERAGE_FAILED` if standalone `comp-dropdown-*` / `comp-mega-menu-*` / `comp-mobile-nav` components are absent from the library. `dev-build-astro/content-extraction` HALTs on `NAV_PARITY_DRIFT` if the typed structure is flattened on its way to `src/data/shared/navigation.json`. After that, the framework does not ship a canonical Astro template that reads `type` and dispatches. The two halves of the contract — schema definition and schema rendering — are both framework-owned, but only the schema half plus design-time coverage are implemented.

2. **`comp-header` terminology divergence.** The seed report calls the component `comp-site-header`. The framework's actual term is `comp-header` (or `comp-header-main` in composition examples). All artifacts in this issue use the framework's canonical term `comp-header` / `comp-header-main` and the existing standalone-principle wiring of `comp-dropdown-*`, `comp-mega-menu-*`, and `comp-mobile-nav`.

3. **The standalone principle already exists at the component layer; it is unenforced at the render layer.** `design-create-components/kit/contracts.md` says: "Navigation dropdown/mega-menu components are shown as standalone `comp-*` entries, not embedded inside `comp-header`." `dev-build-astro/component-library-analysis.md` accepts either Strategy A (standalone nav components wired into the header) or Strategy B (embedded hierarchical markup inside the header). Neither side enforces that the built HTML actually contains the panels.

4. **The renderer must dispatch on `item.type`, not on file presence.** The contract has four discriminator values: `link`, `cta`, `dropdown`, `mega-menu`. The renderer's job is to pick the right rendered shape per item. The component-library Strategy A path is one valid implementation (mount the `comp-dropdown-*` / `comp-mega-menu-*` Astro components) and the Strategy B path is another (render the typed shape inline). Both must produce server-rendered panel HTML.

5. **CSS handles open/close; JS handles ARIA and Escape only.** The framework's islands-patterns library already states explicitly that navigation dropdowns and mega-menus stay static and use CSS `:hover`/`:focus-within` for desktop visibility plus `<details>/`<summary>` for mobile. JS islands are reserved for genuine JS-dependent interactivity. The canonical header inherits that rule.

6. **`prefers-reduced-motion` is a framework-level requirement.** The motion-design sibling issue (`P-draft-design-system-motion`) sets the precedent. Panel transitions must be disabled when the user prefers reduced motion. This is a one-line CSS rule against a design-token transition variable, not a runtime decision.

7. **Render verification is the missing fifth gate.** The pipeline currently has four gates: `MISSING_NAV_SPEC` (compositions), `NAV_COVERAGE_FAILED` (design-create-components and dev-build-astro/component-library-analysis), `NAV_PARITY_DRIFT` (dev-build-astro/content-extraction). The proposed `nav-render-coverage` verifier is the fifth gate: it confirms the rendered HTML at `dist/` contains panel markers (e.g., element with a documented marker class, attribute, or role) for every typed item in `_navigation-spec.json`. Without it, the design-time coverage gate is false confidence.

8. **Blueprint applicability spans four blueprints.** All three website-package blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website`) and the landing-pages package's `advertising-landing-page` blueprint feed through `dev-build-astro` and may carry typed navigation. The renderer and the verifier must be wired uniformly.

9. **Existing pattern-layout-template.astro is the right insertion point.** `dev-build-astro/kit/pattern-layout-template.astro` already shows `<header class="site-header" transition:persist="header">`. The canonical Header.astro template should slot into that pattern so that every website blueprint inherits the same renderer when `dev-build-astro` runs.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` carries an advisory row for `development-render-verify` with `reason_blocking_not_owned: owner created by issue P-draft-nav-rendering-layer. Promotion criterion: Runtime owner lands when the typed header/mobile-nav renderer and `nav-render-coverage` verifier are wired into every website-development blueprint.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, and evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Decision Framing

Three real planning forks need positions:

- **Fork A — Where does the canonical typed-header template live?** Inside `dev-build-astro/kit/` as a generic pattern template; or under `dev-build-astro/libraries/` as a documented contract that `dev-build-astro` materializes during build; or under `design-create-components/kit/` as a pre-built component library entry that `dev-build-astro` ingests. Trade-offs are owned by which skill the consumer ends up extending and where existing infrastructure already exists. Both consultants must declare a preference.
- **Fork B — Renderer strategy: dispatch on `item.type` inline, or always mount per-type Astro components.** Inline dispatch keeps the typed renderer self-contained inside one file, simpler to ship as a framework template, no cross-component wiring drift. Per-type Astro components match the standalone principle, reuse the `comp-dropdown-*` / `comp-mega-menu-*` outputs from `design-create-components`, and align with Strategy A of `component-library-analysis.md`. A hybrid is possible: dispatch on type, mount the component when present, fall back to inline rendering of the typed shape when the component library has not produced it.
- **Fork C — Verifier placement and strictness.** Add `nav-render-coverage` as a new subroutine inside `test-verify` and wire it into every website blueprint's post-build verification phase; or extend an existing verifier (`render-coverage.md`) with a navigation-aware path. Strict (HALT) or warn-only? Strict matches the rest of the typed-nav pipeline.

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Detailed Checklist

### Workstream 1: Specify the canonical typed-header renderer

- [ ] Choose the canonical placement (Fork A) and create the file. Prefer `.claude/skills/dev-build-astro/kit/typed-header.astro` (or `kit/header-template.astro`) for the renderer template plus `libraries/typed-nav-rendering.md` for the contract documentation, so the renderer is materialized during build and the contract is independently citable.
- [ ] Document the renderer contract in `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` (new file):
  - inputs: typed `navigation.json` (post-`content-extraction`), design tokens, optional component library imports.
  - per-`type` dispatch table: `link`, `cta`, `dropdown` (with `groups[]`, `headerClickable`, optional `headerHref`), `mega-menu` (with `categories[]`, `featured`, optional `headerHref`).
  - rendered shape definitions for each `type`, including the documented marker hook (class/attribute/role) the verifier will scan.
  - keyboard, focus, ARIA, and `prefers-reduced-motion` requirements.
  - hybrid strategy (Fork B): mount the named standalone component when `_component-map.json` lists `comp-dropdown-*` / `comp-mega-menu-*` for the matching item; otherwise render the typed shape inline.
- [ ] Update `.claude/skills/dev-build-astro/SKILL.md` `Universal Rules` table to add a "Typed nav renderer" row referencing the new library.
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` to point at the canonical typed-header template when generating `Header.astro`.

### Workstream 2: Specify the canonical typed mobile-nav renderer

- [ ] Add the canonical mobile-nav template alongside the header template (e.g., `.claude/skills/dev-build-astro/kit/typed-mobile-nav.astro`).
- [ ] Document the mobile contract in the same `libraries/typed-nav-rendering.md`:
  - mobile `strategy: accordion | drawer` mapping to rendered shape.
  - `<details>/<summary>` semantic baseline; nested `<details>` for nested groups/categories.
  - inherit-from-desktop rule when `mobile.items: "inherit"`.
- [ ] Update `dev-build-astro/whole-skill-default.md` mobile-nav generation step to point at the canonical template.

### Workstream 3: Specify the panel idiom + a11y rule

- [ ] Add a `### Panel Idiom` section in `libraries/typed-nav-rendering.md` covering:
  - positioning (absolute under the top row, full-width or container-bound).
  - color tokens (`surface`, `border`, `text`, `text-muted`).
  - spacing tokens (panel padding, group/category gap).
  - transition tokens with the `prefers-reduced-motion: reduce` override.
- [ ] Add a `### Accessibility Contract` section covering:
  - `:hover` + `:focus-within` for open.
  - `aria-expanded` toggling via inline `<script>` (no Svelte island).
  - `Escape` closes the open panel and returns focus to the trigger.
  - tab order through items.
- [ ] Reference `.claude/skills/dev-build-astro/libraries/islands-patterns.md` to enforce that this renderer is static-only and Svelte islands are not permitted for panel open/close.

### Workstream 4: Add the render-time verifier

- [ ] Add `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` (new file) modeled on `render-coverage.md`:
  - reads the built `dist/` directory.
  - parses `_navigation-spec.json` from the upstream handoff.
  - for every top-level item with `type: "mega-menu"` or `type: "dropdown"`, asserts that the built HTML contains a documented marker (e.g., `data-nav-panel-type="mega-menu"`, `data-nav-panel-type="dropdown"`) attached to the rendered panel for that item.
  - PASS only when every typed item has a corresponding panel marker in the built HTML.
  - FAIL with citations otherwise.
- [ ] Add the verifier subroutine to `test-verify/SKILL.md` advertised subroutines, if the skill maintains an explicit list.
- [ ] Document the verifier in `.claude/docs/validation.md` (or wherever site-build verifiers are referenced).

### Workstream 5: Wire blueprints uniformly

- [ ] In `.claude/workspaces/website/blueprints/local-business-website.md`, add a `nav-render-verify` phase after the existing post-build verification phase, calling `test-verify` with `subroutines: [verify/nav-render-coverage]`.
- [ ] Repeat in `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Repeat in `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] Repeat in `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` only if the landing-page blueprint produces a typed-nav header (confirm during implementation; skip and document if it does not).

### Workstream 6: Reference-index updates

- [ ] In the same edit pass that adds new files, add reference-index rows for:
  - `kit/typed-header.astro`
  - `kit/typed-mobile-nav.astro`
  - `libraries/typed-nav-rendering.md`
  - `subroutines/verify/nav-render-coverage.md`
- [ ] Update related-docs columns for `design-create-compositions/kit/contracts.md`, `design-create-components/SKILL.md`, and the website blueprints to point at the new library.

### Regression Sub-Checklist

- [ ] `MISSING_NAV_SPEC` HALT in `design-create-compositions/composition-validator` still fires.
- [ ] `NAV_COVERAGE_FAILED` HALT in `design-create-components/gap-analysis` still fires.
- [ ] `NAV_COVERAGE_FAILED` HALT in `dev-build-astro/component-library-analysis` still fires.
- [ ] `NAV_PARITY_DRIFT` HALT in `dev-build-astro/content-extraction` still fires.
- [ ] Existing flat-only consumers (no `_navigation-spec.json`, `allow_flat_navigation_fallback: true`) still build with no panel markers required and no false `nav-render-coverage` failure.
- [ ] `pattern-layout-template.astro` still has `<header class="site-header" transition:persist="header">`.
- [ ] `framework:verify` still passes.

### Verification

- [ ] Run `bun run skills:scan --json` after edits.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.
- [ ] Materialize one website-blueprint smoke run end-to-end (locally if a consumer fixture exists; otherwise document the manual verification recipe).

## Acceptance Criteria

- A project running any website-development blueprint with a populated `_navigation-spec.json` produces a `dist/` whose HTML contains, for every `type: 'mega-menu'` and `type: 'dropdown'` top-level item, a panel element with the documented marker — server-rendered, no JS required for the panel content to exist.
- Keyboard-only users can open and dismiss panels using `Tab` (focus-within), `Escape` (close), and `Enter` (when `headerClickable: true`).
- `prefers-reduced-motion: reduce` disables panel-open transitions.
- The mobile nav renders the same data as nested `<details>/<summary>` accordions without consuming a separate data source.
- The new `nav-render-coverage` verifier returns FAIL with explicit per-item citations when panel markup is missing, and PASS when every typed item is honored.
- The renderer, the contract, and the verifier are wired identically across every website-development blueprint listed in Workstream 5.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Done Means

- `dev-build-astro` ships the canonical typed-header and typed-mobile-nav Astro templates plus the rendering contract library.
- `test-verify` ships `verify/nav-render-coverage`.
- Every website-development blueprint references the verifier in a post-build verification phase.
- `reference-index.md` is updated for every new and changed file.
- `framework:verify` is green.
- Both planning consultants have a substantive independent position plus a substantive rebuttal addendum and `plan.md` is synthesized.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `development-render-verify`, `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/design-create-compositions/SKILL.md`
- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md`
- `.claude/skills/design-create-components/subroutines/build/component-construction.md`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/libraries/islands-patterns.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/validation.md`
- `.claude/docs/phase-lifecycle.md`

### Workflow

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md`

### Principles

- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-design.md`
- `.claude/skills/_principles/principles-test.md`

### Root Artifacts

- `issues/P-draft-nav-rendering-layer.md` (seed report; migrated into this folder).

## Doc/Code Tensions

- **Component terminology divergence.** The seed report calls the canonical component `comp-site-header`. The framework's actual term in `design-create-compositions/SKILL.md`, `design-create-compositions/kit/contracts.md`, `design-create-components/subroutines/build/component-construction.md`, and `dev-build-astro/libraries/mockup-to-components-guide.md` is `comp-header` (or `comp-header-main` in template-composition examples). Resolution: this issue uses the framework's term `comp-header` and the existing standalone-principle siblings `comp-dropdown-*`, `comp-mega-menu-*`, and `comp-mobile-nav`.
- **Mobile companion name divergence.** The seed report calls the mobile component `comp-mobile-nav`. The framework agrees and ships that name in `design-create-components/kit/contracts.md`. No change needed; the name is canonical.
- **Strategy A vs. Strategy B already exists; render-time enforcement does not.** `dev-build-astro/component-library-analysis.md` Step 3 explicitly accepts either standalone nav components (Strategy A) or embedded hierarchical markup inside the header (Strategy B). Both are valid design-time satisfactions of the Navigation Coverage Contract, but neither is asserted at build output. This issue does not collapse those two strategies — it adds the render-time verifier that both strategies must satisfy.
- **Islands-pattern rule is already correct.** `dev-build-astro/libraries/islands-patterns.md` already states explicitly that navigation dropdowns and mega-menus stay static and use CSS `:hover`/`:focus-within` for desktop visibility, with islands reserved for JS-dependent interactivity. The new library and renderer must explicitly cite this rule, not invent a parallel policy.

## Addendum Log

- 2026-05-20 — Migrated from `issues/P-draft-nav-rendering-layer.md` (seed report) into the canonical planning structure. Generalized the scope from local-business-website only to every website-development blueprint (`local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`).

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

