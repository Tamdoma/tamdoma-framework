Archived: imported into satellite-render-fidelity/brand-identity-wiring on 2026-08-24
# Seeded Issue

## User Intent Snapshot

The satellite-network blueprint should produce sites that each present a coherent, per-business visual identity: a favicon and a logo that (a) carry the site's real business name and (b) actually appear in the rendered page (header + browser tab). The framework already has a brand-asset synthesis layer intended to bootstrap these identities deterministically for asset-less networks (fabricated-business PBNs). The current blueprint synthesizes the asset *files* but they display an internal design-system codename and the logo never reaches the page, so operators perceive the sites as having "no logo" and a generic favicon.

## Observed Symptom

Across a fully built 10-site network, every site's generated brand assets are wrong in the same two ways:

1. The synthesized `logo.svg`, the favicon glyph letter, and the operator image brief all carry the **chosen design-system's display name** (e.g. "Vector Compass & Open Metric Room", glyph letter "V") instead of the site's business name.
2. The generated `logo.svg` is never referenced by the rendered header. The satellite header component renders a hardcoded typographic glyph plus a text wordmark, so the logo asset is served but never displayed on-page. The favicon *is* linked and renders, but as a generic single-letter tile.

The site header text wordmark uses the correct business-name value, confirming the real name is available in the pipeline — only the brand-asset synthesis layer resolves the wrong field.

## Expected Behavior

The brand-asset synthesis layer should seed the human-readable brand name, wordmark, and glyph from the site's **business name**, not from the design-system display name. The build should wire the synthesized logo into the header (replacing or backing the hardcoded typographic glyph) so it renders on-page, and the operator image brief should include a logo/favicon replacement path so the deterministic placeholder can be upgraded to a real brand mark. Favicon and logo should reference the same corrected identity.

## Violated Intent

The blueprint's brand layer is responsible for producing a per-site visual identity strong enough that a site reads as an independent local business. An identity that displays an internal codename, and a logo asset that is generated but never rendered, defeats that responsibility: the synthesized artifacts exist but do not fulfill the identity contract they were created to satisfy.

## Why This Is Systemic

The defect is in the blueprint's shared brand-asset skill and the header component contract, not in any per-network config or operator input. Every network built through this path inherits it: the image-bootstrap skill resolves the brand name from the design-system artifact rather than the business-data artifact, and the satellite header template has no input for a logo asset — it hardcodes a glyph. No operator action removed or misconfigured these; the asset-less-network case is exactly the case this layer is meant to handle, and it handles it with the wrong field and an unwired output.

## Broken Systemic Contract

Two coupled contracts are broken:

- **Identity source-of-truth:** brand-identity text (name, wordmark, glyph) must resolve from the business-data input, which the pipeline already carries and the header already uses correctly. The image-bootstrap layer instead resolves it from the design-system display name.
- **Asset consumption:** an asset the brand layer is contracted to produce (`logo.svg`) has no consumer. The header component contract does not accept or render a logo asset, so a produced deliverable is structurally orphaned. There is no gate that fails when a synthesized brand asset is never referenced by the build.

## Scope Of The Problem

- **Primary surface:** the brand-asset synthesis skill (`design-bootstrap-image-slots`) — the name/glyph/wordmark resolution and the operator brief, which read the design-system display name instead of the business name.
- **Secondary surface:** the satellite header component contract in the build path (`dev-build-astro` header template / per-site `Header.astro` shape) — it hardcodes a typographic glyph and has no logo-asset input, so the synthesized logo is never consumed.
- **Tertiary surface:** the operator image brief (`helper-prompt.md`) covers page rasters (hero/inline/og) but has no logo or favicon replacement entry, so there is no framework path from placeholder to real brand mark.
- **Out of scope:** the deterministic SVG rendering primitives themselves (they render fine given correct inputs); page-section layout variance (already filed under `blueprint-layout-variance`); any one-off local remediation of the already-built `comfort-first-hvac-2026-q3` network.

