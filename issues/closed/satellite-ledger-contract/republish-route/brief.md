# Brief: republish-route

## What
One admin command returns a live site to `built` so it can be rebuilt and redeployed, recorded as a republish.

## Why
Nothing leaves `live` except teardown, while the publish-cadence phase schedules content work for live sites. `force-reset.ts:6-18` lists deploy phases it can never reach because `:77` refuses live sites. `event_type` in `ledger.schema.json:473-481` has no republish term and `ledger.ts:44-75` drops the field. The teardown deployer is an env var placeholder at `admin-satellite-network-decommission/.../teardown-core.ts:341`.

## Done-criteria
1. The transition table gains an operator-gated `live -> built` edge. A skill `admin-satellite-republish` with `scripts/republish.ts` takes a site id, requires an explicit `--confirm`, flips the state through `writeSiteState`, and appends a phase-log entry with `event_type: republish`; `appendPhaseLog` accepts the field and the schema enum lists it.
2. The orchestrating agent can run the command after operator confirmation; no hand edit of the ledger is documented or needed. The runbook and `admin-satellite-help` list the command.
3. force-reset.ts allowlist and guards are reconciled with the table: entries it can never reach are removed.
4. The decommission link-removal connector points `deployer_entrypoint` at `dev-cf-pages-deploy/scripts/deploy-core.ts` and the env-var placeholder is removed; a teardown fixture proves the deployer is invoked.
5. Tests: republish on a live site succeeds and logs the event; republish on a non-live site halts; a rebuilt and redeployed site returns to `live`.
