# Planning Plan: Nav Rendering Layer

## User Intent Snapshot

**Requested change:** Make the framework's canonical site header actually honor the `navigation-spec-v1` schema it ships. When a top-level nav item declares `type: 'mega-menu' | 'dropdown' | 'cta' | 'link'`, the rendered Astro header (and its mobile companion) must dispatch on `item.type` and emit the appropriate panel shape — not collapse every item to a flat link. Make this universal across every website-development blueprint that ships a typed Astro header (`local-business-website`, `national-brand-website`, `ecommerce-website`), and treat `advertising-landing-page` as conditional because that blueprint runs `validation/no-navigation` and may not emit a typed header at all.

**Outcome sought:** A consumer project running any website-development blueprint with a populated `_navigation-spec.json` produces a built Astro site whose `Header.astro` and `MobileNav.astro` render mega-menu panels, dropdown groups, CTA buttons, and flat links based purely on `item.type` and the spec's `categories[]`, `groups[]`, `featured`, `headerHref`, and `headerClickable` fields. Crawlers see panel HTML server-rendered; keyboard users can open and dismiss panels; `prefers-reduced-motion` is honored; the mobile view collapses the same data into accordions from the same data source.

**Why this matters now:** Two halves of the `navigation-spec-v1` contract — schema definition and schema rendering — are framework-owned, but only one half is implemented. The producer (`design-create-compositions`) emits typed navigation; the design-time coverage gate (`design-create-components` `NAV_COVERAGE_FAILED`) demands standalone nav components; the dev step (`dev-build-astro/content-extraction`) preserves the typed JSON with `NAV_PARITY_DRIFT`. After that pipeline runs, the runtime header silently collapses everything back to flat links because the framework ships no canonical typed-header Astro implementation and no end-to-end render-time gate. Consumers rebuild the renderer per project, drift accumulates, and the design-time gates become false confidence.

**Constraints and exclusions:**
- No new UI library dependency (no headless UI, no Radix, no Floating UI).
- The fix lives in canonical component templates plus design-token CSS plus a minimal inline `<script>` for ARIA and Escape behavior.
- `navigation-spec-v1` is not edited; the schema is already correct.
- The flat top-row layout is preserved as the always-visible surface — only the panel rendering is added.
- No client-side framework or animation library for panel open/close. Svelte islands are reserved for genuine JS-dependent interactivity per `dev-build-astro/libraries/islands-patterns.md`.
- The verifier is appended to the existing `development-render-verify` phase across in-scope blueprints — no new blueprint phase is introduced.
- Landing-page wiring is conditional on the landing-page flow actually emitting a typed header; otherwise the row is omitted entirely (not "carried as a row that never resolves").

**Decision trigger:** All three planning forks (renderer placement, renderer strategy, verifier placement and strictness) are resolved in this synthesized brief. Implementation can begin once the issue root is promoted to `I-draft`.

## Scope

- Specify and ship a canonical Astro header rendering layer that dispatches on `item.type` from the typed `navigation.json` (derived in `dev-build-astro/content-extraction` from `_navigation-spec.json`).
- Specify and ship the canonical Astro mobile-nav rendering layer that consumes the same data and collapses panels into accordions.
- Specify the design-token-driven visual idiom (positioning, color, spacing, transition) for mega-menu and dropdown panels at the framework level, parameterized so each consumer's design system feeds it.
- Specify the keyboard, focus, ARIA, and reduced-motion behavior once, at the framework level.
- Add a render-time verifier subroutine `verify/nav-render-coverage` under `test-verify` and append it to the existing `development-render-verify` phase across in-scope blueprints. The verifier asserts both panel marker presence and a sampled label/href per typed item against the source `_navigation-spec.json`, not marker-only.
- Generalize the renderer specification so every website-development blueprint that emits a typed header inherits the renderer. `advertising-landing-page` is conditional on its flow emitting a typed header.