## Recommended Direction

1. In the brand-asset synthesis skill, resolve brand-identity text (name, glyph letter, wordmark) from the business-data / persona business-name field — the same value the header wordmark consumes — not from the chosen design-system display name. Apply consistently to `logo.svg`, favicon, `og-card-template.svg`, and the `helper-prompt.md` operator brief header.
2. Extend the satellite header component contract to accept and render the synthesized logo asset (as the brand mark, optionally with the text wordmark), instead of a hardcoded glyph, so a produced logo appears on-page.
3. Add a logo/favicon entry to the operator image brief so the deterministic placeholder has a defined upgrade path to a real brand mark.
4. Add a build-time or audit gate that flags a synthesized brand asset that no template references, so orphaned-deliverable regressions are visible rather than silent.

## Acceptance Criteria

1. For each site in a full build, the synthesized `logo.svg`, favicon, and operator brief display the site's business name (and a glyph derived from it), never the design-system display name.
2. The rendered header of each built site references and displays the synthesized logo asset (verifiable in `dist/` HTML), not only a hardcoded glyph.
3. The favicon and logo present the same corrected identity.
4. The operator image brief includes a logo/favicon replacement entry.
5. A gate fails (or warns visibly) when a synthesized brand asset is produced but referenced by no template.
6. The satellite-network blueprint test asserts brand-name provenance (business name, not design-system name) in a per-site brand-asset fixture.

## Constraints And Exclusions

- Do not require operator-supplied brand assets; the deterministic placeholder path must remain the default for asset-less networks and must be correct on its own.
- Do not alter the deterministic SVG rendering primitives beyond the inputs they receive.
- Do not fold this into `blueprint-layout-variance`; brand-mark identity/wiring and page-section layout variance are separate contracts.
- Do not retroactively re-run previously approved networks as part of the framework fix; local remediation of the current network is a separate operator task.

## Sanitized Evidence Summary

In a fully built 10-site satellite network, each site carried a synthesized `logo.svg` and `favicon.svg` plus an operator image brief. All three displayed the chosen design-system's display name and its initial letter as the brand identity rather than the business name, while the site header's text wordmark simultaneously displayed the correct business name — showing the correct value was available in the pipeline and only the brand-asset layer resolved the wrong field. The synthesized `logo.svg` was present in both the image-bootstrap folder and the built public directory but was referenced by no header markup; the header rendered a hardcoded typographic glyph plus text, so the logo never appeared on-page. The favicon was correctly linked and rendered, but as a generic single-letter tile bearing the wrong (design-system) letter. The operator image brief enumerated page rasters only, with no logo or favicon replacement entry.

## Grounding Anchors

- `.claude/skills/design-bootstrap-image-slots/SKILL.md`
- `.claude/skills/design-create-design-system/SKILL.md`
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/shared/logo-templates/`
- `.claude/docs/reference-index.md`
- `seo/satellite-network/comfort-first-hvac-2026-q3/site-1/06-images/logo.svg`
- `seo/satellite-network/comfort-first-hvac-2026-q3/site-1/06-images/helper-prompt.md`
- `seo/satellite-network/comfort-first-hvac-2026-q3/site-1/07-build/public/{logo.svg,favicon.svg}`
- `seo/satellite-network/comfort-first-hvac-2026-q3/site-1/07-build/src/components/Header.astro`
- `seo/satellite-network/comfort-first-hvac-2026-q3/site-1/07-build/src/layouts/BaseLayout.astro`

## Doc/Code Tensions

The `media-asset-preparation` subroutine documents brand assets (`logo.*`, `favicon.*`) flowing from an operator-provided `source_brand_path`, while the satellite path instead relies on `design-bootstrap-image-slots` to synthesize them deterministically — two different brand-asset provenance stories with no single documented owner of the "which name seeds the brand mark" contract. This ownership gap is consistent with the observed defect: the synthesis skill chose the design-system name because no contract designates the business name as the identity source-of-truth for synthesized assets.
