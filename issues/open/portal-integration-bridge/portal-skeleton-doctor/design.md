# Design: portal-skeleton-doctor

## Binding decisions, verbatim

### Which portal key kinds does the bridge hold?
Operator 2026-09-12: "2a". Two credentials: a client key for push commands and vault reads, a partner key for `create-info-request` and `list-modules`. Each command declares its key kind; the exchange response `kind` is asserted and a wrong kind fails with a typed error. No client-id flag; `clientId` comes from the client-key session. Reason: delivers the seeded command list without portal changes. Foreclosed: client-key-only with dropped commands; widening the portal ceiling.

### When does the integration flip to active, and who supplies the live inputs?
Operator 2026-09-12: "4a". Land `status: planned` with fixture tests; a final leaf flips to `active` after `doctor` passes against the deployed portal. Deployed base URL is known: `https://portal-api.tamdoma.ai` answers `GET /v1/schema` with apiVersion v1 (probed 2026-09-12). The two issued API keys in the framework `.env` are the operator-supplied human prerequisite, completed before the activation leaf opens. Foreclosed: requiring active in the first leaf.

### How is the portal work grouped?
Operator 2026-09-12: "5a". One issue `portal-integration-bridge`, four leaves: `portal-skeleton-doctor`; `portal-push-commands` and `portal-pull-and-catalog` in parallel behind it; `portal-activation` behind all three. Foreclosed: two-leaf serial split.

Excluded: resource kinds (owned by portal-push-commands); the Lens disposition (dropped, nothing to build).

### Standing creation-locked design lines

- Never mock auth.
- Server-side authorization on every non-public path.
- State changes as real backend mutations.
- No hardcoded secrets.
- No vanity tests.
- Mandatory negative and edge-case tests.
- Any chunk touching a user-visible flow must carry at least one verification command that exercises the flow end to end and leaves an artifact. Browser flows use Playwright only: headless Chromium, trace on, no video, installed as a consumer-repo dev dependency by the first chunk needing it. Non-browser flows use a real request or invocation. The gate judges the exit code and the completion half records the artifact path as evidence.
- Chunk ownership defaults to agent-owned. Only a step physically requiring the operator makes its chunk operator-owned, which parks at dispatch before any seat spawns. Credential access alone never qualifies.
- Every secret including production lives in the consumer repo's gitignored .env. The operator explicitly accepts that agents can read it. No secret vault, broker, or off-machine credential pile exists.

Current interpretation: the chunk terminology above refers to this leaf's owned work. User-visible flows retain an end-to-end command and artifact; verification uses the checker's verdict and blocking `checks` commands. Known human-only prerequisites are named and completed before opening a leaf, with completion recorded at the door. The historical dispatch sentence does not authorize opening a leaf with an unfinished human prerequisite or introduce a hold state. An unforeseen physical blocker ends the attempt and informs the operator. Credential access alone does not create a human-only prerequisite, and `hand_built` remains a separate explicit operator choice.

## Leaf architecture
Reference shapes: `integrations/lens/config.yaml`, `integrations/lens/index.ts`, `integrations/lens/commands/doctor.ts`, `integrations/lens/shared.ts:178-200` (second-credential exchange precedent via `partner_api_key_env` and `exchangeAgentSession` from `integrations/_internal/auth.ts`).

Portal API facts (from the portal's `workers/api/src/openapi.json` v0.2.0 and `scopes.ts`): exchange `POST /v1/auth/token` body `{apiKey, requestedScopes[], ttlSec?}`, response `{token, kind: admin|partner|client, partnerId, clientId, grantedScopes, expiresAt}`; `GET /v1/schema` unauthenticated returns `{name, apiVersion, openapi}`. Client key ceiling: `reports.write`, `updates.write`, `resources.write`, `reports.read`, `updates.read`, `resources.read`, `info-requests.read`, `vault.read`. Partner key ceiling includes `info-requests.write`, `catalog.read`, `vault.read`.

Owned surfaces:
- `integrations/portal/config.yaml`: as the brief states. `required_scopes` is the client-key list the push and pull commands need: `reports.write`, `updates.write`, `resources.write`, `info-requests.read`, `vault.read`. `settings` holds no entries unless a non-secret env is needed.
- `integrations/portal/index.ts`: `integration: 'portal'`, `commands` map with all eight names, `writeCommands: ['push-report','push-update','push-resource','create-info-request']`, `credentialTolerantCommands: ['create-info-request','list-modules']` (they exchange the partner key themselves, like Lens partner commands), `buildExchangePayload`.
- `integrations/portal/shared.ts`: `buildPortalExchangePayload` returning `{apiKey, requestedScopes: scopes}`; `portalRequestJson` wrapping fetch with bearer token and surfacing the portal error envelope `{error:{code,message}}` as a typed `PortalApiError` carrying `code`, status and body; `exchangePartnerSession(ctx, scopes)` reading `profiles.<profile>.credentials.partner_api_key_env` and calling `exchangeAgentSession`; `assertKeyKind(exchange, expected)` throwing `PortalKeyKindError` code `PORTAL_KEY_KIND_MISMATCH`. Client-key sessions must expose `clientId` to commands.
- `integrations/portal/commands/doctor.ts`: steps config, env (both env names), schema, client session with kind assertion `client`, partner session with kind assertion `partner`. Credential-tolerant.
- Stubs `commands/{push-report,push-update,push-resource,create-info-request,pull-request-responses,pull-client-credentials,list-modules}.ts` throwing `PORTAL_COMMAND_NOT_IMPLEMENTED`; the two command leaves replace them.
- `integrations/portal/README.md`, `integrations/tests/portal.test.ts`, `.env.example` rows.

Verification commands: `bun run integrations:verify`, `bun run test:integrations`, `bun run integration portal doctor` (artifact: command JSON output).

Exclusions: no runner or `_internal` changes; no real command bodies; no `status: active`; no portal-side changes; no product-name strings other than the base URL host.

Dependencies: none.
