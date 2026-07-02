# Seeded Issue

## User Intent Snapshot

Create framework-side documentation for the current Lens integration contract. The current Lens integration materials are stale: they still describe the old `/agent/*` surface, while deployed Lens now exposes a versioned `/v1` API with public schema discovery, OpenAPI documentation, API-key exchange, scoped bearer tokens, and project-scoped annotation routes.

## Observed Symptom

The framework-owned Lens integration docs and current integration config/code still point readers and agents at the retired agent surface:

- `GET /agent/schema`
- `POST /agent/session/exchange`
- `GET /agent/project`
- `GET /agent/annotations`
- `POST /agent/annotations/:id/resolve`

The deployed Lens app no longer exposes that as the primary agent contract. Its reachable production contract is:

- API base URL: `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`
- Discovery: `GET /v1/schema`
- OpenAPI docs: `GET /v1/openapi.json`
- Token exchange: `POST /v1/auth/token`
- Auth header for subsequent calls: `Authorization: Bearer <token>`

The live discovery response is:

```json
{"name":"tamdoma-lens-api","apiVersion":"v1","openapi":"/v1/openapi.json"}
```

## Expected Behavior

The framework should document the Lens integration in terms of the actual deployed Lens API contract and the framework integration layer's mapping responsibilities. A framework operator or agent should be able to discover the Lens API docs without guessing:

1. Call `GET https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/schema`.
2. Read the `openapi` field from the response.
3. Fetch `GET https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/openapi.json`.
4. Exchange a Lens API key at `POST /v1/auth/token` with JSON like:

```json
{
  "apiKey": "lenspk_...",
  "requestedScopes": ["annotations.read", "pages.read", "export.read"],
  "ttlSec": 900
}
```

5. Use the returned `token` as a bearer token on project-scoped `/v1` routes.

The docs should also explain the key bootstrap chain:

1. A master admin logs in with `POST /v1/auth/login` using identifier `master`.
2. If a partner does not have credentials yet, the master issues or resets them with `POST /v1/partners/{partnerId}/credentials`; the response returns `oneTimePassword` exactly once.
3. The partner logs in with `POST /v1/auth/login` using its partner id as `identifier`.
4. The partner gets its partner-scoped API key with `GET /v1/partner/api-key` or rotates it with `POST /v1/partner/api-key/rotate`; either route reveals `oneTimeApiKey` only when a key is newly minted or rotated.
5. A master or partner principal with key scopes gets an individual project API key with `GET /v1/projects/{projectId}/api-key` or rotates it with `POST /v1/projects/{projectId}/api-key/rotate`; either route reveals `oneTimeApiKey` only when a key is newly minted or rotated.

The framework project root `.env` documentation should then distinguish the operator-level partner credential from a single project credential. If the framework keeps one main Lens credential for partner-wide operations, the root project `.env` should document a partner key variable such as:

```dotenv
LENS_PARTNER_API_KEY_PROD=<lenspp_...>
LENS_PARTNER_API_KEY_LOCAL=<lenspp_...>
```

If a workflow targets one explicit Lens project, the root project `.env` should document the project-scoped pair:

```dotenv
LENS_PROJECT_ID_PROD=<project uuid>
LENS_PROJECT_API_KEY_PROD=<lenspk_...>
LENS_PROJECT_ID_LOCAL=<project uuid>
LENS_PROJECT_API_KEY_LOCAL=<lenspk_...>
```

The consult phase should decide the final env names, but the docs must make clear which secret is a partner API key and which secret is an individual project API key. Do not make operators paste a project key into a variable that is described as partner-wide, or vice versa.

The docs should explicitly show the old-to-new mapping:

| Old framework-facing shape | Current Lens API shape |
| --- | --- |
| `GET /agent/schema` | `GET /v1/schema` |
| `POST /agent/session/exchange` returning `agentToken` | `POST /v1/auth/token` returning `token` |
| `GET /agent/project` | `GET /v1/projects/{projectId}` |
| `GET /agent/annotations` | `GET /v1/projects/{projectId}/annotations` |
| `POST /agent/annotations/:id/resolve` | `PATCH /v1/projects/{projectId}/annotations/{annotationId}` with `{"status":"resolved"}` |
| custom pull artifact needs | `GET /v1/projects/{projectId}/annotations`, `GET /v1/projects/{projectId}/pages`, and/or `GET /v1/projects/{projectId}/export?format=md` |

## Violated Intent

The framework integration layer is supposed to be the durable bridge between framework commands and external apps. The app remains framework-unaware, while `integrations/<slug>/` owns the translation between framework expectations and app-specific API details. The Lens integration currently fails that intent because its docs describe an API surface that no longer matches deployed Lens, and they do not teach agents where the current OpenAPI contract lives.

