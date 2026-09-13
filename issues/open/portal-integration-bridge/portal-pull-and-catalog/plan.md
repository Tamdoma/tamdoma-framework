# Plan: portal-pull-and-catalog

Debate off (`debate: "no"`); synthesized directly from brief and locked design. Dependency `portal-skeleton-doctor` is merged; its surfaces are live in this worktree. Sibling `portal-push-commands` is unmerged — its `commands/push-input.ts` and `portal-push.test.ts` do not exist here, so this leaf owns its own input helper and test file.

## Decisions

- **D1 — Command-local exchange for all four commands.** Client-key commands (`pull-request-responses`, `pull-client-credentials`) call `exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!)` + `assertKeyKind(exchange, 'client')` and use `exchange.token` for requests; `ctx.agentToken` is ignored because the runner's `exchangeAgentSession` drops `kind`/`clientId` (sibling plan D1, same forced mechanism). Partner-key commands call `exchangePartnerSession(ctx, scopes)` — `info-requests.write` for `create-info-request`, `catalog.read` for `list-modules` — which already asserts `kind: 'partner'` internally. `_internal` and the runner stay untouched.

- **D2 — Shared input helper in `commands/input.ts`.** New file (lens `commands/closure-proof-input.ts` precedent). `readJsonInput(args)` resolves `--input <path>` (required, `path.resolve`, `fs.readFile` utf8, `JSON.parse`); `requireArg(args, name)` returns a trimmed non-empty string arg. Failures throw `PortalInputError` (one class, `code` field): `PORTAL_INPUT_REQUIRED`, `PORTAL_INPUT_UNREADABLE`, `PORTAL_INPUT_INVALID_JSON`, `PORTAL_ARG_REQUIRED`. No schema re-validation — the portal 400 envelope is the validator.

- **D3 — `pull-request-responses`: `--request-id <id>` → `GET /info-requests/{id}`, return body verbatim.** `portalRequestJson({baseUrl, basePath, agentToken: exchange.token}, 'GET', \`/info-requests/${id}\`)`. Uploads stay as references inside `InfoRequestDetail.responses[].upload` — no fetch of `/v1/info-request-uploads/{uploadId}` (design names the route as reference only; brief says "returns the request plus structured responses and upload references").

- **D4 — `pull-client-credentials`: session `clientId` only, comma-separated `--credential-id`.** After the client exchange, `exchange.clientId === null` throws `PortalClientIdMissingError` (`code: 'PORTAL_CLIENT_ID_MISSING'`, defined in the command file — `shared.ts` is not an owned surface) before any vault request; no client-id arg is accepted. Then `GET /clients/{clientId}/vault`. If `--credential-id` is present, split on commas, `POST /clients/{clientId}/vault/{id}/reveal` per id, and return `{credentials: [...listed, with `value` merged onto revealed entries]}`. Revealed values live only in the command result — nothing is written to `artifactDir`. The runner's `parseCliArgs` overwrites repeated flags, so the design's `[--credential-id <id>]...` repetition is impossible without touching the excluded runner; comma-separated values are the resolution.

- **D5 — `create-info-request`: `--input <path>` → partner exchange → `POST /info-requests` verbatim.** Write-guard is free: `create-info-request` is already in `writeCommands`, so the runner refuses without `--agent-acknowledged-write true` before any exchange. The command itself only reads the file, exchanges, and POSTs the parsed body unchanged (template-id or inline-fields form — the portal validates).

- **D6 — `list-modules`: partner exchange → `GET /modules` → `{ok: true, modules}` plus `findings` only when `--expected-refs` is given.** Response shape is `{modules: Module[]}` (portal `handlers/modules.ts` returns `json({modules: ...})`; the OpenAPI 200 has no declared schema). With `--expected-refs <path>` (JSON string array, parsed via `readJsonInput`-style read + `Array.isArray` + string check, else `PortalInputError` `PORTAL_INPUT_INVALID_JSON`), every expected ref absent from `modules[].externalRef` produces `{severity: 'WARN', code: 'MODULE_REF_UNMATCHED', externalRef, message}` in `findings`. `ok` stays `true` so the runner exits 0 (exit 1 only on `ok === false` or a throw). Without the flag the `findings` key is omitted — "lists modules only".

- **D7 — Fixtures in new `integrations/tests/portal-pull.test.ts`.** `portal.test.ts` stays untouched: its stub test asserts `pushReport` throws `PORTAL_COMMAND_NOT_IMPLEMENTED`, and push commands remain stubs in this worktree (sibling unmerged). Mock `fetch` at the request boundary only; mirror `portal.test.ts`'s `createContext`/`exchangeFixture` helpers.

- **D8 — README scope.** Rewrite the four command bullets with args, endpoints, key kind and scopes; fix the stale "seven operational commands" stub line to three (push commands still stubbed here). No other sections move.

## Read-first

