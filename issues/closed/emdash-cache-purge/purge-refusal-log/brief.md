# Brief: purge-refusal-log

## What

A kit-built EmDash site logs every page-cache purge Cloudflare refuses (Tamdoma/tamdoma-framework#874):
- a new kit cache provider module under `.claude/skills/dev-build-astro/kit/emdash/`, copied into each project's `src/emdash/` by `write-profile.ts` beside the other kit runtime modules and listed in the conversion receipt (`export.ts` `computeWrittenPaths`) so launch pushes it (A,B,C), wraps the stock `@astrojs/cloudflare` provider: it keeps the stock `setHeaders` and owns `invalidate`, which collects tags with `collectInvalidationTags` from `astro/cache/provider-utils`, calls `cache.purge({ tags })` from `cloudflare:workers` once, and when the result has `success: false` writes one `console.error` whose fields hold a message, the tags and the result's `errors`; it never throws on a refusal and never retries, and a purge that rejects passes through unchanged as today;
- `pattern-emdash-astro-config.mjs` registers that module as the cache provider under the name `cloudflare`, replacing `cacheCloudflare()`, so the adapter still turns Workers Cache on.

## Why

The stock provider (`@astrojs/cloudflare@14.3.3 dist/cache/provider.js` `invalidate`) awaits `cache.purge` and drops its result. Cloudflare refuses a purge past the account's shared budget (observed at charting: after 25 purges, `{"success":false,"errors":[{"code":1134,...}]}`, no throw), so an editor's save succeeds, public pages stay stale until expiry, and nothing is logged. Every site on the account shares that budget. EmDash's admin saves and its scheduled sweep both purge through the configured provider, so one provider covers both.

## Done-criteria

1. Given the refused result recorded at charting (forks/refusal-log.md P4), the kit provider's `invalidate` writes exactly one structured error naming the purged tags and carrying the result's `errors`, resolves without throwing, and calls `cache.purge` once. Proof: the provider's own test, with the recorded result as committed input.
2. Given a successful purge result, `invalidate` writes no error; given an empty tag set, it calls no purge; given a purge that rejects, `invalidate` rejects with that same error and writes no refusal record. Proof: the same test.
3. A kit-built site keeps Workers Cache on and its routes keep the stock cache headers: the built kit fixture site has `cache.enabled: true` in its generated Worker config, and `setHeaders` output for a route equals the stock provider's (B R2). Proof: the existing kit fixture build check (`buildEmdashProject` on the kit fixture site, named in design.md) and the provider's own test; one deliberate break (provider registered under another name) turning the build check red.
4. A converted project gets the provider module, its `astro.config.mjs` registers it, and the conversion receipt lists it. Proof: the conversion writer's and receipt's own tests (B R1, C).
