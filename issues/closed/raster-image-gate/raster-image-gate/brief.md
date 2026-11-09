# Brief: raster-image-gate

## What

`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` gains a check, in a new module under `scripts/lib/architecture/`, that reads the built HTML under `--dist-root`. Every `<img src>`, `<img srcset>` and `<picture><source srcset>` URL that resolves to a same-site raster file (png, jpg, jpeg, webp, avif, gif) passes only when it is a `url` or `candidates[].url` in the published `site-media-map.json` (bound offer maps included), or a build-emitted file: no file at the same path under the project's `public/`, and format webp or avif. SVG and remote URLs are outside the check. Any other raster fails the existing blocking `architecture-compliance` gate, in normal and strict mode, with a finding that names the built page, the URL and the fix. The SKILL.md Prohibited Operations row, `libraries/prohibitions.md` Prohibition 0 and the gate description in `verification-gates.json` state this output rule.

## Why

Tamdoma/tamdoma-framework#569: the SKILL.md row names `verify-astro-architecture.js` as the enforcer of "no raw `<img>`", but the script has no image check. The only `img` denial (`checkInlineHtmlInPages`) covers `src/pages` alone, so components rendering raw `<img>` on `public/` PNG/JPG pass every gate. On the origin storefront 83 local rasters shipped unoptimized and a 706 KB PNG was the home page LCP element. The image wrapper's plain-string form also passes a `/images/x.png` through unchanged, so only the built output shows what ships.

## Done-criteria

1. Run against a built project, the verifier fails with a finding naming the page, the URL and the fix for each of: a `public/` PNG in `<img src>`; a PNG candidate in `<img srcset>`; a PNG in `<picture><source srcset>`; a PNG under `public/_astro/`; an emitted unprocessed `/_astro/*.png` (an imported raster used as `<img src={x.src}>`); a wrapper string `/images/x.webp` that is not in the map.
2. The same run passes an emitted `/_astro/*.webp`, a map-kept logo PNG, a map webp candidate, a map URL carrying a query string or under a non-root `base`, an SVG and a remote `https://cdn.shopify.com/...jpg`.
3. A bound offer build passes a raster listed only in that offer's map and fails it in an unbound run.
4. The finding fails the verifier's exit in both normal and `--strict` mode, and no flag skips it.
5. SKILL.md's Prohibited Operations row, `libraries/prohibitions.md` Prohibition 0 and the `architecture-compliance` description in `verification-gates.json` state the output rule above, and none of them claims a width/height check.
