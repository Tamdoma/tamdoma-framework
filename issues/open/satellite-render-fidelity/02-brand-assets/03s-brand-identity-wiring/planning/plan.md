# Planning Brief

Series: `issues/open/satellite-render-fidelity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `02-brand-assets`
Issue root: `issues/open/satellite-render-fidelity/02-brand-assets/03s-brand-identity-wiring/`

## User Intent Snapshot

- Requested change: Synthesized per-site brand assets carry the design-system display name instead of the business name, and the generated logo.svg is never rendered by the satellite header.
- Outcome sought: Every built site's logo, favicon, and operator brief carry the business-derived identity, and the synthesized logo actually renders in the page.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Where the business-name field is authoritative, and whether the header consumes the synthesized logo by contract or by convention.

## Observed Symptom

Across a 10-site build every logo.svg, favicon glyph letter, and operator image brief displayed the design-system display name and its initial letter, and the logo.svg was referenced by no header markup while the header rendered a hardcoded typographic glyph.

## Expected Behavior

Brand-identity text seeds from the site's business name, the synthesized logo renders in the header, and favicon and logo present the same corrected identity.

## Scope Of The Leaf

- `.claude/skills/design-bootstrap-image-slots/SKILL.md` and `.claude/skills/design-create-design-system/SKILL.md` - brand-asset synthesis and the name/glyph/wordmark resolution. Primary edit surface.
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md` - the operator image brief that must gain a logo/favicon replacement entry.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - the header contract that must render the synthesized logo.
- Per-site synthesized assets (`logo.svg`, `favicon.svg`, `og-card-template.svg`, `helper-prompt.md`) as outputs, not edit targets.

Sibling boundaries:
- `pattern-layout-template.astro` is shared with `satellite-layout-uniformity`; this leaf is serial behind it and inherits whatever structural shape that leaf settles. Add only the logo-asset input.
- A satellite `Header.astro` is shared with `mobile-render-verification`; this leaf is serial behind it and must keep its mobile invariants passing.

## Deliverables

1. Business-name-sourced brand-identity text resolution across the synthesis path in `.claude/skills/design-create-design-system/` and `.claude/skills/design-bootstrap-image-slots/`.
2. A header contract in `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` that renders the synthesized logo.
3. A logo/favicon replacement entry in `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`.
4. A gate that fails or warns on a synthesized brand asset no template references.
5. Blueprint test coverage asserting brand-name provenance in a per-site fixture.

## Recommended Direction

Resolve brand-identity text from the business-data persona business-name field across logo.svg and favicon and og-card-template.svg and helper-prompt.md, extend the header contract to render the synthesized logo, add a logo and favicon replacement entry to the operator brief, and gate on synthesized brand assets that no template references.

## Detailed Checklist

### W1 - Source identity from the business
- [ ] Locate the authoritative business-name field in the business-data/persona input.
- [ ] Resolve name, wordmark, and glyph from it across logo, favicon, og-card template, and the helper prompt.
- [ ] Keep the deterministic placeholder path as the default; do not require operator-supplied assets.

### W2 - Render the synthesized logo
- [ ] Extend the header contract to accept and render the synthesized logo asset.
- [ ] Replace the hardcoded typographic glyph path with the asset, keeping a defined behavior when no asset exists.
- [ ] Re-run the mobile-render invariants from the sibling leaf; header geometry must still pass.

### W3 - Close the operator loop
- [ ] Add a logo/favicon replacement entry to the operator image brief.
- [ ] Gate on a synthesized asset that no template references, so this class of defect cannot ship silently again.

### Regression and preservation
- [ ] SVG rendering primitives are unchanged beyond their inputs.
- [ ] Not folded into blueprint-layout-variance.
- [ ] Previously approved networks are not re-run.
- [ ] Blueprint test asserts brand-name provenance for a per-site fixture.

## Acceptance Criteria

Every built site's logo and favicon and operator brief display the business-derived identity, the rendered header references the synthesized logo in dist HTML, the operator brief carries a logo and favicon replacement entry, a gate fails or warns on an unreferenced synthesized asset, and the blueprint test asserts brand-name provenance in a per-site fixture.

## Constraints And Exclusions

Keep the deterministic placeholder path as the default without requiring operator-supplied assets, do not alter the SVG rendering primitives beyond their inputs, do not fold into blueprint-layout-variance, and do not retroactively re-run previously approved networks.

## Grounding Anchors

- `.claude/skills/design-create-design-system/SKILL.md` - brand-identity text resolution during synthesis.
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` - image-slot bootstrap and the synthesized asset set.
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md` - the operator image brief.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - the header that must reference the synthesized logo.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.

## Addendum Log

- 2026-08-24: materialized as leaf `brand-identity-wiring` of series `satellite-render-fidelity` from consolidated seed `issues/open/brand-identity-wiring.md`; grill resolved with strict defaults (smallest_safe_change_bias yes, decline_new_stores yes, park_on_doubt yes).
