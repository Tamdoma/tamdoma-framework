# Intake: emdash-cache-purge

## Scope

Destination: framework (registered key `framework`). Proposed grouping (A, 2026-11-24, operator 2a): #873 and #874 together, shared kit file `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` and the cache proof; the map may change the split. Goal: a kit-built EmDash site clears every cached page carrying a published entry's tags after a cron publish, and a purge Cloudflare refuses is logged with its tags and error code.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#873
- GitHub: Tamdoma/tamdoma-framework#874
- Operator: door message 2026-11-24 "yeah, so we need to chart all of that" and reply "1a | 2a | 3a - you have it in the .env | 4a"

## Source: Tamdoma/tamdoma-framework#873

# EmDash kit worker runs the scheduled sweep in scheduled(), where cache.purge reports success but clears nothing, so cached list pages stay stale after a scheduled publish

Source: Tamdoma/tamdoma-framework#873
URL: https://github.com/Tamdoma/tamdoma-framework/issues/873

Origin repo: MDConsultingNY/see-beyond

Unverified intake.

## Observation

On an EmDash site with the Cloudflare Workers cache on and the `@astrojs/cloudflare/cache` provider, a post published by the cron sweep appeared on its own URL, but cached list pages (`/blog/`, related-post cards, sitemap) kept the old copy until their cache lifetime ended.

Measured on throwaway Workers, 2026-11-24:

- `cache.purge({ tags })` called inside a `scheduled` event returns `success: true` and clears nothing. The same call in the default entrypoint's `fetch` clears the page.
- The same call from a named `WorkerEntrypoint` does not clear the default entrypoint's cache.
- The same call in an RPC method of the default entrypoint (a `WorkerEntrypoint` class, called from `scheduled` through `ctx.exports.default.sweep(...)`) clears the page: 12 of 12 cron runs went HIT to MISS, and 13 of 13 on the real site code.
- A first workaround looped back with `ctx.exports.default({ props }).fetch(...)`. With `placement.mode: smart`, 11 of 17 live cron runs lost `ctx.props` (they arrived as `{}`), so the sweep was skipped with no error. Headers survived, props did not. With placement off, props survived.

The kit entry runs the sweep directly in `scheduled`: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` line 97, `scheduled: createScheduledHandler()`. The kit config uses the same provider: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` line 45, `cache: { provider: cacheCloudflare() }`.

## Location

Consumer project See Beyond Medicine, website workspace, Worker `seebeyond-medicine-emdash` (seebeyondmedicine.com). Astro 7.3.3, EmDash 1.0.1, `@astrojs/cloudflare` 14.3.3, wrangler 4.143.1. Framework files: `dev-build-astro/kit/emdash/pattern-emdash-worker.ts`, `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`, `dev-build-emdash/test/live/cache-proof-live.ts`.

## Reproduction

1. Deploy a Worker with `"cache": { "enabled": true }`, a page that sets a cache tag, and a cron `* * * * *`.
2. Load the page until `cf-cache-status: HIT`.
3. In `scheduled`, call `cache.purge({ tags: [tag] })` from `cloudflare:workers`. It returns success.
4. Load the page again: still HIT with the old body.

