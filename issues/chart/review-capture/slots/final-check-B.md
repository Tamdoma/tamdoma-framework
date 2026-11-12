# Slot B final-shape check

Read 2026-11-12. T3 = local source/proof.

## Binding decisions

- FC1 · The unconditional exclusion of `details.site-menu` panel controls misses supported desktop inline navigation. `EXPR_HEADER_FIT` deliberately discovers `details.site-menu ul`; the existing synthetic desktop fixture renders its inline nav through that menu. Those labels would have no `label_lines`, so the new reviewer condition could still pass their between-word wraps. Change the exclusion to phone menu-panel content only, retaining visible desktop inline nav controls inside details. Evidence T3: `.claude/skills/_shared/libraries/page-measure.mjs:EXPR_HEADER_FIT` and `.claude/skills/_shared/libraries/page-measure.test.ts`, FIXTURE_HTML and “nav-chrome ops measure a synthetic fixture page”, read 2026-11-12.
- FC2 · The stated independence conflicts with “late fonts removed by capture-settle's font wait.” Label-lines cannot promise settled text geometry on HEAD without that change. Keep separate completion owners, but record capture-settle as a real prerequisite if its font wait supplies L2's guarantee. Alternatively give label-lines an independently sufficient font-ready observation path and explain how the shared implementation avoids duplicate ownership. File overlap alone does not establish availability. Evidence T3: `forks/label-lines.md` Taken and `forks/capture-settle.md` Taken, read 2026-11-12; existing `measureHeaderFit`/`measurePhoneHeader` do not await fonts, and CSS Font Loading ready governs completed font layout (T1: https://www.w3.org/TR/css-font-loading-3/#font-face-set-ready, read 2026-11-12).

Capture-settle's final shape: none. The finite/nonzero-rate filter, natural motion inventory before normalization, existing interactive proofs and instant-scroll lock resolve my earlier objections. The recorded loop limitation and script-chain exclusion bound the claim.

Standing label-lines dissents: retain the already-recorded positions on phone-menu facts and producer instructions. They are product choices, not additional final-shape defects.

## Implementer guess

Brand identity remains unspecified: package phone brand geometry currently includes all visible header text outside the menu, so it cannot identify which action control the new walk should exclude. Name and prove the brand-exclusion rule for logo-linked and text-only brands beside a CTA before implementation. T3: `page-measure.mjs:EXPR_PHONE_HEADER` and `.claude/skills/_shared/libraries/site-design.ts:SITE_PACKAGE_RULES`, read 2026-11-12.
