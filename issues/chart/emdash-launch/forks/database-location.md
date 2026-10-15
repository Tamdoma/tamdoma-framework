# Database location

## Question
Q1: Is the D1 database location a required or an optional field in the project deploy config, passed as `--location` on both create paths?

### Carries
- No inferred default (A,B).
- The restore drill create path coordinates with [emdash-fleet-snapshot](../../emdash-fleet-snapshot/CHART.md) (B).

## Findings
- `d1 create` runs without `--location` at `deploy-core.ts:2293` and `run-restore-drill.ts:213`. EmdashConfig (`contracts.ts:32-41`) and `project-deploy.schema.json` have no location field (C).
- Cloudflare documents the location as a hint, defaulting near the first request (B, https://developers.cloudflare.com/d1/configuration/data-location/, checked 2026-10-15).
- Required means every project states its region and existing configs fail validation until edited (A). Optional means unchanged configs keep Cloudflare's default (C).
- Proof before handoff: one real `wrangler d1 create --location` call on a throwaway database (A).
