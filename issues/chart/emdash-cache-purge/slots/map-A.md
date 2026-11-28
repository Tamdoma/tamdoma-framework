# Map A: emdash-cache-purge

## Root causes

- #873: `pattern-emdash-worker.ts:97` runs `scheduled: createScheduledHandler()` in the `scheduled` handler. Cloudflare's Workers Cache limitations page (read 2026-11-24, dateModified 2026-11-18) says purge is "scoped to the entrypoint that called `purge()`" and lists cron `scheduled` invocations among those that "always run without cache involvement". So a purge from `scheduled` matches nothing while returning success. Cloudflare developer-platform#163 (opened 2026-11-19, open, no staff reply) reports the same symptom. EmDash upstream changed only docs (emdash-cms/emdash#4958, merged 2026-11-21, `route-caching.mdx`); `createScheduledHandler` is unchanged. Tier: better-than-training.
- #874: `@astrojs/cloudflare` `src/cache/provider.ts` on main (read 2026-11-24) runs `await cache.purge({ tags })` and never reads the result. Cloudflare's purge page (dateModified 2026-11-21): "When the purge is rate-limited, `success` is `false` and `errors` contains an entry", each error with numeric `code` and `message`; it never says purge throws. The kit uses this provider at `pattern-emdash-astro-config.mjs:48`. Limit numbers (25 burst, 5/min) and code 1134 are not on the pages read; they come from the zone purge free-tier limits page per the docs' pointer. Unverified here.
- Earlier decision this contradicts: `issues/closed/cache-proof/cache-proof/design.md:15` and `issues/chart/emdash-speed/forks/cache-lifetime.md:29`, "Scheduled publish is not a gap: the kit's scheduled handler purges published tags" (B R2), reasoned from code, not a live list-page read. The held proof's scheduled row (`cache-proof-live.ts` scheduled-publish block) polls only the new post's own URL, which was never cached, so it could not catch the gap. #873 is new evidence; signposts 3a re-decide it. The same design already listed "the provider ignoring the `cache.purge` result" (`:21`) as an upstream offer, not built. #874 is new evidence that it causes silent stale pages.
- Workers Cache is on through the adapter, not the kit: `@astrojs/cloudflare` 14.3.3 `dist/wrangler.js:41` adds `cache: {enabled: true}` when a cache provider is set (cache-lifetime.md:42). The kit's wrangler render (`emdash-profile.ts` `renderEmdashWranglerConfig`) sets `placement` (launch passes `{mode: "smart"}`, `launch-core.ts`), `triggers.crons` (`* * * * *`, `deploy-core.ts` `EMDASH_CRON`) and no compatibility flag beyond `nodejs_compat`.

## Forks

1. Where does the sweep run? (a, A's pick) Default export becomes a `WorkerEntrypoint` class with `fetch` (today's wrapper), `scheduled` awaiting `this.ctx.exports.default.sweep(cron)`, and `sweep` running `createScheduledHandler()` with a waitUntil that collects its promises so the RPC returns after the purges. Matches the docs' scope rule (purge from the default entrypoint) and the reporter's 12/12, 13/13 and 11/11 live runs. Invites: every other key of `emdashHandler` (spread today) must become a class method, and `ctx.exports` needs compatibility date ≥ 2025-11-17 or `enable_ctx_exports` (docs); a future Cloudflare fix makes the hop redundant, not wrong. (b) Loopback `fetch` with `props`: reporter saw props lost in 11 of 17 runs under smart placement, which the kit uses. Rejected. (c) Wait for upstream: no fix exists; stale lists grow with any lifetime raise. Rejected.
2. Where does the refused-purge log live? (a, A's pick) A kit provider wrapping `cacheCloudflare()` whose `invalidate` calls `cache.purge` itself and logs one structured `console.error` with tags and errors on `!success`. One home: EmDash's admin saves and the cron sweep both purge through the configured provider, so both paths log. Invites: duplicates the tag collection if `collectInvalidationTags` is not exported (Open: inspect the installed 14.3.3 package). (b) Patch the dependency: breaks on every pin bump. (c) Upstream PR only: sites stay silent meanwhile; record as an offer.
3. Retry on refusal? (a, A's pick) No: the budget is account-wide and a retry spends it for every site on the account; log only, as the report expects. Signposts 5a also bars a wait or limit raise as a fix. (b) Retry with backoff in `waitUntil`: more moving parts, contends with sibling sites.
4. How is #873 proven? (a, A's pick) The live cache proof's scheduled row warms a list page that carries the new entry's tags (the blog index) to HIT before the scheduled publish and requires that page to serve the new post after the cron run, replacing the own-URL-only poll. (b) A new standalone probe: duplicates machinery the proof already has.
5. How is #874 proven? (a, A's pick) The refusal shape (`success: false`, code, message) is a pre-existing key part observed once at charting on a throwaway Worker; the leaf proves its log with a test feeding that recorded result to the wrapper. (b) Exhaust the budget in the leaf's live run: spends the shared budget every run.

## Split

Two issues under one epic, no dependency: `scheduled-sweep-purge` (#873: worker entry plus proof row) and `purge-refusal-log` (#874: provider wrapper in the astro config). Each report needs its own completion owner. They touch different kit files; both could later touch the proof, which is not a dependency.

## Practitioner questions

Does `@astrojs/cloudflare` 14.3.3 accept a class default export from the kit's `src/worker.ts` (the adapter overwrites `main`)? Does RPC through `ctx.exports.default` survive smart placement (the reporter's 11/11 was on the real site; placement there not stated)? Does `PluginBridge` still resolve? Does the RPC call time out on a large sweep (cron CPU limit)?

## Pitfalls

- Smart placement drops props: removed by fork 1a (no props).
- Shared purge budget: removed by 3a (no retry) and 5a (no budget exhaustion in the leaf).
- Proof row that cannot fail: removed by 4a (warmed list page).
- Lost handler keys on class conversion: the leaf's criterion that every `emdashHandler` key stays served.

## Smallest observations

P1 token may deploy and purge: rerun the shape of `issues/chart/emdash-speed/slots/g1c-cache-probe.ts` on an `akrogon-proof-*` Worker. P2 RPC sweep from `scheduled` clears a HIT page with smart placement and compatibility date 2026-09-01: same throwaway Worker, cron `* * * * *`, two cron runs. P3 refusal shape: >25 purges in a minute on the same Worker's fetch path, record the result object. P4 `collectInvalidationTags` export and `dist/wrangler.js:41`: install the pinned package in a scratch folder and read it (free).