Seen on every run (round 1 test T5 in the consumer's `cache-o3-test-results.md`).

## Expected behavior

After the cron sweep publishes a scheduled entry, every cached page that carries that entry's tags is cleared, as it is after a publish from the admin.

## Urgency

Low with the kit's current lifetime (`maxAge: 300`): lists are stale for minutes. It grows with the lifetime: on this site pages are cached for 24 hours, so a scheduled post would be missing from `/blog/` for up to a day. Nothing is logged.

Workaround in use on the consumer site (commit `aeb3e80c9`, `website/src/worker.ts`): the default export is a `WorkerEntrypoint` class, `scheduled` awaits `this.ctx.exports.default.sweep(controller.cron)`, and `sweep` runs `createScheduledHandler()` with a collecting `waitUntil`. Live: 11 of 11 cron runs swept.

## Suspected cause

Supported hypothesis: the Workers cache purge is scoped to the entrypoint and handler it is called from, and a `scheduled` event has no page cache scope, so the purge is accepted and matches nothing. EmDash's `createScheduledHandler()` purges through the configured provider inside the `scheduled` event, and the kit calls it there. The framework's live cache proof does not catch it: its scheduled row polls only the new post's own URL, which was never cached, with a 210 s bound.

Whose view: agent, from tests the operator approved.

Files read: `dev-build-astro/kit/emdash/pattern-emdash-worker.ts`, `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`, `dev-build-emdash/test/live/cache-proof-live.ts` (lines 1033-1080), `dev-build-emdash/scripts/write-profile.ts` (maxAge lines). These are the consumer's installed framework copy, last updated 2026-11-20, not the destination source. Also read in the consumer's `node_modules`: `@emdash-cms/cloudflare/dist/worker.mjs`, `@astrojs/cloudflare/dist/cache/provider.js`.

Not inspected: whether the current framework source still matches this copy, how the kit's wrangler config turns the cache on, and Cloudflare's documentation of purge scope. It would be disproved by a kit-built site where a cached list page turns MISS right after a cron-published post.

Related reports: Tamdoma/tamdoma-framework#263 (closed, delivered: page cache lifetime of EmDash sites, same provider and proof script). Searched Tamdoma/tamdoma-framework, all states, queries "scheduled purge", "scheduled publish cache", "cache.purge", "createScheduledHandler", "Smart Placement", "page cache", "pattern-emdash-worker", "scheduled publish stale", limit 6 each, and own reports since 2026-11-22, limit 30.

## Source: Tamdoma/tamdoma-framework#874

# cacheCloudflare() ignores the cache.purge result, so a purge refused by the account purge limit (code 1134) leaves EmDash pages stale with no log; the limit is shared by every site on the account

Source: Tamdoma/tamdoma-framework#874
URL: https://github.com/Tamdoma/tamdoma-framework/issues/874

Origin repo: MDConsultingNY/see-beyond

Unverified intake.

## Observation

The Workers cache purge has a limit per Cloudflare account: a burst of 25, then 5 per minute. Past it, `cache.purge({ tags })` does not throw. It resolves with `success: false` and error code 1134, and the page stays cached.

The stock provider drops that result. `@astrojs/cloudflare/dist/cache/provider.js` line 49 is `await cache.purge({ tags });` with no check. So when an EmDash publish is refused, the editor sees a normal save, the public pages keep the old copy until their lifetime ends, and nothing is logged.

Seen on a throwaway Worker on 2026-11-24 (test T8 in the consumer's `cache-o3-test-results.md`): after the burst was used up, purges came back refused and edits did not show.

The kit uses the stock provider: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` line 45, `cache: { provider: cacheCloudflare() }`.

## Location

Consumer project See Beyond Medicine, website workspace, Worker `seebeyond-medicine-emdash`, account label `mdconsultingny`, which hosts several live EmDash sites. `@astrojs/cloudflare` 14.3.3, EmDash 1.0.1. Framework file: `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`.

## Reproduction

1. On a Worker with the cache on, call `cache.purge({ tags: [tag] })` more than 25 times in under a minute.
2. Later calls resolve with `success: false`, code 1134.
3. Publish an entry in the EmDash admin during that window: the save succeeds and the cached page is unchanged.

Frequency in normal use: not measured. A bulk edit, an import that publishes many entries, or several sites on one account publishing at once can reach the limit.

## Expected behavior

A refused purge is visible: at least a structured error in the Worker log with the tags and the error code, so stale pages can be traced.

## Urgency

Medium for agencies that host many sites on one account, because the budget is shared and a busy site can make another site's edits not show. The effect grows with the cache lifetime. No data is lost.

Workaround in use on the consumer site (`website/src/emdash/cache-provider.ts`, commit `f9d207a14`): a provider that wraps the stock one, and on `!result.success` logs `{ message: 'page cache purge refused', tags, errors }` with `console.error`. It logs only, with no retry.

## Suspected cause

Supported hypothesis: the adapter's provider treats a resolved `cache.purge` as success, and the purge API reports a refusal in its return value, not by throwing. The framework's cache proof runs one site with few edits, so it stays under the limit and never sees a refusal.

Whose view: agent, from tests the operator approved.

Files read: `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (consumer's installed framework copy, last updated 2026-11-20, not the destination source), and in the consumer's `node_modules`: `@astrojs/cloudflare/dist/cache/provider.js`.

Not inspected: the current framework source, a newer `@astrojs/cloudflare` release, and the exact limit numbers in Cloudflare's current documentation (25 and 5 per minute are from the documentation as read on 2026-11-24). It would be disproved by a provider version that checks `success`, or by a refused purge that throws.

Related reports: Tamdoma/tamdoma-framework#263 (closed, delivered: same provider and proof script, different defect). Searched Tamdoma/tamdoma-framework, all states, queries "cacheCloudflare purge", "purge refused limit", "cache.purge", "page cache", limit 6 each, and own reports since 2026-11-22, limit 30.

## Source: operator door message 2026-11-24 (changed list, switch-on)

"yeah, so we need to chart all of that" (after A listed: browser-gate-cost site-review-rerecord, humanizer-occurrence-count, seeds #873, #874, #875), then to A's round: "1a | 2a | 3a - you have it in the .env | 4a" (1a full autopilot, 2a four charts, 3a needs row N4 supplied, 4a order). Recorded in issues/chart/satellite-batch-state/forks/signposts.md "Changed list 2026-11-24".

## Agent findings

A, 2026-11-24, from the map exchange (slots/map-merged.md) and charting probes (forks/refusal-log.md, forks/sweep-route.md):
- Destination source matches the consumer copy: `pattern-emdash-worker.ts:97` `scheduled: createScheduledHandler()`, `pattern-emdash-astro-config.mjs:48` `cache: { provider: cacheCloudflare() }`.
- Cloudflare docs (Workers Cache limitations and purge pages, read 2026-11-24): purge is scoped to the calling entrypoint; cron `scheduled` runs without cache involvement; a rate-limited purge resolves `success: false`.
- The kit turns Workers Cache on only through the adapter, which keys on the provider name `cloudflare`.
- Charting probe on a throwaway Worker: after 25 purges the 26th resolved `{success:false, errors:[{code:1134, ...}]}`, no throw.
- Earlier decision "scheduled publish is not a gap" (emdash-speed/forks/cache-lifetime.md) is re-decided by #873.