- **Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Because the runtime owner (the typed-header/mobile-nav templates, the rendering library, and the `verify/nav-render-coverage` subroutine) lands in the same change, the three uniformly-in-scope blueprints (`.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) receive a new Phase Contracts row inserted directly as blocking on first write, with no advisory state recorded on disk. The advertising landing-page blueprint carries the same blocking row only if a typed header is actually emitted there; otherwise the row is omitted and the exclusion is documented.

## Non-Goals

- Editing the `navigation-spec-v1` schema (no new fields, no renames).
- Replacing or rewriting the design-time `NAV_COVERAGE_FAILED` gate in `design-create-components` — it stays.
- Replacing or rewriting `dev-build-astro/content-extraction`'s `NAV_PARITY_DRIFT` gate — it stays.
- Adding a UI library or animation library.
- Shipping a JS-driven dropdown — CSS handles open/close via `:hover` + `:focus-within`, JS only sets ARIA state and closes on `Escape`.
- Changing how `_navigation-spec.json` is produced (still owned by `design-create-compositions`).
- Producing a separate mobile-only data source.
- **Adding a new `nav-render-verify` blueprint phase.** The verifier is appended to the existing `development-render-verify` phase (`test-verify`, verification-phase) — adding a new phase would require new handoff rows, a state-machine transition, and four new Phase Contracts rows, all unnecessary because the verification phase already exists.
- **Extending `verify/render-coverage.md` with a navigation-aware path.** Navigation coverage has different inputs (typed `navigation.json` plus `_navigation-spec.json`), a different expected-output model (per-`item.type` panel structure), and a different failure explanation. A separate subroutine fits the skill-shape contract better.

## Deliverables

1. **Canonical Astro header template** under `.claude/skills/dev-build-astro/kit/typed-header-template.astro`. Consumes the typed `navigation.json` and dispatches on `item.type`. When the component map provides standalone `comp-dropdown-*` / `comp-mega-menu-*` for a given item, the template mounts those components (Strategy A); otherwise it renders the typed shape inline (Strategy B). Both paths produce server-rendered panel markup with the documented marker.
2. **Canonical Astro mobile-nav template** at `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`. Consumes the same typed `navigation.json` and uses `<details>/<summary>` accordion semantics for nested panels.
3. **Framework-owned rendering contract library** at `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`. Defines the per-`item.type` dispatch table, marker attributes, Strategy A vs Strategy B recognition, panel idiom (positioning, color, spacing, transition tokens, `prefers-reduced-motion` rule), and accessibility contract (`:hover`/`:focus-within` open, `aria-expanded` via inline `<script>`, `Escape` close, focus management).
4. **Render-time verifier subroutine** at `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`. Reads the built `dist/` directory and the upstream `_navigation-spec.json` handoff. For every top-level item with `type: "mega-menu"` or `type: "dropdown"`, asserts both: (a) a documented panel marker attached to the rendered panel for that item; (b) at least one nested label and one nested href per typed panel item match the source spec. PASS only when every typed item satisfies both checks; FAIL with per-item citations otherwise. Added through `meta-update-skill-subroutines` so `test-verify/SKILL.md` advertised-subroutines list is updated through the canonical meta-skill upkeep gate.
5. **Blueprint wiring** appending `verify/nav-render-coverage` to the existing `development-render-verify` phase in `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md`. The landing-page blueprint is wired only if its flow emits a typed header; otherwise the exclusion is documented in this issue and in the blueprint dependencies section.
6. **Phase Contracts row** on each in-scope blueprint sitting next to the existing `PCC-LBW-903` (`render-coverage`) precedent. Inserted directly as blocking on first write with literals `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, meta-skill upkeep gate `meta-update-skill-subroutines`. No `reason_blocking_not_owned` or `Promotion criterion` is written to disk in any commit.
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
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`, `render-coverage.md` — existing verifier shape and PASS/FAIL conventions; precedent for label/href sampling against expected content strings.
- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` — uniformly in-scope blueprints. Each defines `development-render-verify` as phase 22 with a `test-verify` Phase Contracts row (PCC-LBW-903 in local-business-website.md or its sibling identifiers) using `enforced_by: test-verify, blocks_at_kind: verification-phase, blocks_at: development-render-verify`.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — landing-page blueprint that runs `validation/no-navigation` at line 124 and depends on `.claude/skills/_shared/subroutines/validation/no-navigation.md` (line 648). Conditional inclusion.
- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX` validation for Phase Contracts row literals; documents the `evidence-predicate-fail`, `unknown-blocks-at-kind`, `enforced-by-mismatch` failure modes.
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` — meta-skill upkeep gate for adding subroutines to existing skills.
- `.claude/docs/reference-index.md` — required pre-merge audit map.

## Findings

1. **The typed-nav pipeline is intact up to the build boundary, then collapses.** `design-create-compositions` produces `_navigation-spec.json` with discriminated `type`, `categories[]`, `groups[]`, `featured`, `headerClickable`. `design-create-components` HALTs on `NAV_COVERAGE_FAILED` if standalone `comp-dropdown-*` / `comp-mega-menu-*` / `comp-mobile-nav` components are absent from the library. `dev-build-astro/content-extraction` HALTs on `NAV_PARITY_DRIFT` if the typed structure is flattened on its way to `src/data/shared/navigation.json`. After that, the framework does not ship a canonical Astro template that reads `type` and dispatches. Both halves of the contract — schema definition and schema rendering — are framework-owned, but only the schema half plus design-time coverage are implemented.

2. **`dev-build-astro` is the correct runtime owner.** Within the framework's pipeline, `dev-build-astro` is the development-phase owner that consumes composition maps, materializes Astro components, and writes the final site output (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/skills/dev-build-astro/SKILL.md`). The kit (materialized implementation surface) plus libraries (citable contract) shape matches the skill-shape contract (`.claude/workflow/skill-shape-contract.md`). Placing the renderer under `design-create-components/kit/` would mis-locate it — that skill produces design component artifacts, not runtime materialization.

3. **Strategy A and Strategy B are equal-standing peers, not primary plus fallback.** The live `dev-build-astro/subroutines/phases/component-library-analysis.md` Step 3 explicitly accepts either standalone nav components wired into the header (Strategy A) or hierarchical markup embedded inside the header (Strategy B) as valid satisfactions of the Navigation Coverage Contract. The renderer must dispatch on `item.type` and emit panel markup in both cases, never quietly degrading. Missing or invalid input continues to fail at the existing upstream gates `NAV_COVERAGE_FAILED` and `NAV_PARITY_DRIFT`; the renderer must not paper over an upstream failure by emitting fewer panels than the spec declares.

4. **CSS handles open/close; JS handles ARIA and Escape only.** The framework's islands-patterns library already states explicitly that navigation dropdowns and mega-menus stay static and use CSS `:hover`/`:focus-within` for desktop visibility plus `<details>/`<summary>` for mobile. JS islands are reserved for genuine JS-dependent interactivity. The canonical header inherits that rule.

5. **`prefers-reduced-motion` is a framework-level requirement.** The motion-design sibling issue (`D-merge-design-system-motion`) sets the precedent. Panel transitions must be disabled when the user prefers reduced motion. This is a one-line CSS rule against a design-token transition variable, not a runtime decision.

6. **Verifier placement and shape.** The existing `development-render-verify` phase (phase 22 in `local-business-website.md` and sibling blueprints) already runs `test-verify` after page assembly, with Phase Contracts row `PCC-LBW-903` already shaped as `enforced_by: test-verify, blocks_at_kind: verification-phase, blocks_at_target: development-render-verify, evidence: render-coverage.md`. Appending `verify/nav-render-coverage` to that phase is a strictly smaller change than introducing a new blueprint phase. The verifier must enforce both marker presence and a sampled label/href per typed panel item against `_navigation-spec.json`, modeled on `render-coverage.md`'s expected-content-string pattern; a marker-only check would pass empty panels and would fail `contracts-verify.ts`'s `evidence-predicate-fail` check because the documented predicate would not exercise the typed-rendering contract the row claims to enforce.

7. **Phase Contracts row literals must pin `blocks_at_target: development-render-verify`.** The `PCC-LBW-903` precedent uses both `blocks_at_kind: verification-phase` and the explicit `blocks_at_target: development-render-verify` literal. `contracts-verify.ts`'s `RawTableRow` schema names the field `blocks_at_target` and `CROSS_CHECK_MATRIX` validates the specific `blocks_at_target` literal against the phase set the blueprint defines (`.claude/workflow/scripts/contracts-verify.ts`). Pinning `blocks_at_kind` alone — or using the older `blocks_at` key — is insufficient and would be treated as malformed by `contracts:verify`.

8. **Landing-page applicability is conditional.** `advertising-landing-page.md:124` runs `validation/no-navigation`, and the blueprint depends on `.claude/skills/_shared/subroutines/validation/no-navigation.md`. Wiring `verify/nav-render-coverage` uniformly into landing-pages would create a contradictory contract where the blueprint simultaneously emits typed navigation and warns on navigation links. The landing-page blueprint is in scope only if its flow actually emits a typed header; otherwise the advisory row is omitted entirely (not "advisory but never promotes"), and the exclusion is documented.

9. **Meta-skill upkeep gate is mandatory.** Adding `verify/nav-render-coverage` to `test-verify` is exactly the contract that `meta-update-skill-subroutines` owns. Implementation must route through that meta-skill rather than hand-edit `test-verify/SKILL.md`'s subroutines dispatch table.

10. **Component terminology.** The framework's canonical name is `comp-header` (or `comp-header-main` in composition examples), with sibling standalone-principle entries `comp-dropdown-*`, `comp-mega-menu-*`, and `comp-mobile-nav`. The seed report's `comp-site-header` is non-canonical and not used.

## Judge Synthesis

After the rebuttal round both consultants converged on the same merged plan. The synthesis decisions below resolve every fork on evidence, not on authorship.

- **Fork A — renderer placement.** `dev-build-astro/kit/` for the materialized templates plus `dev-build-astro/libraries/typed-nav-rendering.md` for the citable contract. Both consultants agree after rebuttal. Anchored in `.claude/workflow/skill-shape-contract.md`.

- **Fork B — renderer strategy.** Data-first dispatch on `item.type` with Strategy A and Strategy B as equal-standing peers, not primary plus fallback. Both consultants agree. Anchored in `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`.

- **Fork C — verifier placement and strictness.** A new `verify/nav-render-coverage` subroutine under `test-verify`, strictly HALT on missing or mismatched panels, appended to the existing `development-render-verify` phase across in-scope blueprints. Both consultants agree. Anchored in `.claude/workspaces/website/blueprints/local-business-website.md` phase 22 plus the existing `PCC-LBW-903` precedent.

- **Phase Contracts row literals.** Pin `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, and `evidence: .claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`. The live blueprint table column key is `blocks_at_target` (`.claude/workspaces/website/blueprints/local-business-website.md` table header), and `contracts-verify.ts`'s `RawTableRow` schema names the field `blocks_at_target` (`.claude/workflow/scripts/contracts-verify.ts`). The earlier `blocks_at` shorthand from prior rebuttal text is corrected to `blocks_at_target` across this brief.

- **Verifier predicate strength.** The verifier samples at least one nested label and one nested href per typed panel item against the source `_navigation-spec.json`, not marker-only. Codex flagged the risk; Claude's rebuttal tied it to `evidence-predicate-fail`. The merged verifier shape closes the risk in the contract.

- **Landing-page scope.** Conditional on a typed header actually being emitted. If not, the advisory row is omitted entirely — not carried as a row that never promotes. Codex framed the constraint; Claude's rebuttal sharpened the row-omission rule. Synthesis adopts the sharpened framing.

- **Meta-skill upkeep gate.** Adding `verify/nav-render-coverage` to `test-verify` routes through `meta-update-skill-subroutines`. Claude's brief carries the gate; Codex's rebuttal did not contest it.

## Decision

The planning brief is finalized. Implementation proceeds against the merged checklist below. No real fork remains; no user choice is required.

The runtime owner is `dev-build-astro`, materializing `kit/typed-header-template.astro` and `kit/typed-mobile-nav-template.astro` plus `libraries/typed-nav-rendering.md`. The render-time verifier is `test-verify/subroutines/verify/nav-render-coverage.md`, appended to the existing `development-render-verify` phase across `local-business-website`, `national-brand-website`, and `ecommerce-website` blueprints, and conditionally on `advertising-landing-page` only when that blueprint emits a typed header. The Phase Contracts row lands directly as blocking with the four pinned literals. The verifier enforces marker presence plus per-item label/href sampling against `_navigation-spec.json`. Addition of the verifier subroutine to `test-verify` routes through `meta-update-skill-subroutines`. `navigation-spec-v1`, `NAV_COVERAGE_FAILED`, `NAV_PARITY_DRIFT`, and the islands-patterns rule are unchanged.

## Detailed Checklist

### Workstream 1: Specify the canonical typed-header renderer

- [ ] Add `.claude/skills/dev-build-astro/kit/typed-header-template.astro` with `item.type` dispatch on `link | cta | dropdown | mega-menu`.
- [ ] Document the renderer contract in `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` (new file):
  - inputs: typed `navigation.json` (post-`content-extraction`), design tokens, optional component library imports.
  - per-`type` dispatch table: `link`, `cta`, `dropdown` (with `groups[]`, `headerClickable`, optional `headerHref`), `mega-menu` (with `categories[]`, `featured`, optional `headerHref`).
  - rendered shape definitions for each `type`, including the documented marker hook (class/attribute/role) the verifier will scan (e.g., `data-nav-panel-type="mega-menu"`, `data-nav-panel-type="dropdown"`).
  - **Strategy A vs Strategy B as equal peers** (not primary/fallback): renders Strategy A when the component map provides standalone `comp-dropdown-*` / `comp-mega-menu-*` for the matching item; renders Strategy B embedded typed markup otherwise. Both produce panel HTML with the documented marker. Missing/invalid input continues to fail upstream at `NAV_COVERAGE_FAILED` and `NAV_PARITY_DRIFT`.
  - keyboard, focus, ARIA, and `prefers-reduced-motion` requirements.
- [ ] Update `.claude/skills/dev-build-astro/SKILL.md` `Universal Rules` table to add a "Typed nav renderer" row referencing the new library.
- [ ] Update `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` to point at the canonical typed-header template when generating `Header.astro`.

### Workstream 2: Specify the canonical typed mobile-nav renderer

- [ ] Add `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`.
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

### Workstream 4: Add the render-time verifier (through `meta-update-skill-subroutines`)

- [ ] Route the subroutine addition through `meta-update-skill-subroutines` so the `test-verify/SKILL.md` advertised-subroutines list is updated through the canonical meta-skill upkeep gate, not hand-edited.
- [ ] Add `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` (new file) modeled on `render-coverage.md`:
  - reads the built `dist/` directory.
  - parses `_navigation-spec.json` from the upstream handoff.
  - for every top-level item with `type: "mega-menu"` or `type: "dropdown"`, asserts:
    - (a) the built HTML contains the documented panel marker (e.g., `data-nav-panel-type="mega-menu"`, `data-nav-panel-type="dropdown"`) attached to the rendered panel for that item.
    - (b) at least one nested label and one nested href per typed panel item match the source spec, modeled on `render-coverage.md`'s expected-content-string sampling pattern.
  - PASS only when every typed item satisfies both (a) and (b).
  - FAIL with per-item citations otherwise.
- [ ] Document the verifier in `.claude/docs/validation.md` (or wherever site-build verifiers are referenced).

### Workstream 5: Wire blueprints to the existing `development-render-verify` phase

- [ ] In `.claude/workspaces/website/blueprints/local-business-website.md`, append `verify/nav-render-coverage` to the existing `development-render-verify` phase (phase 22 calling `test-verify`). Do not add a new phase.
- [ ] Repeat in `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Repeat in `.claude/workspaces/website/blueprints/ecommerce-website.md`.
- [ ] **Landing-page conditional.** In `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, append `verify/nav-render-coverage` to its `development-render-verify` phase only if the blueprint's flow actually emits a typed header. If it does not (consistent with the `validation/no-navigation` lane at line 124), omit the wiring entirely and document the exclusion in the blueprint dependencies section plus this issue's `## Doc/Code Tensions`.

### Workstream 6: Phase Contracts row insertion

- [ ] On each in-scope blueprint, insert one new Phase Contracts row directly as blocking on first write, next to the existing `PCC-LBW-903` (or sibling identifier) precedent. Pinned literals:
  - `enforced_by: test-verify`
  - `blocks_at_kind: verification-phase`
  - `blocks_at_target: development-render-verify`
  - `evidence: .claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`
- [ ] Assign a fresh sibling identifier per blueprint by grepping the blueprint for the current max `PCC-*-NNN` under its local prefix and adding one. Local prefixes: `PCC-LBW-*` (local-business), `PCC-NBW-*` (national-brand), `PCC-ECOM-*` (ecommerce).
- [ ] Because the runtime owner lands in the same change, `reason_blocking_not_owned` and `Promotion criterion` are not written to disk in any commit.
- [ ] If the landing-page blueprint does not emit a typed header, omit the row entirely. Do not insert any advisory or blocking row for that blueprint.

### Workstream 7: Reference-index updates

- [ ] In the same edit pass that adds new files, add reference-index rows for:
  - `kit/typed-header-template.astro`
  - `kit/typed-mobile-nav-template.astro`
  - `libraries/typed-nav-rendering.md`
  - `subroutines/verify/nav-render-coverage.md`
- [ ] Update related-docs columns for `design-create-compositions/kit/contracts.md`, `design-create-components/SKILL.md`, and the in-scope website blueprints to point at the new library.

### Regression Sub-Checklist

- [ ] `MISSING_NAV_SPEC` HALT in `design-create-compositions/composition-validator` still fires.
- [ ] `NAV_COVERAGE_FAILED` HALT in `design-create-components/gap-analysis` still fires.
- [ ] `NAV_COVERAGE_FAILED` HALT in `dev-build-astro/component-library-analysis` still fires.
- [ ] `NAV_PARITY_DRIFT` HALT in `dev-build-astro/content-extraction` still fires.
- [ ] Existing flat-only consumers (no `_navigation-spec.json`, `allow_flat_navigation_fallback: true`) still build with no panel markers required and no false `nav-render-coverage` failure.
- [ ] `pattern-layout-template.astro` still has `<header class="site-header" transition:persist="header">`.
- [ ] `framework:verify` still passes, including `contracts:verify` against the new advisory/blocking row literals.
- [ ] `advertising-landing-page.md`'s `validation/no-navigation` lane is preserved unchanged.

### Verification

- [ ] Run `bun run skills:scan --json` after edits.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify` (covers `contracts:verify`).
- [ ] Materialize one website-blueprint smoke run end-to-end (locally if a consumer fixture exists; otherwise document the manual verification recipe).
- [ ] Confirm a sample fixture where `_navigation-spec.json` declares one `dropdown` and one `mega-menu` produces both panel markers and matching nested labels/hrefs in the built HTML; confirm the verifier FAILs cleanly when markers or sampled content are missing.
- [ ] Confirm the legacy flat-navigation path with `allow_flat_navigation_fallback: true` does not require panel markers and does not produce a false `nav-render-coverage` failure.

## Acceptance Criteria

- A project running any in-scope website-development blueprint with a populated `_navigation-spec.json` produces a `dist/` whose HTML contains, for every `type: 'mega-menu'` and `type: 'dropdown'` top-level item, a panel element with the documented marker — server-rendered, no JS required for the panel content to exist.
- Keyboard-only users can open and dismiss panels using `Tab` (focus-within), `Escape` (close), and `Enter` (when `headerClickable: true`).
- `prefers-reduced-motion: reduce` disables panel-open transitions.
- The mobile nav renders the same data as nested `<details>/<summary>` accordions without consuming a separate data source.
- The new `nav-render-coverage` verifier returns FAIL with explicit per-item citations when panel markup or sampled labels/hrefs are missing, and PASS when every typed item is honored on both checks.
- The renderer, the contract, and the verifier are wired identically across `local-business-website`, `national-brand-website`, and `ecommerce-website`. `advertising-landing-page` is either wired (when it emits a typed header) or explicitly excluded with a documented exclusion note.
- `contracts:verify` passes with the new blocking row in place, using the four pinned literals (`enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, evidence path).

