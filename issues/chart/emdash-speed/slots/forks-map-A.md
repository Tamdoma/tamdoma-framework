# Fork map A, emdash-speed (autopilot, blind)

Written before reading forks-map-B.md. Code paths are repo-relative. Installed versions read: @astrojs/cloudflare 14.3.3 (fixture node_modules), emdash 1.0.1.

## Stock and flow
- Stock: cached page copies per route at the edge. Inflow: a render on a miss (D1, about 1-2.6 s). Outflows: expiry at maxAge 300 and tag purge on admin writes.
- The maxAge 300 target is wrong for the stock. It is a hidden second freshness loop that covers purge gaps nobody has proven or named. Raising it without closing those gaps turns each gap into a day-long stale page.
- Purge sensor today: none. No test or proof checks that a write empties the cached copy (cache-response.test.ts uses memoryCache and asserts headers only).

## Purge mechanism (inspected)
- Provider `cacheCloudflare()` sets `Cloudflare-CDN-Cache-Control` and `Cache-Tag` with the route tags plus a path tag. `invalidate` calls `cache.purge({tags})` from `cloudflare:workers` (`@astrojs/cloudflare/dist/cache/provider.js:24-51`). No version tag, since no `version_metadata` binding exists in the kit.
- EmDash purges on content save, delete, publish, unpublish, schedule, restore, discard, duplicate (`[collection, id]`) and create (`[collection]`) (`emdash/dist/astro/routes/api/content/_collection_/**`), plus settings, menus, taxonomies and widget areas through chrome tags.

## Purge gaps found
- G1 Redirects: the redirect routes call no edge purge (`emdash/dist/astro/routes/api/redirects/{index,_id_}.mjs`, zero `invalidate`). They clear only the in-memory rule cache (`cache-CPanL9IO.mjs:45`). A new redirect over a cached page waits for expiry. Matches landing-hub line 56 (78 s).
- G2 Cached 404 at a new slug: the entry route sets cache hints before its 404 (`kit/emdash/pattern-emdash-entry-route.astro:48-59`). When the entry is missing, the hint is `result?.cacheHint ?? {}` plus chrome tags. If that 404 is cached, creating the entry purges `[collection]` and may miss it. Unproven, needs one local check.
- G3 Scheduled publish: schedule purges when it is set, not when the time arrives. No request runs at go-live time, so the old copy lives until expiry.
- G4 swr: Cloudflare documents no stale-while-revalidate for the Workers cache path (fork Findings). `swr: 86400` may be inert or may serve a day-old copy after a missed purge. Unproven either way.

## Forks
- F1 Cache lifetime (open fork Q1). Options: O1 raise maxAge now everywhere. O2 close G1-G3 in the kit first, prove purge per edit type locally, then raise maxAge. O3 raise now but only where purge is proven. Recommend O2: the gaps are kit-sized (G1 a wrapper purge of the redirect source path tag after a 2xx redirect write, G2 tag the miss with its collection, G3 shorter lifetime only on scheduled entries or a documented limit) and remove the reason maxAge was short. The live purge proof (custom domain, real `cache.purge`) is a grant-held leaf.
- F2 swr (open fork Q2). Recommend: drop swr from page rules unless the live proof shows Cloudflare honours it on this path. Fewer directives, no silent day-old copy.
- F3 One owner for the lifetime value: five writers (`pattern-emdash-astro-config.mjs:44-51`, `write-profile.ts:387,393,404-405`, `offer-routes.ts:71-72`, `add-offer.ts:632`, tests). Recommend one exported constant used by every writer, so a change cannot drift.
- F4 #264 image delivery. The adapter turns ImageValue into a plain `{src}` on the raw file route (`kit/emdash/adapters.ts:180-197`), so converted section components never use `EmDashImage` (`kit/emdash/pattern-emdash-image.astro`, used only in the test fixture). Options: O1 adapter emits a `/_image` URL with a width cap and webp (the consumer fix, one place, no srcset). O2 conversion rewrites image-rendering section components to `EmDashImage` (matches the media lock, wide). Recommend O1 as the leaf, with an amendment to the media lock (`emdash-cms/forks/media.md:25`, 2a) that srcset is out of scope until a component contract exists. Width cap 1920, no upscale (proven live in #264).
- F5 #264 sensor. `compare.ts:281-283` requires sha1 equality of served bytes, so any resize fails conversion compare. Recommend: the original-digest check moves to the stored media record (`contentHash` sha1, media.md S1), served images keep alt, dimensions, crop and the size budget (`compare.ts:284-300`), and each slot is checked to point at its imported media key.
- F6 `/_image` cache header: middleware sets `public, max-age=3600` on `/_image` (`pattern-emdash-middleware.ts:20`), which media.md S4 said was not proven. The leaf proves it locally where possible. The deployed check rides the grant-held live proof.

## Pitfalls
- Raising maxAge before G1-G3 are closed makes stale pages last a day.
- An adapter-only image fix with the old sha1 sensor fails every conversion compare.
- A per-file lifetime edit drifts across five writers again.

## Live proofs (held for grant)
- P1 custom-domain purge per edit type on a disposable EmDash Worker: page save, create at a new slug, menu, settings, redirect, offer, scheduled publish.
- P2 `/_image` on a custom domain with the IMAGES binding: 200 webp, cap respected, cache header.
