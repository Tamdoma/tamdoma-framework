# Sub-brief 2: partner-key commands + README

## 1. Goal

Implement `create-info-request` and `list-modules` (partner key exchanged inside the command), their fixtures appended to `portal-pull.test.ts`, and the README command section. Plan D5, D6, D8.

## 2. Acceptance criteria

1. `create-info-request --input <path>` reads the JSON file, calls `exchangePartnerSession(ctx, ['info-requests.write'])` (asserts `kind: partner` internally), POSTs the parsed body verbatim to `/v1/info-requests` with `Bearer <exchange.token>`, returns the response body. Fixture asserts the exchange used the partner env key, the POST body equals the file contents, and the bearer token is the partner session token.
2. `create-info-request` refuses without `--agent-acknowledged-write true`: `runIntegrationCli(['portal','create-info-request','--input',file], {cwd: repoRoot, ambientEnv: {PORTAL_PARTNER_API_KEY_PROD:'k', PORTAL_CLIENT_API_KEY_PROD:'c'}})` rejects naming the flag, with a throwing fetch mock proving zero requests (guard fires before any exchange).
3. `list-modules` calls `exchangePartnerSession(ctx, ['catalog.read'])`, GETs `/v1/modules`, returns `{ok: true, modules}` where `modules` is the `modules` array from the response envelope. Without `--expected-refs` the result has no `findings` key.
4. `list-modules --expected-refs <path>` (JSON string array file) adds `findings`: one `{severity:'WARN', code:'MODULE_REF_UNMATCHED', externalRef, message}` per expected ref absent from `modules[].externalRef`; `ok` stays `true` (runner exits 0). Fixture asserts a missing ref appears as WARN and a present ref does not.
5. Portal error envelope surfaces as `PortalApiError` with its `code` — one fixture per command.
6. Negative fixtures: missing `--input` → `PORTAL_INPUT_REQUIRED`; invalid JSON file → `PORTAL_INPUT_INVALID_JSON`; `--expected-refs` file not a string array → `PortalInputError`; missing partner env var → error naming `PORTAL_PARTNER_API_KEY_PROD`; exchange `kind: 'client'` → `PortalKeyKindError`.
7. README: rewrite the four command bullets with args, endpoints, key kind and scopes; fix "seven operational commands are typed stubs" to three (push commands still stubs). No other sections move.

## 3. Read-first

- `integrations/portal/shared.ts` — `exchangePartnerSession`, `portalRequestJson`, `PortalApiError`
- `integrations/portal/commands/input.ts` — `readJsonInput`, `requireArg`, `PortalInputError` (from sub-brief 1)
- `integrations/portal/index.ts` — `writeCommands`/`credentialTolerantCommands` already correct
- `integrations/_runner.ts` — `assertWriteAcknowledgement`, `runIntegrationCli` signature
- `integrations/tests/portal-pull.test.ts` — existing fixtures to extend (sub-brief 1 output)
- `integrations/tests/runner.test.ts` — `runIntegrationCli` fixture pattern
- `integrations/portal/README.md` — section to edit
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and interfaces

- `integrations/portal/commands/create-info-request.ts` — replace stub: `readJsonInput(args)` → `exchangePartnerSession(ctx, ['info-requests.write'])` → `portalRequestJson({baseUrl, basePath, agentToken: exchange.token}, 'POST', '/info-requests', body)` → return body.
- `integrations/portal/commands/list-modules.ts` — replace stub: `exchangePartnerSession(ctx, ['catalog.read'])` → `GET /modules` → `{ok: true, modules: body.modules}`; optional `--expected-refs` via `readJsonInput`-style read of that path (JSON string array, else `PortalInputError`) → `findings` array of WARN entries for refs not in `modules[].externalRef`.
- `integrations/tests/portal-pull.test.ts` — append fixtures for criteria 1–6.
- `integrations/portal/README.md` — criterion 7.

## 5. Do-not

- Do not touch `integrations/_internal/`, `_runner.ts`, `shared.ts`, `index.ts`, `portal.test.ts` — excluded or owned elsewhere.
- Do not add a write-guard inside the command — the runner's `writeCommands` already refuses; the fixture proves it through `runIntegrationCli`.
- Do not fail on unmatched refs — WARN findings with `ok: true`, exit 0.
- Do not re-validate the input file against the OpenAPI schema — portal 400 is the validator.
- Do not modify sub-brief 1's command files.
- Mismatch → return evidence to B; exception is a revised brief.

## 6. Ordered steps

1. Append fixtures for criteria 1–6 to `portal-pull.test.ts` (red — stubs throw `PORTAL_COMMAND_NOT_IMPLEMENTED`).
2. `create-info-request.ts` (criteria 1, 2).
3. `list-modules.ts` (criteria 3, 4).
4. `README.md` (criterion 7).
5. Green run + changed-test command.

Advisory: ~4 files, under 20 turns.

## 7. Commands

- `bun test integrations/tests/portal-pull.test.ts` (red then green evidence)
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=adc714582392f20aba4bab4e66f5b6af00ce59f6`

## 8. Done-when

Criteria 1–7 verified with pasted output; stubs replaced; no excluded file touched.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
