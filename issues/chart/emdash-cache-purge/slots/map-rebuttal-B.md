# Map rebuttal B: emdash-cache-purge

Points not listed here: none.

## Differences

1. Split: I move to two leaves, no blocked-by (A,C). K5 gives the #874 leaf no live run, so "one live run" holds either way. R1 replaces the K2-first order. The only shared file is `cache-proof-live.ts`, in different blocks.

2. K1b: flag. The open fact is measured (local workerd from wrangler 4.143.1, `wrangler dev --test-scheduled`, 2026-11-24, a `WorkerEntrypoint` whose `scheduled` calls `ctx.exports.default.sweep`):
   - date 2026-09-01 plus `enable_ctx_exports`: accepted, `sweep` ran. One warning: "The compatibility flag enable_ctx_exports became the default as of 2025-11-17 so does not need to be specified anymore."
   - date 2025-10-01, no flag: every tick fails, "Cannot read properties of undefined (reading 'default')".
   - date 2025-10-01 plus flag: `sweep` ran.

   The flag makes the failure impossible with one token. The floor adds a check and a halt code. Cost of the flag: that warning in each build log. Limit: local runtime, not a deployed Worker.

3. Proof page: sitemap (B,C). None.

## Misstated or dropped

- R1, K4 positive control. Merged says the admin publish row "can" read the same page. It must. A red scheduled row has three causes the leaf cannot tell apart: wrong scope, a refused purge, or a sitemap without the tag. An admin publish that turns the same warmed page MISS minutes earlier rules out the last two. (Tier: `provider.js` `invalidate` drops the result, read 2026-11-24.)

- R2, K4 pass condition. Merged says "show the new slug inside the existing 210 s bound". My line was MISS with the new slug, warmed right before scheduling. A copy warmed 100 s earlier passes 300 s inside the bound, and with `swr: 86400` an expired copy refreshes and shows the slug with no purge. The row passes only when the first read showing the slug is `MISS`. (Tier: Cloudflare purge page, 2026-11-24; kit `routeRules`.)

- R3, root cause #874. "100 tags per call" is a reading. The doc says "Max operations per request 100" and does not say a tag is one operation. Keep it as a question. (Tier: Cloudflare purge-cache limits table, 2026-11-24.)

- R4, dropped. With `swr: 86400` the first reader after expiry still gets the old copy, so "stale for 300 s" understates #873 for rarely read pages such as the sitemap. (Tier: Cloudflare configuration page, 2026-11-24.)
