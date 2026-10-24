# Cache lifetime

## Question
Q1: How long do EmDash pages stay in the edge cache?
- Prove on a throwaway site that each edit type (page, menu, settings, redirect, offer) clears the cached pages it changes, then raise maxAge only for routes whose purge is proven (A,B).
- Raise maxAge to one day or more now, because routes carry cache tags that purge on save (C).

Q2: Is `swr: 86400` kept, removed, or kept only where the provider proves it acts?

### Carries
- Locks: [emdash-cms runtime shape](../../emdash-cms/forks/runtime-shape.md) and its rebuttal [C](../../emdash-cms/slots/runtime-shape-rebuttal-C.md) lines 21-23 (a page without a cache hint stays cached and is never purged).
- Related: [emdash-cms landing hub](../../emdash-cms/forks/landing-hub.md) line 56 (redirect creation did not purge for 78 s), [seo surfaces](../../emdash-cms/forks/seo-surfaces.md) line 38 (settings stale 30 s).

## Findings
- `maxAge: 300, swr: 86400` is set at `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:44`, `dev-build-emdash/scripts/write-profile.ts:523,533,544`, `scripts/lib/offer-routes.ts:71-72` and `scripts/add-offer.ts:632`, and tests pin 300 (A,B,C). All must change together (C).
- Live 2026-10-15: uncached GETs 2.25 s and 2.91 s with db.total 1.7 to 2.3 s, cached HIT about 0.2 s (A).
- Cloudflare Cache API: cache is local to one data center, and stale-while-revalidate is not supported with cache.put (https://developers.cloudflare.com/workers/runtime-apis/cache/, read 2026-10-15, A,B). So the kit's swr may not act at all.
- The seed's claim that every save purges is not proven (A,B). A longer lifetime turns a missed purge into a lasting stale page (B).
- Keep browser caching revalidatable and anonymous and private sessions separate (B).

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../slots/forks-merged.md), [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R2-R5.

- Q1: keep `maxAge: 300` now. Raise it only after the deployed proof below, and only for routes whose whole dependency set passes. Two purge gaps live in emdash core, outside the framework, and every CMS route reads menus (B R4, `pattern-emdash-home-route.astro:43`, `pattern-emdash-entry-route.astro:50`, `pattern-emdash-offer-route.astro:48`), so no route qualifies today:
  - G1 redirects: writes purge no edge entry, and other isolates keep old rules up to 30 s and can refill the old page (`emdash/src/redirects/cache.ts:52,110,120`). A kit purge alone does not fix the refill (B R3). (A,B)
  - G5 menus: a linked entry's slug change does not purge menu tags (`emdash/src/menus/index.ts:155,452`). The fix is a collection tag on the core menu hint (B R4). (A,B)
- Q2: keep `swr: 86400`. Workers Caching, which `cacheCloudflare()` uses, supports SWR. The earlier "no SWR" finding read the Cache API, a different store (B F1, https://developers.cloudflare.com/workers/cache/configuration/). (A withdrew, B)
- The wrong sensor, not the wrong target, is the systemic finding. If SWR acts, an expired copy is served stale while it refreshes, so 300 s does not by itself make visitors wait. The slow visits are likely cold copies per location, which a longer lifetime does not fix. The deployed `cf-cache-status` mix (HIT, STALE/UPDATING, MISS) decides. (A; B P4 "one day is a candidate, not a required number")
- Scheduled publish is not a gap: the kit's scheduled handler purges published tags (`pattern-emdash-worker.ts:92`, `@emdash-cms/cloudflare@1.0.1 dist/worker.mjs:48-72`). Verify it in the held proof. A's G3 is withdrawn. (B R2)
- Kept static and storefront routes read chrome from files and are out of lifetime scope (B, `route-families.ts:153-181`).
- Held leaf cache-proof (#263): on a disposable EmDash Worker, P1 purge per edit type (save, create, publish, delete, slug change with a linked menu, menu, settings, offer and variant, scheduled publish, redirect create, change and delete, an unrelated page stays warm), P2 SWR and refill after purge, P4 the cache-status mix over a cold, warm and expired cycle. Its outcome sets the lifetime per route. Needs a grant. (A,B)

Rejected: raise maxAge now (O2, turns G1 and G5 into day-long stale pages, A,B). Purge everything on every write (O3, still misses the redirect refill and needs every write path, B). A kit redirect source-path purge (misses source changes, deletes, patterns and the refill, B R3). A local fake-purge test leaf now (proves call coverage only, and no product change is decided, A).

Upstream offers, operator's call: G1 coherent redirect rule invalidation with edge purge, G5 collection tags on the menu hint, and the provider ignoring the `cache.purge` result (`@astrojs/cloudflare dist/cache/provider.js:49`, B F2).

## Proof records
G1c charting proof, 2026-10-18T12:33Z, grants G1 and Q6 (operator 2026-10-18 "5 yes | 6 yes | 7 ok"), script `../slots/g1c-cache-probe.ts` with `../slots/g1c-cache-worker.js`, Wrangler 4.143.1, identity `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`:
- Worker `probe-20261018-cache-proof-1` on workers.dev returns the header contract of `@astrojs/cloudflare` 14.3.3 `cacheCloudflare` (`dist/cache/provider.js`): `Cloudflare-CDN-Cache-Control: public, max-age=300, stale-while-revalidate=86400` and `Cache-Tag`.
- Without a Wrangler `cache` block (version 9f1311ca): three GETs, no `cf-cache-status`, a new body each time. Not cached.
- With `cache: {enabled: true}` (version d550458a): MISS, then HIT with the same body and rising `age`. Both headers are stripped from the visitor response. `cache.purge({tags})` from `cloudflare:workers` returned success, the next GET was MISS with a new body, then HIT.
- The adapter adds that block itself when a cache provider is set: `@astrojs/cloudflare` 14.3.3 `dist/wrangler.js:41` (`cache: needsWorkerCache && config.cache?.enabled === void 0 ? { enabled: true } : void 0`). Live cliniquelaroya.com `/financing/` read-only: MISS then HIT, `age: 1`.
- Cleanup: `wrangler delete` exit 0, settings GET 404 code 10007.
- Consequence: edge caching and purge by tag work on workers.dev, so cache-proof needs no custom domain (Q6 fallback not used). Limits: a minimal Worker, not EmDash. The EmDash save-to-purge path, SWR after expiry and per-location behavior stay the leaf's measurements.
PG1-PG3 charting proof, 2026-10-19T06:09Z, grants G1 and G1c, operator approval relayed by watch-framework 2026-10-18, run by the operator. Script `../slots/pg-edits-probe.ts` (the merged `fresh-bringup-live.ts` launch and cleanup plus three calls), emdash 1.0.1, Wrangler 4.143.1. Identity: the admin-scoped bearer that launch saved, gate closed. Results in `../slots/pg-edits-results.json` and `../slots/pg-edits-report.json`:
- PG1 redirect change: `POST /redirects` 201, `PUT /redirects/<id> {destination: "/about"}` 200, read back `/about`, anonymous GET `/pg1-probe` 301 to `/about` (MISS). `DELETE` 200, GET 404.
- PG2 offer entry save: the variant copy is code (`src/offers/<slug>/variants.ts`, kit `pattern-emdash-offer-variant-route.astro`), so no variant write exists. The CMS edit that reaches a variant page is the offer entry save. `/spring-sale/v/alt` warmed MISS then HIT. `PUT /content/spring_sale/<id> {data, _rev}` 200, read back with the marker. The next GET of the variant route and of `/spring-sale` was MISS with the new text.
- PG3 slug change: `POST /content/pages` draft 201, `PUT /content/pages/<id> {slug, _rev}` 200, read back `pg3-probe-moved`, the same PUT with the old `_rev` 409. `DELETE` then `/permanent` 200, GET 404.
- Cleanup: trigger deleted and list 0, the one build terminal `success`, connection second DELETE 404 code 12022, gate app deleted and gate names absent, Worker 404 code 10007, D1 404 code 7404, KV and R2 (19 objects, bucket) absent, repo 204 then 404.
- Limits: one call each. The kit serves no `pages` entry by slug, so the slug change was read back through the API, not served. Purge timing and menu link updates stay the leaf's measurements.
