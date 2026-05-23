# Position

This issue should proceed, but the planning contract should tighten around the live framework ownership boundaries instead of treating the nav renderer as a free-standing feature. The framework already owns the upstream typed navigation contract through `navigation-spec-v1`, the `design-create-components` navigation coverage contract, and `dev-build-astro` navigation parity preservation; the missing piece is the runtime render owner plus a verification phase that proves the built HTML still honors the typed shape (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/design-create-components/subroutines/build/component-construction.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).

Codex's position is that `dev-build-astro` owns the canonical typed header and mobile-nav renderer because that skill is the development-phase owner that consumes composition maps, materializes Astro components, and writes the final site output (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/skills/dev-build-astro/SKILL.md`). `design-create-components` should keep producing and validating standalone `comp-dropdown-*`, `comp-mega-menu-*`, and `comp-mobile-nav` component definitions, but it should not become the runtime renderer owner (`.claude/skills/design-create-components/SKILL.md`, `.claude/skills/design-create-components/subroutines/build/component-construction.md`).

The current phase brief is directionally right, but I would adjust two details before synthesis. First, wire the new nav render check into the existing `development-render-verify` phase rather than adding a separate `nav-render-verify` phase, because all four named blueprints already route rendered-output verification through `test-verify` at `development-render-verify` (`.claude/docs/phase-lifecycle.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`). Second, the advertising landing-page blueprint must be conditional: it currently carries a `validation/no-navigation` pre-deploy check, so this issue should not force global navigation onto landing pages that intentionally avoid navigation leakage (`.claude/skills/_shared/subroutines/validation/no-navigation.md`).

# Recommended Direction

## Fork A: Renderer Placement

Prefer a concrete `dev-build-astro` kit template pair plus a citable library contract:

- Add `.claude/skills/dev-build-astro/kit/typed-header-template.astro`.
- Add `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`.
- Add `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`.

The kit files should be the materialized implementation surface. The library file should define the contract: input shape, `item.type` dispatch table, marker attributes, keyboard behavior, reduced-motion behavior, and how Strategy A and Strategy B are recognized. This follows the framework split where `SKILL.md` advertises universal skill behavior, subroutines own execution procedure, kit files provide reusable implementation material, and libraries provide citable methodology (`.claude/workflow/skill-shape-contract.md`, `.claude/skills/dev-build-astro/SKILL.md`).

Do not put the canonical renderer under `design-create-components/kit/`. That skill produces design component artifacts; `dev-build-astro` is the owner that consumes the component library and composition maps and builds Astro output (`.claude/docs/framework-overview.md`, `.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`).

## Fork B: Renderer Strategy

Use data-first dispatch on `item.type` as the invariant. The renderer should branch on `link`, `cta`, `dropdown`, and `mega-menu`, and it should always produce server-rendered markup for typed panel items when the input is valid (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).

I would not describe the Strategy B path as "fallback" in the implementation plan. The live `component-library-analysis` contract already allows two valid strategies: standalone nav components wired into the header, or hierarchical markup embedded inside the header (`.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`). The implementation should preserve that distinction:

- Strategy A: when the component map/library provides standalone nav components for the typed item, materialize or import them into the header.
- Strategy B: when the header component owns hierarchical markup, the typed renderer emits the panel inline.

Missing invalid inputs should keep failing at the existing upstream gates; the renderer should not mask `NAV_COVERAGE_FAILED` or `NAV_PARITY_DRIFT` by quietly succeeding through a permissive path (`.claude/skills/design-create-components/subroutines/build/component-construction.md`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).

## Fork C: Verifier Placement and Strictness

Add a new `test-verify` subroutine, `verify/nav-render-coverage`, and wire it into the existing `development-render-verify` phases alongside `verify/render-coverage` (`.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/render-coverage.md`). Keep it strict: if `_navigation-spec.json` declares `dropdown` or `mega-menu` top-level items and built HTML lacks the documented panel marker for those items, return `FAIL` with per-item citations.

