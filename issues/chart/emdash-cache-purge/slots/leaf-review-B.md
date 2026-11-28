# Leaf review B: emdash-cache-purge

Paths are under `.claude/skills/`. All reads and runs 2026-11-24.

## scheduled-sweep-purge

- S1 Fix. A second harness bundles the kit worker and is not owned: `dev-build-emdash/test/helpers/offer-hub-end.ts` `bundleProjectWorker` (used by `end-offer.test.ts` through `startKitWorker`). Like `worker-response.test.ts` `bundleWorker` it runs `Bun.build` with `target: "browser"` and no externals. I bundled a `WorkerEntrypoint` class that way: `Could not resolve: "cloudflare:workers"`. Both bundlers break when the kit worker imports `cloudflare:workers`. Add the helper to the owned surfaces.
- S2 Fix. Criterion 2's proof "the existing worker-response tests passing against the class export" cannot hold as written. `loadWorkerFetch` (3 call sites) imports the bundle in Bun and calls `mod.default.fetch(request, env, ctx)` on a plain object. A class needs workerd, so the canonical, workers.dev and preview-host cases must move to Miniflare dispatch. Say so in the criterion, or the plan guesses between that and a `cloudflare:workers` stub in Bun (a host-runtime check, against LESSONS 2026-09-30).
- S3 Fix. Criterion 2's second half has no proof and no content at the pin. `@emdash-cms/cloudflare@1.0.1 dist/worker.mjs` default export is `{ ...astroHandler, scheduled }`, and `@astrojs/cloudflare@14.3.3 dist/entrypoints/server.js` exports `fetch` only. So "every other key" is the empty set. The harness stubs that module (`ADAPTER_STUB`, `fetch` only), and the real one cannot load outside an Astro build (`virtual:astro:app`). "The fixture check of the exposed keys" does not exist. Pick one at charting: cut the half (nothing to serve today), or keep it and name the mechanism and the stub key that proves it.
- S4 Note. Criterion 1 needs the stub to behave like the real handler: return at once and pass one pending promise to `ctx.waitUntil`. Today's stub is `async () => {}`, which passes even if `sweep` awaits the handler's return value. Local run (`wrangler dev --test-scheduled`, wrangler 4.143.1): a `scheduled` with a direct 1.5 s `waitUntil` answered in 2 ms, so the named break does turn "settles only after" red.
- S5 Note. Flags are also held by `dev-cf-workers-deploy/test/fixtures/emdash-project/dist-configs/{production,adapter-real,missing-main,drill}.json` and `starter/dist/server/wrangler.json`, read by `emdash-profile.test.ts`. The five recorded `p3-deploy*` cases carry their own probe config (`probe-20261016-c1-emdash`), not the render, so no re-record is needed. Low confidence: I read one case.
- S6 Note. Unproven by this leaf: that a real adapter build accepts a class default export in the kit entry. P2 used a minimal Worker and the harness bundles outside the build. `dev-cf-workers-deploy/test/emdash-build-site.test.ts` may already cover it. The plan should check before adding anything.

## purge-refusal-log

- R1 Fix. The new module is missing from the conversion receipt. `dev-build-emdash/scripts/export.ts` `computeWrittenPaths` lists every kit file by hand (`src/emdash/site-settings.ts` and its siblings), and launch commits from that receipt (`launch-core.ts` `parseConversionReceipt`, `writtenPaths`). A file `write-profile.ts` writes and the receipt omits is not pushed, so the Workers Build cannot resolve the provider entrypoint. `export.ts` and its test are not owned and no criterion covers them. Add both.
- R2 Fix. Criterion 3 names the wrong harness. I found no `astro build` under `dev-build-astro/test/emdash-kit/` (grep, low confidence). Build harnesses are `dev-cf-workers-deploy/test/emdash-build-site.test.ts` and `dev-build-emdash/test/launch-sequence.test.ts`. A built config with `cache.enabled` needs one of them, and so does the open entrypoint-form question. Name it or widen the wording.
- R3 Note. Unowned docs list kit files one by one: `dev-build-astro/kit/README.md`, `kit/quickref.md`, `libraries/emdash-runtime-guide.md`. `pattern-emdash-astro-config.mjs` header also says "route caching through cacheCloudflare()".
- R4 Note. Missing exclusion: a purge that rejects still fails an admin save that already wrote (`publish.mjs:67`), seen twice within 20 s of a deploy (run 3). Leaving it is consistent, but it belongs under Off route with emdash #3987 as its fix.

## Final-shape check

- sweep-route Q1, Q2: no conflict with the evidence or my rebuttal.
- refusal-log Q1, Q2: no conflict. R4 is a missing Off route line, not a wrong pick.
- proof-split Q1, the cut: accepted. My R1 and R2 are recorded under Off route as written. What stays unproven until that row runs: a kit-built site, with EmDash's own sweep and provider, turning a cached page MISS after a cron publish. P2 proves the platform, the workerd test proves the wiring, nothing proves them together. The earlier "not a gap" verdict failed the same way, so the Off route line should say this outcome is unproven, not only deferred.
- proof-split Q2, two leaves: no conflict.
