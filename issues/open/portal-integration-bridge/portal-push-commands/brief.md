# Brief: portal-push-commands

## What
Real bodies for `push-report`, `push-update` and `push-resource` in `integrations/portal/commands/`, each sending one item to the portal under the client-key session: `POST /v1/reports` with a `ReportEnvelope` (`$schema: report-v1`), `POST /v1/updates` with an `UpdateInput`, `POST /v1/resources` with a `LinkResourceInput` (`kind: link` only). Input is a JSON file path argument; the command reads it, sends it unchanged, and surfaces the portal's response or its error envelope `code`.

## Why
Agents have no runner surface to deliver reports, timeline updates or durable links to a client. Delivery is manual today.

## Done-criteria
1. Each command refuses to dispatch without `--agent-acknowledged-write true` (runner write guard), proven by a fixture.
2. Fixtures with a mocked fetch assert each command POSTs the exact file payload to its endpoint with the bearer token and returns the portal's 201 body.
3. A fixture asserts a portal 400 envelope surfaces as a `PortalApiError` whose `code` and `message` match the envelope, and the command exits non-zero.
4. `push-resource` rejects a payload whose `kind` is not `link` with a typed error before any request.
5. A fixture asserts the key-kind assertion fails typed when the exchange returns `kind: partner`.
6. `bun run test:integrations` and `bun run integrations:verify` pass; `README.md` documents the three commands, their input file shape by reference to the portal OpenAPI schema names, and the write flag.