Do not extend `verify/render-coverage.md` for this. That subroutine is currently a sampled expected-content-string check; navigation coverage has different inputs, a different expected-output model, and a different failure explanation (`.claude/skills/test-verify/subroutines/verify/render-coverage.md`). A separate subroutine fits the skill-shape contract better and lets blueprints compose it explicitly through `subroutines:` (`.claude/workflow/skill-shape-contract.md`).

For Phase Contracts, promote the sibling advisory rows to blocking rows using `enforced_by: test-verify`, `blocks_at_kind: verification-phase`, and evidence `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`; that is the shape accepted by the live contracts verifier (`.claude/workflow/scripts/contracts-verify.ts`).

# Risks

1. **Landing-page overreach.** The advertising landing-page blueprint has a no-navigation validation lane. The nav renderer should only apply there if a landing-page flow actually emits a typed header; otherwise the issue should document the exclusion instead of wiring a nav gate that fights the conversion contract (`.claude/skills/_shared/subroutines/validation/no-navigation.md`).

2. **False confidence from marker-only checks.** Marker checks are necessary, but a bad implementation could stamp markers without preserving real nested labels and hrefs. The verifier should check both marker presence and a per-item label/href sample for each typed panel item, using the source `_navigation-spec.json` as authority (`.claude/skills/design-create-compositions/kit/contracts.md`, `.claude/skills/test-verify/subroutines/verify/render-coverage.md`).

3. **Strategy A/B ambiguity.** The existing dev-build contract accepts both standalone and embedded hierarchical nav strategies. The plan should state exactly how the renderer treats each strategy, or implementers may accidentally create a third path that bypasses the component library without proving it still renders typed structure (`.claude/skills/dev-build-astro/subroutines/phases/component-library-analysis.md`).

4. **Phase churn.** Adding a brand-new `nav-render-verify` phase would require phase-table, Phase Contracts, handoff, and state-machine reasoning across every blueprint. Reusing `development-render-verify` keeps the change smaller and matches the existing explicit verification phase model (`.claude/docs/phase-lifecycle.md`).

5. **Reference index drift.** This issue adds new framework surfaces; every new or materially changed file must be captured in `.claude/docs/reference-index.md` in the same implementation pass (`.claude/docs/reference-index.md`).

# Simpler Alternative

The simplest acceptable version is:

1. Add `typed-nav-rendering.md` under `dev-build-astro/libraries/`.
2. Add one concrete typed `Header.astro` template and one typed `MobileNav.astro` template under `dev-build-astro/kit/`.
3. Update `dev-build-astro` default build guidance so generated headers consume `src/data/shared/navigation.json` and dispatch on `item.type`.
4. Add `test-verify/subroutines/verify/nav-render-coverage.md`.
5. Append `verify/nav-render-coverage` to existing `development-render-verify` phases for website blueprints, and make the landing-page blueprint conditional on whether it actually emits typed navigation.

This avoids a new skill, a new UI dependency, a new schema version, and a new blueprint phase. It also preserves the framework rule that static navigation belongs in Astro/CSS, with no Svelte island for dropdown open/close (`.claude/skills/dev-build-astro/libraries/islands-patterns.md`).

# Checklist

## Planning Adjustments Before Synthesis

- [ ] Change Workstream 5 from "add a `nav-render-verify` phase" to "append `verify/nav-render-coverage` to the existing `development-render-verify` phase" for blueprints that render typed navigation.
- [ ] Keep `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` conditional because its current validation stack warns on navigation leakage.
- [ ] Replace "fallback inline rendering" wording with "Strategy B embedded typed rendering" so invalid missing inputs still fail upstream.
- [ ] State that `navigation-spec-v1` remains unchanged.
- [ ] State that `NAV_COVERAGE_FAILED`, `NAV_PARITY_DRIFT`, and flat-navigation legacy behavior remain unchanged.

