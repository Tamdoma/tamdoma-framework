# Brief: noindex-deploy

## What
`dev-cf-workers-deploy` treats a build whose every HTML page carries robots noindex as all-noindex: prep skips the sitemap finalizer requirement, bring-up skips the deployed sitemap check, and both record the skip in deploy evidence. Any indexable page keeps today's checks.

## Why
An advertising landing site with every route noindex by operator decision cannot deploy: prep halts `INVALID_CONFIG` with the `SITEMAP_FINALIZER_STALE` finding (`deploy-core.ts:450-456`, `dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js:181`) (C) and bring-up halts `SITEMAP_MISSING` or `SITEMAP_EMPTY` (`:769-812`). The landing blueprint is built for paid traffic (`advertising-landing-page.md:1156`), allows an intentionally index-less package (`:771`) and deploys through this skill (`:150-174`) (#102).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. One function reads every HTML file in the built dist and returns all-noindex only when each carries a robots meta containing `noindex`. It is the only source of the decision.
2. Prep on an all-noindex build skips the finalizer pair and sitemap requirement, records the skip and page count in validated prep evidence, and artifact authority does not claim a finalizer proof it skipped (`deploy-core.ts:345`). Bring-up decides at the `verifyDeployedSitemap` call site (`:1530`) from the build artifact and records `sitemap_verification` as `{skipped: true, reason: "all_noindex"}` beside the existing `dry_run` reason. (both)
3. A build with at least one indexable page keeps every current sitemap check and halt code.
4. Tests in `dev-cf-workers-deploy/test/deploy-core.test.ts`: an all-noindex dist passes prep and bring-up with the recorded skip, the bring-up fixture going through the offline harness on the normal path, not the dry-run skip. Negative cases: an indexable build with a missing or stale finalizer pair still fails prep with `INVALID_CONFIG` and its finalizer diagnostic, an indexable build whose remote sitemap roots both return 404 still fails bring-up with `SITEMAP_MISSING`, and an empty dist never counts as all-noindex. (B)
5. `bun run test:cf-workers-deploy` passes and the report records the command and exit code.
6. The configured `checks` commands from `issues/config.yaml` pass.
