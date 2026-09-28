# Intake: cf-deploy-fixes

## Scope
Owns #97 and #102. Two parallel leaves: pitch-workers-dev, noindex-deploy.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#97
- GitHub: Tamdoma/tamdoma-framework#102
- Operator: 2026-09-28 "go seeds, make sure that the fixes aren't already in, and consolidate them properly."

## Source: Tamdoma/tamdoma-framework#97
# Pitch deploy to a *.workers.dev host writes it as a custom domain and fails

Source: Tamdoma/tamdoma-framework#97
URL: https://github.com/Tamdoma/tamdoma-framework/issues/97

Unverified intake.

## Observation
When a pitch's target domain is a `*.workers.dev` hostname, `runPerPitchDeploy` passes it to `writeWorkersWranglerConfig` as `customDomains: [run.domain]` with `workersDev: false` hard-coded. Cloudflare does not accept a workers.dev hostname as a custom domain, so the deploy fails and the pitch never goes live on workers.dev. Still present in release 281a0cd6 (`customDomains: [run.domain]` at the two call sites, `workersDev: false` in the config writer).

## Location
`.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`: `writeWorkersWranglerConfig`, `runPerPitchDeploy` and the second pitch deploy call site.

## Reproduction
1. Prepare a pitch whose deploy domain is `<name>.<account>.workers.dev` (no custom domain on the account).
2. Run the per-pitch deploy.
3. The generated wrangler config routes the workers.dev host as a custom domain and the deploy fails.

## Expected behavior
A workers.dev target deploys with `workers_dev: true` and no custom-domain route; real custom domains keep the current behaviour.

## Urgency
Blocks pitch deploys for operators who have no custom domain yet (the usual state for a pitch). Workaround used locally: a patch that detects `.workers.dev` hosts (overwritten by every framework update).

## Source: Tamdoma/tamdoma-framework#102
# dev-cf-workers-deploy halts on all-noindex sites with no sitemap (SITEMAP_FINALIZER_STALE in prep, SITEMAP_MISSING in bring-up)

Source: Tamdoma/tamdoma-framework#102
URL: https://github.com/Tamdoma/tamdoma-framework/issues/102

Unverified intake.

## Observation
An advertising landing-page site where every route is deliberately `noindex, nofollow` ships no sitemap. That was the operator's decision: ad-only traffic, nothing indexable. The site cannot pass `dev-cf-workers-deploy` without a local patch.

- **prep:** `assertArtifactAuthority` calls `checkSitemapFinalizer(buildRoot)`. With no `sitemap-finalizer.cjs` pair it halts with `INVALID_CONFIG`, message `SITEMAP_FINALIZER_STALE: astro.config.mjs and sitemap-finalizer.cjs must match the framework pair`. Adding the finalizer pair is not an option. The finalizer itself throws `SITEMAP_MISSING` when dist has no sitemap, and `EMPTY_URLSET` or `EMPTY_INDEX` when every route is noindex.
- **bring_up:** `verifyDeployedSitemap` halts with `SITEMAP_MISSING` when both `/sitemap.xml` and `/sitemap-index.xml` return 404, and with `SITEMAP_EMPTY` on an empty urlset.

The project already declares its intent in `.indexability-intent.json`, which lists every route with a noindex reason.

## Location
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: `assertArtifactAuthority` (prep, `validation/preflight`), `verifyDeployedSitemap` / `classifySitemapRoots` / `sitemapLocs` (bring_up, `validation/sitemap-host`)
- `dev-build-astro` `sitemap-finalizer.cjs`
- Blueprint: `advertising-landing-page`, phases `deployment-prep` and `deployment-bringup`. Consumer install on release 44612466; the file is unchanged in release 8e771b179.

## Reproduction
1. Build an Astro project where every page carries `<meta name="robots" content="noindex, nofollow">`, with no `@astrojs/sitemap` and no finalizer pair.
2. Run the `deploy_action=prep` handoff: it halts with `SITEMAP_FINALIZER_STALE`.
3. Get past prep and run `bring_up`: it halts with `SITEMAP_MISSING`.

It happens every time.

## Expected behavior
A site whose declared indexability intent is all-noindex deploys without a sitemap, and the skip is recorded in the evidence.

## Urgency
Blocks deployment of any all-noindex advertising landing page with the stock framework.

Known workaround, applied locally and verified on a real deploy: an exported `noindexOnlySiteReason(projectRoot)` returns `noindex_only_site:N_pages` only when all three hold:
- `.indexability-intent.json` lists routes;
- dist has no `sitemap*.xml`;
- every dist HTML page carries a robots noindex meta.

When it returns a reason, prep skips the finalizer-pair check and emits a `sitemap_finalizer_check_skipped` event. Bring-up then records `sitemap_verification: {skipped: true, reason}`, which the existing evidence schema already allows. All 154 deploy-core tests still pass.

## Source: operator 2026-09-28
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

## Agent findings
- #97: `dev-cf-pages-deploy/scripts/deploy-core.ts:231-241` hard-codes `workersDev: false`. Both pitch call sites (`:520-524`, `:698-706`) pass the target as `customDomains: [run.domain]` (B, C).
- #102: `dev-cf-workers-deploy/scripts/deploy-core.ts:450-456` runs the finalizer check in prep unconditionally, `:769-812` halts `SITEMAP_MISSING` / `SITEMAP_EMPTY` at bring-up (B, C). The landing blueprint is built for paid traffic, not search (`advertising-landing-page.md:1156`), allows an intentionally index-less package (`:771`) and deploys through this skill (`:150-174`) (A). The build already checks declared noindex routes carry noindex (`dev-build-astro/subroutines/phases/verification-gates.md:241`) (A).
- Reported 2026-09-28 11:27 UTC by CastrumS from a consumer advertising landing project, every route noindex by operator decision (A).
