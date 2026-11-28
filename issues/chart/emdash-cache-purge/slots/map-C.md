# Territory map: emdash-cache-purge (slot C)

## Systems frame

Two open loops sit on two stocks: per-entrypoint edge cache copies and an account-wide purge token bucket (25 burst, 5 req/min refill, 100 tags/call). In #873, `scheduled()` purges outside cache scope, returning `success: true` while clearing nothing. In #874, `cache.purge()` resolves `{ success: false, errors: [{ code: 1134 }] }` without throwing and the adapter drops it. Both hide staleness, turning any future `maxAge` raise into day-long silent drift.

## Root causes & verification

Dependencies were absent on this host; verified via `unpkg.com` tarballs (`@emdash-cms/cloudflare@1.0.1` + latest `1.6.0`; `@astrojs/cloudflare@14.3.3` + latest `14.4.9`) and `developers.cloudflare.com` markdown docs.

- **#873**: `dev-build-astro/kit/emdash/pattern-emdash-worker.ts:80-98` (copied by `write-profile.ts:394`) exports a plain object with `scheduled: createScheduledHandler()` (line 97). `@emdash-cms/cloudflare@1.0.1/dist/worker.mjs:48-81` runs `runScheduledTasks` in `scheduled()`'s `ctx.waitUntil`, calling `provider.invalidate({ tags })` directly—unchanged in `1.6.0/dist/worker.mjs:128-158` (though `1.6.0` already uses `WorkerEntrypoint` + `ctx.exports` for `EmDashRoomSite`). CF docs (`workers/cache/purge/`, `limitations/`) confirm entrypoint-scoped purges and Cron `scheduled` running "without cache involvement".
  - *Unverified*: live reproduction of `scheduled` returning `success: true` with no eviction, default-entrypoint RPC (`ctx.exports.default.sweep`) sharing `fetch`'s cache scope, and Smart Placement dropping `ctx.props` (intake only; undocumented in CF docs).
- **#874**: `pattern-emdash-astro-config.mjs:48` uses `cacheCloudflare()` (pinned `14.3.3` in `astro-baseline.mjs:34`, `pattern-package.emdash.json:6`). `@astrojs/cloudflare@14.3.3/dist/cache/provider.js:49` runs `await cache.purge({ tags });` dropping the result—unchanged in `14.4.9/dist/cache/provider.js:63`. CF docs (`workers/cache/purge/`, `cache/how-to/purge-cache/`) confirm `purge()` resolves `{ success, errors: [{ code, message }] }` under **Free-tier per-account** limits: **25 burst, 5 req/min, max 100 tags/call**, shared across every Worker and Free zone on the account.
  - *Unverified*: code `1134` is not printed in `workers/cache/purge/` markdown (intake T8 + secondary sources only).
- **Cache enablement**: `emdash-profile.ts` writes no `cache` block in `wrangler.jsonc`. `@astrojs/cloudflare@14.3.3/dist/index.js:126` sets `needsWorkerCache = config.cache?.provider?.name === "cloudflare"` and `dist/wrangler.js:41` injects `cache: { enabled: true }` into `dist/server/wrangler.json`.

## Material forks

