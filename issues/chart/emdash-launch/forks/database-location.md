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

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Option O6 (B; A moved from "required everywhere" in the merge). Sources: [forks-merged](../slots/forks-merged.md).

- `worker.emdash.location` is an optional field in stored config and is required before any new D1 is created, by bring-up allocation and by every restore drill create. Missing location refuses before any mutation. Reuse of an existing database id or name needs no location. (A,B)
- Values are Cloudflare's location hints (`wnam`, `enam`, `weur`, `eeur`, `apac`, `oc`). No default, no inferred value, no move of an existing database. (A,B)
- The field travels the full writer path: launch prep handoff, prep's EmDash object, type, schema, owned config projection, drill input. The requested hint is recorded in allocation and drill evidence. The drill promises the site's requested hint, not the original database's placement. (B)
- Proof before handoff: P5, one `wrangler d1 create --location` on a throwaway database with delete and absence read under a recorded grant. Done 2026-10-18T06:34Z, see Proof records.

Rejected: required everywhere (breaks every stored EmDash config and fixture, B). Optional with the flag omitted (keeps the reported placement problem, B).

## Proof records

### P5, 2026-10-18T06:34Z, grant G4
- Command: `bun --env-file=<framework>/.env issues/chart/emdash-launch/slots/d1-location-probe.ts <wrangler-bin>` (pre-absence list, `wrangler d1 create probe-20261018-d1loc --location enam`, authenticated GET, `wrangler d1 delete -y`, absence read).
- Identity: `TAMDOMA_CF_ACCOUNT_ID` and `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, framework `.env`. Account tamdoma-primary.
- Version: Wrangler 4.143.1.
- Result: pre-absence 0 matches. Create exit 0, uuid 7593a6f6-3a94-4fe5-906a-36ec6e57ff90, output names ENAM. GET 200 with `running_in_region: ENAM`. The API returns no `primary_location_hint` field, so the hint is read back only through `running_in_region`.
- Cleanup: delete exit 0, then authenticated GET 404 code 7404.
- Limits: proves the `--location` flag places a new D1 in the hinted region on this account. It does not prove the EmDash kit config path or `worker.emdash.location` wiring, and a hint is not a guarantee Cloudflare documents for every region.
