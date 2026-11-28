# Map merged: emdash-cache-purge

Sources: map-A.md, map-B.md, map-C.md. Tags name the slots that wrote the line.

## Root causes

- #873: `pattern-emdash-worker.ts:97` `scheduled: createScheduledHandler()`. `@emdash-cms/cloudflare@1.0.1 dist/worker.mjs` `createScheduledHandler` purges `[collection, id]` through the configured provider inside `ctx.waitUntil` of the `scheduled` event. Cloudflare docs (Workers Cache purge and limitations pages, 2026-11-24): purge "scoped to the entrypoint that called `purge()`"; cron `scheduled` invocations "always run without cache involvement". Upstream changed docs only (emdash #4958); unchanged at emdash cloudflare 1.6.0 (C). (A,B,C)
- #874: `@astrojs/cloudflare@14.3.3 dist/cache/provider.js` `invalidate` awaits `cache.purge({ tags })` and drops `{ success, errors }`; unchanged at 14.4.9 (C) and on main (A). Docs: a rate-limited purge resolves `success: false` with `errors[{code, message}]`. Free-tier per-account limits: burst 25, 5 per minute, 100 tags per call (B,C). Code 1134 appears in no doc read. (A,B,C)
- Workers Cache is on only because the adapter injects `cache: {enabled: true}` when `config.cache.provider.name === "cloudflare"` (`dist/index.js:126`, `dist/wrangler.js:41`). The kit's wrangler render writes no cache block. (A,B,C)
- The sensor: the live proof's scheduled row polls only the new post's never-cached URL (`cache-proof-live.ts` scheduled-publish block); the create and publish rows share that shape (B). A bound above `maxAge` lets expiry pass a row (B).

## Earlier decisions

- `emdash-speed/forks/cache-lifetime.md:29` and `closed/cache-proof/cache-proof/design.md:15` "Scheduled publish is not a gap": disproved by #873; it rested on the row above. Re-decided under signposts 3a. (A,B,C)
- Same files `:35`/`:21`, the dropped purge result left as an upstream offer: #874's measured refusal on a shared budget is new evidence. (A,B,C)
- Keep `maxAge: 300`: strengthened, it is the only backstop for G1, G5, cron scope and refusal. (B,C)
- The G1c proof (2026-10-18) showed the two `.env` keys deploy a Worker and purge by tag on workers.dev. (A,B)

## Options

K1 sweep route
- RPC method on a `WorkerEntrypoint` default export, `scheduled` awaiting `this.ctx.exports.default.sweep(controller.cron)`, `sweep` calling `createScheduledHandler()` unchanged with a collecting waitUntil (A,B,C). Cost: the `...emdashHandler` spread goes, so every handler key must become a method and a key upstream adds later is not picked up (A,B); `worker-response.test.ts` assumes a plain object (C); relies on measured, undocumented RPC-to-fetch cache scope (B,C).
- Loopback fetch with props: props lost under smart placement, which the kit sets (`launch-core.ts:658`) (A,B,C). Rejected.
- Upstream only: no fix exists; emdash PR #4876 closed unmerged (B). Rejected.

K1b `ctx.exports` availability
- Emit `enable_ctx_exports` beside `nodejs_compat` in `emdash-profile.ts` (B, C as one option); or enforce a compatibility-date floor of 2025-11-17 (C). The deploy contract sets no floor (B, `contracts.ts`).

K2 refusal log
- Kit provider module keeping `name: "cloudflare"` (or the adapter turns the cache off), reusing the stock `setHeaders`, owning `invalidate`: purge, then on `!success` one `console.error` with tags and errors as fields (A,B,C). Never throws: on emdash 1.0.1 a throwing provider fails an admin save that already wrote (`publish.mjs:67`) (B). Lazy `import("cloudflare:workers")` inside `invalidate` for prerender (C). Delete when both pins check `success` (B,C). Astro PR #18291 (open) makes the stock provider throw (B).
- Patch the dependency (A,B,C): breaks on pin bumps. Upstream only (A,B,C): sites stay silent.

K3 retry: none (A,B,C). The account budget is shared; retries deplete it for sibling sites. Expiry is the retry (B).

K4 proof row: warm `/sitemap.xml` (tagged with every walked collection including blog, `pattern-emdash-sitemap-route.ts`) to HIT before scheduling and require it to show the new slug inside the existing 210 s bound, below `maxAge` (B,C). A had proposed a blog index page; the fixture has none (B,C). Must run red on today's kit first (B). The admin publish row can read the same page as a positive control (B).

K5 refusal proof: one charting probe of the refusal shape under N4, leaf proves the log with that recorded result (A,B,C); no recurring live burst row (A,B,C).

## Split (slots differ)

- Two independent leaves, no blocked-by (A,C).
- One leaf, two units, one live run; K2 lands first because in K4 a refused purge looks the same as the scope defect (B).

## Practitioner questions

How many purge calls does a bulk publish make, and above 100 tags (B,C)? Does RPC purge under smart placement clear every location (B,C)? Does `waitUntil` in the RPC callee outlive the caller, and which limits apply (B)? Does `PluginBridge` still resolve (A,C)? Are purge errors routed to alerts (C)?

## Free observations

Token (G1c, A,B,C); generated `dist/server/wrangler.json` has `cache.enabled` with the wrapper (B,C); local `scheduled` trigger shows `ctx.exports.default.sweep` (B,C); `Cache-Tag` on `/sitemap.xml` holds `blog` (B).

## Differences

1. Split: two leaves (A,C) or one (B).
2. K1b: flag (B) or floor (C). Open fact: whether a flag already default at the configured date is refused by the runtime.
3. Proof page: blog index (A, withdrawn) or sitemap (B,C).
