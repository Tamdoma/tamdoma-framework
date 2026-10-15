# Format

## Question
Q6. Ship SVG only, as today, or also a raster favicon (PNG or ICO) that Google Search lists as supported?

## Findings
- Today the icon link is `type="image/svg+xml"` (`render-page.ts:491`).
- Google Search supports BMP, GIF, ICO, PNG, JPEG, PPM and TIFF, needs a square of at least 8x8 and recommends over 48x48. SVG is not mentioned. https://developers.google.com/search/docs/appearance/favicon-in-search, updated 2026-08-28, checked 2026-10-13 (B; A verified).
- A raster output adds a rasterising tool, which Carries 3a requires to be pinned with recorded answers (B).
- Round 3, 2026-10-13: [round3-merged](../slots/round3-merged.md). SVG favicons: Chrome and Edge 80+, Firefox 41+, Safari and iOS 26+, none in Safari 18.7 and earlier (caniuse link-icon-svg, checked 2026-10-13) (B,C). `sharp` 0.35.4 is locked (`package.json:229`, `bun.lock:1281`), converts SVG to PNG, cannot write ICO (B,C). B converted a fixture logo to the same 64x64 PNG bytes over 4 runs on this host. Logo text fonts come from the host (`text-rendering.mjs:3-6`), so bytes can differ across machines (B).

## Taken
Operator 2026-10-13: "6b".
- Q6 6b: the SVG mark stays the canonical source. A PNG of the same mark is made with the locked `sharp` and is the only `rel="icon"` link, with `type="image/png"` and its real size. Font inputs and the sharp version are pinned and recorded. A missing PNG, failed conversion or source/output mismatch fails, with no fallback to the logo or SVG. The PNG's shipped bytes feed the Q1 byte backstop. Reason: Google Search lists PNG and not SVG, and one declared file is one file to verify.
- Left to the leaf design: where sharp runs (inside the frozen bundle or host-side after it), and whether the favicon has a fixed URL outside the hashed assets.
