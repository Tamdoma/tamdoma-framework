# Design: purge-refusal-log

## Binding decisions, verbatim

From issues/chart/emdash-cache-purge/forks/refusal-log.md, `## Taken` (A's pick under full autopilot, 2026-11-24):

Q1: a kit cache provider module beside the astro config, registered as `{ name: "cloudflare", entrypoint: <the kit module> }` so the adapter still turns Workers Cache on. Its factory calls the stock factory (`@astrojs/cloudflare/cache/provider` default) and keeps its `setHeaders`; its own `invalidate` collects tags with `collectInvalidationTags` from `astro/cache/provider-utils`, lazily imports `cloudflare:workers`, calls `cache.purge({ tags })` once, and on `success: false` writes one `console.error` with `message`, `tags` and the result's `errors` as structured fields. It never throws on a refusal. A purge that throws (run 3) passes through unchanged, as with the stock provider: it is already visible (a failed request, or EmDash's `[scheduled] runScheduledTasks failed` error in the sweep), and catching it would change what a save does. Reason: one home for every purge path (admin and sweep), fixed at the producer (signposts 4a), no tag logic copied. Rejected: patching the dependency (breaks on each pin bump); upstream only (sites stay silent; #18291 throws, which on emdash 1.0.1 fails a save that already wrote). Upstream offers stay recorded only. Consultant dissent: none.

Correction 2026-11-24 (A, after leaf review C): "beside the astro config" means the kit's `src/emdash/` files, the location every other kit runtime module uses (`write-profile.ts` kit file list); the module lives at `src/emdash/<name>` in a project and in `.claude/skills/dev-build-astro/kit/emdash/` in the kit, and the conversion receipt (`export.ts` `computeWrittenPaths`) lists it so launch pushes it (B R1, C).

Note for the design, not a criterion: the wrapper can go when the pinned `@astrojs/cloudflare` checks `success` without failing a committed publish (C rebuttal).

Q2: no retry. Reason: the purge budget is shared account-wide, so a retry takes tokens other sites need, and expiry already bounds staleness (signposts 5a bars a wait as a fix). Rejected: retry with backoff, a queue. Consultant dissent: none.

From issues/chart/emdash-cache-purge/forks/proof-split.md, `## Taken` (A's pick, 2026-11-24), the part for this leaf: Leaf purge-refusal-log: the kit provider fed the recorded P4 refusal writes one structured error with tags and errors and resolves; fed a success it writes none; the kit fixture keeps Workers Cache on. One issue owning #873 and #874, two parallel leaves, no blocked-by.

Correction 2026-11-24 to forks/proof-split.md (A, after leaf review B and C): the kit build harness is `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` (builds the kit fixture site with `buildEmdashProject`), not a test under `emdash-kit/`; it carries leaf purge-refusal-log's built-config check and leaf scheduled-sweep-purge's check that a real adapter build accepts the class entry (B S6). The worker-response fetch cases move to Miniflare dispatch, since a class export needs workerd (B S2). Stated per B's final-shape note: until the cut row runs, a kit-built site turning a cached page MISS after a cron publish, with EmDash's own sweep and provider together, stays unproven; P2 proves the platform and the workerd test the wiring.

Session signposts (issues/chart/satellite-batch-state/forks/signposts.md, operator 2026-11-24): one home per fact; one executable contract; re-decide earlier rejections against their recorded reason (round 3a); fix at the producer (round 4a); a test exists only as a done-criterion's proof, and a limit, timeout or wait raise is never a fix; new walks only, no migration code. Existing sites pick the provider up at their next conversion; no migration.

Excluded here: a purge that rejects still fails an admin save that already wrote on emdash 1.0.1 (`publish.mjs:67`; upstream emdash #3987), unchanged (B R4, Off route); the scheduled sweep's route and `enable_ctx_exports` (leaf scheduled-sweep-purge, forks/sweep-route.md); `maxAge`/`swr` (kept at 300 s, closed cache-proof decision); chunking purges above Cloudflare's 100 operations per request; alerting on the logged error; any live purge in this leaf (the refusal shape is charting proof P4; a live burst would drain the shared budget).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, interpreted for this leaf: criteria 1 and 2 are mechanical with one right answer, proven by the provider's own test with the charting recording as committed input (recorded-output rule; re-recorded, never hand-patched); criterion 3 is wiring (adapter reads the provider name), proven by the cheapest check on the existing kit fixture with one deliberate break; criterion 4 extends existing tests. No model choice, no paid or outside call, no new machinery.

## Leaf architecture

Owned surfaces: the new kit module under `.claude/skills/dev-build-astro/kit/emdash/` (name chosen by the plan), `pattern-emdash-astro-config.mjs` (provider registration, replacing `cacheCloudflare()` and its import), the fixture copy `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs` and the fixture's `src/emdash/` copy of the module, `write-profile.ts` (adds the module to the kit file list it writes under `src/emdash/`), `.claude/skills/dev-build-emdash/scripts/export.ts` `computeWrittenPaths` (hand-lists every conversion-written `src/emdash/*` file; launch commits from that receipt, `launch-core.ts` `parseConversionReceipt`) (B R1, C), `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` (criterion 3) (B R2), lines in `.claude/skills/dev-build-astro/kit/README.md`, `kit/quickref.md`, `libraries/emdash-runtime-guide.md` and the `pattern-emdash-astro-config.mjs` header that name `cacheCloudflare()` as the kit's provider (B R3, C), and their tests.

Interfaces, observed 2026-11-24 in the bun cache copies of the pinned packages:
- `@astrojs/cloudflare@14.3.3 dist/cache/index.js`: `cacheCloudflare()` returns `{ name: "cloudflare", entrypoint: "@astrojs/cloudflare/cache/provider" }`.
- `dist/cache/provider.js`: the default export is a factory returning `{ name, setHeaders, invalidate }`; `invalidate` awaits `cache.purge({ tags })` with no result check.
- `dist/index.js:126` `needsWorkerCache = config.cache?.provider?.name === "cloudflare"`; `dist/wrangler.js:41` adds `cache: { enabled: true }` to the generated config only then.
- `astro@7.3.3` exports `./cache/provider-utils` with `collectInvalidationTags`.
- Purge result shape (charting P4, forks/refusal-log.md): `{ success: boolean, errors: Array<{ code: number, message: string }> }`; a refusal resolves, it does not throw. A purge can also reject (`Error: Unable to purge. Internal error.`, charting run 3, within 20 s of a deploy); that rejection passes through unchanged.

Consumers: EmDash core calls `invalidate` after admin writes, and `@emdash-cms/cloudflare@1.0.1 dist/worker.mjs` `invalidatePublishedTags`/`invalidateContentTags` call it from the scheduled sweep through `getCacheProvider()`. On emdash 1.0.1 a throwing provider fails an admin save that already wrote (`publish.mjs:67`), so `invalidate` never throws on a refusal.

Open for the plan: the entrypoint form for the project-local module; `astro@7.3.3 dist/core/cache/vite-plugin.js` resolves `provider.entrypoint` against `<root>/package.json` with `this.resolve`, so `./src/emdash/<file>.ts` should resolve (C, code read); criterion 3's build proves it.
Open for the plan: how the test supplies `cloudflare:workers` `cache.purge` (the provider imports it lazily inside `invalidate`); the recorded result object is the input, the call count and the error record the observation.
