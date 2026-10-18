# Design: url-serving

## Binding decisions, verbatim

### Trailing slash
Verbatim from [trailing-slash](../../../../chart/satellite-deploy-truth/forks/trailing-slash.md) `## Taken`:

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

### Other satellite-deploy-truth decisions
Excluded: owned by the sibling leaves account-access, dilutor-liveness, pages-replay.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Live: none in this leaf. G6 covered one charting run, recorded in `proofs` (script `issues/chart/satellite-deploy-truth/slots/url-serving-probe.ts`). A later need for a live run needs a new operator grant. (B url-serving final F1) The local satellite integration proof needs account-access merged. (A,B)
- Criteria 1, 3, 4 and 5 run locally: the config writer's real output, the smoke against a local server serving the real render with and without the slash behaviour, and the offline deployment harness. No production workers.dev mode is added for the live proof.

## Leaf architecture
Owned surfaces: `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (an optional `htmlHandling` input, default unchanged), `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (satellite deploy and redeploy callers, the smoke on every success path, receipt reuse rule), `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts:205`, the receipt type only if the evidence rule changes it, their tests.

Literal interfaces: Cloudflare Workers assets `html_handling` (supported by the 4.54.0 config schema), the renderer's dist layout (unchanged).

Exclusions: emitter changes, the dist layout, pitch and Workers callers, the slash-form sitemap seen in #193's release.

Dependencies: account-access.

Open for the plan: the smoke's place (deploy liveness or a separate validation step) and its concurrency.
