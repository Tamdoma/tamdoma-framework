# raster-gate fixtures

`project/` — minimal all-green architecture fixture (checks 1–28 pass through
the real CLI in normal and --strict mode): a clean dist whose only raster
URLs are map-published or build-emitted webp, plus unused raster files in
dist/ and public/ that the raster-gate self-test references through
runtime-written `dist/violations/index.html` (six required findings:
public/ PNG in <img src>, PNG srcset candidate, PNG <picture><source>,
public/_astro PNG, emitted unprocessed /_astro png+jpg, unmapped /images webp).
The self-test also rewrites dist/.build-origin.json base and the clean page's
src on a temp copy for the non-root-base case. The four kit .cjs helpers are
copied into the temp project at runtime, like the other --self-test-* drivers.

`offer-bound/` — same project plus `src/offers/offer-a/font-delivery.json`
(check 21's bound requirement) and a bound offer build: an offer map at
`dist/offers/offer-a/site-media-map.json` and one offer raster referenced
only through it. Bound run passes; the same tree without --offer-slug fails
on the offer raster, proving the bound map is only honored in bound runs.
