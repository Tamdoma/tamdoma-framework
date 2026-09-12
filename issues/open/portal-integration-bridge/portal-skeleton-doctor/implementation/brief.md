# Implementation brief: portal-skeleton-doctor

Worktree (edit code here only): `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/portal-skeleton-doctor`

## 1. Goal

Create the `integrations/portal/` skeleton per plan.md decisions D1–D10: config, module contract with eight commands, two-credential exchange helpers, doctor, seven typed stubs, tests, `.env.example` rows, and the env-index collector change that lets a `planned` integration declare credential env names.

## 2. Acceptance criteria

1. `bun run integrations:verify` exits 0 with `portal` discovered (declared commands exactly match exported).
2. `bun run integration portal doctor` with neither `PORTAL_CLIENT_API_KEY_PROD` nor `PORTAL_PARTNER_API_KEY_PROD` set prints JSON: `config` ok, `env` step not-ok naming both missing vars, a `schema` step result (ok or not-ok with the error), `client-session` and `partner-session` steps reporting skipped, `ok: false`; process exits 1 without throwing.
3. `integrations/tests/portal.test.ts` passes and covers: `buildPortalExchangePayload` returns exactly `{apiKey, requestedScopes}`; `exchangePartnerSession` reads `partner_api_key_env` and POSTs to `/v1/auth/token`; `assertKeyKind` throws `PortalKeyKindError` with code `PORTAL_KEY_KIND_MISMATCH` naming expected and received `kind`; a stub command rejects with `PORTAL_COMMAND_NOT_IMPLEMENTED`; doctor with empty `envValues` reports both env vars missing and both sessions skipped; no `tamdoma`/`kadmeon` string in `integrations/portal/` files outside the `base_urls` host line.
4. `bun run validators:verify-secret-env-index` exits 0 with `PORTAL_CLIENT_API_KEY_PROD=` and `PORTAL_PARTNER_API_KEY_PROD=` rows present in `.env.example`.
5. `bun run test:integrations` exits 0.

## 3. Read-first

