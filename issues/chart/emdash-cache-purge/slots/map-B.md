# Map B: emdash-cache-purge

Sources: repo files; dependency copies in the bun cache (`~/.cache/.bun/install/cache`, exact pins); Cloudflare docs and upstream GitHub pages, 2026-11-24. The consumer's website workspace is not on this host.

## Root causes

- F1 (#873). `pattern-emdash-worker.ts:97` runs `createScheduledHandler()` in `scheduled`. It purges tags `[collection, id]` through the configured provider inside `ctx.waitUntil` (`@emdash-cms/cloudflare` `dist/worker.mjs:48-54,61-82`). Docs: a purge is "scoped to the entrypoint that called `purge()`", and `scheduled` invocations "always run without cache involvement". Upstream answered with a docs note only (emdash #4957, #4958). The fix relies on measured, undocumented behavior.
- F2 (#874). `@astrojs/cloudflare` `dist/cache/provider.js:45-51` awaits `cache.purge({ tags })` and drops the `{ success, errors }` result. Docs: a rate-limited purge resolves with `success: false`. Workers cache "always uses the Free tier limits", per account: 5 per minute, bucket 25.
- F3. The sensor is the shared root. The `scheduled`, `create` and `publish` rows poll only the new post's URL, which was never cached (`cache-proof-live.ts:1056`, `:860`). A bound above `maxAge` lets expiry pass a row (redirect delete, 310 s, closed cache-proof `implementation/report.md:86`).
- F4. Stale pages drain by expiry (`maxAge: 300`), not by purge. Purge now has four leaks: G1, G5, cron scope, refusal. With `swr: 86400` the first reader after expiry still gets the old copy.

## Earlier decisions

- E1. `emdash-speed/forks/cache-lifetime.md:29`, "Scheduled publish is not a gap", is disproved. It rested on the F3 row.
- E2. Same file, line 35, left the dropped purge result as an "upstream offer, operator's call". New evidence: a measured refusal and the shared budget. Astro PR #18291 (open) makes the provider throw.
- E3. "Keep maxAge 300" (#263) is strengthened. It is the only backstop for all four leaks.
- E4. The G1c proof (same file, Proof records) already showed the two `.env` keys deploy a Worker and purge by tag on workers.dev.

## Forks

K1, where the sweep runs.
- O1: RPC method on a `WorkerEntrypoint` default export, called from `scheduled` through `ctx.exports.default`. Reporter: 12/12, 13/13, 11/11. Cost: the `...emdashHandler` spread goes, so a handler upstream adds later is dropped silently.
- O2: loopback fetch to an internal route. Needs a secret, and props vanish under Smart Placement, which the kit sets (`launch-core.ts:658`).
- O3: upstream only. Its fix PR #4876 closed unmerged.
- Pick O1, calling `createScheduledHandler()` unchanged inside the method. The kit forks no EmDash logic and passes no props.

K2, where the refusal log lives.
- O1: kit provider module that reuses the stock `setHeaders` and owns `invalidate`: purge, then `console.error` with tags and errors as fields. It must keep `name: "cloudflare"`, because the adapter enables the Workers cache only on that name (`dist/index.js:126`, `dist/wrangler.js:41`).
- O2: patch the dependency. Breaks on pin bumps.
- O3: wait for #18291. On emdash 1.0.1 a throwing provider fails an admin save that already wrote (`publish.mjs:67`, no catch; fix #3987 is later).
- Pick O1, never throwing. Delete it when both pins pass #18291 and #3987.

K3, retry. O1 none, O2 in the request, O3 a queue. Pick O1. Sites share the 25 tokens, so retries cause more refusals. Expiry is the retry.

K4, proof row.
- O1: warm `/sitemap.xml` to HIT right before scheduling (it sets the collection hint, `pattern-emdash-sitemap-route.ts:68,189`; the fixture has no list page). Require MISS with the new slug inside the existing 210 s. The admin `publish` row reads the same page as positive control.
- O2: add a list page to the fixture. O3: a separate minimal Worker probe.
- Pick O1. It must run red on today's kit first.

K5, refusal proof. O1: unit proof with a fake refused result, plus one charting probe under N4. O2: a recurring live row. Pick O1. A recurring row drains the shared budget.

## Split

One leaf, two units, one live run. No code dependency. K2 lands first: in K4 a refused purge looks the same as the scope defect.

## Practitioner questions

- Q1. Does Cloudflare call the `scheduled` no-op a bug, with a fix date?
- Q2. Does a purge from an RPC call under Smart Placement clear every location?
- Q3. How many purge calls does a bulk publish make?
- Q4. What happens above 100 tags in one sweep call?
- Q5. Which limits apply to the RPC callee, and does its `waitUntil` outlive the caller?

## Pitfalls

- P1. Smart Placement drops props: pass none.
- P2. Shared budget: log only, keep 300 s, probe the limit once.
- P3. Cloudflare or EmDash fixes the scope later: the hop stays correct. The K4 row without the hop tells when to delete it.
- P4. The wrapper loses its name in an edit and the cache turns off: `verify-go-live` `GO_LIVE_CACHE` catches it.
- P5. `ctx.exports` needs compatibility date 2025-11-17 or later, and the deploy contract sets no floor (`contracts.ts:96`). Emitting `enable_ctx_exports` beside `nodejs_compat` (`emdash-profile.ts:114`) removes that dependency.

## Free observations

- B1. Token: E4.
- B2. Build the fixture with the wrapper and read the generated wrangler config for `"cache": {"enabled": true}`.
- B3. Local `wrangler dev`: trigger `scheduled` and log `typeof ctx.exports.default.sweep`.
- B4. Local `/sitemap.xml` response: `Cache-Tag` contains `blog`.

Not verified: the reporter's counts, code 1134 (in no doc read), purge behavior in any handler.

## Core

Fix the sensor first. Every proof row must read a page that was HIT before the edit, inside a bound shorter than `maxAge`. Without that neither fix can be shown to work.
