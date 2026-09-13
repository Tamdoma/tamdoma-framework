# Implementation brief: portal-push-commands

## 1. Goal

Real bodies for `push-report`, `push-update`, `push-resource` in `integrations/portal/commands/`, each reading a `--input <path>` JSON file and POSTing it unchanged to the portal under a client-key session. Implements plan.md D1–D8.

## 2. Acceptance criteria

1. Each command refuses dispatch without `--agent-acknowledged-write true` (runner write guard), proven by a `runIntegrationCli` fixture with a throwing fetch mock.
2. Per command, a mocked-fetch fixture asserts POST of the exact parsed file payload to `/v1/reports` | `/v1/updates` | `/v1/resources` with `authorization: Bearer <session token>` and that the command returns the portal's 201 body verbatim.
3. A portal 400 `{error:{code,message}}` surfaces as `PortalApiError` with matching `code`/`message`; proven through `runIntegrationCli` (a throw through the runner is its exit-1 path).
4. `push-resource` rejects `kind !== 'link'` with `PortalPushInputError` (`code: 'PORTAL_RESOURCE_KIND_UNSUPPORTED'`) before any request — zero fetch calls including the exchange.
5. An exchange returning `kind: 'partner'` fails with `PortalKeyKindError` before the POST.
6. `bun run test:integrations` and `bun run integrations:verify` pass (one pre-existing `lens-closure-proof` base failure excepted — see Known limitations); `README.md` documents the three commands, `--input` file shape by OpenAPI schema name, and the write flag.

## 3. Read-first

- `issues/open/portal-integration-bridge/portal-push-commands/plan.md` (registered checkout) — D1–D8
- `integrations/portal/shared.ts` — `exchangePortalSession`, `assertKeyKind`, `portalRequestJson`, `PortalApiError`
- `integrations/portal/commands/doctor.ts` — exchange + assertKeyKind precedent
- `integrations/tests/portal.test.ts` — `createContext`/`exchangeFixture` patterns
- `integrations/tests/runner.test.ts` — `runIntegrationCli` fixture pattern
- `integrations/lens/commands/closure-proof-input.ts` — typed input-resolution precedent
- `integrations/_runner.ts` — guard order; `integrations/_internal/types.ts` — context shape
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `integrations/portal/commands/push-input.ts` (new): `PortalPushInputError extends Error` with `readonly code: string`; `resolvePushInput(args: Record<string, string | boolean>): Promise<unknown>` — `--input` required (`PORTAL_INPUT_REQUIRED`), `path.resolve` + `fs.readFile` utf8 (`PORTAL_INPUT_UNREADABLE`), `JSON.parse` (`PORTAL_INPUT_INVALID_JSON`).
- `push-report.ts` / `push-update.ts` / `push-resource.ts`: replace stub. Order: `resolvePushInput` → (push-resource only: `kind === 'link'` guard) → `exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!)` → `assertKeyKind(exchange, 'client')` → `portalRequestJson({baseUrl: ctx.baseUrl!, basePath: ctx.basePath!, agentToken: exchange.token}, 'POST', route, payload)` → return parsed body.
- `integrations/tests/portal-push.test.ts` (new): fixtures per criteria 1–5 plus missing/unreadable/invalid-JSON `--input` negatives.
- `integrations/tests/portal.test.ts`: repoint the `portal stubs` test from `pushReport` to `pull-request-responses` (still stubbed).
- `integrations/portal/README.md`: document the three commands and fix the stale "seven operational commands are typed stubs" line to four.

Consumed, unchanged: `exchangePortalSession(ctx, apiKey, scopes): Promise<PortalExchangeResponse>`; `assertKeyKind(exchange, 'client')`; `portalRequestJson<T>(ctx: Pick<IntegrationContext,'baseUrl'|'basePath'|'agentToken'>, 'POST', route, body)`; `PortalApiError {code,status,message,body}`.

## 5. Do-not, reasons and exceptions

- Do not edit `integrations/_internal/*`, `_runner.ts`, `shared.ts`, `index.ts`, or `config.yaml` — excluded surfaces owned by the skeleton leaf; the runner's missing `kind` is a recorded limitation, not a defect to fix here.
- Do not add `ok: true` or wrap the portal body — criterion 2 requires the 201 body verbatim.
- Do not re-validate payload fields locally — the portal 400 envelope is the validator (design); only readability, JSON parse, and the `kind: link` guard are local.
- Do not use `ctx.agentToken` for the POST — the command's own asserted exchange token is used so the kind assertion covers the token actually sent.
- Do not touch pull/partner command stubs beyond the one-line test repoint — sibling leaf `portal-pull-and-catalog` owns them.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions stand for the reasons given.

## 6. Ordered steps

1. Write `portal-push.test.ts` fixtures first (red): write-guard refusal; three 201 cases; runner-level 400; kind-guard; partner-kind; input negatives. Run, confirm red on stub `PORTAL_COMMAND_NOT_IMPLEMENTED`. (criteria 1–5)
2. `commands/push-input.ts`. (criteria 3, 4)
3. `push-report.ts`, `push-update.ts`, `push-resource.ts`. (criteria 2–5)
4. Repoint `portal.test.ts` stub test to `pull-request-responses`; run `bun test integrations/tests/portal.test.ts integrations/tests/portal-push.test.ts` — green.
5. `README.md` edits. (criterion 6)
6. Smoke artifact: `PORTAL_CLIENT_API_KEY_PROD=dummy bun integrations/_runner.ts portal push-report --input /tmp/x.json` (no ack flag) exits 1 naming `--agent-acknowledged-write true`; save output under `.temp/`.

Advisory size: ~6 files, under ~30 turns.

## 7. Commands

Changed tests: `bun test integrations/tests/portal-push.test.ts integrations/tests/portal.test.ts`
(Leaf `test_changed` resolves to repo-wide parity/contracts which do not exercise these files; the targeted suite above is the real changed-test runner. `AKROGON_BASE=a06ed8d50d1bbd5dbc34d6e13bbc614b987c881a` applies to B's own check runs.)

## 8. Done-when, evidence and report

All criteria evidenced by pasted command results; smoke output saved under `.temp/` and its path reported. Limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
