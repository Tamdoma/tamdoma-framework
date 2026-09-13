# Implementation brief: portal-pull-and-catalog

## 1. Goal

Real bodies for four portal commands in `integrations/portal/commands/` replacing stubs: `pull-request-responses`, `pull-client-credentials` (client key), `create-info-request`, `list-modules` (partner key, exchanged inside the command). Plan decisions D1–D8.

## 2. Acceptance criteria

1. Each command calls its endpoint with the right bearer token; partner commands exchange `partner_api_key_env` and assert `kind: partner`, client commands assert `kind: client`.
2. `pull-client-credentials` takes no client-id argument; vault path uses the session's `clientId`; `clientId: null` fails typed before any vault request.
3. `create-info-request` refuses without `--agent-acknowledged-write true` (runner guard, fixture-proven).
4. `list-modules --expected-refs <path>` reports each missing ref as a WARN finding, exits 0; without it, lists modules only.
5. Portal error envelope surfaces as `PortalApiError` with its `code` per command.
6. `bun run test:integrations` and `bun run integrations:verify` pass; README documents the four commands, scopes, and key kinds.

## 3. Read-first

- `integrations/portal/shared.ts` — `exchangePortalSession`, `exchangePartnerSession`, `assertKeyKind`, `portalRequestJson`, `PortalApiError`, `PortalExchangeResponse`
- `integrations/portal/index.ts` — `writeCommands`, `credentialTolerantCommands` already correct
- `integrations/portal/commands/doctor.ts` — exchange + `assertKeyKind` precedent
- `integrations/_runner.ts` — write-guard order, `parseCliArgs` flag semantics
- `integrations/_internal/types.ts` — `IntegrationContext`, `IntegrationCommand`
- `integrations/tests/portal.test.ts` — `createContext`/`exchangeFixture` patterns
- `integrations/tests/runner.test.ts` — `runIntegrationCli` fixture pattern
- `integrations/portal/README.md` — section to edit
- `ponytail.md` in this skill folder

## 4. Change list and interfaces

- New `integrations/portal/commands/input.ts`: `readJsonInput(args)`, `requireArg(args, name)`, `PortalInputError {code}` (`PORTAL_INPUT_REQUIRED`, `PORTAL_INPUT_UNREADABLE`, `PORTAL_INPUT_INVALID_JSON`, `PORTAL_ARG_REQUIRED`).
- `pull-request-responses.ts`: `requireArg('request-id')` → client exchange + `assertKeyKind 'client'` → `GET /info-requests/{id}` → return body verbatim.
- `pull-client-credentials.ts`: client exchange → `clientId` null → `PortalClientIdMissingError` (`PORTAL_CLIENT_ID_MISSING`) → `GET /clients/{clientId}/vault` → comma-separated `--credential-id` → `POST .../reveal` per id, merge `value` onto listed entries. Values only in result, never artifactDir.
- `create-info-request.ts`: `readJsonInput` → `exchangePartnerSession(ctx, ['info-requests.write'])` → `POST /info-requests` → return body.
- `list-modules.ts`: `exchangePartnerSession(ctx, ['catalog.read'])` → `GET /modules` → `{ok: true, modules}`; `--expected-refs` JSON string array → `findings` of `{severity:'WARN', code:'MODULE_REF_UNMATCHED', externalRef, message}` for missing refs; `ok` stays `true`.
- New `integrations/tests/portal-pull.test.ts` — all fixtures.
- `integrations/portal/README.md` — four command bullets + stub count 7→3.

## 5. Do-not

- Do not touch `integrations/_internal/`, `_runner.ts`, or `shared.ts` — excluded surfaces; the command-local exchange exists precisely because the runner drops `kind`/`clientId`.
- Do not add a client-id flag — design forbids it; `clientId` comes from the exchange only.
- Do not fetch `/v1/info-request-uploads/{uploadId}` — uploads stay references.
- Do not re-validate payloads against the OpenAPI schema — the portal 400 envelope is the validator.
- Do not edit `portal.test.ts` — its stub test still passes (push commands remain stubs).
- Do not write revealed credential values to `artifactDir` or any file.
- Mismatch → return evidence to B, don't change scope; exception is a revised brief.

## 6. Ordered steps

Two sequential units, each its own sub-brief:

- `brief-1.md`: `commands/input.ts`, `pull-request-responses.ts`, `pull-client-credentials.ts` + their fixtures. (~4 files)
- `brief-2.md`: `create-info-request.ts`, `list-modules.ts` + their fixtures + README. (~4 files)

## 7. Commands

Changed-test command (workers): `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=adc714582392f20aba4bab4e66f5b6af00ce59f6`, plus targeted `bun test integrations/tests/portal-pull.test.ts` for red/green evidence.

B runs after the last unit: `bun run test:integrations`, `bun run integrations:verify`, `bun run hooks:parity`, `bun run contracts:verify`.

## 8. Done-when

All six criteria verified with pasted command output; commit on the leaf branch; worktree clean of `issues/` artifacts.

Changed files and reasons: `commands/input.ts` (new: `PortalInputError`, `requireArg`, `readJsonInput`); `pull-request-responses.ts`, `pull-client-credentials.ts`, `create-info-request.ts`, `list-modules.ts` (stubs replaced per D1–D6); `tests/portal-pull.test.ts` (new, 22 fixtures); `portal/README.md` (four command docs, stub count 7→3). Committed `d243dbb3` on `portal-pull-and-catalog`.
Tests run: `bun test integrations/tests/portal-pull.test.ts` 22 pass; `bun run test:integrations` 250 pass / 1 fail — `lens-closure-proof` canonical-resolve, reproduced identical on clean base `adc71458` (pre-existing); `bun run integrations:verify` ok; `bun run hooks:parity` 36 pass; `bun run contracts:verify` ok (pre-existing warnings).
Known limitations: two `POST /v1/auth/token` exchanges per client-key invocation (runner pre-exchange + command-local kind-asserting exchange; `_internal`/runner excluded). `--credential-id` is comma-separated, not repeatable (parser overwrites repeated flags). `list-modules` reads `--expected-refs` with a local helper duplicating `input.ts` read logic (flag name differs).
Unverified criteria: none.

## Repair (check.fix, round 1)

Finding: post-rebase onto `247b6640f`, sibling `portal-push-commands` had repointed `portal.test.ts`'s `portal stubs` test to `pullRequestResponses`; with all seven commands implemented the premise is dead. Repair: deleted the obsolete describe block and its two unused imports (`pullRequestResponses`, `PortalCommandNotImplementedError`). Before `1ca983c0d` (failing: `PortalInputError` where `PORTAL_COMMAND_NOT_IMPLEMENTED` expected), after `4f6ad8e8`.
Tests run: `bun test integrations/tests/portal.test.ts integrations/tests/portal-pull.test.ts` 32 pass; `bun run test:integrations` 262 pass / 1 fail (same pre-existing `lens-closure-proof`); `integrations:verify` ok; `hooks:parity` 36 pass; `contracts:verify` ok; `hooks:selftest` 1455 pass.
