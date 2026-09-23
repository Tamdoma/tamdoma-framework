# Client fonts, slot A

## Findings
- Google-only rule: `design-create-design-system/subroutines/tokens/typography-scale.md:13-39`, checklist `:67-69`, SKILL `:288,402-404`. No input for client-supplied fonts beyond `existing_brand_guidelines` (`SKILL.md:86,191`). The design system also chooses fonts when the client gives none.
- Overused-font is Pass-1 hard-fail, "absolute unless the workspace carries a per-occurrence written exception" (`_principles/principles-design.md:21`). Exception mechanism exists: `hook-admin.mjs ignore-value overused-font <font>` (`impeccable-design-contract/reference/hooks.md:65,74`). A client on Inter today blocks the phase until someone writes an exception by hand.
- Mockups load one Google Fonts URL from tokens (`design-create-mockup/kit/contracts.md:44,54,84,115`, `kit/pattern-mockup-template.html:8-9`).
- Build prefers local `@fontsource` packages; the architecture verifier blocks external `@import url()` fonts (`dev-build-astro/libraries/tailwind-integration-reference.md:150-166`); CSP `font-src 'self'` (`csp-security-guide.md:23,72,125`). Self-hosted files already fit the build.
- Lens serves .woff/.woff2/.ttf with relative paths (`integrations/lens/README.md:141-143`), so self-hosted files work in the client review.
- Research, primary: Adobe Fonts webfont licensing (helpx.adobe.com/fonts/using/webfont-licensing.html, read 2026-09-23 via search): self-hosting Adobe Fonts files is not allowed; embed code only; no domain list needed. Self-hosting needs a foundry license.

## T1 options
- A (recommended): client fonts are client facts. Any source is accepted, and the overused-font rule does not apply to client-supplied families. The rule stays as a named-avoid hint only for fonts we choose.
- B: keep the blocking rule and write a per-font exception each time. Manual step every job.
- C: substitute a similar Google font. Breaks brand.

## T2 options
- A (recommended): each variant picks its own fonts as part of its direction. The chosen variant's fonts become final, with no token rebuild (Q2-A). Fits the lock.
- B: the design system picks one pair for all 3 variants (today). Removes a major source of variation.

## T3 options
- A (recommended): self-hosted files in the deliverable, `@font-face` with relative paths, used by mockups, Lens and build alike. Operator confirms the client holds a web license for the files. A hosted kit (Adobe Fonts) is used through its embed code where the client licenses it that way, which needs CSP updates in the build.
- B: Google Fonts only; non-Google client fonts are replaced. Contradicts T1-A.
- Pitfall: license is a human-only prerequisite; desktop-only licenses do not cover web use.
