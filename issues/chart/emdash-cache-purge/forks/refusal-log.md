# Refused purge: where the log lives, and retry

## Question

Q1. Where does a purge Cloudflare refuses become visible: a kit cache provider that wraps the stock one, a patch of `@astrojs/cloudflare`, or upstream only?

Q2. Does the kit retry a refused purge?

### Carries

Signposts 4a (fix at the producer), 5a (a limit, timeout or wait raise is never a fix), 3a (re-decide earlier rejections against their reason). Earlier decision: `issues/chart/emdash-speed/forks/cache-lifetime.md:35` left "the provider ignoring the `cache.purge` result" as an upstream offer, operator's call. Needs row N4 (supplied).

## Findings

Map exchange: slots/map-A.md, map-B.md, map-C.md, merged slots/map-merged.md, rebuttals slots/map-rebuttal-B.md, map-rebuttal-C.md.

- `@astrojs/cloudflare@14.3.3 dist/cache/provider.js` `invalidate`: `const tags = collectInvalidationTags(options); if (tags.length > 0) await cache.purge({ tags });`, result dropped (A, read in the bun cache 2026-11-24; B,C). Unchanged at 14.4.9 (C, unpkg) and on main (A, GitHub 2026-11-24). Astro PR #18291 (open) makes it throw (B).
- `cacheCloudflare()` is `{ name: "cloudflare", entrypoint: "@astrojs/cloudflare/cache/provider" }` (`dist/cache/index.js`). The adapter turns Workers Cache on only when `config.cache.provider.name === "cloudflare"` (`dist/index.js:126`, `dist/wrangler.js:41`). A wrapper must keep that name (B,C).
- `collectInvalidationTags` is exported from `astro/cache/provider-utils` (astro 7.3.3 `package.json` exports `./cache/provider-utils`, `dist/core/cache/provider-utils.js` export list; A, 2026-11-24), so the wrapper reuses it and copies no tag logic.
- EmDash's scheduled sweep and admin saves both purge through the configured provider (`@emdash-cms/cloudflare@1.0.1 dist/worker.mjs` `invalidatePublishedTags`, `getCacheProvider`), so one provider covers both paths (A,B,C).
- On emdash 1.0.1 a throwing provider fails an admin save that already wrote (`publish.mjs:67`) (B). So the wrapper never throws (B,C).
- Charting proof P4 (run 1 below): 32 purges in one fetch on a throwaway Worker, 25 `{success: true}`, then `{"success":false,"errors":[{"code":1134,"message":"Unable to purge, rate limit reached. Please wait and consider throttling your request speed"}]}`, no throw. Matches the docs' burst of 25 (Workers Cache always uses Free-tier purge limits, per account).
- Retry: the bucket is per account and shared by every site on it; a retry spends tokens sibling sites need. Expiry (`maxAge: 300`) is the retry (A,B,C).
- Earlier decision re-decided under 3a: the upstream-offer reason was "outside the framework, no report". #874 is a report with a measured silent refusal; the reason no longer holds.

## Charting proofs

Run 1, 2026-11-24T18:01:57Z-18:05:58Z, `akrogon run-check --holder <chart>/direct -- bun --env-file=<framework>/.env slots/probe/probe.ts <scratch wrangler 4.143.1>`, log `direct/check-run-1795543558000-3632439.log`. Identity: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (framework `.env`, values never printed). Worker `akrogon-proof-sweep-mwv04omf` on workers.dev, `cache.enabled`, compatibility date 2026-09-01, `nodejs_compat`, placement smart, cron `* * * * *`. Budget: none (free calls); N4 bounds.
- P4 refusal shape: as in Findings. Limits: one burst on one account at one time; does not prove the documented refill rate or the 100-operations-per-request limit; the code number may change upstream, so the leaf logs the whole `errors` array, not a code check.
- P3 `enable_ctx_exports` beside compatibility date 2026-09-01: deploy exit 0 (version 7820697e). Recorded for forks/sweep-route.md.
- First fetch purge in run 1 threw a 1101 (Worker threw exception); run 2's identical call returned `{success: true, errors: []}` and the page turned MISS with a new body (P1). Limits: the run-1 throw is unexplained and was not reproduced.
- Cleanup: `wrangler delete` exit 0, authenticated read `GET /workers/scripts/<name>/settings` 404 code 10007.

Run 3, 2026-11-24T18:12:21Z (`slots/probe/probe3.ts`, Worker `akrogon-proof-sweep3-mwv0i2zr`, same identity and settings): the first fetch purge, 17 s after deploy, threw `Error: Unable to purge. Internal error.` (caught by the probe and returned as 500); the page stayed HIT. So the run-1 1101 was the same throw. A purge can reject as well as resolve refused. Limits: seen twice of three fresh deploys, each within 20 s of deploy; not seen on a long-running Worker.

## Taken

A's pick under full autopilot, 2026-11-24.

Q1: a kit cache provider module beside the astro config, registered as `{ name: "cloudflare", entrypoint: <the kit module> }` so the adapter still turns Workers Cache on. Its factory calls the stock factory (`@astrojs/cloudflare/cache/provider` default) and keeps its `setHeaders`; its own `invalidate` collects tags with `collectInvalidationTags` from `astro/cache/provider-utils`, lazily imports `cloudflare:workers`, calls `cache.purge({ tags })` once, and on `success: false` writes one `console.error` with `message`, `tags` and the result's `errors` as structured fields. It never throws on a refusal. A purge that throws (run 3) passes through unchanged, as with the stock provider: it is already visible (a failed request, or EmDash's `[scheduled] runScheduledTasks failed` error in the sweep), and catching it would change what a save does. Reason: one home for every purge path (admin and sweep), fixed at the producer (signposts 4a), no tag logic copied. Rejected: patching the dependency (breaks on each pin bump); upstream only (sites stay silent; #18291 throws, which on emdash 1.0.1 fails a save that already wrote). Upstream offers stay recorded only. Consultant dissent: none.

Note for the design, not a criterion: the wrapper can go when the pinned `@astrojs/cloudflare` checks `success` without failing a committed publish (C rebuttal).

Q2: no retry. Reason: the purge budget is shared account-wide, so a retry takes tokens other sites need, and expiry already bounds staleness (signposts 5a bars a wait as a fix). Rejected: retry with backoff, a queue. Consultant dissent: none.

Correction 2026-11-24 (A, after leaf review C): "beside the astro config" means the kit's `src/emdash/` files, the location every other kit runtime module uses (`write-profile.ts` kit file list); the module lives at `src/emdash/<name>` in a project and in `.claude/skills/dev-build-astro/kit/emdash/` in the kit, and the conversion receipt (`export.ts` `computeWrittenPaths`) lists it so launch pushes it (B R1, C).
