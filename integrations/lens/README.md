# Lens Integration

`integrations/lens/` is the framework-owned bridge to the Lens annotation app. It talks to the versioned `/v1` API served at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`.

## Commands

- `bun run integration lens doctor`
- `bun run integration lens mint-key`
- `bun run integration lens project`
- `bun run integration lens pull`
- `bun run integration lens resolve --id <annotation-id> --confirmed-by-user true`
- `bun run integration lens rotate-key --confirmed-by-user true`

The integration declares a single `prod` profile — the framework always talks to production Lens, and the runner defaults to an integration's sole declared profile, so no `--profile` flag is needed.

In a clean environment without credentials:

- `bun run integration lens doctor` still checks config loading and `GET /v1/schema`
- the `env` step reports the missing credential env var
- the `session` step reports that the token exchange was skipped because credentials are missing

This is expected behavior, not a framework crash.

## Required Env Vars

Two distinct, non-interchangeable credential sets with different scope ceilings:

Project set — consumed by the runner commands. Project API keys start with `lenspk_`:

- `LENS_PROJECT_API_KEY_PROD`
- `LENS_PROJECT_ID_PROD`

Partner set — bootstrap/automation credential consumed command-locally by `mint-key` and `rotate-key` (declared as `profiles.prod.credentials.partner_api_key_env`; profile resolution itself never reads it). Partner API keys start with `lenspp_`:

- `LENS_PARTNER_API_KEY_PROD`

`mint-key` and `rotate-key` are credential-tolerant: they run without `LENS_PROJECT_API_KEY_PROD` because their purpose is to produce it.

## How Agents Reach Lens

Base URL (from `config.yaml`): `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` — the framework is always attached to production Lens; there is no local profile.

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

`mint-key` and `rotate-key` skip the runner-managed exchange and exchange the partner key command-locally instead: `mint-key` requests `projects.read` + `keys.read`; `rotate-key` requests `projects.read` + `keys.read` + `keys.manage`.

Errors are machine-readable `{ "error": { "code", "message" } }` envelopes with proper HTTP status codes.

Additional read surface not wrapped by runner commands (call directly with a bearer token):

- `GET /v1/projects/{projectId}/pages` — per-page annotation rollup (requires `pages.read`)
- `GET /v1/projects/{projectId}/export?format=md` — open annotations as Markdown (requires `export.read`)

## Credential Bootstrap

All plaintext credentials are revealed exactly once at mint/rotate time and are never retrievable again.

The framework-native project-key bootstrap is the primary path. With `LENS_PARTNER_API_KEY_PROD` and `LENS_PROJECT_ID_PROD` in the root `.env`:

1. `bun run integration lens mint-key` — exchanges the partner key command-locally (`projects.read`, `keys.read`), then calls `GET /v1/projects/{projectId}/api-key` (ensure-on-read). A freshly minted key's plaintext prints once to the terminal in a delimited reveal block; paste it into the root `.env` as `LENS_PROJECT_API_KEY_PROD` yourself — the command never reads or writes `.env`. The returned JSON carries only masked metadata (`keyPrefix`, `keyLast4`).
2. If a key is already active, `mint-key` reports its masked metadata; the plaintext is unrecoverable. `bun run integration lens rotate-key --confirmed-by-user true` (`keys.manage`) mints a replacement and reveals it once; the previous key stops working immediately.

The manual master-login chain remains the fallback when no partner API key exists yet:

1. Master login: `POST /v1/auth/login` with the reserved `master` identifier.
2. Partner credential issue/reset: `POST /v1/partners/{partnerId}/credentials` — the partner password is revealed once as `oneTimePassword`.
3. Partner login: `POST /v1/auth/login` with the partner id as identifier.
4. Partner API key: `GET /v1/partner/api-key` (ensure-on-read, requires a partner principal with `keys.read`); rotate via `POST /v1/partner/api-key/rotate` (`keys.manage`). Plaintext appears once as `oneTimeApiKey`.
5. Project API key: `GET /v1/projects/{projectId}/api-key` (ensure-on-read, requires `keys.read` and tenancy access); rotate via `POST /v1/projects/{projectId}/api-key/rotate` (`keys.manage`). Plaintext appears once as `oneTimeApiKey`.

Requested scopes at `POST /v1/auth/token` are granted subject to the partner key's scope ceiling; `mint-key` and `rotate-key` fail with a scope error when the ceiling is below what they request.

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

`resolve` and `rotate-key` are the write commands. The runner refuses to dispatch either without `--confirmed-by-user true`; `resolve` additionally requires one explicit `--id`.

## CSP Requirements

Lens review mode currently requires the widget origin in `script-src` and inline styles to be allowed in `style-src`:

```csp
script-src <widget-origin>;
style-src 'unsafe-inline';
```

This requirement applies specifically to Lens review mode.

Strict-CSP compatibility for Lens review mode is not supported yet. Consumer pages that disallow `'unsafe-inline'` in `style-src` cannot currently run the review widget without CSP violations.

Framework remediation is now underway in shared patterns, and the remaining runtime changes needed for strict-CSP compatibility are documented in [CSP-REMEDIATION.md](./CSP-REMEDIATION.md).
