# Brief: noindex-deploy

## What
`dev-cf-workers-deploy` treats a build whose every HTML page carries robots noindex as all-noindex: prep skips the sitemap finalizer requirement, bring-up skips the deployed sitemap check, and both record the skip in deploy evidence. Any indexable page keeps today's checks.

## Why
An advertising landing site with every route noindex by operator decision cannot deploy: prep halts `SITEMAP_FINALIZER_STALE` (`deploy-core.ts:450-456`) and bring-up halts `SITEMAP_MISSING` or `SITEMAP_EMPTY` (`:769-812`). The landing blueprint is built for paid traffic (`advertising-landing-page.md:1156`), allows an intentionally index-less package (`:771`) and deploys through this skill (`:150-174`) (#102).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. One function reads every HTML file in the built dist and returns all-noindex only when each carries a robots meta containing `noindex`. It is the only source of the decision.
2. Prep on an all-noindex build skips the finalizer pair and sitemap requirement and records `sitemap: skipped_all_noindex` with the page count in its evidence. Bring-up does the same for `verifyDeployedSitemap`, deciding from the build artifact, not the remote host.
3. A build with at least one indexable page keeps every current sitemap check and halt code.
4. Tests in `dev-cf-workers-deploy/test/deploy-core.test.ts`: an all-noindex dist passes prep and bring-up offline with the recorded skip. Negative cases: one indexable page without a sitemap still halts `SITEMAP_MISSING`, and an empty dist is not all-noindex.
5. `bun run test:cf-workers-deploy` passes and the report records the command and exit code.
6. The configured `checks` commands from `issues/config.yaml` pass.
