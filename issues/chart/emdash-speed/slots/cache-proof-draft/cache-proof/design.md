# Design: cache-proof

## Binding decisions, verbatim

### Cache lifetime
Verbatim from [cache-lifetime](../../../../chart/emdash-speed/forks/cache-lifetime.md) `## Taken`:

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

### Other emdash-speed decisions
Excluded: owned by the sibling leaf image-delivery.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: everything, on one throwaway EmDash site on tamdoma-primary under widened G1.
- The launch creates a private throwaway GitHub repo, which G1 did not name: granted as G4c/G1c by the operator 2026-10-18 (Q5 yes).
- Edge cache on workers.dev is proven (G1c, 2026-10-18): the adapter's `cache: {enabled: true}` (`@astrojs/cloudflare` 14.3.3 `dist/wrangler.js:41`) makes Worker responses cache MISS then HIT, and `cache.purge` by tag clears them. No custom domain is needed (Q6).
- Session estimate: one launch, about 15 edit cycles with waits, one expiry wait over 300 s, about 30 to 60 minutes. Estimate, not a timeout.

## Leaf architecture
Owned surfaces: a live proof script and its README line under `.claude/skills/dev-build-emdash/test/live/`, the report. No product change.

Literal interfaces: `cf-cache-status`, `age`, the EmDash admin API routes the script edits through (bound to proofs in readiness), the control route, the launch path of dev-build-emdash after fresh-bringup. (A; B F3, F6, F7)

States and their consumers: the per-route verdict table in the report, consumed by a follow-up lifetime change.

Exclusions: changing maxAge or swr, the upstream G1 and G5 fixes.

Dependencies: fresh-bringup. The current launch checks content liveness before claim and import (`deploy-core.ts:3050-3057`, `launch-core.ts:775`), so supplying Builds IDs does not make it usable, and a pre-created enabled trigger conflicts with launch-order Taken. The leaf runs fresh-bringup's launch wiring and sensor order, with no pre-created connection or trigger. (A; B F3)

Open for the plan: none.