## Done Means

- `dev-build-astro` ships the canonical typed-header and typed-mobile-nav Astro templates plus the rendering contract library.
- `test-verify` ships `verify/nav-render-coverage`, added through `meta-update-skill-subroutines`.
- Every in-scope website-development blueprint references the verifier inside its existing `development-render-verify` phase. The landing-page blueprint is wired conditionally or has the exclusion documented.
- The Phase Contracts row is inserted directly as blocking with all four pinned literals in the same change that lands the runtime owner. No advisory state is recorded on disk.
- `reference-index.md` is updated for every new and changed file.
- `framework:verify` (including `contracts:verify`) is green.
- The synthesis here closes planning; implementation work begins under `I-draft`.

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
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/_shared/subroutines/validation/no-navigation.md`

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
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md`

### Principles

- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-design.md`
- `.claude/skills/_principles/principles-test.md`

### Root Artifacts

- `issues/P-draft-nav-rendering-layer.md` (seed report; migrated into this folder).

## Doc/Code Tensions

- **Component terminology divergence.** The seed report calls the canonical component `comp-site-header`. The framework's actual term in `design-create-compositions/SKILL.md`, `design-create-compositions/kit/contracts.md`, `design-create-components/subroutines/build/component-construction.md`, and `dev-build-astro/libraries/mockup-to-components-guide.md` is `comp-header` (or `comp-header-main` in template-composition examples). Resolution: this issue uses the framework's term `comp-header` and the existing standalone-principle siblings `comp-dropdown-*`, `comp-mega-menu-*`, and `comp-mobile-nav`.
- **Mobile companion name.** The seed report and the framework agree on `comp-mobile-nav`. No change needed.
- **Strategy A vs. Strategy B framing.** `dev-build-astro/component-library-analysis.md` Step 3 accepts both as equal-peer satisfactions of the Navigation Coverage Contract. Pre-synthesis brief language casting Strategy B as "fallback" was incorrect. Resolution: the renderer treats Strategy A and Strategy B as equal-standing peers. Missing/invalid input continues to fail upstream.
- **Islands-pattern rule is already correct.** `dev-build-astro/libraries/islands-patterns.md` already states explicitly that navigation dropdowns and mega-menus stay static and use CSS `:hover`/`:focus-within` for desktop visibility, with islands reserved for JS-dependent interactivity. The new library and renderer explicitly cite this rule rather than invent a parallel policy.
- **Landing-page navigation scope is conditional.** The planning brief originally named `advertising-landing-page` alongside website blueprints, but the live landing-page blueprint runs `validation/no-navigation` (`advertising-landing-page.md:124`) and depends on `.claude/skills/_shared/subroutines/validation/no-navigation.md` (`advertising-landing-page.md:648`). Resolution: landing-page wiring is conditional on an actual typed-navigation header. If the blueprint does not emit a typed header, no advisory or blocking Phase Contracts row is inserted, and the exclusion is documented in the blueprint and in this Doc/Code Tensions section. This prevents a contract where one blueprint must simultaneously emit typed navigation and warn on navigation links.
- **Phase Contracts row literals.** `contracts-verify.ts`'s `RawTableRow` schema names the column field `blocks_at_target`, and `CROSS_CHECK_MATRIX` validates the specific `blocks_at_target` literal alongside `blocks_at_kind`. Pinning `blocks_at_kind: verification-phase` alone is insufficient — the row must also carry `blocks_at_target: development-render-verify` to match the `PCC-LBW-903` precedent. The earlier `blocks_at` shorthand the planning brief carried before implementation synthesis is corrected to `blocks_at_target` across this brief, the implementation brief, and the rebuttal addendums' references.

## Addendum Log

- 2026-05-20 — Migrated from `issues/P-draft-nav-rendering-layer.md` (seed report) into the canonical planning structure. Generalized the scope from local-business-website only to every website-development blueprint.
- 2026-05-22 — Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-23 — Codex independent planning pass recorded the landing-page/no-navigation scope tension for synthesis.
- 2026-05-23 — Claude planning rebuttal addendum conceded Forks A/B/C reuse path and landing-page conditional, refined Phase Contracts literals to pin `blocks_at: development-render-verify`, and tied verifier predicate shape to `evidence-predicate-fail`.
- 2026-05-23 — Codex planning rebuttal addendum conceded the advisory-to-blocking promotion language and confirmed the `development-render-verify` reuse path; reiterated the landing-page conditional caveat.
- 2026-05-23 — Planning synthesis: all three forks resolved on evidence; Judge Synthesis and Decision sections added; scope sharpened to three uniformly-in-scope blueprints plus a conditional landing-page row; verifier predicate sampling shape pinned; Phase Contracts row literals pinned to four explicit fields; meta-skill upkeep gate routed through `meta-update-skill-subroutines`. Issue ready to advance from `P-draft` to `P-synth` (awaiting approval) and then to `I-draft`.
- 2026-05-23 — Implementation synthesis propagated two corrections back into this planning brief: (a) the Phase Contracts column literal `blocks_at` → `blocks_at_target` across Deliverables #6, Finding #7, Judge Synthesis, Workstream 6, Acceptance Criteria, and `## Doc/Code Tensions`; (b) the advisory-then-promote framing dropped in favor of direct-blocking insertion on first write, removing the `reason_blocking_not_owned` and `Promotion criterion` line items from Workstream 6's row shape.
