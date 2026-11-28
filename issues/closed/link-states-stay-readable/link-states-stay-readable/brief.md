# Brief: link-states-stay-readable

## What

A new frozen renderer version drops the `.text-role-link:hover` color rule (the underline stays), and every focus rule reads the ring variable of the scheme in force. The design save check measures text contrast in hover and keyboard-focus states on the home preview, in every scheme the package emits, with menus closed and open, and refuses a package whose state text falls below WCAG AA.

## Why

Tamdoma/tamdoma-framework#867: the renderer's hover rule out-weighed the package's link color and turned nav text the same color as its navy header band. In dark mode it read the light-scheme variable. No check measured hover or focus states, so the human gate caught it.

## Done-criteria

1. In the new renderer version, the package stylesheet `packageStylesheetLines` emits no color change for `.text-role-link:hover`, keeps the link underline, and the `a/button/summary:focus-visible` and `.skip-link:focus` rules read the current scheme's ring variable in each emitted scheme. Proof: the new version's renderer expectations file and the leaf's own test on the emitted stylesheet for a `theme_mode: both` package.
2. The save check refuses a package whose hover or keyboard-focus text on the home preview falls below WCAG AA (4.5:1, 3:1 for large text, the outside standard `contrast-core.ts` already applies), naming width, scheme, state, selector and ratio under its own `SITE_PACKAGE_*` code. The measure hovers with a real pointer move (an ancestor `:hover` rule counts), focuses with real Tab key events, opens each `details.site-menu` and `details.site-nav-group`, and finishes transitions before reading. Proof: the leaf's own unstubbed browser test of `check-site-design.ts` on a deliberate break package (a nav link whose hover color matches its band in the dark scheme, inside a closed menu at 360) that must be refused, and on the committed package that must pass.
3. A record `evaluateTextStyleEvidence` marks unresolved (background image or gradient, opacity below 1) and a hover target that does not hit-test are listed as unmeasured and never fail the save. Proof: own test case.
4. On a package pinned to a renderer version older than the fixed one, the refusal names the fixed version and the renderer hover rule. Proof: own test.
5. `SITE_PACKAGE_RULES` (`site-design.ts` `sitePackageRules`) states the new rule, so site-design and site-design-repair writers read the checker's rule, and `SATELLITE_REVIEW_CAPTURE_STUB=1` skips the measure with one stderr line. Proof: own test, as for the header measure.
6. Each committed homepage-chain package (`site-1`, `site-2`, `site-2-repair`) passes an unstubbed save check with the new measure, edited only where the measure refuses it. Proof: the leaf's own unstubbed run of `check-site-design.ts` over the three packages.
7. The homepage-chain audit evidence is re-captured under the new renderer version with `bun run chain-evidence:capture`, so the chain's evidence check accepts the new `RENDERER_VERSION`. Proof: the chain replay in the destination's checks.
8. The measure's in-page reader produces `TextStyleEvidence` records (foreground, font size and weight, opacity, background chain with image and opacity) that `evaluateTextStyleEvidence` evaluates, and on one static page at rest its records agree with blepsis `extract_text_style_evidence` for the same elements. Proof: the leaf's own agreement test (a kept second reader, standing design's writer-checker line).
