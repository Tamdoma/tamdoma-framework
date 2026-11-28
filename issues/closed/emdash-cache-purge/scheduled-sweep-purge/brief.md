# Brief: scheduled-sweep-purge

## What

A kit-built EmDash site's cron sweep purges from the default entrypoint, where the purge reaches cached pages (Tamdoma/tamdoma-framework#873):
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` default export becomes a `WorkerEntrypoint` class: `fetch` keeps today's redirect, header and CSP behavior; `PluginBridge` stays a named export (the pinned EmDash default export carries only `fetch` and `scheduled`) (A,B,C); `scheduled` awaits `this.ctx.exports.default.sweep(controller.cron)`; `sweep` runs EmDash's `createScheduledHandler()` unchanged with a `waitUntil` that collects its promises and returns after they settle;
- the EmDash production wrangler render (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` `renderEmdashWranglerConfig`) emits `enable_ctx_exports` beside `nodejs_compat`, so `ctx.exports` exists whatever compatibility date a project sets.

## Why

Cloudflare scopes a Workers Cache purge to the entrypoint that calls it, and a cron `scheduled` invocation runs with no cache scope, so `cache.purge` there returns success and clears nothing. Today the kit runs EmDash's scheduled sweep in `scheduled` (`pattern-emdash-worker.ts`, `scheduled: createScheduledHandler()`), so pages listing a cron-published entry (the sitemap, list and related-post pages) stay stale until expiry, with nothing logged. A purge from an RPC method on the default entrypoint clears them (charting proof P2, forks/sweep-route.md). The earlier decision "scheduled publish is not a gap" (issues/chart/emdash-speed/forks/cache-lifetime.md) is re-decided by this report.

## Done-criteria

1. In pinned workerd, a scheduled event on the kit Worker reaches `sweep` on the default entrypoint through `ctx.exports.default`, `sweep` runs EmDash's scheduled handler, and the scheduled event settles only after every promise that handler passed to `waitUntil` has settled. Proof: the kit fixture's Miniflare harness (pinned workerd, named in design.md), with the stubbed handler returning at once and passing one pending promise to `waitUntil` like the real one (B S4); one deliberate break (scheduled calling the handler directly, as today) turning it red.
2. The kit Worker's fetch responses are unchanged: redirects, 410s, security headers, CSP and preview noindex behave as before. Proof: the kit fixture's existing fetch-response cases, run through Miniflare dispatch instead of the in-Bun import, because a class export needs workerd (A,B,C).
3. A real kit build accepts the class entry: the kit fixture site builds with the new `src/worker.ts` (B S6). Proof: the existing kit fixture build check (`buildEmdashProject` on the kit fixture site, named in design.md).
4. `renderEmdashWranglerConfig` emits `compatibility_flags` `["nodejs_compat", "enable_ctx_exports"]`. Proof: the render's own test.
