# Forks merged, emdash-speed

Sources: [forks-map-A](forks-map-A.md), [forks-map-B](forks-map-B.md). Tags name the slots whose line agrees.

## Cache (#263)
1. Stock is cached pages per route. Inflow is renders, outflows are expiry and tag purge. maxAge 300 is a second freshness loop hiding unproven purge paths. Fix the gaps and the sensor first, then raise lifetime (A,B).
2. Purge path: provider sets `Cloudflare-CDN-Cache-Control` and `Cache-Tag` with a path tag and calls `cache.purge({tags})` from `cloudflare:workers` (`@astrojs/cloudflare@14.3.3 dist/cache/provider.js:24-51`). It awaits but ignores the purge result (B, provider.js:49).
3. SWR is supported by Workers Caching, which this provider uses. The old "Cache API has no SWR" finding read the wrong cache and is corrected. Keep swr (B; A withdrew its drop-swr line).
4. Core purges on content create, save, publish, unpublish, delete, schedule set, restore, discard, duplicate, settings and menus (A,B).
5. Gaps:
   - G1 Redirect writes purge no edge entry and clear only the isolate-local rule cache. Other isolates keep old rules up to 30 s (`emdash/src/redirects/cache.ts:52`), so a refill inside that window re-caches the old page (A,B).
   - G3 Scheduled publish purges when set, not when the time arrives (A). B: covered only "when supported" under P2.
   - G5 Indirect menu dependency: a linked entry's slug change does not purge menu tags, so other pages keep the old menu URL (B, `emdash/src/menus/index.ts:155,452`).
   - G6 Kept static and storefront routes read shared chrome from files, so no purge updates them. Scope the lifetime to CMS-backed routes (B, `route-families.ts:153-181`).
   - A's G2 (cached 404 at a new slug) is withdrawn: kit middleware sets no-store and `cache.set(false)` on 404 (`pattern-emdash-middleware.ts:33-35`).
6. One owner for the lifetime value across the five writers (A). B: update all producers and the add-offer anchor together (`add-offer.ts:632`).
7. Sensor: local proof covers tag coverage with a fake `cloudflare:workers` purge, labelled as such. Deployed proof P1/P2 (mutation per edit type, unrelated page stays warm, SWR does not serve the old body after purge) is held for a grant (A,B).
8. TTL value: one day is a candidate. Final value follows P1/P4 (B). A: one day for proven CMS routes.

## Images (#264)
9. Conversion never wires `EmDashImage` into section components. `withAlt` emits the raw file route (`adapters.ts:180-197`), and `write-profile.ts:350` does not copy the wrapper (A,B).
10. Delivery fix, disagreement:
    - A: the adapter is the one choke point every CMS image passes. It emits a `/_image?href=<file route>&w=<cap>&f=webp` src (cap 1920, no upscale, proven live in #264), so every existing component is fixed without source rewrites. Lock amendment to media 2a: resizing through the IMAGES binding at the adapter. sizes, priority and srcset stay component concerns.
    - B: wire the existing wrapper into identified content-image consumers (heroes, blocks, repeaters), keeping the lock. Do not rewrite every URL to fixed-width WebP.
11. Sensor: replace served-byte sha1 equality (`compare.ts:281-283`) with original integrity from the upload hash (`fill-local.ts:385`) plus slot-to-original identity, and keep alt, dimensions, crop and a delivery byte budget (A,B). Failed image fetches become failures, not equal nulls (B, `compare.ts:111`). Delivery budget distinct from the 20 MiB upload limit (B).
12. Proofs: local IMAGES covers plumbing and basic transforms only. Deployed `/_image` on workers.dev and a custom domain with a real downscale is held for a grant (A,B).

## Split
13. L1 cache correctness and lifetime, L2 image delivery and sensor. Independent. Local parts proceed, deployed acceptance held (A,B).
