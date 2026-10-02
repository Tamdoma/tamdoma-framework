# Health check fixtures

Synthetic recorded-shape fixtures for the emdash health-run checks. Each file mirrors the live payload a check consumes so tests run without Cloudflare access. Wave-2 units add files here; record the source shape next to each file.

Planned files and their live sources:

- `builds.json` — Cloudflare Builds list response (`GET /accounts/{id}/builds/workers/{script}` / Workers Builds API), consumed by the latest-build check.
- `dashboard.json` — Admin dashboard HTML fragment, consumed by the admin-login check.
- `content-list.json` — Admin content-list HTML fragment, consumed by the overdue-publications check.
- `graphql-invocations.json` — `workersInvocationsAdaptive` GraphQL response (`POST /graphql`), consumed by the worker-errors check.
- `d1-get.json` — D1 query result for overdue scheduled publications, consumed by the overdue-publications check.
- `heartbeat.json` — `data/fleet-heartbeat.schema.json` payload, consumed by the backup-freshness check.

Live captures land under `live/` only when a real health run records them; name the date and capture command alongside the file.
