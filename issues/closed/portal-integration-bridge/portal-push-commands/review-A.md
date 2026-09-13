# Review A: portal-push-commands

- Base: `a06ed8d50d1bbd5dbc34d6e13bbc614b987c881a`
- Reviewed head: `2872a02af` (`feat(portal-push-commands): real push-report/push-update/push-resource bodies with client-key exchange`)
- Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.
- AREA.md files in diff: none — area path check not applicable.

## Criteria check

1. Write guard — `runIntegrationCli(['portal', <cmd>, '--input', f])` without the ack flag rejects naming `--agent-acknowledged-write true`, throwing fetch mock proves zero requests. Guard order verified in `_runner.ts`: `assertWriteAcknowledgement` fires inside `buildCommandContext` before `prepareCommand`'s exchange. PASS.
2. Per-command 201 — fixtures assert exact parsed file payload POSTed to `/v1/reports|/v1/updates|/v1/resources`, `authorization: Bearer client-session-token` (the command-local exchange token, per D1), and verbatim body return (`portalRequestJson` returns `response.json()`). PASS.
3. 400 envelope — runner-level fixture: `PortalApiError` with `code: 'REPORT_INVALID'`, `status: 400`, message containing portal message; two exchanges + one POST recorded, matching the recorded double-exchange limitation. PASS.
4. `kind !== 'link'` — `push-resource` guard sits before `exchangePortalSession`; `kind: 'file'` and JSON `null` both throw `PortalPushInputError` `PORTAL_RESOURCE_KIND_UNSUPPORTED` with zero fetch calls. PASS.
5. Partner-kind exchange — `assertKeyKind` throws `PortalKeyKindError`; only the exchange request recorded, no POST. PASS.
6. `test:integrations` — 1 fail reproduced: `lens-closure-proof.test.ts` "canonical resolve", identical signature to `learnings/history/2026-09-12-verify-preexisting-failure-on-base.md`; diff touches no lens/hook files. `integrations:verify` → ok. README documents `--input`, OpenAPI schema names, write flag, `PortalApiError`; stub count corrected seven → four (verified: `pull-request-responses`, `pull-client-credentials`, `list-modules`, `create-info-request` remain stubs). PASS.

## Verification run (this slot)

- `bun test integrations/tests/portal-push.test.ts integrations/tests/portal.test.ts` — 24 pass, 0 fail.
- `AKROGON_BASE=a06ed8d5… bun run hooks:parity` — 36 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run integrations:verify` — `integrations: ok`.
- `bun test integrations/tests/lens-closure-proof.test.ts` — 51 pass, 1 fail (pre-existing, confirmed above).
- Smoke artifact `.temp/push-report-guard-smoke.txt` exists: `Command "push-report" requires --agent-acknowledged-write true`.

## Contract check

- `exchangePortalSession(ctx, apiKey, scopes)`, `assertKeyKind(exchange, 'client')`, `portalRequestJson(ctx, 'POST', route, body)`, `PortalApiError {code,status,message,body}`, `PortalKeyKindError` — all match `shared.ts` live signatures.
- `portal.test.ts` repoint targets `pull-request-responses`, still `notImplementedCommand` — suite stays green.
- Excluded surfaces (`_internal/*`, `_runner.ts`, `shared.ts`, `index.ts`, `config.yaml`) untouched.
- No `ok` field added, no local schema re-validation, `ctx.agentToken` not used for POST — do-not list honored.

## Findings

None. The double `POST /v1/auth/token` per invocation is a plan-recorded limitation forced by excluded surfaces, not a defect.

## Verdict

ready

## Merge evidence (slot A)

- Rebased `2872a02af` → `5ca6ba203` onto `origin/main` `cfd5029ca` cleanly (1/1, no conflicts).
- `AKROGON_BASE` refreshed to `cfd5029ca21fc0681076b438ac56f8f443f2d183`.
- `bun run hooks:parity` — 36 pass, 0 fail (run twice: plain and with refreshed `AKROGON_BASE`).
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run hooks:selftest` — 1455 pass, 0 fail.
- All configured `checks` (parity, contracts, test, test_changed, selftest) green; `advisory` list empty.
