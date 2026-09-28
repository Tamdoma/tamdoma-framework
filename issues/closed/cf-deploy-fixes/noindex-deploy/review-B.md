# Review B: noindex-deploy (check.review)

Base: `ead88a1771f93144035299920451266ebdd3d63d`
Reviewed head: `6f690a2daf31746cc5c478a5cc95cff45c7f9d67`
Debate: no (no positions/rebuttals expected). Blind review; peer review not read.

## Verdict: nits

## Criterion check

1. Single detector, only source: pass. `detectAllNoindexDist` is the only noindex logic in `deploy-core.ts` (grep-confirmed); both phases call it; recursive case-insensitive HTML walk, per-page robots-meta token match, empty set returns false.
2. Prep skip + bring-up skip: pass. Prep skips only the finalizer pair, still enforces the astro-build proof, omits `finalizer_contract_version`, writes `sitemap_skip` with page count in schema-valid evidence. Bring-up decides at the call site with the `verifyDeployedSitemap` call text verbatim and records `{ skipped: true, reason: "all_noindex" }`; dry-run keeps precedence without reading the dist.
3. Indexable keeps checks: pass. Mixed-dist prep failure and mixed-dist bring-up `SITEMAP_MISSING` tested.
4. Tests: pass. Real `runPrep`/`runBringUp` on fixture dists through the offline harness on the normal path (not dry-run skip); stale-pair prep negative, double-404 bring-up negative, empty-dist prep failure. No `as unknown` casts in new tests; no mocks of the unit under test. The "missing pair" variant shares the identical `pair.ok` branch with the tested stale case, and missing-vs-stale lives in the excluded finalizer checker's own suite.
5. Suite: pass. `bun run test:cf-workers-deploy` 162 pass, 0 fail at the reviewed head (B implement run; head unchanged since).
6. Checks: pass. `hooks:parity` 17/17, `contracts:verify` ok (only pre-existing backlink-portfolio warns).

Design exclusions hold: no `dev-build-astro` files touched, no pitch routing. Typecheck covering `deploy-core.ts` shows zero errors in touched files (3 pre-existing errors all in untouched `dev-cf-pages-deploy` shutdown-core.ts). No `AREA.md` in diff. No lesson claimed in the report.

## Nits

- N1: `.claude/workspaces/website/blueprints/local-business-website.md:951` still seeds `deploy.yaml` with `_schema_version: "3.0.0"` while the schema const is now `4.0.0` and the identical seed in `kit/quickref.md` was bumped. Functionally inert (the seed is explicitly not schema-valid and the owned-region projection never reads the version), but the two copies now disagree. One-line bump on a later touch.
