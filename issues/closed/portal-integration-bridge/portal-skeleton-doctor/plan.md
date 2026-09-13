# Plan: portal-skeleton-doctor

## Decisions

- **D1 — `config.yaml` shape.** `integration: portal`, `status: planned`, one `prod` profile declaring `env_file: .env` plus `credentials.api_key_env: PORTAL_CLIENT_API_KEY_PROD` and `credentials.partner_api_key_env: PORTAL_PARTNER_API_KEY_PROD`. `auth`: `base_path: /v1`, `exchange_path: /auth/token`, `token_field: token`, `required_scopes` = the client-key list `reports.write, updates.write, resources.write, info-requests.read, vault.read`, `base_urls.prod: https://portal-api.tamdoma.ai`. `commands:` lists all eight names. No `settings` block. Deviation noted for review: the brief's field list does not name `env_file`, but without it `resolveIntegrationProfile` never reads the root `.env` where the issued keys will live (seo-spider precedent); ambient env alone would make doctor blind to `.env`-held keys.
- **D2 — Portal-local session exchange.** `exchangeAgentSession` (`integrations/_internal/auth.ts`) returns `{agentToken, grantedScopes, payload}` — the response `kind` and `clientId` are unreachable, and the design excludes `_internal` changes. `shared.ts` therefore gets `exchangePortalSession(ctx, apiKey, scopes)` performing `POST {baseUrl}{basePath}{exchange_path}` through `portalRequestJson` and returning the full decoded response as `PortalExchangeResponse` (`token`, `kind`, `partnerId`, `clientId`, `grantedScopes`, `expiresAt`). This supersedes the design line "calling `exchangeAgentSession`" — noted for review; the exchange mechanics (payload builder, exchange_path, token_field) stay identical.
- **D3 — `shared.ts` surface.** `buildPortalExchangePayload(input)` returns exactly `{apiKey: input.apiKey, requestedScopes: input.scopes}` — no `ttlSec` (criterion 3 exact-match; lens's ttlSec is not copied). `portalRequestJson<T>(ctx: Pick<IntegrationContext,'baseUrl'|'basePath'|'agentToken'>, method, route, body?)` mirrors `lensRequestJson` but throws `PortalApiError` carrying `code`, `status`, `body`, parsed from the portal envelope `{error:{code,message}}`. `portalCredentialEnvName(ctx, 'api_key_env'|'partner_api_key_env')` reads `ctx.config.profiles[ctx.profile].credentials` — shared by doctor's env step and `exchangePartnerSession`. `exchangePartnerSession(ctx, scopes)` resolves the partner env name, reads `ctx.envValues`, exchanges via `exchangePortalSession`, asserts `kind === 'partner'` via `assertKeyKind`, returns the exchange. `assertKeyKind(exchange, expected)` throws `PortalKeyKindError` with `code: 'PORTAL_KEY_KIND_MISMATCH'` naming expected and received `kind`. `PortalExchangeResponse.clientId` satisfies "client-key sessions must expose `clientId`" for portal-local exchanges.
- **D4 — `commands/doctor.ts`.** Steps: `config` (ok, loaded); `env` (checks both credential env names against `ctx.envValues`, detail names each missing one); `schema` (`GET /v1/schema` via `portalRequestJson`, reports `apiVersion`); `client-session` (skipped when the client key is absent, else `exchangePortalSession` + `assertKeyKind(exchange,'client')`, reports grantedScopes and clientId); `partner-session` (same pattern asserting `partner`). `doctor` is credential-tolerant by runner default. `ok` = every step ok; the runner maps `ok: false` to exit 1 without throwing. Criterion 2's "session skipped" is satisfied by both session steps reporting skipped.
- **D5 — Seven stubs.** `commands/{push-report,push-update,push-resource,create-info-request,pull-request-responses,pull-client-credentials,list-modules}.ts` each default-export an `IntegrationCommand` built by a `notImplementedCommand(name)` factory in `shared.ts` throwing `PortalCommandNotImplementedError` with `code: 'PORTAL_COMMAND_NOT_IMPLEMENTED'`. No real bodies; the two command leaves replace them.
- **D6 — `index.ts`.** `integration: 'portal'`; `commands` map with all eight names (registry's declared-equals-exported check); `writeCommands: ['push-report','push-update','push-resource','create-info-request']`; `credentialTolerantCommands: ['create-info-request','list-modules']` (they will exchange the partner key themselves); `buildExchangePayload: buildPortalExchangePayload`. No `artifactScopedCommands`, `resolveArtifactId`, or preparers.
- **D7 — Env-index collector includes `planned`.** Criterion 4 requires `validators:verify-secret-env-index` to report the two portal names and the added `.env.example` rows to pass. The collectors in `verify-secret-env-index-shared.ts` skip every non-`active` config, so without this change the rows land as "extra in .env.example" drift and the verifier fails. Change both collectors' guard to skip only `status === 'disabled'`; rename them to `collectIntegrationProfileCredentialNamesFromConfigs` / `collectIntegrationSettingsEnvNamesFromConfigs` (the "Active" name would lie); update `verify-secret-env-index-self-test.ts` pins (`PLANNED_API_KEY` is now collected; settings expectation unchanged by Set dedupe); add both portal names to `LIVE_COVERAGE_EXPECTATIONS.integrationProfileCredentials`; update `integration-contract.md` line 31 wording to "active and planned". Outside the design's owned-surface list — forced by criterion 4, noted for review.
- **D8 — `.env.example`.** New `--- Portal integration (integrations/portal/config.yaml, prod profile) ---` section with `PORTAL_CLIENT_API_KEY_PROD=` and `PORTAL_PARTNER_API_KEY_PROD=`, each with a one-line sourcing comment, values empty.
- **D9 — `integrations/tests/portal.test.ts`.** bun:test, `globalThis.fetch` save/restore like `lens.test.ts`. Covers: `buildPortalExchangePayload` returns exactly `{apiKey, requestedScopes}`; `exchangePartnerSession` reads `partner_api_key_env` and POSTs to `/v1/auth/token` (mocked fetch asserts URL and body); `assertKeyKind` throws `PortalKeyKindError` with `PORTAL_KEY_KIND_MISMATCH` naming expected and received kind; a stub command rejects with `PORTAL_COMMAND_NOT_IMPLEMENTED`; `doctor` invoked directly with a fabricated context (`envValues: {}`) reports env missing naming both vars and both session steps skipped; product-name scan reads every file under `integrations/portal/` and asserts no `tamdoma`/`kadmeon` match outside the `base_urls` host line.
- **D10 — `README.md`.** Purpose, command list, the two credential sets and their scope ceilings, `status: planned` meaning, doctor's missing-env behavior. No product-name strings beyond the base URL host (enforced by the D9 scan).

## Read-first

- `integrations/docs/add-integration.md`, `integrations/docs/integration-contract.md` (contract rules, secret-env index wording at line 31)
- `integrations/lens/config.yaml`, `integrations/lens/index.ts`, `integrations/lens/commands/doctor.ts` (reference shapes)
- `integrations/lens/shared.ts` lines ~178–200 (`getLensPartnerApiKey`/`exchangeLensPartnerSession` precedent) and `lensRequestJson` (~line 234)
- `integrations/_internal/types.ts`, `auth.ts`, `profiles.ts`, `registry.ts`, `integrations/_runner.ts` (context build, credential tolerance, exchange, declared-equals-exported)
- `integrations/verify.ts` (file-existence and import-boundary checks)
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts`, `verify-secret-env-index-shared.ts`, `verify-secret-env-index-self-test.ts` (D7)
- `integrations/tests/lens.test.ts` (fetch-mock and temp-dir pattern)
- `.env.example` (section format)
- `learnings/LESSONS.md`

## Interfaces

- `buildPortalExchangePayload(input: ExchangePayloadBuilderInput): Record<string, unknown>` → `{apiKey, requestedScopes}`.
- `portalRequestJson<T>(ctx: Pick<IntegrationContext,'baseUrl'|'basePath'|'agentToken'>, method: string, route: string, body?: Record<string, unknown>): Promise<T>` — throws `PortalApiError {code, status, body}`.
- `exchangePortalSession(ctx: IntegrationContext, apiKey: string, scopes: string[]): Promise<PortalExchangeResponse>` where `PortalExchangeResponse = {token, kind, partnerId, clientId, grantedScopes, expiresAt}`.
- `exchangePartnerSession(ctx: IntegrationContext, scopes: string[]): Promise<PortalExchangeResponse>` — asserts `kind === 'partner'`.
- `assertKeyKind(exchange: PortalExchangeResponse, expected: string): void` — throws `PortalKeyKindError` (`PORTAL_KEY_KIND_MISMATCH`).
- `notImplementedCommand(name: string): IntegrationCommand` — throws `PortalCommandNotImplementedError` (`PORTAL_COMMAND_NOT_IMPLEMENTED`).
- Module default export: `IntegrationModule` per D6.

## Ordered checklist

1. `integrations/portal/config.yaml` per D1; `.env.example` rows per D8. (criteria 1, 4)
2. `integrations/portal/shared.ts` per D3 (payload builder, `PortalApiError`, `portalRequestJson`, `PortalExchangeResponse`, `exchangePortalSession`, `portalCredentialEnvName`, `exchangePartnerSession`, `assertKeyKind`, `PortalKeyKindError`, `notImplementedCommand`, `PortalCommandNotImplementedError`). (criterion 3)
3. `integrations/portal/commands/doctor.ts` per D4 and the seven stubs per D5. (criteria 2, 3)
4. `integrations/portal/index.ts` per D6 and `integrations/portal/README.md` per D10. (criterion 1)
5. Collector change per D7: shared collectors, self-test pins, `LIVE_COVERAGE_EXPECTATIONS`, `integration-contract.md` line 31. (criterion 4)
6. `integrations/tests/portal.test.ts` per D9. (criteria 3, 5)
7. Run `bun run integrations:verify`, `bun run test:integrations`, `bun run validators:verify-secret-env-index`, `bun run integration portal doctor` — record doctor's JSON output as the artifact. (criteria 1, 2, 4, 5)

## Verification

- `bun run integrations:verify` exits 0 with `portal` discovered (declared-equals-exported holds).
- `bun run integration portal doctor` with neither env var set prints JSON with `env` step naming `PORTAL_CLIENT_API_KEY_PROD` and `PORTAL_PARTNER_API_KEY_PROD`, a `schema` step result, both session steps skipped, `ok: false`, exit 1, no throw. Artifact: command JSON output.
- `bun run validators:verify-secret-env-index` exits 0 with both portal rows present in `.env.example`.
- `bun run test:integrations` exits 0 including `portal.test.ts`.
- `grep -riE 'tamdoma|kadmeon' integrations/portal/` matches only the `portal-api.tamdoma.ai` base URL line.
- Configured checks: `bun run hooks:parity && bun run contracts:verify` exit 0.

## Open limitation

Runner-exchanged sessions (`ctx.agentToken`) carry no `kind` or `clientId`; commands needing them must exchange via `exchangePortalSession` themselves — the push/pull leaves inherit this. The partner-scope list for `exchangePartnerSession` callers is per-command (partner ceiling: `info-requests.write`, `catalog.read`, `vault.read`); doctor uses that ceiling for its partner-session probe. Live session steps stay unproven until the operator issues both keys — the recorded human prerequisite for the activation leaf, not this one.

## Dependencies

None.
