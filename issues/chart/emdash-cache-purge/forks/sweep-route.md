# Sweep route

## Question

Q1. Where does the cron sweep run so its purge reaches cached pages: an RPC method on a `WorkerEntrypoint` default export called from `scheduled` through `ctx.exports.default`, a loopback fetch, or upstream only?

Q2. How does the kit make sure `ctx.exports` exists: emit `enable_ctx_exports`, or enforce a compatibility-date floor of 2025-11-17?

### Carries

Signposts 3a (re-decide earlier rejections against their reason), 4a (fix at the producer), 8a (no migration code). Earlier decision: `issues/chart/emdash-speed/forks/cache-lifetime.md:29` and `issues/closed/cache-proof/cache-proof/design.md:15`, "Scheduled publish is not a gap: the kit's scheduled handler purges published tags" (B R2, reasoned from code). Needs row N4 (supplied).

## Findings

Map exchange: slots/map-A.md, map-B.md, map-C.md, merged slots/map-merged.md, rebuttals slots/map-rebuttal-B.md, map-rebuttal-C.md.

- `pattern-emdash-worker.ts:97` `scheduled: createScheduledHandler()`; `@emdash-cms/cloudflare@1.0.1 dist/worker.mjs` `createScheduledHandler` returns `(controller, _env, ctx) => { ctx.waitUntil(...) }`, purging `[collection, id]` through `getCacheProvider()` (A,B,C). Unchanged at 1.6.0 (C).
- Cloudflare docs, Workers Cache limitations page (dateModified 2026-11-18, read 2026-11-24): purge "scoped to the entrypoint that called `purge()`"; cron `scheduled` invocations "always run without cache involvement" (A,B,C). developer-platform#163 open, no staff reply; emdash #4958 changed docs only; emdash fix PR #4876 closed unmerged (B).
- Loopback fetch with props: the reporter saw props lost in 11 of 17 runs under smart placement, which the kit sets (`launch-core.ts` `emdash_placement: { mode: "smart" }`) (A,B,C).
- Class conversion drops the `...emdashHandler` spread: every key must become a method, and a key upstream adds later is not picked up (A,B). `worker-response.test.ts` reads `mod.default.fetch` (C).
- `ctx.exports`: default from compatibility date 2025-11-17, else `enable_ctx_exports` (Cloudflare compatibility-flags page). The deploy contract sets no floor (`ProjectDeployConfig.worker.compatibility_date`, `deploy-core.test.ts` uses 2025-01-01) (B,C). B measured locally (wrangler 4.143.1 workerd, 2026-11-24): 2026-09-01 plus flag runs with a "does not need to be specified anymore" warning; 2025-10-01 without the flag fails "Cannot read properties of undefined (reading 'default')"; 2025-10-01 plus flag runs.
- Earlier decision re-decided under 3a: its reason was a code reading, and its proof row polled only a never-cached URL. P2 below shows the gap live. The decision no longer holds.

## Charting proofs

Identity for every run: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (framework `.env`, values never printed). Throwaway Workers on workers.dev with `cache.enabled`, compatibility date 2026-09-01, `nodejs_compat`, placement smart, cron `* * * * *`, worker `slots/probe/worker/worker.js` (default export a `WorkerEntrypoint` class; `scheduled` purges tag `direct` itself, then awaits `this.ctx.exports.default.sweep(cron)`, which purges tag `rpc`). Wrangler 4.143.1 from a scratch install. Command form: `akrogon run-check --holder <chart>/direct -- bun --env-file=<framework>/.env slots/probe/<script> <wrangler>`. Budget: none (free calls); N4 bounds.

- P2, run 3, 2026-11-24T18:12:21Z-18:25:34Z, `slots/probe/probe3.ts`, Worker `akrogon-proof-sweep3-mwv0i2zr`, log `direct/check-run-1795544733631-3750526.log`, tail `slots/probe/tail3.jsonl`. The first cron event came 555 s after deploy. Three rounds, each warming `/direct` and `/rpc` to HIT, then reading after the next cron: `/direct` stayed HIT with the same body all three times while the tail logged `scheduled direct purge` `{success: true, errors: []}`; `/rpc` turned MISS with a new body all three times, the tail logging `scheduled rpc returned` `{success: true, errors: []}`. Every cron outcome `ok`, no exception. So `ctx.exports.default.sweep` exists at 2026-09-01 without the flag, and an RPC-method purge on the default entrypoint clears fetch-cached pages under smart placement, while the same purge in `scheduled` reports success and clears nothing.
- Runs 1 and 2 (18:01-18:11Z) saw no cron event within 4 to 5 minutes of deploy; Cloudflare cron triggers start late on a new Worker. They prove nothing about scope.
- P3, run 1 `deploy.flag`: deploy with `["nodejs_compat", "enable_ctx_exports"]` at 2026-09-01 exit 0 (version 7820697e).
- P1, run 2: a fetch purge returned `{success: true, errors: []}` and the page turned MISS with a new body.
- Cleanup after each run: `wrangler delete` exit 0, authenticated `GET /workers/scripts/<name>/settings` 404 code 10007.
- Limits: one account, workers.dev only (no custom domain or zone route), one location reading, a minimal Worker rather than the EmDash kit Worker, three rounds; does not prove the RPC callee's `waitUntil` lifetime (the leaf awaits its collected promises instead), deployed behavior at compatibility dates before 2025-11-17, or behavior if Cloudflare later fixes scheduled scope (the hop stays correct then).

## Taken

A's pick under full autopilot, 2026-11-24.

Q1: the kit Worker's default export becomes a `WorkerEntrypoint` class. `fetch` keeps today's wrapper; every other key of the `@emdash-cms/cloudflare/worker` default export stays served; `scheduled` awaits `this.ctx.exports.default.sweep(controller.cron)`; `sweep` runs `createScheduledHandler()` unchanged with a `waitUntil` that collects its promises and returns after they settle. No props are passed. Reason: the docs scope purge to the calling entrypoint and P2 shows the RPC hop clears pages under smart placement; the kit forks no EmDash logic. Rejected: loopback fetch with props (lost under smart placement, adds an HTTP surface); upstream only (no fix exists; lists stay stale). Consultant dissent: none.

Q2: emit `enable_ctx_exports` beside `nodejs_compat` in `renderEmdashWranglerConfig`. Reason: makes the missing-`ctx.exports` failure impossible for any configured date with one token (B's local run at 2025-10-01), accepted by deploy (P3); cost, one "does not need to be specified" warning in build logs. Rejected: a date floor (adds a check and a halt code for the same result). Consultant dissent: none (C moved to the flag in rebuttal).

Earlier decision "Scheduled publish is not a gap" is re-decided: it is a gap, fixed here.

Correction 2026-11-24 (A, after leaf review B S3 and C): at the pins, the `@emdash-cms/cloudflare@1.0.1/worker` default export is `{ ...astroHandler, scheduled }` and `@astrojs/cloudflare@14.3.3 dist/entrypoints/server.js` exports `fetch` only, so "every other key" is the empty set: the class serves `fetch` and `scheduled`, and `PluginBridge` stays a named export. No guard for keys a later pin may add (none exist to serve).