## Why This Is Systemic

This is not just a stale sentence in one README. It affects the shared framework integration contract:

- the Lens folder is the source of truth for operators using `bun run integration lens ...`;
- the generic app API contract still describes the framework's canonical `session/exchange` and `agentToken` shape;
- the Lens app intentionally diverges from that generic shape, with the integration layer owning the mapping;
- the docs do not currently capture that divergence or point agents to the live OpenAPI contract.

Without a documented mapping, future work can accidentally reintroduce `/agent/*`, assume the wrong response field, or fail to discover the live `/v1` routes.

## Broken Systemic Contract

Framework-owned integration documentation must accurately describe how the framework reaches an external app. For command-bearing HTTP integrations, that includes:

- the actual production base URL and discovery route;
- the app-side OpenAPI route when one exists;
- the credential exchange endpoint, payload, response token field, TTL, and scope behavior;
- the bearer-token rule for subsequent calls;
- the route map from framework command concepts to app endpoints;
- explicit notes when an app intentionally diverges from the generic app API contract and the integration layer owns the adapter mapping.

The Lens integration currently violates that contract by presenting the retired `/agent/*` contract as if it were current.

## Scope Of The Problem

Scope is the framework-side documentation and integration contract surfaces for Lens:

- `integrations/lens/README.md`
- any integration docs needed to explain Lens-specific divergence from the generic app API contract
- any framework reference index rows that must stay accurate after the documentation changes

The issue may mention the currently stale runtime command/config surfaces as evidence, but the seeded work is to create precise framework-side documentation for the current Lens API contract. Runtime migration can be planned separately unless the consult phase decides the docs cannot honestly describe the integration without a small paired config or command correction.

## Recommended Direction

Update the Lens integration docs to make the current `/v1` API the primary documented surface for agents and operators. Include a compact "How agents reach Lens" section with:

- production API base URL;
- exact schema and OpenAPI URLs;
- `POST /v1/auth/token` request and response field names;
- bearer-token usage;
- scope examples for read-only pull, export, annotation resolve, and key management only if relevant;
- old `/agent/*` to current `/v1` endpoint mapping;
- a note that the framework's generic app API contract calls this concept `session/exchange` and `agentToken`, while Lens currently exposes `/v1/auth/token` and `token`; the integration layer owns that translation.

Add a "Credential bootstrap" section that documents:

- master login is only for issuing partner credentials and managing partners;
- partner credentials are issued/reset at `POST /v1/partners/{partnerId}/credentials` and the `oneTimePassword` is reveal-once;
- partner login uses the partner id as the `identifier`;
- partner API keys are minted/read at `GET /v1/partner/api-key` and rotated at `POST /v1/partner/api-key/rotate`;
- project API keys are minted/read at `GET /v1/projects/{projectId}/api-key` and rotated at `POST /v1/projects/{projectId}/api-key/rotate`;
- partner API keys have the partner scope ceiling, while project API keys are limited to project-level read/write scopes and cannot manage keys;
- the root project `.env` should document the chosen production/local env names for the partner API key if partner-wide Lens operations are supported, and separately document the project id plus project API key env pair for project-scoped commands.

Also add a short "Current command compatibility" note so readers know whether `bun run integration lens doctor|project|pull|resolve` still targets old routes or has been migrated. Do not leave the docs claiming a command works against production unless it actually matches the deployed API contract.

## Acceptance Criteria

- The Lens integration README explains the current production API base URL and the exact way to reach API docs: `GET /v1/schema` followed by `GET /v1/openapi.json`.
- The docs include a concrete `POST /v1/auth/token` example using `apiKey`, `requestedScopes`, and `ttlSec`, and they name the returned `token` field.
- The docs state that subsequent calls use `Authorization: Bearer <token>`.
- The docs include the old `/agent/*` to current `/v1` route mapping.
- The docs explain how an operator obtains the initial partner login credential from a master session and then obtains or rotates the partner API key.
- The docs explain how an operator obtains or rotates an individual project API key.
- The docs specify what root project `.env` variables hold the main partner API key, if the integration supports a partner-wide credential, and what variables hold the project id plus project API key for project-scoped commands.
- The docs distinguish partner API keys (`lenspp_...`) from project API keys (`lenspk_...`) and do not present them as interchangeable.
- The docs describe the divergence from the generic app API contract without implying the Lens app must become framework-aware.
- Any reference-index or integration-doc pointers touched by the change remain accurate.
- The final docs do not claim the existing Lens runner commands work against production unless that has been verified or implemented in the same planned issue.

