# raster-rule

## Question

What exactly does the raw <img> rule forbid, and which check enforces it (#569)?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section astro-output-gates.

## Findings

Merged A/B notes: slots/raster-rule-merged.md (blind notes slots/raster-rule-A.md, slots/raster-rule-B.md; rebuttal slots/raster-rule-rebuttal-B.md; final-shape check slots/raster-rule-final-check-B.md: none).

- better-than-training · `.claude/skills/dev-build-astro/SKILL.md:482` names verify-astro-architecture.js; `libraries/prohibitions.md` Prohibition 0 says "without explicit width/height" (A,B), read 2026-11-08.
- better-than-training · `scripts/lib/architecture/structure-checks.js` checkInlineHtmlInPages scans `src/pages` only; B's eight-case probe: component PNG passes with and without dimensions (B), 2026-11-08.
- better-than-training · `kit/pattern-optimized-image-template.astro`: wrapper emits `<img>`; candidate-free string branch passes src unchanged (A,B).
- better-than-training · astro 7.3.3 `node_modules/astro/dist/assets/consts.js:29` DEFAULT_OUTPUT_FORMAT webp (A); `vite-plugin-assets.js` + `utils/node.js` emitImageMetadata emits an imported raster's original bytes, so `<img src={x.src}>` on an imported PNG ships unprocessed PNG (B).
- better-than-training · `scripts/site-media-publisher.ts` encodeBrandRaster, CHROME_SEO_NAME: logo/favicon/og and declared logo kept as original bytes, still map entries (A,B).
- Rejected by both: blanket dist `<img>` ban, byte-size threshold, Check 2 as enforcer, Lighthouse/publisher as enforcer.

## Taken

A's pick under autopilot (not operator words), 2026-11-08: **1a 2a**. Decided by signposts 1a (named owner enforces), 5a (enforcement at the owner), 6a (halt with named fix, no waiver) and 2a (smallest change).

Binding decisions:

- D1 Owner: `scripts/verify-astro-architecture.js`, a new check module under `scripts/lib/architecture/`, run on `--dist-root` inside the existing blocking `architecture-compliance` gate; fails in normal and strict modes, no waiver flag; each finding names the built page, the URL and the fix (render through OptimizedImage/Astro Image or the site-media pipeline).
- D2 Rule: every `<img src>`, `<img srcset>` and `<picture><source srcset>` URL in built HTML that resolves, after stripping query/hash and the build-origin `base`, to a same-site raster file (png, jpg, jpeg, webp, avif, gif) passes only when it is (a) a `url` or `candidates[].url` of the published `site-media-map.json`, bound offer maps included, or (b) a build-emitted file: no file at the same path under the project's `public/`, and format webp or avif. No assets-directory prefix test. SVG and remote URLs are outside the rule. The checker reads the map, never a copy of the publisher's keep rule.
- D3 Text: SKILL.md Prohibited Operations row and `libraries/prohibitions.md` Prohibition 0 reworded to the D2 output rule; the "without explicit width/height" blocking claim removed; no claim that the wrapper enforces dimensions universally, nor that a passing webp proves Astro transformed it. The architecture-compliance gate description in `verification-gates.json` names the new check.
- D4 Proof: the verifier's own self-test over dist fixtures through the real CLI, wired like the existing `--self-test-*` entries: fails on a public/ PNG in `<img>`, a PNG `srcset` candidate, a `public/_astro/` PNG, an emitted unprocessed `/_astro/*.png`, a wrapper string `/images/x.webp` absent from the map; passes on an emitted `/_astro/*.webp`, a map-kept logo PNG, a map webp candidate, an SVG and a remote Shopify URL.

Rejected: 1b source-only contract (wrapper pass-through and `.svelte` islands keep the harm; B conceded); format-only denylist (a raw webp passes); 2b width/height on every raw tag (kit header logo fails; not the reported harm). Standing consultant dissent: none.

Drawing (1a):

```text
dist/*.html <img>/<source> URL
        |
   same-site raster? --no--> out of scope (SVG, remote)
        | yes
   in site-media-map? --yes--> pass
        | no
   not in public/ and webp/avif? --yes--> pass
        | no
   FAIL: page, URL, fix
```
