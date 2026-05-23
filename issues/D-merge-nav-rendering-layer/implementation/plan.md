# Implementation Plan: Nav Rendering Layer

## Inherited Intent Snapshot

**Requested change:** Materialize the canonical typed-header rendering layer, the typed mobile-nav companion, the design-token-driven panel idiom, the a11y contract, and the render-time verifier so every website-development blueprint produces a built Astro site whose header honors `navigation-spec-v1` end-to-end.

**Execution outcome sought:** After implementation, a consumer running any of `local-business-website`, `national-brand-website`, or `ecommerce-website` against a populated `_navigation-spec.json` builds a `dist/` whose HTML contains panel markers for every `type: 'mega-menu' | 'dropdown'` item; `verify/nav-render-coverage` passes against that build; `framework:verify` (including `contracts:verify`) is green; and `.claude/docs/reference-index.md` reflects every added or changed file. The landing-page blueprint is wired only if it actually emits a typed header; otherwise it carries no row and the exclusion is documented.

**Why this implementation matters now:** Planning resolved the contract gap (schema is honored at design-time gates but not at render time) and the consultant forks (placement, dispatch strategy, verifier shape, Phase Contracts column literal, landing-page conditional). Execution is the only step left before consumers stop rebuilding the header per project.

**Constraints and exclusions:**
- No new UI library or animation library dependency.
- No edits to `navigation-spec-v1`.
- No replacement of existing HALT gates (`MISSING_NAV_SPEC`, `NAV_COVERAGE_FAILED`, `NAV_PARITY_DRIFT`).
- No new blueprint phase. The verifier is appended to the existing `development-render-verify` phase.
- No CLI verifier script. The verifier is a markdown declarative subroutine modeled on `verify/render-coverage.md` (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`).
- Svelte islands are not permitted for panel open/close — CSS plus inline ARIA `<script>` only.
- The renderer and verifier wire uniformly across the three in-scope website-development blueprints. The landing-page blueprint is wired only conditionally.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: the typed-header template renders the inner nav structure only and composes into the existing `<slot name="nav">` of `pattern-layout-template.astro` rather than re-rendering an outer `<header>` wrapper; the contract lives in one library file `dev-build-astro/libraries/typed-nav-rendering.md`; one new `test-verify` subroutine modeled on the live ~18-line `render-coverage.md` shape; the Phase Contracts row is inserted directly as blocking on first write, with no advisory state recorded on disk.

**Execution trigger:** Implementation synthesis is complete, the issue root advances `I-draft → I-synth → I-ready` on approval, and the merged execution brief below is the authority where consultant files or the planning brief still carry older wording.

## Implementation Scope

- New: `.claude/skills/dev-build-astro/kit/typed-header-template.astro`.
- New: `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`.
- New: `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`.
- New: `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` (markdown declarative subroutine, ~18 lines, modeled on `verify/render-coverage.md`).
- Edited (atomic with the verifier file, through `meta-update-skill-subroutines`): `.claude/skills/test-verify/SKILL.md` — append `verify/nav-render-coverage` row to the advertised-subroutines table.
- Edited: `.claude/skills/dev-build-astro/SKILL.md` — add a `## Universal Rules` row referencing the new library.
- Edited: `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — header and mobile-nav generation steps point at the canonical templates and pass the component map as a prop.
- Edited: `.claude/skills/dev-build-astro/libraries/islands-patterns.md` — single cross-reference sentence to the new library, no duplicate policy.
- Edited: `.claude/skills/design-create-components/kit/contracts.md` and `.claude/skills/design-create-components/SKILL.md` — cross-references only to the new render-time contract.
- Edited: each of the three in-scope website-development blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) — append `verify/nav-render-coverage` to the existing `development-render-verify` phase's `subroutines:` array (the array becomes `[verify/render-coverage, verify/nav-render-coverage]`); insert one new Phase Contracts row per blueprint, directly as blocking, with the four pinned literals. Do not add a new phase. Do not duplicate the `test-verify` row.
- Conditional: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — only edit if the blueprint actually emits a typed header. Otherwise omit the array edit and the Phase Contracts row entirely and document the exclusion in the blueprint dependencies section plus this issue's `## Doc/Code Tensions`.
- Edited: `.claude/docs/reference-index.md` — add rows for the four new files; update related-docs columns for `design-create-components/kit/contracts.md`, `design-create-components/SKILL.md`, and the in-scope website blueprints.
- Edited: `.claude/docs/validation.md` — list the new verifier alongside `MISSING_NAV_SPEC`, `NAV_COVERAGE_FAILED`, `NAV_PARITY_DRIFT`.

- Phase Contracts refresh literals (pinned): `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, `evidence: .claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`. Meta-skill upkeep gate: `meta-update-skill-subroutines`. The row is inserted directly as blocking; `reason_blocking_not_owned` and `Promotion criterion` are not written to disk in any commit.

## Non-Goals

- Editing the `navigation-spec-v1` schema.
- Replacing any of the existing nav-pipeline HALT gates.
- Producing a JS-driven dropdown or adding a Svelte island for panel open/close.
- Adding a new blueprint phase. The verifier appends to the existing `development-render-verify` phase.
- Adding a CLI verifier script. The verifier is a markdown declarative subroutine.
- Generating a separate mobile data source.
- Recording an advisory Phase Contracts row on disk. The row is inserted directly as blocking.
- Touching unrelated blueprints (satellite-network, pitch, technical-seo, backlink-portfolio-audit).

## Deliverables

- The new kit templates, the new library contract, the new verifier subroutine, and the blueprint wiring all merged into `main`.
- A regression-clean run of `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run contracts:verify`, and `bun run framework:verify`.
- A documented manual smoke recipe in the new library that a consumer can use to confirm the renderer end-to-end.
- A documented landing-page exclusion (if applicable) recorded in `advertising-landing-page.md`'s dependencies section and this brief's `## Doc/Code Tensions`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

1. **Kit naming drift.** The `*-template.astro` suffix matches the live kit precedent (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`). The shorter names `typed-header.astro` / `typed-mobile-nav.astro` are wrong. Mitigation: use the full suffix on every new kit file; do not introduce parallel kit naming.
2. **Slot composition vs. layout wrap.** The existing layout already exposes `<slot name="nav">` inside `<header class="site-header" transition:persist="header">`. If the new header template re-renders its own `<header>`, consumers get a double-wrap when the template slots into the layout. Mitigation: the canonical template renders the inner nav structure only (`<nav>` plus typed items); the library documents the "Slot Recipe" and shows a generated-`Header.astro` example.
3. **Component-map dispatch in Astro frontmatter.** Strategy A needs to mount dynamically-named components (`comp-dropdown-foo`) from a manifest. The Astro idiom is a `components?: Record<string, AstroComponentFactory>` prop, not an `import.meta.glob` of `_component-map.json` from inside the template. Mitigation: take `components` as a prop; the consumer's generated `Header.astro` does static imports and passes the map in.
4. **Verifier file bloat.** `verify/render-coverage.md` is ~18 lines. Marker-grammar prose, label-sampling rules, fixture format, and FAIL message format belong in `libraries/typed-nav-rendering.md`, not the subroutine file. Mitigation: pin the line-count discipline; if the new subroutine file is materially longer than `render-coverage.md`, factor the prose out to the library.
5. **`contracts:verify` failure modes on row insertion.** Inserting three blocking rows triggers `CROSS_CHECK_MATRIX` validation for `enforced_by`, `blocks_at_kind`, `blocks_at_target`, and `evidence` literals against the phase set the blueprint defines (`.claude/workflow/scripts/contracts-verify.ts`). Mitigation: pin all four literals exactly; the `evidence-predicate-fail` mode is the only risky one and is addressed by Risk #6's predicate strength. Because the rows are inserted as blocking (not advisory), `sibling-advisory-missing-issue-slug` and `sibling-advisory-missing-promotion-criterion` do not apply.
6. **Marker-only verifier would pass empty panels.** The verifier must sample at least one nested label and one nested href per typed panel item against `_navigation-spec.json`, not just panel-marker presence. Mitigation: document the per-item label+href sampling in `libraries/typed-nav-rendering.md`; the subroutine file references that documentation as its predicate. `contracts:verify`'s `evidence-predicate-fail` mode is satisfied by the predicate actually exercising the typed-rendering contract.
7. **Multi-blueprint PCC identifier collision.** Each blueprint has its own `PCC-*-NNN` identifier series. The local-business prefix is `PCC-LBW-*`; the national-brand prefix is `PCC-NBW-*`; the ecommerce prefix is `PCC-ECOM-*` (not `PCC-ECW-*`). Mitigation: grep each blueprint for its current max `PCC-*-NNN` identifier under the local prefix and assign `max+1`. Do not guess.
8. **`prefers-reduced-motion` token coupling.** The motion-design merged sibling issue (`D-merge-design-system-motion`) established explicit transition token names in `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` and `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`. The new library must cite those exact token names rather than invent a parallel transition-variable convention. Mitigation: cross-reference the motion library in `libraries/typed-nav-rendering.md`'s `### Panel Idiom` section.
9. **Legacy flat-fallback gating.** The framework's `dev-build-astro/subroutines/phases/content-extraction.md` documents an opt-in `allow_flat_navigation_fallback: true` configuration. The verifier's vacuous-PASS condition must reference this flag explicitly, not merely "absent or empty spec." Otherwise a consumer who set the flag but produced a partial `_navigation-spec.json` by accident would get a false PASS. Mitigation: the subroutine PASS condition cites `allow_flat_navigation_fallback: true` as the gating control.
10. **Meta-skill upkeep skipped.** Hand-editing `test-verify/SKILL.md`'s advertised-subroutines table bypasses the gate `meta-update-skill-subroutines` owns. Mitigation: route through the meta-skill. The contract is atomic — dispatcher-compatible subroutine file, sorted SKILL row, affected Phase Contracts rows, and `contracts:verify` green all land in the same change. No within-change commit-order rule is imposed.

## Ordered Execution Structure

Execute in this order across one branch, one PR.

1. **Re-read planning anchors.** Re-read `planning/plan.md` and the framework anchors it cites. Confirm the synthesized plan still matches the live framework surfaces.
2. **Library first.** Write `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` (`.claude/workflow/skill-shape-contract.md`). Sections: `## Dispatch Table` (per-`item.type`: `link`, `cta`, `dropdown` with `groups[]` + `headerClickable` + optional `headerHref`, `mega-menu` with `categories[]` + `featured` + optional `headerHref`); `## Strategy A vs Strategy B` (equal peers; Strategy A mounts named `comp-dropdown-*` / `comp-mega-menu-*` from the `components` prop, Strategy B renders typed markup inline); `## Marker Grammar` (`data-nav-panel-type="dropdown" | "mega-menu"` attached to each rendered panel root); `## Panel Idiom` (token-driven positioning/color/spacing/transition, citing the motion library token names from `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` and `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`, with `prefers-reduced-motion: reduce` override); `## Accessibility Contract` (`:hover` + `:focus-within` open, inline `<script>` initialized on `astro:page-load` for `aria-expanded` toggling and Escape-close with focus return); `## Mobile Contract` (`<details>/<summary>` with nested groups/categories, `mobile.items: "inherit"` rule); `## Slot Recipe` (showing how a generated `Header.astro` slots the typed template into `<slot name="nav">` of `pattern-layout-template.astro`); `## Manual Smoke Recipe`.
3. **Templates second.** Write `.claude/skills/dev-build-astro/kit/typed-header-template.astro` and `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`. The header template accepts `nav: NavigationSpec` and optional `components?: Record<string, AstroComponentFactory>` (Strategy A entry surface); renders the inner nav structure only (no outer `<header>`); attaches `data-nav-panel-type` to each rendered panel root; uses an inline `<script>` initialized on `astro:page-load` (no globally cached refs) per `.claude/skills/dev-build-astro/libraries/islands-patterns.md`. The mobile-nav template uses `<details>/<summary>` semantics with nesting for groups/categories and honors `mobile.items: "inherit"`.
4. **Cross-reference edits third.** Update `.claude/skills/dev-build-astro/SKILL.md` `## Universal Rules` table with the "Typed nav renderer" row referencing `libraries/typed-nav-rendering.md`. Update `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` so the `Header.astro` and `MobileNav.astro` generation steps instantiate the canonical templates and feed them the typed `navigation.json` plus the component map. Add a one-line cross-reference to `libraries/islands-patterns.md`. Cross-reference the new contract from `design-create-components/kit/contracts.md` and `design-create-components/SKILL.md` — these point at the new library, they do not duplicate it (`.claude/docs/reference-index.md`).
5. **Atomic meta-skill upkeep + verifier file fourth.** Through `meta-update-skill-subroutines`, land in one atomic change: (a) `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` mirroring the ~18-line declarative shape of `verify/render-coverage.md` (reads `phase_handoff_path` plus the upstream `_navigation-spec.json` handoff; for each top-level item with `type: "dropdown" | "mega-menu"` in the spec, asserts (a) the documented panel marker is present in the built HTML and (b) at least one nested label and one nested href per typed panel item match the source spec; PASS only when every typed item satisfies both; FAIL with per-item citations otherwise; vacuously PASSes when the spec is absent, empty, or the consumer's config carries `allow_flat_navigation_fallback: true`); (b) the `verify/nav-render-coverage` row in `test-verify/SKILL.md`'s advertised-subroutines table; (c) the affected Phase Contracts rows in the in-scope blueprints (handled in step 6); (d) `contracts:verify` green. Within-change commit order is not constrained; the gate is satisfied when all four surfaces are simultaneously correct in the same change.
6. **Blueprint wiring + Phase Contracts row insertion fifth.** In each of `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`: append `verify/nav-render-coverage` to the existing `development-render-verify` phase's `subroutines:` array — the array becomes `[verify/render-coverage, verify/nav-render-coverage]` in that order; insert one new Phase Contracts row directly as blocking, with literals `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, and `evidence: .claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` (`.claude/workflow/scripts/contracts-verify.ts`). Assign a fresh identifier per blueprint by grepping the file for the current max `PCC-*-NNN` under the local prefix and adding one (local prefix is `PCC-LBW-*`, `PCC-NBW-*`, or `PCC-ECOM-*` per blueprint). Do not write `reason_blocking_not_owned` or `Promotion criterion` to disk in any commit.
7. **Landing-page conditional sixth.** Inspect `advertising-landing-page.md` for whether the blueprint actually emits a typed header. If yes, repeat step 6's array edit and row insertion identically and reconcile with the existing `validation/no-navigation` lane. If no (consistent with the `validation/no-navigation` lane at line 124 and the dependency on `.claude/skills/_shared/subroutines/validation/no-navigation.md` at line 648), omit the array edit and the row entirely; document the exclusion in the blueprint dependencies section and this brief's `## Doc/Code Tensions`.
8. **Documentation index seventh.** Add `.claude/docs/reference-index.md` rows for `kit/typed-header-template.astro`, `kit/typed-mobile-nav-template.astro`, `libraries/typed-nav-rendering.md`, `subroutines/verify/nav-render-coverage.md`. Update related-docs columns where existing entries (`design-create-components/kit/contracts.md`, the in-scope blueprints) now point at the new library. List the new verifier in `.claude/docs/validation.md` alongside `MISSING_NAV_SPEC`, `NAV_COVERAGE_FAILED`, `NAV_PARITY_DRIFT`.
9. **Verification eighth.** Run `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run contracts:verify`, and `bun run framework:verify`. Confirm the new blocking rows pass `CROSS_CHECK_MATRIX` validation. Run a manual smoke recipe (documented in the library) against a consumer fixture whose `_navigation-spec.json` declares one `dropdown` and one `mega-menu`: confirm both panel markers plus sampled labels/hrefs appear in `dist/`; confirm the verifier FAILs cleanly when a label is removed and PASSes when restored; confirm a flat-fallback consumer (`allow_flat_navigation_fallback: true`, no spec) builds cleanly with a vacuous PASS.
10. **Hand off.** Rename the issue root to `C-ready-nav-rendering-layer` in both the worktree and the main checkout per the Issue State Sync Rule and Duplicate-State Guard.

## Review Addendum

- Last review date: 2026-05-23
- Checked by agent: Claude (independent pass after Codex self-check)
- Checker LLM: Claude Opus 4.7
- Addendum authored by: Claude
- Issue state: D-merge-nav-rendering-layer
- Summary: Contract review clean. All implementation surfaces match the merged execution brief; the three website blueprints carry the new blocking row with the four pinned literals and correct local-prefix max+1 identifiers; the landing-page exclusion is documented; `contracts:verify`, `hooks:typecheck`, and `framework:verify` exit green.

### Fix Checklist

- [x] Four new files created with correct shape, naming, and content (`kit/typed-header-template.astro`, `kit/typed-mobile-nav-template.astro`, `libraries/typed-nav-rendering.md`, `subroutines/verify/nav-render-coverage.md`).
- [x] Header template renders inner nav only and composes into the layout-owned `<slot name="nav">`; no double-wrap of `<header>`.
- [x] Verifier subroutine mirrors `verify/render-coverage.md`'s declarative shape (under 20 lines) and gates vacuous PASS on `allow_flat_navigation_fallback: true`.
- [x] Three website blueprints append `verify/nav-render-coverage` to `development-render-verify`'s `subroutines:` array and insert one blocking Phase Contracts row each with the four pinned literals (`enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`). Identifiers: PCC-LBW-907, PCC-NBW-030, PCC-ECOM-030 — each is local-prefix max+1.
- [x] No `reason_blocking_not_owned` or `Promotion criterion` written to disk in any row.
- [x] Landing-page blueprint carries no row; exclusion documented inline in the blueprint scope table and in the reference-index Related Docs column.
- [x] `meta-update-skill-subroutines` atomic upkeep landed: `test-verify/SKILL.md`'s advertised-subroutines table carries the `verify/nav-render-coverage` row alongside the new subroutine file.
- [x] Cross-references added without duplication in `dev-build-astro/SKILL.md` `## Universal Rules`, `dev-build-astro/libraries/islands-patterns.md`, `design-create-components/SKILL.md`, and `design-create-components/kit/contracts.md`.
- [x] `dev-build-astro/subroutines/phases/whole-skill-default.md` points `Header.astro`/`MobileNav.astro` generation at the canonical templates.
- [x] `.claude/docs/reference-index.md` carries rows for the four new files plus updated Related Docs columns for the touched skills and blueprints; `.claude/docs/validation.md` lists the new verifier alongside the three HALT codes.
- [x] `bun run contracts:verify` green (no warnings on the new rows).
- [x] `bun run hooks:typecheck` green.
- [x] `bun run framework:verify` exits 0.

### Informational (non-blocking)

- `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` was regenerated and now also captures a `### Canonical Projection Outputs` block whose source already lived in `dev-build-astro/libraries/content-separation-patterns.md` from prior commit `b7126490 feat(canonical-geo-source)`. The regeneration is mechanical fallout from the in-scope `islands-patterns.md` cross-reference edit and is needed to keep `framework:verify` green; no source content was authored in this issue beyond the scoped surface.
- `planning/plan.md` line 207's Regression Sub-Checklist still reads "the new advisory/blocking row literals" — a vestigial "advisory/" prefix from earlier framings. Implementation never wrote advisory rows; the live row shape is blocking-only. Documentation-only; no behavior impact.

## Regression Checklist

- [x] `composition-validator` still HALTs with `MISSING_NAV_SPEC` when `navigation.md` exists and `_navigation-spec.json` does not.
- [x] `design-create-components/gap-analysis` still HALTs with `NAV_COVERAGE_FAILED` when typed nav items have no component coverage.
- [x] `dev-build-astro/component-library-analysis` still HALTs (strict mode) with `NAV_COVERAGE_FAILED` when neither Strategy A nor Strategy B is present.
- [x] `dev-build-astro/content-extraction` still HALTs with `NAV_PARITY_DRIFT` when the typed structure does not survive into `navigation.json`.
- [x] Legacy flat-fallback consumers (no `_navigation-spec.json`, `allow_flat_navigation_fallback: true`) still build cleanly with a vacuous `nav-render-coverage` PASS.
- [x] `pattern-layout-template.astro` still contains `<header class="site-header" transition:persist="header">` and the `<slot name="nav">` inside it.
- [x] The three in-scope website blueprints (and the landing-page blueprint, when wired) still validate against `.claude/schemas/blueprint.schema.yaml`.
- [x] `bun run contracts:verify` is green with the new blocking rows in place.
- [x] `bun run framework:verify` is green.

- [x] Phase Contracts refresh literals are pinned across this brief and `planning/plan.md`: `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`, meta-skill upkeep gate `meta-update-skill-subroutines`.

## Rollout Notes

- No schema version bump.
- No migration script.
- Consumers running any in-scope website-development blueprint pick up the new renderer automatically on the next `framework-fetchmerge`.
- The verifier is additive; consumers without `_navigation-spec.json` (or with `allow_flat_navigation_fallback: true`) see no behavioral change.
- The Phase Contracts rows land as blocking on first write; consumers see no advisory-state intermediate commit.

## Done Means

- Every file in `## Implementation Scope` is created or updated.
- The regression checklist is green.
- `framework:verify` (including `contracts:verify`) is green.
- The reference-index audit at merge time is clean.
- Both implementation consultants have a substantive independent position plus a substantive rebuttal addendum and `implementation/plan.md` has been synthesized.

- Phase Contracts refresh done means: the three in-scope website-development blueprints carry the new blocking row with the four pinned literals (`enforced_by: test-verify`, `blocks_at_kind: verification-phase`, `blocks_at_target: development-render-verify`, evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`); the landing-page blueprint either carries the same row (when it emits a typed header) or carries no row with the exclusion documented; the meta-skill upkeep gate `meta-update-skill-subroutines` has been routed through; and `contracts:verify` is green on the merged rows.

## Framework Anchors

### Skills

- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-components/kit/contracts.md`
- `.claude/skills/design-create-components/SKILL.md`
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`
- `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/libraries/islands-patterns.md`
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/_shared/subroutines/validation/no-navigation.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/scripts/contracts-verify.ts`

### Principles

- `.claude/skills/_principles/principles-dev.md`
- `.claude/skills/_principles/principles-test.md`

### Root Artifacts

- `package.json` (only if a new verification script gets added; default expectation is no change).

## Doc/Code Tensions

- QA review found two implementation gaps: one stale advisory sentence in `planning/plan.md`, and missing fixture-backed smoke evidence for dropdown, mega-menu, removal failure, and flat-fallback vacuous PASS. Both gaps were resolved during implementation follow-up.

- Inherited from `planning/plan.md` and now resolved into the merged execution brief above. The Phase Contracts column literal correction (`blocks_at` → `blocks_at_target`) propagates to `planning/plan.md` in the same synthesis pass that closes this brief. No additional tensions observed during the implementation synthesis grounding pass.

## Addendum Log

- 2026-05-23 - Claude independent contract review (after Codex self-check) against the merged execution brief, the changed implementation surface, and live framework verifications. Re-grounded against `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/scripts/contracts-verify.ts`, and the touched blueprint precedents. Verified: four-pinned-literal correctness on PCC-LBW-907, PCC-NBW-030, PCC-ECOM-030 (each local-prefix max+1); landing-page row omission with documented exclusion; meta-skill atomic upkeep landed; reference-index and validation.md updates complete. `contracts:verify` ok, `hooks:typecheck` clean, `framework:verify` exits 0. Findings: none blocking. Two informational items recorded above (legacy snapshot regen carry-over, stale "advisory/" prefix in `planning/plan.md` regression sub-checklist). State remains at `D-merge-nav-rendering-layer`; merge is next.
- 2026-05-23 - Codex review addendum: checked implementation against the synthesized plan, framework anchors, changed files, and verification suite. No findings; issue advanced to `D-merge-nav-rendering-layer`. Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex.
- 2026-05-23 - Mandatory QA review found no template, verifier-shape, blueprint-wiring, landing-exclusion, or reference-index blocker, but left implementation incomplete on two verification/bookkeeping points: one stale advisory sentence remains in `planning/plan.md`, and the real consumer smoke recipe plus flat-fallback vacuous PASS were not evidenced beyond static checks. Checked off only the regression items supported by current evidence.
- 2026-05-23 - QA follow-up resolved both findings: `planning/plan.md` now states direct blocking Phase Contracts insertion, and a temporary fixture-backed smoke run proved dropdown + mega-menu PASS, nested-label removal FAIL, and `allow_flat_navigation_fallback: true` vacuous PASS. The HALT-code regression surfaces were also rechecked by `rg` and untouched-file diff.

- 2026-05-20 — Seeded implementation skeleton from `planning/plan.md`. Execution structure ordered, no edits performed yet.
- 2026-05-22 — Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-23 — Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, framework docs, and live `.claude/` surfaces without reading `implementation/claude.md`.
- 2026-05-23 — Claude independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, and live framework surfaces without reading `implementation/codex.md`.
- 2026-05-23 — Codex implementation rebuttal addendum written against Claude's independent implementation position only. Conceded kit naming, slot composition, verifier file size discipline, single-step blocking insertion, meta-skill atomic framing, and component-map prop shape. Refined `blocks_at_target` literal, PCC identifier discovery via grep+max+1, motion token cross-reference, and `allow_flat_navigation_fallback` gating.
- 2026-05-23 — Claude implementation rebuttal addendum written against Codex's independent implementation position only. Conceded kit naming, phase reuse, landing-page conditional, Strategy A/B peer framing, `blocks_at_target` literal correction, and meta-skill atomic framing. Pushed back on Codex's "promote to blocking" ordering with a direct-blocking-insertion refinement. Flagged three execution-blocking inconsistencies in `implementation/plan.md`'s `## Implementation Scope` that synthesis must rewrite before execution.
- 2026-05-23 — Implementation synthesis: every fork resolved on evidence; no user choice required. The merged execution brief above pins (a) the `blocks_at_target` column literal across all four durable surfaces; (b) direct-blocking row insertion on first write with no advisory state; (c) atomic meta-skill upkeep without a within-change commit-order rule; (d) kit filenames with the `*-template.astro` suffix; (e) verifier subroutine appended to the existing `development-render-verify` phase (no new phase); (f) Strategy A and Strategy B as equal peers; (g) conditional landing-page wiring with row omission on exclusion; (h) verifier predicate samples per-item label and href against `_navigation-spec.json`, with subroutine file mirroring the ~18-line shape of `render-coverage.md`; (i) PCC identifier assignment via grep+max+1 against each blueprint's local prefix; (j) motion-design token names cited from `pattern-tokens-template.yaml` and `motion-mount-guide.md`; (k) vacuous-PASS gated on `allow_flat_navigation_fallback: true`. Issue advances `I-draft → I-synth` awaiting approval, then `I-synth → I-ready` on approval.
