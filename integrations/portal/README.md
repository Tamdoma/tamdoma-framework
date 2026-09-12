# Portal integration

Bridge to the portal agent API: pushes delivery artifacts (reports, updates, resources) to client workspaces and pulls portal-side data (info-request responses, client credentials, module catalog).

Status is `planned`: the command surface, config, doctor, and all seven operational commands are wired. The integration flips to `active` only after doctor passes against the deployed portal with issued keys.

## Commands

- `doctor` — config, env, schema, and session checks (credential-tolerant)
- `push-report` — POST the `--input <path>` JSON file (`ReportEnvelope`) to `/v1/reports` (write)
- `push-update` — POST the `--input <path>` JSON file (`UpdateInput`) to `/v1/updates` (write)
- `push-resource` — POST the `--input <path>` JSON file (`LinkResourceInput`, `kind: link` only) to `/v1/resources` (write)
- `create-info-request --input <path>` — `POST /v1/info-requests` with the parsed JSON file as the body (write, partner key, `info-requests.write`)
- `pull-request-responses --request-id <id>` — `GET /v1/info-requests/<id>` (client key, `info-requests.read`)
- `pull-client-credentials [--credential-id <id>[,<id>...]]` — `GET /v1/clients/<clientId>/vault`, plus `POST /v1/clients/<clientId>/vault/<id>/reveal` per named id (client key, `vault.read`)
- `list-modules [--expected-refs <path>]` — `GET /v1/modules`; with `--expected-refs` (JSON string array), unmatched refs are reported as `WARN` `MODULE_REF_UNMATCHED` findings (partner key, `catalog.read`)

The push commands read one JSON payload file via `--input <path>` and send it unchanged; the portal validates the body against its OpenAPI schema (`ReportEnvelope`, `UpdateInput`, `LinkResourceInput`). Each requires `--agent-acknowledged-write true`, exchanges the client key itself, asserts `kind: client`, and returns the portal response body verbatim. A portal error envelope surfaces as `PortalApiError` carrying the envelope `code`; a non-link resource kind fails locally with `PORTAL_RESOURCE_KIND_UNSUPPORTED` before any request.

## Credentials

Two API keys, both declared on the `prod` profile and sourced from the root `.env`:

- `PORTAL_CLIENT_API_KEY_PROD` — client key. Scope ceiling: `reports.write`, `updates.write`, `resources.write`, `reports.read`, `updates.read`, `resources.read`, `info-requests.read`, `vault.read`. The runner exchanges it for every command except the credential-tolerant ones; the exchange response must assert `kind: client` and carries `clientId`.
- `PORTAL_PARTNER_API_KEY_PROD` — partner key. Scope ceiling: `info-requests.write`, `catalog.read`, `vault.read`. Read command-locally by `create-info-request` and `list-modules`, which exchange it themselves; the exchange response must assert `kind: partner`.

A wrong `kind` in an exchange response fails with `PORTAL_KEY_KIND_MISMATCH`.

## Doctor

`bun run integration portal doctor` runs five steps: `config`, `env`, `schema`, `client-session`, `partner-session`. When a credential env var is unset, the `env` step names each missing var, the matching session step reports skipped, and doctor returns `ok: false` (exit 1) without throwing.
