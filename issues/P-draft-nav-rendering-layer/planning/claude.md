# Position

The typed-nav rendering layer should be specified once at the framework level, inside the existing `dev-build-astro` skill, materialized as a kit template plus a library contract, and enforced at render time by one new `test-verify` subroutine wired into every website-development blueprint. The schema-rendering half of `navigation-spec-v1` is framework-owned; treat that ownership as the durable contract and stop letting it slip past the build boundary.

This is not a Header.astro patch on top of an otherwise-correct pipeline. Three design-time gates already shout about the typed shape (`MISSING_NAV_SPEC`, `NAV_COVERAGE_FAILED` × 2, `NAV_PARITY_DRIFT`) and the runtime quietly throws the shape away. Consumers experience a contract that lies — typed-nav passes four gates and then the visible site renders flat. The fix is to close the loop with a canonical renderer and a render-time verifier, not to relitigate the schema or the upstream gates.

## Recommended Direction

1. **One framework-owned contract document, one kit template per surface, one verifier.**
   - `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` (new) — the contract: dispatch table on `item.type`, panel idiom (tokens), a11y contract (ARIA + Escape + focus management), `prefers-reduced-motion` rule, marker grammar the verifier reads. This is the durable artifact reviewers and consumers can both cite.
   - `.claude/skills/dev-build-astro/kit/typed-header.astro` (new) — the materialized canonical desktop template, kept inside the skill that already owns `pattern-layout-template.astro`.
   - `.claude/skills/dev-build-astro/kit/typed-mobile-nav.astro` (new) — the matching `<details>/<summary>` accordion companion.
   - `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` (new) — modeled on `render-coverage.md`; reads upstream `_navigation-spec.json`, builds the project (or assumes it built), greps `dist/` for the marker attribute on every typed item, returns PASS/FAIL with citations.

2. **Hybrid renderer strategy (Fork B): dispatch on `type`, mount-or-inline by component-map presence.**
   The `dev-build-astro/component-library-analysis.md` Strategy-A-or-Strategy-B fork is real and useful; do not collapse it. The renderer's first responsibility is the `item.type` switch. When `_component-map.json` advertises a matching `comp-dropdown-<group>` or `comp-mega-menu-<group>` Astro component, mount it. When the consumer's pipeline did not produce a standalone component (Strategy B path inside the upstream skill), render the typed shape inline using the same idiom. This preserves both upstream paths, removes the runtime decision from the consumer, and keeps the marker attribute uniform regardless of which strategy is used.

3. **Marker grammar belongs to the renderer contract, not to the verifier.**
   Define one canonical marker attribute (proposal: `data-nav-panel-type="mega-menu" | "dropdown"`) in the new library. The verifier consumes that grammar. If the marker grammar lives in the verifier, the renderer and verifier drift the moment either changes; if it lives in the contract document, both files reference the same source.

4. **Fork A — placement: inside `dev-build-astro`, not `design-create-components`.**
   The standalone-component layer in `design-create-components` is correct as a coverage gate but wrong as a renderer home. `design-create-components` produces a library HTML/JSON deliverable; it does not own Astro file synthesis. `dev-build-astro` is the skill that already materializes `Header.astro` from `pattern-layout-template.astro` and consumes both the typed JSON and the component map. Putting the template inside `dev-build-astro/kit/` plus the contract inside `dev-build-astro/libraries/` matches the existing ownership boundary documented in `dev-build-astro/SKILL.md` Universal Rules.

5. **Verifier strict by default; one subroutine, four blueprints, identical wiring.**
   `nav-render-coverage` runs in strict mode (FAIL on missing markers). Wire it into all four website-development blueprints (`local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`) with identical `phases:` entries calling `test-verify` with `subroutines: [verify/nav-render-coverage]`. If `advertising-landing-page` does not produce typed nav, skip with a documented note in the implementation pass. Strict matches the rest of the typed-nav pipeline; warn-only continues the same false-confidence loop.

6. **Cite the canonical name `comp-header` everywhere; do not introduce `comp-site-header`.**
   The seed report's `comp-site-header` is a terminology import from the consumer project. The framework canon is `comp-header` / `comp-header-main` plus the standalone siblings `comp-dropdown-*`, `comp-mega-menu-*`, `comp-mobile-nav`. Locking the issue's vocabulary on the canonical names prevents the implementation drifting into a parallel renaming.

## Risks

