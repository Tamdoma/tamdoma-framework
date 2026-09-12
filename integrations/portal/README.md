# Portal integration

Bridge to the portal agent API: pushes delivery artifacts (reports, updates, resources) to client workspaces and pulls portal-side data (info-request responses, client credentials, module catalog).

Status is `planned`: the command surface, config, and doctor are wired, but the seven operational commands are typed stubs that reject with `PORTAL_COMMAND_NOT_IMPLEMENTED` until their owning leaves land. The integration flips to `active` only after doctor passes against the deployed portal with issued keys.

## Commands

- `doctor` — config, env, schema, and session checks (credential-tolerant)
- `push-report` — push a report artifact (write)
- `push-update` — push an update artifact (write)
- `push-resource` — push a resource artifact (write)
- `create-info-request` — open a client info request (write, partner credential)
- `pull-request-responses` — pull info-request responses
- `pull-client-credentials` — pull issued client credentials
- `list-modules` — list the module catalog (partner credential)

## Credentials

Two API keys, both declared on the `prod` profile and sourced from the root `.env`:

- `PORTAL_CLIENT_API_KEY_PROD` — client key. Scope ceiling: `reports.write`, `updates.write`, `resources.write`, `reports.read`, `updates.read`, `resources.read`, `info-requests.read`, `vault.read`. The runner exchanges it for every command except the credential-tolerant ones; the exchange response must assert `kind: client` and carries `clientId`.
- `PORTAL_PARTNER_API_KEY_PROD` — partner key. Scope ceiling: `info-requests.write`, `catalog.read`, `vault.read`. Read command-locally by `create-info-request` and `list-modules`, which exchange it themselves; the exchange response must assert `kind: partner`.

A wrong `kind` in an exchange response fails with `PORTAL_KEY_KIND_MISMATCH`.

## Doctor

`bun run integration portal doctor` runs five steps: `config`, `env`, `schema`, `client-session`, `partner-session`. When a credential env var is unset, the `env` step names each missing var, the matching session step reports skipped, and doctor returns `ok: false` (exit 1) without throwing.
