# Trailing slash

## Question
Drop trailing slash scoped to the satellite caller, slash URLs, or emit `/about.html` files under the Workers default?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- cf-workers-deploy/index.ts:105-108 sets no html_handling (A,B,C)
- Third option and emission points render-page.ts:462,492,495, site-dist.ts:355,358,870 (C map rebuttal R3)
- Probe needed: html_handling on a throwaway Worker
- Autopilot map and rebuttal 2026-10-18 at 162fa4a30: [forks-merged](../slots/forks-merged.md), [rebuttal B](../slots/forks-rebuttal-B.md). Every current emitter uses `siteUrl + url_path` (`render-page.ts:463,495,498`, `site-dist.ts:359,906`) (A,B). Which artifact produced the slash sitemap in the intake is unresolved (B R5). 4.54.0's config schema has `html_handling` (B). The shared writer also serves pitch (`deploy-core.ts:716`) and the Workers skill (`dev-cf-workers-deploy/scripts/deploy-core.ts:783,799,816`) (A,B). No check requests emitted URLs with redirects off (`audit-core.ts:1618`, liveness follows redirects at `liveness/index.ts:51`) (B).

## Taken
2026-10-18, A's pick in autopilot (not an operator answer).

The satellite callers pass `html_handling: "drop-trailing-slash"` to the shared config writer: Pages first deploy and redeploy (`deploy-core.ts:244,533`) and shutdown (`shutdown-core.ts:205`). Pitch and the Workers skill keep their current config, shown by their real outputs. A post-deploy smoke derives the deduplicated canonical, og:url, sitemap and internal page URL set from the real render, requests each with redirects off, and requires a direct 200 and a self-canonical on indexable pages. (A,B)

Reason: one config value matches the operator's proven live fix and keeps URLs and the dist layout. The smoke catches this whole class, including future emitter drift.

Rejected: slash URLs in every emitter (four emitters and the IA change together), `/about.html` files (changes the dist layout and its consumers), changing the shared default (alters pitch and Workers callers).

Proof done 2026-10-18T06:25Z under G6 (operator 2026-10-18 "G6 yes"), script `../slots/url-serving-probe.ts`:
- Identity: `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` (framework `.env`), account tamdoma-primary.
- Inputs: Wrangler 4.54.0, renderer 1.7.0 output (fixture-network site-1 dist at origin/main 10aa51d88), the real `renderWorkersStaticAssetsConfig` plus `html_handling: "drop-trailing-slash"`, `customDomains: []`, `workersDev: true`.
- Result: name absent before (404, 10007). Deploy exit 0, version 6884c6b8-ce6f-403a-b79c-c6cb463e3841. Slashless nested page 200. Slash form 307 to the slashless path. Unknown route 404.
- Cleanup: `wrangler delete` exit 0, then authenticated script read 404 code 10007. Nothing retained.
- Limits: workers.dev only. Not custom-domain behaviour, the satellite entry point or the smoke.

