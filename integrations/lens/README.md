# Lens Integration

`integrations/lens/` is the framework-owned bridge to the Lens annotation app. It talks to the versioned `/v1` API served at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`.

## Commands

- `bun run integration lens doctor`
- `bun run integration lens project`
- `bun run integration lens pull`
- `bun run integration lens resolve --id <annotation-id> --confirmed-by-user true`

All commands accept `--profile local|prod` (default `local`, or `TAMDOMA_PROFILE`).

In a clean environment without credentials:

- `bun run integration lens doctor` still checks config loading and `GET /v1/schema`
- the `env` step reports the missing credential env var
- the `session` step reports that the token exchange was skipped because credentials are missing

This is expected behavior, not a framework crash.

## Required Env Vars

Two distinct, non-interchangeable credential sets with different scope ceilings:

Project set — consumed by the runner commands. Project API keys start with `lenspk_`:

- `LENS_PROJECT_API_KEY_LOCAL` / `LENS_PROJECT_API_KEY_PROD`
- `LENS_PROJECT_ID_LOCAL` / `LENS_PROJECT_ID_PROD`

Partner set — bootstrap/automation credential for operators; no runner command consumes it. Partner API keys start with `lenspp_`:

- `LENS_PARTNER_API_KEY_LOCAL` / `LENS_PARTNER_API_KEY_PROD`

## How Agents Reach Lens

Base URLs (from `config.yaml`):

- `prod`: `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`
- `local`: `http://127.0.0.1:8787` — presumes a locally running Lens dev server exposing the same `/v1` surface; production smoke verification applies to `prod` only

Discovery chain:

1. `GET /v1/schema` — credential-tolerant health/discovery probe returning `{ "name": "tamdoma-lens-api", "apiVersion": "v1", "openapi": "/v1/openapi.json" }`
2. Follow the `openapi` field: `GET /v1/openapi.json` is the full API contract

Token exchange — machine callers exchange a long-lived API key for a short-lived scoped token:

```http
POST /v1/auth/token
Content-Type: application/json

{ "apiKey": "lenspk_...", "requestedScopes": ["projects.read", "annotations.read", "annotations.resolve"], "ttlSec": 900 }
```

The response carries the token in the `token` field (plus `expiresAt`, `kind`, `grantedScopes`). Requested scopes are narrowed to the key kind's ceiling; `annotations.read` is always granted. Token TTL defaults to 15 minutes and is capped at 60 minutes. Every authenticated request then sends `Authorization: Bearer <token>`.

Scopes the runner commands need:

- `projects.read` — `GET /v1/projects/{projectId}`
- `annotations.read` — `GET /v1/projects/{projectId}/annotations`
- `annotations.resolve` — `PATCH /v1/projects/{projectId}/annotations/{annotationId}`

Errors are machine-readable `{ "error": { "code", "message" } }` envelopes with proper HTTP status codes.

Additional read surface not wrapped by runner commands (call directly with a bearer token):

- `GET /v1/projects/{projectId}/pages` — per-page annotation rollup (requires `pages.read`)
- `GET /v1/projects/{projectId}/export?format=md` — open annotations as Markdown (requires `export.read`)

## Credential Bootstrap

All plaintext credentials are revealed exactly once at mint/rotate time and are never retrievable again:

1. Master login: `POST /v1/auth/login` with the reserved `master` identifier.
2. Partner credential issue/reset: `POST /v1/partners/{partnerId}/credentials` — the partner password is revealed once as `oneTimePassword`.
3. Partner login: `POST /v1/auth/login` with the partner id as identifier.
4. Partner API key: `GET /v1/partner/api-key` (ensure-on-read, requires a partner principal with `keys.read`); rotate via `POST /v1/partner/api-key/rotate` (`keys.manage`). Plaintext appears once as `oneTimeApiKey`.
5. Project API key: `GET /v1/projects/{projectId}/api-key` (ensure-on-read, requires `keys.read` and tenancy access); rotate via `POST /v1/projects/{projectId}/api-key/rotate` (`keys.manage`). Plaintext appears once as `oneTimeApiKey`.

The canonical project-key mint path is a master or partner password-login session holding the key scopes. The partner API key is the automation-friendly partner-level alternative: exchange it at `POST /v1/auth/token` and request the key scopes, which are granted subject to the partner key's scope ceiling.

## Old `/agent/*` → `/v1` Mapping

Historical reference only — the `/agent/*` surface is retired and no framework code calls it.

| Retired route | Current route |
| --- | --- |
| `GET /agent/schema` | `GET /v1/schema` |
| `POST /agent/session/exchange` | `POST /v1/auth/token` (request `{ "apiKey": ... }`, response field `token`) |
| `GET /agent/project` | `GET /v1/projects/{projectId}` (wrapped `{ "project": { ... } }`) |
| `GET /agent/annotations` | `GET /v1/projects/{projectId}/annotations` (bounded list, `status`/`url` filters; no `limit`, no cursor) |
| `POST /agent/annotations/:id/resolve` | `PATCH /v1/projects/{projectId}/annotations/{annotationId}` with `{ "status": "resolved" }` (returns `{ "ok": true }`) |

Field changes: `/v1` responses use snake_case (`page_url`, `page_title`, `target_type`, `target_json`, `created_at`, `updated_at`, `resolved_at`, `primary_host`, `open_count`); the integration maps them back to the existing camelCase artifact shape at the response boundary. `target_json` arrives as a JSON-encoded string and is parsed by the integration. `target_type` allows `element`, `text`, and `page` — artifact `target.type` may now carry `page`.

## Divergence From The Generic App API Contract

`integrations/docs/app-api-contract.md` names the key exchange `session/exchange` with response field `agentToken`. Live Lens intentionally diverges: the exchange lives at `/v1/auth/token` and returns `token`. The integration layer owns this translation via the declarative `auth.exchange_path` and `auth.token_field` config fields; the generic defaults (`/session/exchange`, `agentToken`) stay untouched for every other integration.

## Artifacts

`bun run integration lens pull` writes:

- `.temp/integrations/lens/<project-id>/annotations.latest.json`
- `.temp/integrations/lens/<project-id>/annotations.latest.md`

The Markdown artifact is human-readable and groups annotations by page URL. The JSON artifact is the machine-readable snapshot.

## Write Guard

`bun run integration lens resolve` is the only write command in v1. The runner refuses to dispatch it unless `--confirmed-by-user true` is present and the command also requires one explicit `--id`.

## CSP Requirements

Lens review mode currently requires the widget origin in `script-src` and inline styles to be allowed in `style-src`:

```csp
script-src <widget-origin>;
style-src 'unsafe-inline';
```

This requirement applies specifically to Lens review mode.

Strict-CSP compatibility for Lens review mode is not supported yet. Consumer pages that disallow `'unsafe-inline'` in `style-src` cannot currently run the review widget without CSP violations.

Framework remediation is now underway in shared patterns, and the remaining runtime changes needed for strict-CSP compatibility are documented in [CSP-REMEDIATION.md](./CSP-REMEDIATION.md).
