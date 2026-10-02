# Health check fixtures

Synthetic recorded-shape fixtures for the emdash health-run checks. Each file mirrors the live payload a check consumes so tests run without Cloudflare access.

Files and their live sources:

- `builds-newest-*.json` — Cloudflare Builds list `result` array (`GET /accounts/{id}/builds/workers/{script}/builds`), consumed by the latest-build check.
- `dashboard-*.json` — `GET /_emdash/api/dashboard` success envelope (`{success, data: {collections, schedulerHealth, ...}}` per `emdash/src/api/handlers/dashboard.ts`), consumed by scheduled-task and overdue-publications.
- `content-*.json` — `GET /_emdash/api/content/{collection}` envelope (`{success, data: {items, nextCursor?, total}}`; items are `ContentItem` with camelCase `scheduledAt` from `mapRow`), consumed by overdue-publications.
- `graphql-worker-*.json` — `workersInvocationsAdaptive` GraphQL response (`POST /client/v4/graphql`, shape `data.viewer.accounts[0].workersInvocationsAdaptive[].{dimensions.status, sum.requests}`), consumed by worker-errors.
- `graphql-images.json` — Images account dataset response, consumed by usage.
- `sitemap-flat.xml` — inlined in the test as a literal instead.

Recorded assumptions (re-check against a live capture when one exists):

- The Images dataset name and filter shape mirror `workersInvocationsAdaptive`; if the live schema differs, update `health-checks.ts` and this file together.
- `r2 bucket info` output and the `GET /d1/database/{id}` `file_size` field are recorded shapes from wrangler 4.x and the Cloudflare API docs; `file_size` sits at `result.file_size`.

Live captures land under `live/` only when a real health run records them; name the date and capture command alongside the file.