- **Verifier coupling to the build directory layout.** `dist/` is the conventional Astro output, but consumers can configure other output paths. Mitigation: the verifier reads the build output path from the upstream `dev-build-astro` handoff (`handoff.outputs.dist_path` or equivalent), not a hard-coded literal. If `dev-build-astro` does not currently expose that field, expose it in the same edit pass — that is one additional handoff schema property, not a new artifact.
- **Inline rendering drift from the standalone components.** If the inline branch of the hybrid renderer diverges visually from `comp-dropdown-*` / `comp-mega-menu-*`, consumers will see two different aesthetics depending on which path their pipeline took. Mitigation: both branches consume the same design tokens and the same marker grammar. The visual idiom section in `libraries/typed-nav-rendering.md` is the single source for both branches.
- **`prefers-reduced-motion` swallowed by consumer CSS.** A consumer's design system can override a global transition with a more specific selector. Mitigation: implement the reduced-motion rule against a design-token-named CSS variable so consumers' overrides compose with it rather than fighting it (`transition: var(--nav-panel-transition)` and `@media (prefers-reduced-motion: reduce) { :root { --nav-panel-transition: none; } }`).
- **Blueprint wiring drift across the four blueprints.** Four manually edited files invite paste-time inconsistencies. Mitigation: factor the new phase into a single string and copy-paste verbatim; the `check-issue` pass should diff the four entries.
- **`pattern-layout-template.astro` carries an existing `transition:persist="header"` directive.** The new renderer must preserve it; Astro's view-transitions persist the header across navigations, and a regression there would cause flicker.
- **`advertising-landing-page` may not consume typed nav.** Wiring the verifier into it unconditionally could produce a false FAIL on a blueprint that legitimately has no `_navigation-spec.json`. Mitigation: the verifier already PASSes when the upstream spec is absent (per the verifier contract above); confirm during implementation rather than skipping the wiring.

## Simpler Alternative

A consumer-side patch would solve one project: write a custom `Header.astro` that switches on `item.type` and ship it. This is the path the seed report calls out as wasteful — ~190 lines of net-new Astro/Tailwind/inline-JS per consumer, no shared idiom, no shared a11y rule, no end-to-end gate.

Inside the framework, the simpler alternative is: skip the verifier, ship only the renderer and contract, and rely on consumer-side QA to notice. This is cheaper to ship but recreates the original failure mode — the design-time gates remain false confidence. Recommend against; the render-time verifier is the smallest addition that closes the contract loop and the rest of the typed-nav pipeline is already strict.

A second simpler alternative is to put everything inside one library file and skip the kit templates. This is tempting but conflicts with `dev-build-astro`'s existing pattern of materializing templates from `kit/`; consumers and downstream skills expect a file to point at.

## Checklist

- [ ] Lock vocabulary on `comp-header` / `comp-header-main`, `comp-dropdown-*`, `comp-mega-menu-*`, `comp-mobile-nav`. Reject any artifact using `comp-site-header`.
- [ ] Specify the marker grammar (`data-nav-panel-type`) in the contract document, not the verifier.
- [ ] Confirm `dev-build-astro` handoff outputs include the built dist path; if not, plan to add it in the same edit pass.
- [ ] Write `libraries/typed-nav-rendering.md` with `## Dispatch Table`, `## Panel Idiom`, `## Accessibility Contract`, `## Marker Grammar`, `## Hybrid Strategy`, `## Reduced Motion`.
- [ ] Materialize `kit/typed-header.astro` honoring the contract.
- [ ] Materialize `kit/typed-mobile-nav.astro` honoring the contract.
- [ ] Cross-reference the new library from `dev-build-astro/libraries/islands-patterns.md` (one sentence; no duplicate policy).
- [ ] Cross-reference the new library from `design-create-components/kit/contracts.md`'s Navigation Coverage Contract.
- [ ] Add `verify/nav-render-coverage.md` modeled on `verify/render-coverage.md`.
- [ ] Wire the verifier into all four website-development blueprints identically.
- [ ] Update `.claude/docs/reference-index.md` and `.claude/docs/validation.md` in the same pass.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
- [ ] Hand off to `check-issue` with the root renamed to `C-ready-nav-rendering-layer`.

## Rebuttal Addendum

Pending Codex's independent planning position. Will be written without reading Codex's own rebuttal addendum, per the standard review sequence.

## Addendum Log

- 2026-05-20 — Initial independent planning position written from `planning/plan.md` and live framework surfaces (`design-create-compositions/kit/contracts.md`, `design-create-components/{SKILL.md, kit/contracts.md, subroutines/analysis/gap-analysis.md, subroutines/build/component-construction.md}`, `dev-build-astro/{SKILL.md, kit/pattern-layout-template.astro, libraries/islands-patterns.md, subroutines/phases/{content-extraction.md, component-library-analysis.md, whole-skill-default.md}}`, `test-verify/{SKILL.md, subroutines/verify/{component-coverage.md, render-coverage.md}}`, all four website-development blueprints). Did not read `codex.md` per the standard review sequence.
