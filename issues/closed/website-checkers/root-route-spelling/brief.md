# Brief: root-route-spelling

## What

`_shared/libraries/finished-site-review/site-capture.ts` `readBuildOriginRoutes` accepts the root route as the kit records it (`""`, Astro's `pages[].pathname` for the homepage) and normalizes it to `/` with its existing rule. Non-string entries and missing or non-array routes still halt.

## Why

#491: every kit build's `.build-origin.json` lists the homepage as `""`, and the reader rejects `""` before its own normalization, so finished-site review halts `BUILD_ORIGIN_ROUTES_MISSING` before any screenshot and render-verify cannot close. The producer is right about Astro's spelling and is installed in consumer repos; the reader is the one place to agree.

## Done-criteria

1. `readBuildOriginRoutes` on a record whose `routes` are `["", "/", "about/", "/about"]` returns `["/", "/about"]`, and on the record the kit's `pattern-build-origin.cjs` integration writes for an Astro pages list whose root pathname is `""` it returns `/` first; on the base commit both halt `BUILD_ORIGIN_ROUTES_MISSING`.
2. A record with a non-string route entry, and one whose `routes` is missing or not an array, still halt `BUILD_ORIGIN_ROUTES_MISSING`.
3. Route lists read from records without `""` are unchanged, including `/404.html` and flat `.html` routes.
