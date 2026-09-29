# Deploy runtime

## Question
Q1. How does dev-cf-workers-deploy ship a Worker with `main`, D1, R2, cron and secrets when prep rejects `main` and go-live proves `main_absent` (deploy-core.ts:1754)? Config-driven `worker.runtime` profile vs a separate EmDash deploy path.
Q2. How do Lens review (`kit/lens-review-worker.mjs:31` uses `env.ASSETS.fetch`), preview vs production D1, and the `EMDASH_SITE_URL` cutover work across review and go-live?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after `deployment-bringup`, 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- Wrangler pinned 4.54.0, EmDash needs >=4.99 and node >=22.16.
- D1 free cap 10 databases per account (C P25). `CLOUDFLARE_API_TOKEN` needs D1, R2 and Workers edit.
- Env: `EMDASH_SITE_URL`, `EMDASH_ENCRYPTION_KEY`, `EMDASH_PREVIEW_SECRET`, `EMDASH_URL`, `EMDASH_TOKEN`.
- Placement `mode:"targeted"`, `session:"disabled"` (C rebuttal R2).