## Implementation Contract Shape

- [ ] Add `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md`.
- [ ] Add `.claude/skills/dev-build-astro/kit/typed-header-template.astro`.
- [ ] Add `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro`.
- [ ] Update `dev-build-astro/SKILL.md` universal rules to cite typed nav rendering.
- [ ] Update `dev-build-astro/subroutines/phases/whole-skill-default.md` and the relevant page/header assembly guidance to materialize the typed templates.
- [ ] Add `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md`.
- [ ] Add `verify/nav-render-coverage` to `test-verify/SKILL.md`.
- [ ] Append `verify/nav-render-coverage` to existing `development-render-verify` phases where typed navigation is in scope.
- [ ] Promote the Phase Contracts advisory row to a blocking `test-verify` / `verification-phase` row once the evidence file exists.
- [ ] Update `.claude/docs/reference-index.md` for every new and materially changed framework file.

## Verification Expectations

- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify`.
- [ ] Add or reuse a fixture/smoke path where `_navigation-spec.json` declares one `dropdown` and one `mega-menu`, then prove the built HTML contains panel markers and representative nested labels/hrefs.
- [ ] Prove the legacy flat-navigation path does not require panel markers when `_navigation-spec.json` is absent and `allow_flat_navigation_fallback: true` is explicitly set.

## Rebuttal Addendum

Claude's independent position is correct on the Phase Contracts lane: this issue should remain a kept sibling, the current blueprint contract row should stay advisory until the renderer and verifier exist, and the implementation pass must promote that row to blocking in the same change that lands `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` (`.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`). That matches the existing phase model where deeper render fidelity checks belong in explicit `test-verify` phases, and it avoids pretending `contracts:verify` can prove a runtime owner that has not shipped yet (`.claude/docs/phase-lifecycle.md`).

The gap in Claude's position is that it only answers the sibling Phase Contracts bookkeeping question. It does not resolve the planning forks that determine the actual implementation: the renderer owner, the `item.type` dispatch strategy, the Strategy A/Strategy B relationship, and the verifier's concrete input/output contract. Synthesis should therefore keep Claude's advisory-row language, but should not let that narrow position replace the runtime plan. The runtime owner should still be `dev-build-astro`, because that skill consumes the typed navigation data and writes the final Astro site output (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`).

Claude also reinforces Codex's view that the verifier belongs on the existing `development-render-verify` surface, not in a brand-new phase. Its independent position names `development-render-verify` across the same blueprint set, which aligns with the framework rule that deeper semantic and fidelity checks are modeled as explicit `test-verify` verification phases after risky output is produced (`.claude/docs/phase-lifecycle.md`, `.claude/docs/validation.md`). The implementation plan should append `verify/nav-render-coverage` to that existing phase where typed navigation is in scope.

One important synthesis caveat remains: Claude names the advertising landing-page blueprint in the uniform set, but it does not address the live `validation/no-navigation` constraint that treats navigation links as conversion leakage. The final plan should keep landing-page wiring conditional on an actual typed-navigation header, otherwise the issue would make a verification row fight a landing-page validation rule (`.claude/docs/framework-overview.md`, `.claude/docs/validation.md`, `.claude/skills/_shared/subroutines/validation/no-navigation.md`).

Net: adopt Claude's advisory-to-blocking promotion language, keep Codex's `dev-build-astro` runtime ownership and separate `verify/nav-render-coverage` subroutine, and carry the landing-page conditional into synthesis.

## Addendum Log

- 2026-05-20 - Placeholder file created during issue migration from `issues/P-draft-nav-rendering-layer.md`. Awaiting Codex's independent planning pass.
- 2026-05-23 - Codex independent planning pass written from `planning/plan.md`, framework docs, and live framework surfaces without reading `planning/claude.md`.
- 2026-05-23 - Codex rebuttal addendum written against Claude's independent planning position only.