## Constraints And Exclusions

- Do not change Lens production API behavior from the framework repo.
- Do not store or expose Lens API keys in docs.
- Do not hardcode the live master password, partner passwords, or any reveal-once plaintext key values.
- Do not make the Lens app framework-aware.
- Do not silently preserve `/agent/*` as the documented current contract.
- Do not broaden this into a full integration runtime migration unless planning explicitly accepts that as necessary for honest documentation.
- Keep the issue portable by using repo-relative framework paths and public API URLs only.

## Sanitized Evidence Summary

Framework grounding shows integrations are root-owned bridges to external apps, command-bearing integrations run through `bun run integration <slug> <command>`, and apps stay framework-unaware. The current Lens integration materials still document `/agent/schema`, `/agent/session/exchange`, `/agent/project`, `/agent/annotations`, and `/agent/annotations/:id/resolve`. Live Lens discovery confirms the deployed contract is `/v1/schema` with OpenAPI at `/v1/openapi.json`, and the OpenAPI document confirms `/v1/auth/token`, `/v1/projects/{projectId}/annotations`, and `/v1/projects/{projectId}/export`.

Lens source confirms the credential bootstrap routes: partner credentials are issued/reset through `POST /v1/partners/{partnerId}/credentials`; partner API keys are exposed through `GET /v1/partner/api-key` and `POST /v1/partner/api-key/rotate`; project API keys are exposed through `GET /v1/projects/{projectId}/api-key` and `POST /v1/projects/{projectId}/api-key/rotate`. The current framework `.env.example` includes Lens project API key variables but does not document project id variables or a partner API key variable.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/framework-overview.md`
- `issues/config.yaml`
- `issues/.scripts/lifecycle.ts`
- `integrations/docs/README.md`
- `integrations/docs/app-api-contract.md`
- `integrations/docs/integration-contract.md`
- `integrations/lens/README.md`
- `integrations/lens/config.yaml`
- `integrations/lens/shared.ts`
- `integrations/lens/commands/doctor.ts`
- `integrations/lens/commands/project.ts`
- `integrations/lens/commands/pull.ts`
- `integrations/lens/commands/resolve.ts`
- `integrations/_internal/auth.ts`
- `integrations/_internal/types.ts`
- `.env.example`

External Lens contract surfaces consulted (Lens app repo, paths relative to its root; the live contract is also reachable at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1/schema` and `/v1/openapi.json`):

- `workers/api/src/handlers/partners.ts`
- `workers/api/src/handlers/partnerSelf.ts`
- `workers/api/src/handlers/projectApiKey.ts`
- `workers/api/src/scopes.ts`
- `workers/api/src/openapi.json`

## Doc/Code Tensions

- `integrations/lens/README.md` documents `/agent/*` as the Lens agent API surface, but the live Lens API exposes discovery at `/v1/schema` and OpenAPI at `/v1/openapi.json`.
- `integrations/lens/config.yaml` sets `auth.base_path: /agent` and production `base_urls.prod: https://lens.example.com`, while the current production API base URL is `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev` and its agent-consumable routes live under `/v1`.
- `integrations/_internal/auth.ts` implements the generic framework exchange as `${base_url}${base_path}/session/exchange` and expects `agentToken`, while Lens currently exposes `POST /v1/auth/token` and returns `token`. This may remain a generic contract, but the Lens docs must record the adapter mapping rather than pretending the generic shape is the deployed Lens shape.
- `integrations/lens/shared.ts` builds an exchange payload with `projectId` and `projectApiKey`; the current Lens token exchange expects `apiKey`, optional `requestedScopes`, and optional `ttlSec`.
- `integrations/lens/commands/project.ts`, `pull.ts`, and `resolve.ts` call old route shapes (`/project`, `/annotations`, `/annotations/:id/resolve`) relative to `/agent`; the current API uses `/v1/projects/{projectId}`, `/v1/projects/{projectId}/annotations`, and `PATCH /v1/projects/{projectId}/annotations/{annotationId}`.
- `.env.example` lists `LENS_PROJECT_API_KEY_LOCAL` and `LENS_PROJECT_API_KEY_PROD`, while `integrations/lens/config.yaml` also requires project id env vars through `settings.project_id_env`; the docs should close that gap and also define any partner API key env vars if the integration keeps a partner-wide credential.
- `integrations/lens/config.yaml` requests `auth.required_scopes` of `annotations.read` and `annotations.resolve`, but the current Lens scope catalog contains no `annotations.resolve` scope; resolving an annotation is a `PATCH` with `{"status":"resolved"}` under the `annotations.write` scope. New docs must use the current scope names and not carry `annotations.resolve` forward.
