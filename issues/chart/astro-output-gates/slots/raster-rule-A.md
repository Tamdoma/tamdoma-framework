# raster-rule — slot A blind notes (2026-11-08)

## Pick

Q-meaning: the rule forbids a built page referencing a same-site PNG/JPG file from `<img src>`, `<img srcset>` or `<picture><source srcset>`, unless that file is a brand item the site-media publisher deliberately keeps as original (logo, favicon, og names, design-system-declared logo), read from the published `site-media-map.json`. Remote URLs, SVG, WebP/AVIF and GIF are outside it. Width/height is not part of the enforced rule: prohibitions.md Prohibition 0 is narrowed to the enforced meaning, and its CLS claim points at the lighthouse-floor gate (score includes layout shift) rather than claiming a static check.
Reason: this is the harm #569 reports (83 raw local rasters, a 706 KB PNG as LCP). The publisher already decides which brand rasters stay original (brand-raster-webp D2), so the checker reads that decision instead of keeping a second list. Cost: one new check reading dist HTML plus the map.

Q-owner: `scripts/verify-astro-architecture.js`, the owner the SKILL.md row names, as a new numbered check in `scripts/lib/architecture/` run against `--dist-root` (the verifier already resolves and asserts the dist root, and Check font-delivery already reads dist). It runs in the existing blocking `architecture-compliance` gate, so no new gate entry. Findings name page, URL and fix ("render through OptimizedImage or the site-media pipeline"), and halt under --strict (signpost 6a).

Q-proof: a `--self-test-raw-raster` fixture set in the verifier, wired like the other self-tests: one dist fixture with `<img src="/images/x.png">` fails, one with the wrapper's `/_astro/*.webp` output, an SVG logo, a remote Shopify URL and a map-kept brand logo PNG passes, plus a `srcset` PNG candidate failing. Run through the verifier's own self-test command.

## Rejected

- Source scan of authored `.astro`/`.svelte` `<img>` outside OptimizedImage: misses data-driven `src={card.image}` (the facemedstore case: card components with JSON paths), and would flag the kit's own `kit/typed-header-template.astro:88` logo `<img>`.
- Blanket "no `<img>` in dist": the wrapper itself emits `<img>` (`kit/pattern-optimized-image-template.astro:203`).
- Byte-size threshold (origin workaround: fail on any image over 200 KB): judges weight, not the contract, picks an arbitrary number, and passes a 190 KB raw PNG card grid.
- Also enforce width/height on every `<img>`: the kit header logo has none, so the kit fails its own gate; the reported failure is weight, not CLS (signpost 2a smallest change).
- Re-point the SKILL.md row at another owner: no other gate checks this (lighthouse-floor samples five routes and judges a score, not the contract).

## Evidence

- better-than-training · `.claude/skills/dev-build-astro/SKILL.md:482` row names verify-astro-architecture.js; `libraries/prohibitions.md` Prohibition 0 says "without explicit width/height" (narrower meaning). Read 2026-11-08.
- better-than-training · `scripts/lib/architecture/structure-checks.js` checkInlineHtmlInPages scans `src/pages` only for disallowed tags. Read 2026-11-08.
- better-than-training · `node_modules/astro/dist/assets/consts.js:29` DEFAULT_OUTPUT_FORMAT "webp" (astro 7.3.3): the wrapper's local form never ships PNG/JPG. Read 2026-11-08.
- better-than-training · `scripts/site-media-publisher.ts` encodeBrandRaster + CHROME_SEO_NAME (`:327`): logo/favicon/og basenames and the declared logo stay original bytes; other brand rasters become `.webp`; photos ship webp candidates. Read 2026-11-08.
- better-than-training · `scripts/verify-astro-architecture.js` self-test table (`--self-test-font-delivery` etc.) and dist-root assert; package.json wires each self-test. Read 2026-11-08.

## Pitfalls

- Kept logo PNG flagged by the new check: removed by reading the map's kept brand items, not a basename regex copy.
- Second copy of the keep rule drifts from the publisher: checker reads the published map, never CHROME_SEO_NAME.
- Data-driven src missed: dist scan sees the rendered URL.
- Offer-scoped builds (`/offers/<slug>/media/`): the map is read per bound offer root as the verifier already does for font delivery; Open for the plan if the offer map path differs.
- Query strings and base paths on URLs (`/x.png?v=1`, `base`): strip query/hash and resolve against the build-origin `base` before extension test.

## Questions the fork does not ask

- Should CSS `background-image` PNG in dist be in the same rule? (#375 covered one brand case; I say no, out of #569.)
- Affected consumers (face-med-store) recover by rerunning the build (signpost 4a), which will now fail until fixed: acceptable.
