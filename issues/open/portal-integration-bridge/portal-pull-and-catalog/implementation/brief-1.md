# Sub-brief 1: client-key pull commands

## 1. Goal

Implement `pull-request-responses` and `pull-client-credentials` plus the shared input helper, with fixtures. Plan D1–D4, D7.

## 2. Acceptance criteria

1. `pull-request-responses --request-id <id>` exchanges the client key (`exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!)` + `assertKeyKind(exchange, 'client')`), GETs `/v1/info-requests/{id}` with `Bearer <exchange.token>`, returns the body verbatim. Fixture asserts URL, method, bearer token, and that a `kind: 'partner'` exchange throws `PortalKeyKindError` with zero further requests.
2. `pull-client-credentials` exchanges the client key, takes `clientId` from `exchange.clientId` only (no client-id arg exists), GETs `/v1/clients/{clientId}/vault`. Fixture asserts the path embeds the session `clientId`.
3. `exchange.clientId === null` throws `PortalClientIdMissingError` (`code: 'PORTAL_CLIENT_ID_MISSING'`) before any vault request — fixture asserts zero vault fetch calls.
4. `--credential-id id1,id2` (comma-separated; the runner parser overwrites repeated flags) POSTs `/v1/clients/{clientId}/vault/{id}/reveal` per id and merges each `credential.value` onto the matching listed entry; without the flag it returns the list untouched. Revealed values appear only in the returned result — nothing written to `artifactDir`.
5. A portal error envelope (`{error:{code,message}}`, non-2xx) surfaces as `PortalApiError` carrying that `code` — one fixture per command.
6. Negative fixtures: missing `--request-id` → `PortalInputError` `PORTAL_ARG_REQUIRED`; missing/unreadable `--input` n/a here but `requireArg` covered; empty `--credential-id` token ignored or error — pick one and test it.

## 3. Read-first

- `integrations/portal/shared.ts` — `exchangePortalSession`, `assertKeyKind`, `portalRequestJson`, `PortalApiError`, `PortalExchangeResponse`
- `integrations/portal/commands/doctor.ts` — exchange + assertKeyKind precedent
- `integrations/_runner.ts` — `parseCliArgs` (repeated flags overwrite), context shape
- `integrations/_internal/types.ts` — `IntegrationContext`, `IntegrationCommand`
- `integrations/tests/portal.test.ts` — copy `createContext`/`exchangeFixture`/`makeTempDir` patterns
- `integrations/lens/commands/closure-proof-input.ts` — typed input-resolution precedent (if present)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and interfaces

- New `integrations/portal/commands/input.ts`:
  - `export class PortalInputError extends Error` with `readonly code: string`; constructor `(code, message)`.
  - `export function requireArg(args: Record<string, string | boolean>, name: string): string` — trimmed non-empty string or `PortalInputError('PORTAL_ARG_REQUIRED', ...)` naming the flag.
  - `export async function readJsonInput(args): Promise<unknown>` — `--input` required (`PORTAL_INPUT_REQUIRED`), `path.resolve`, `fs.readFile` utf8 (`PORTAL_INPUT_UNREADABLE`), `JSON.parse` (`PORTAL_INPUT_INVALID_JSON`). Used by sub-brief 2 as well.
- `integrations/portal/commands/pull-request-responses.ts` — replace stub. `requireArg(args,'request-id')` → `exchangePortalSession` + `assertKeyKind 'client'` → `portalRequestJson({baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken: exchange.token}, 'GET', \`/info-requests/${requestId}\`)` → return body.
- `integrations/portal/commands/pull-client-credentials.ts` — replace stub. `PortalClientIdMissingError` defined in this file. Exchange → null-check `clientId` → `GET /clients/{clientId}/vault` → optional comma-split `--credential-id` → `POST /clients/{clientId}/vault/{id}/reveal` per id → merge `value` onto matching `credentials[]` entries → return `{credentials}`.
- New `integrations/tests/portal-pull.test.ts` — fixtures for criteria 1–6. Mock `globalThis.fetch`; restore in afterEach; temp dirs cleaned.

## 5. Do-not

- Do not touch `integrations/_internal/`, `_runner.ts`, `shared.ts`, `index.ts`, `portal.test.ts` — excluded or owned elsewhere.
- Do not use `ctx.agentToken` — it carries no assertable `kind`; use `exchange.token`.
- Do not accept or invent a client-id argument — `clientId` comes from the exchange only.
- Do not write credential values to disk.
- Do not implement `create-info-request`/`list-modules` — sub-brief 2.
- Mismatch → return evidence to B; exception is a revised brief.

## 6. Ordered steps

1. Write `portal-pull.test.ts` fixtures for criteria 1–6 first (red — stubs throw `PORTAL_COMMAND_NOT_IMPLEMENTED`).
2. `commands/input.ts` (criterion 6).
3. `pull-request-responses.ts` (criterion 1).
4. `pull-client-credentials.ts` (criteria 2–4).
5. Green run + changed-test command.

Advisory: ~4 files, under 20 turns.

## 7. Commands

- `bun test integrations/tests/portal-pull.test.ts` (red then green evidence)
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=adc714582392f20aba4bab4e66f5b6af00ce59f6`

## 8. Done-when

Criteria 1–6 verified with pasted output; stubs replaced; no excluded file touched.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