- `integrations/portal/shared.ts` — `exchangePortalSession`, `exchangePartnerSession`, `assertKeyKind`/`PortalKeyKindError`, `portalRequestJson`, `PortalApiError`, `PortalExchangeResponse`
- `integrations/portal/index.ts` — module contract; `writeCommands` and `credentialTolerantCommands` already correct
- `integrations/portal/commands/doctor.ts` — exchange + `assertKeyKind` usage precedent
- `integrations/_runner.ts` — write-guard order, `parseCliArgs` flag semantics, credential-tolerant path
- `integrations/_internal/types.ts` — `IntegrationContext`, `IntegrationCommand`
- `integrations/_internal/profiles.ts` — `envValues` still populated for credential-tolerant commands
- `integrations/tests/portal.test.ts` — `createContext`/`exchangeFixture` patterns to mirror
- `integrations/tests/runner.test.ts` — `runIntegrationCli` fixture pattern
- `integrations/lens/shared.ts:170-200` — partner-key env resolution precedent
- `integrations/portal/README.md` — section to edit
- `/home/ivan/Work/infra/tamdoma/portal/workers/api/src/openapi.json` + `handlers/modules.ts` — response shapes (read-only reference)

## Interfaces

Consumed (exist, unchanged): `exchangePortalSession(ctx, apiKey, scopes): Promise<PortalExchangeResponse>`; `exchangePartnerSession(ctx, scopes)`; `assertKeyKind(exchange, kind)`; `portalRequestJson<T>(ctx, method, route, body?)`; `PortalApiError {code, status, message, body}`; `PortalExchangeResponse {token, kind, partnerId, clientId, grantedScopes, expiresAt}`.

Added: `readJsonInput(args)`, `requireArg(args, name)`, `PortalInputError {code}` in `commands/input.ts`; `PortalClientIdMissingError {code: 'PORTAL_CLIENT_ID_MISSING'}` in `pull-client-credentials.ts`; four command bodies replacing stubs.

## Checklist (file → criterion)

1. `integrations/portal/commands/input.ts` — `readJsonInput`, `requireArg`, `PortalInputError`. (criteria 3, 4; negative tests)
2. `integrations/portal/commands/pull-request-responses.ts` — `requireArg('request-id')` → client exchange + `assertKeyKind 'client'` → `GET /info-requests/{id}` → return body. (criteria 1, 5)
3. `integrations/portal/commands/pull-client-credentials.ts` — client exchange → `clientId` null check → `GET /clients/{clientId}/vault` → per-id `POST .../reveal` merge. (criteria 1, 2, 5)
4. `integrations/portal/commands/create-info-request.ts` — `readJsonInput` → `exchangePartnerSession(ctx, ['info-requests.write'])` → `POST /info-requests` → return body. (criteria 1, 3, 5)
5. `integrations/portal/commands/list-modules.ts` — `exchangePartnerSession(ctx, ['catalog.read'])` → `GET /modules` → optional `--expected-refs` diff → `{ok: true, modules, findings?}`. (criteria 1, 4, 5)
6. `integrations/tests/portal-pull.test.ts` — fixtures: per-command endpoint + `Bearer` token assertion with correct key kind (criterion 1); vault path uses session `clientId`, `clientId: null` fails typed with zero vault requests, no client-id arg (criterion 2); `create-info-request` via `runIntegrationCli` without ack flag rejects, zero fetch calls (criterion 3); `list-modules --expected-refs` reports each missing ref as WARN finding with `ok: true`, absent flag omits `findings` (criterion 4); error envelope → `PortalApiError` with `code` per command (criterion 5); missing `--request-id`/`--input`, unreadable file, invalid JSON, non-array `expected-refs`, missing partner env (standing mandatory-edge-case line).
7. `integrations/portal/README.md` — four command docs + stub count. (criterion 6)

## Verification

- `bun test integrations/tests/portal-pull.test.ts` — new fixtures pass.
- `bun run test:integrations` — note: `lens-closure-proof.test.ts` "canonical resolve" fails on this base (skeleton leaf reproduced it pre-existing on `228e92c24`); if it fails, confirm identical failure per `learnings/history/2026-09-12-verify-preexisting-failure-on-base.md`. All portal tests must pass.
- `bun run integrations:verify` — registry/docs checks.
- `bun run hooks:parity` and `bun run contracts:verify` — repo blocking checks.
- Manual smoke (artifact): `bun integrations/_runner.ts portal create-info-request --input <file>` without the ack flag exits 1 naming the flag — runner guard end-to-end.

## Open limitation

Each client-key invocation performs two `POST /v1/auth/token` exchanges (runner pre-exchange plus the command-local kind-asserting exchange). Forced by the skeleton: `exchangeAgentSession` never returns `kind`/`clientId`, and `_internal`/runner changes are excluded surfaces. Same limitation the sibling recorded; not worked around.

## Notes for review

- Design writes `[--credential-id <id>]...` (repeatable); `parseCliArgs` overwrites repeated flags, so the flag takes a comma-separated list instead. Mechanical deviation, recorded here.
- `GET /v1/modules` 200 has no declared OpenAPI schema; the `{modules: [...]}` envelope is taken from the portal handler source, not the spec.