1. **Sweep context (#873)**:
   - *(a) Default export becomes `class extends WorkerEntrypoint` in `pattern-emdash-worker.ts`; `scheduled()` awaits `this.ctx.exports.default.sweep(controller.cron)`* — zero HTTP surface, no `ctx.props`, matches `1.6.0`'s direction. Risk: breaks `worker-response.test.ts:125` (`mod.default.fetch` assumes plain object), needs `compatibility_date >= 2025-11-17` or `enable_ctx_exports`, relies on undocumented RPC-to-fetch cache scoping.
   - *(b) Loopback `fetch()` to an internal route* — adds HTTP surface, cache-bypass rules, Smart Placement routing quirks.
   - *(c) Wait for upstream* — unfixed at `1.6.0`; lists stay stale.
   - **Pick**: **(a)**—smallest surface, avoids `ctx.props`; update `worker-response.test.ts` to test in workerd (`LESSONS.md:37`).
2. **Refused-purge log (#874)**:
   - *(a) Kit wrapper (`src/emdash/cache-provider.ts`) in `pattern-emdash-astro-config.mjs` keeping `name: "cloudflare"`* — delegates `setHeaders`, checks `!res.success` in `invalidate` to log structured `{ tags, errors }` via `console.error`. Easily deleted once upstream checks `success`.
   - *(b) `bun patch`* — brittle across upgrades/consumer repos.
   - *(c) Upstream only* — unfixed at `14.4.9`; multi-site accounts stay blind.
   - **Pick**: **(a)**—preserves `needsWorkerCache`, zero patch fragility.
3. **Retry on 1134?**: *(a) Log only* vs *(b) Backoff retry*.
   - **Pick**: **(a)**—against a 5 req/min account-wide bucket, retries create a reinforcing depletion loop starving sibling sites and hitting wall-clock limits.
4. **Live proof (`cache-proof-live.ts`)**:
   - Line `1033-1080` polls only `/blog/<new-slug>` (never cached → always MISS).
   - *(a) Warm `/sitemap.xml` (cached `maxAge: 300`, tagged with all walked collections including `blog` at `pattern-emdash-sitemap-route.ts:163`, warmed at line 778), verify HIT pre-cron, then poll `/sitemap.xml` for `<new-slug>` alongside `/blog/<new-slug>` and add it to `scheduled`'s `affected`.*
   - *(b) Add a fixture `/blog/` index page.*
   - **Pick**: **(a)**—zero new fixture routes, proves a real collection-tagged kit page. Keep #874's burst probe out of recurring `cache-proof-live.ts` (one-shot `akrogon-proof-*` under N4 so routine runs don't burn account budget).

## Split

**Two independent leaves** (no `blocked-by`):
1. **Scheduled purge (#873)**: `pattern-emdash-worker.ts`, `emdash-profile.ts` compat guard, `worker-response.test.ts`, fixture `worker.ts`, `cache-proof-live.ts` scheduled row.
2. **Purge refusal log (#874)**: wrapper provider, `pattern-emdash-astro-config.mjs`, `write-profile.ts`, `cache-response.test.ts`, one-shot N4 `akrogon-proof-*` burst proof.

Disjoint runtime files; prevents #874's burst probe from gating #873.

## Practitioner questions

- How many `cache.purge()` calls does one EmDash publish/bulk sweep emit? (>5/min across all agency sites trips 1134; >100 tags exceeds CF's per-call cap.)
- Does `ctx.exports.default.sweep()` keep `fetch` cache scope under `placement: { mode: "smart" }` (`launch-core.ts:658`) and gradual deploys?
- Are `console.error` purge failures routed to alerts (`emdash_alert_inbox`), or unread in Workers Logs?
- Does `WorkerEntrypoint` keep `PluginBridge` binding and `assertEmdashDeployedConfig` passing?

## Pitfalls & removals

- **Smart Placement dropping `ctx.props`**: pass RPC args (`sweep(controller.cron)`), zero `ctx.props`, test under `placement: { mode: "smart" }`.
- **Wrapper silently disabling Workers Cache**: keep `name: "cloudflare"`, assert `dist/server/wrangler.json` has `cache.enabled === true`.
- **Node prerender crash**: lazy `await import("cloudflare:workers")` in `invalidate()`.
- **Shared purge budget exhaustion**: no retries; isolate 1134 burst probe to one-shot `akrogon-proof-*`.
- **Upstream fix drift**: note pinned versions (`1.0.1` / `14.3.3`) so both shims are deleted on upgrade.

## Earlier decisions (#263)

`issues/chart/emdash-speed/forks/cache-lifetime.md` (`## Taken`, 2026-10-18) and `issues/closed/cache-proof/cache-proof/design.md`:
- **Overturned (#873)**: withdrew G3 ("Scheduled publish is not a gap") because `cache-proof-live.ts:1056` polled only the uncached post URL (`cache-proof-report.md:42`). Under signposts 3a, #873 reopens scheduled purge.
- **Re-decided (#874)**: `cache-lifetime.md:35` / `cache-proof-report.md:27` deferred `provider.js:49` as an upstream offer; live 1134 evidence + `14.4.9` still ignoring `success` justifies the kit wrapper.
- **Reinforced**: keep `maxAge: 300` until G1, G5, and #873/#874 clear.

## Smallest free observations

- **Token check**: `GET /user/tokens/verify` + `GET /accounts/$TAMDOMA_CF_ACCOUNT_ID/workers/scripts` with `.env`'s `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (`cache.purge` is runtime-only, no extra scope).
- **`ctx.exports` at kit compat date**: verify `compatibility_date` (`2026-09-01` in `cache-proof-live.ts:60`, fixture `wrangler.jsonc:7` ≥ `2025-11-17` default), run local Miniflare `scheduled()` → `ctx.exports.default.sweep()`, and enforce `>= 2025-11-17` or add `enable_ctx_exports` in `emdash-profile.ts`.
- **Cache enablement**: local `astro build` on `emdash-kit/site` with wrapper; check `dist/server/wrangler.json` has `"cache": { "enabled": true }`.
