# Proofs and split

## Question

Q1. How is each fix proven: the live cache proof's scheduled row reading a warmed list page, a local workerd run, or a charting probe plus the leaf's own test?

Q2. One leaf or two, and is there a real dependency?

### Carries

Signposts 5a (a test exists only as a done-criterion's proof; no limit or wait raise as a fix), 8a (charting order is not landing order; only a real dependency adds blocked-by). Needs row N4: live proofs on the normal Cloudflare account, throwaway Workers named `akrogon-proof-*` only, each deleted with an authenticated absence read. Related: forks/sweep-route.md, forks/refusal-log.md.

## Findings

- The live cache proof's scheduled row (`cache-proof-live.ts`, scheduled-publish block, `SCHEDULE_BOUND_MS = 210_000`) polls only the new post's never-cached URL, so it cannot fail on #873 (A,B,C). The create and publish rows share that shape (B). `/sitemap.xml` carries the collection hint (`pattern-emdash-sitemap-route.ts`, `context.cache.set(sitemapCacheHint(pages))`) and is first warmed during the save row, more than `maxAge` before the scheduled row (C). A sound row rewarms it right before scheduling, passes only when the first read showing the new slug is a MISS (B R2), and has the admin publish row turn the same warmed page MISS as positive control (B R1).
- Authority: `cache-proof-live.ts` creates a private GitHub repo, D1, KV, R2, a Builds connection and trigger, an Access app and service token, named `probe-<date>-cache-proof-<n>` (`issues/closed/cache-proof/cache-proof/readiness.yaml` fixtures; script header "Order"). N4 covers only `akrogon-proof-*` Workers. Running that proof needs approval beyond the needs sheet: a late find. The useful outcome survives inside recorded authority (cut rule), so the chart does not park.
- Existing machinery for a local proof: `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` bundles the fixture site's `src/worker.ts` with `@emdash-cms/cloudflare/worker` and serves it through Miniflare (pinned workerd); LESSONS.md 2026-09-30 says custom Worker behavior is tested in pinned workerd. B ran `wrangler dev --test-scheduled` locally with a `WorkerEntrypoint` whose `scheduled` calls `ctx.exports.default.sweep`: ran at 2026-09-01 with the flag (a "does not need to be specified" warning), failed "Cannot read properties of undefined (reading 'default')" at 2025-10-01 without it.
- Purge scope itself (RPC purge clears the fetch cache) is Cloudflare behavior: charting proof P2 in forks/sweep-route.md, not a leaf test.
- #874's refusal shape is observed once at charting (P4 in forks/refusal-log.md); a recurring live burst would drain the shared budget every run (A,B,C).
- Split: A and C first proposed two leaves, B one leaf; after rebuttal B moved to two (no shared code, #874 has no live run) and C moved to one (one live run proves both). With the live row cut, no shared live run remains.

## Taken

A's pick under full autopilot, 2026-11-24.

Q1: each leaf proves its own product with existing machinery, no live run in either leaf. Leaf scheduled-sweep-purge: in pinned workerd through the kit fixture's Miniflare harness, a scheduled event on the kit Worker runs EmDash's scheduled handler inside an RPC call on the default entrypoint and the event ends only after that sweep's work settles; fetch behavior stays as today; the kit wrangler render emits `enable_ctx_exports`. Leaf purge-refusal-log: the kit provider fed the recorded P4 refusal writes one structured error with tags and errors and resolves; fed a success it writes none; the kit fixture keeps Workers Cache on. Cloudflare's purge scope is the charting proof P2, the refusal shape P4. Cut: the warmed-sitemap scheduled row and its admin-publish control in `cache-proof-live.ts` (B R1, R2, C rewarm), because running it needs approval for resources outside N4; it lands under Off route. Reason: cheapest sufficient proof (standing design), no unproven test code, stays inside recorded authority. Rejected: running the live row now (needs a new grant: parks the chart for no product gain over P2 plus the workerd test); a standalone live probe in the leaf (machinery). Consultant dissent: none on the cut (not yet shown; the leaf review carries it).

Q2: one issue `emdash-cache-purge` owning #873 and #874, two parallel leaves `scheduled-sweep-purge` and `purge-refusal-log`, no blocked-by. Reason: independently checkable outcomes in different files (signposts 8a); with no shared live run, B's one-leaf reason is gone. Rejected: one leaf with two units (couples two independent outcomes); an epic with two issues (more tree for no gain; both reports close together, which costs nothing). Consultant dissent: C's rebuttal preferred one leaf, conditional on one shared live run, which the cut removes.

Correction 2026-11-24 (A, after leaf review B and C): the kit build harness is `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` (builds the kit fixture site with `buildEmdashProject`), not a test under `emdash-kit/`; it carries leaf purge-refusal-log's built-config check and leaf scheduled-sweep-purge's check that a real adapter build accepts the class entry (B S6). The worker-response fetch cases move to Miniflare dispatch, since a class export needs workerd (B S2). Stated per B's final-shape note: until the cut row runs, a kit-built site turning a cached page MISS after a cron publish, with EmDash's own sweep and provider together, stays unproven; P2 proves the platform and the workerd test the wiring.