- `issues/open/portal-integration-bridge/portal-skeleton-doctor/plan.md` in the registered checkout (authoritative decisions; the worktree does not contain it — read `/home/ivan/Work/infra/tamdoma/framework/issues/open/portal-integration-bridge/portal-skeleton-doctor/plan.md`)
- `integrations/lens/config.yaml`, `integrations/lens/index.ts`, `integrations/lens/commands/doctor.ts` — copy these shapes
- `integrations/lens/shared.ts` — `getLensPartnerApiKey`/`exchangeLensPartnerSession` (~lines 178–200) and `lensRequestJson` (~line 234)
- `integrations/_internal/types.ts`, `auth.ts`, `profiles.ts`, `registry.ts`, `integrations/_runner.ts`
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts`, `verify-secret-env-index.ts`, `verify-secret-env-index-self-test.ts`
- `integrations/tests/lens.test.ts` (fetch-mock pattern), `.env.example`, `integrations/docs/integration-contract.md` line 31
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

New under `integrations/portal/`:

- `config.yaml` — `integration: portal`, `status: planned`, `profiles.prod` with `env_file: .env`, `credentials.api_key_env: PORTAL_CLIENT_API_KEY_PROD`, `credentials.partner_api_key_env: PORTAL_PARTNER_API_KEY_PROD`; `auth` with `base_path: /v1`, `exchange_path: /auth/token`, `token_field: token`, `required_scopes: [reports.write, updates.write, resources.write, info-requests.read, vault.read]`, `base_urls.prod: https://portal-api.tamdoma.ai`; `commands:` all eight names (`doctor`, `push-report`, `push-update`, `push-resource`, `create-info-request`, `pull-request-responses`, `pull-client-credentials`, `list-modules`). No `settings`.
- `shared.ts` —
  - `buildPortalExchangePayload(input: ExchangePayloadBuilderInput): Record<string, unknown>` → `{apiKey: input.apiKey, requestedScopes: input.scopes}` exactly (no `ttlSec`).
  - `PortalApiError extends Error` carrying `code`, `status`, `body`; `portalRequestJson<T>(ctx: Pick<IntegrationContext,'baseUrl'|'basePath'|'agentToken'>, method: string, route: string, body?: Record<string, unknown>): Promise<T>` — bearer header when `agentToken`, JSON content-type when body, on `!response.ok` parse the portal envelope `{error:{code,message}}` into `PortalApiError` (fall back to `HTTP_<status>` code and `describeHttpError` text when the envelope is absent).
  - `PortalExchangeResponse = {token: string; kind: string; partnerId: string | null; clientId: string | null; grantedScopes: string[]; expiresAt: string | null}` (tolerate absent optional fields with null/[] defaults).
  - `exchangePortalSession(ctx: IntegrationContext, apiKey: string, scopes: string[]): Promise<PortalExchangeResponse>` — POSTs `buildPortalExchangePayload` output via `portalRequestJson` to `ctx.config.auth?.exchange_path ?? '/auth/token'`; extracts the token via `ctx.config.auth?.token_field ?? 'token'`, throwing `Error` when missing/empty (mirror `exchangeAgentSession`'s message style).
  - `portalCredentialEnvName(ctx: IntegrationContext, key: 'api_key_env' | 'partner_api_key_env'): string` — reads `ctx.config.profiles[ctx.profile].credentials[key]`, throws `Error` naming the missing config path when absent.
  - `exchangePartnerSession(ctx: IntegrationContext, scopes: string[]): Promise<PortalExchangeResponse>` — resolves the partner env name, reads `ctx.envValues` (throws `Error` naming the env var when missing), exchanges via `exchangePortalSession`, asserts `kind === 'partner'`, returns the exchange.
  - `PortalKeyKindError extends Error` with `code = 'PORTAL_KEY_KIND_MISMATCH'`, `expected`, `received`; `assertKeyKind(exchange: PortalExchangeResponse, expected: string): void`.
  - `PortalCommandNotImplementedError extends Error` with `code = 'PORTAL_COMMAND_NOT_IMPLEMENTED'`; `notImplementedCommand(name: string): IntegrationCommand` returning an async command that throws it.
- `commands/doctor.ts` — steps `config` (ok), `env` (checks both credential env names against `ctx.envValues`; detail names each missing one), `schema` (`portalRequestJson` GET `/schema`, detail reports `apiVersion`), `client-session` (skipped when `ctx.apiKey` absent, else `exchangePortalSession(ctx, ctx.apiKey, ctx.requiredScopes!)` + `assertKeyKind(exchange,'client')`, detail reports grantedScopes and clientId), `partner-session` (same shape via `exchangePartnerSession`, asserting `partner`; skipped when the partner env value is absent). Returns `{ok: steps.every(s => s.ok), action: 'doctor', integration: ctx.integration, profile: ctx.profile, schemaChecked, steps}`.
- `commands/{push-report,push-update,push-resource,create-info-request,pull-request-responses,pull-client-credentials,list-modules}.ts` — each `export default notImplementedCommand('<name>')`.
- `index.ts` — `IntegrationModule`: `integration: 'portal'`, `commands` map of all eight, `writeCommands: ['push-report','push-update','push-resource','create-info-request']`, `credentialTolerantCommands: ['create-info-request','list-modules']`, `buildExchangePayload: buildPortalExchangePayload`.
- `README.md` — purpose, command list, the two credential sets and scope ceilings, `status: planned` meaning, doctor's missing-env behavior. No `tamdoma`/`kadmeon` strings except the base URL host.

Modified existing files:

- `.env.example` — new `--- Portal integration (integrations/portal/config.yaml, prod profile) ---` section with both `PORTAL_*=` rows (empty values, one sourcing comment line each).
- `verify-secret-env-index-shared.ts` — in both collectors change the guard from `config.status !== "active"` to `config.status === "disabled"`; rename both functions to `collectIntegrationProfileCredentialNamesFromConfigs` / `collectIntegrationSettingsEnvNamesFromConfigs`.
- `verify-secret-env-index.ts` — update imports/re-exports/call sites for the renames; add `PORTAL_CLIENT_API_KEY_PROD` and `PORTAL_PARTNER_API_KEY_PROD` to the `integrationProfileCredentials` entry in `LIVE_COVERAGE_EXPECTATIONS`.
- `verify-secret-env-index-self-test.ts` — update imports and call sites; the `plannedIntegration` credential expectation becomes `["ACTIVE_API_KEY", "PLANNED_API_KEY"]` (sorted); settings expectation unchanged (Set dedupes the shared `APP_PROJECT_ID`).
- `integrations/docs/integration-contract.md` line 31 — change "from active integrations" to cover active and planned.
- `integrations/tests/portal.test.ts` — new, per criterion 3. Mock `globalThis.fetch` with save/restore (lens.test.ts pattern). For doctor's env-missing test invoke `doctor` directly with a fabricated `IntegrationContext` (`envValues: {}`, `profile: 'prod'`, real loaded `config` or a literal matching config.yaml, `baseUrl`/`basePath` set, `apiKey: null`); mock fetch to return the schema body so the schema step is deterministic.

## 5. Do-not, reasons and exceptions

- No changes under `integrations/_internal/` or `integrations/_runner.ts` — design exclusion; `exchangePortalSession` exists precisely because `exchangeAgentSession` cannot return `kind`/`clientId`. Exception: none; a genuine need returns a mismatch.
- No real command bodies in the seven stubs — later leaves own them. Exception: none.
- No `status: active`, no portal-side changes, no `settings` block. Exception: none.
- No `tamdoma`/`kadmeon` strings in `integrations/portal/` beyond the `base_urls` host — criterion 5. Exception: the base URL line itself.
- No `ttlSec` or extra fields in the exchange payload — criterion 3 exact-match. Exception: none.
- Do not weaken or skip the self-test pin updates in D7 — the verifier runs its self-test on every invocation. Exception: none.
- A requirement that conflicts with live code returns a mismatch with evidence, not a scope change; the exception is a revised brief from B.

Restated: `_internal`/runner untouched, stubs stay stubs, planned stays planned, no product-name strings, exact exchange payload, self-test pins updated; conflicts return as mismatches with evidence.

## 6. Ordered steps

1. Write `integrations/tests/portal.test.ts` first; run `bun test integrations/tests/portal.test.ts` and capture the red (unresolved imports). (criterion 3)
2. `config.yaml`, `shared.ts`, `doctor.ts`, seven stubs, `index.ts`, `README.md`. Re-run the portal test to green; run `bun run integrations:verify`. (criteria 1–3, 5)
3. `.env.example` rows, collector guard + renames, self-test pins, `LIVE_COVERAGE_EXPECTATIONS`, contract doc line. Run `bun run validators:verify-secret-env-index`. (criterion 4)
4. Run `bun run integration portal doctor` with both env vars unset; save the JSON output to `.temp/integrations/portal/doctor-no-creds.json` (or paste it in the report). (criterion 2)
5. Run `bun run test:integrations`. (criterion 5)

Advisory size: ~13 files (7 are one-line stubs), under ~50 turns.

## 7. Commands

Changed-test command (run as work lands):

```bash
AKROGON_BASE=228e92c2478fded235379c785f15a60e18e06b0d bun run hooks:parity && bun run contracts:verify
```

Targeted acceptance commands:

```bash
bun test integrations/tests/portal.test.ts
bun run integrations:verify
bun run validators:verify-secret-env-index
bun run integration portal doctor   # both PORTAL_* env vars unset
bun run test:integrations
```

## 8. Done-when, evidence and report

All five acceptance criteria verified with pasted command output; doctor JSON artifact path recorded. Limitations and unverified criteria stated explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
