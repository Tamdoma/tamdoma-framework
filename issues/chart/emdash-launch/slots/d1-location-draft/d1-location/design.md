# Design: d1-location

## Binding decisions, verbatim

### Database location
Verbatim from [database-location](../../../../chart/emdash-launch/forks/database-location.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Option O6 (B; A moved from "required everywhere" in the merge). Sources: [forks-merged](../../../../chart/emdash-launch/slots/forks-merged.md).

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

### Other emdash-launch decisions
Excluded: owned by the sibling leaves launch-inputs, admin-csp, fresh-bringup, launch-recovery.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: schema validation and the config writer on files (criteria 4, 5).
- Outside stages: wrangler and the Cloudflare client stay the existing recorded-runner stubs in the deploy-core and drill tests. No live call. The flag itself is proven by P5 (`readiness.yaml` proofs), which created a D1 with `--location enam` and read back `running_in_region: ENAM`.
- Deliberate breaks: drop `--location` from the allocation args (criterion 1 red), move the location check after the first create (criterion 2 red).

## Leaf architecture
Owned surfaces: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` allocation (`:2600-2665`) and `projectConfigFromPrep` (`:426-460`), `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` `EmdashConfig` and the prep handoff input type (`:282`), `dev-cf-workers-deploy/data/project-deploy.schema.json` and `deploy-handoff.schema.json`, the owned config projection, `.claude/skills/dev-build-emdash/scripts/launch-core.ts` prep handoff (`:576-605`), `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` `DrillInput`, its CLI builder and the create at `:339`, the matching tests and the docs that list EmDash config fields.

Literal interfaces: `worker.emdash.location`, handoff input `emdash_location`, the six hint strings, wrangler `d1 create <name> --location <hint>`.

States and their consumers: allocation and drill evidence gain the requested hint. `run-upgrade.ts` and `backup-site.ts` read `d1_database_name` only and are unchanged.

Exclusions: moving an existing database, choosing a hint from the site's audience, jurisdiction, read replication. The launch order and SITE changes belong to launch-inputs.

Dependencies: none. launch-inputs edits the same `runLaunch` file, which is not a dependency.

Open for the plan: none. The first-launch input contract is fixed in the brief (B F1).
