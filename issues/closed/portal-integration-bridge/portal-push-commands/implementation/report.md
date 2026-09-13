# Implementation report: portal-push-commands

## Changed files and reasons

- `integrations/portal/commands/push-input.ts` (new) — `PortalPushInputError` (`code` field) + `resolvePushInput`: `--input` required (`PORTAL_INPUT_REQUIRED`), `path.resolve` + `fs.readFile` utf8 (`PORTAL_INPUT_UNREADABLE`), `JSON.parse` (`PORTAL_INPUT_INVALID_JSON`). (D2)
- `integrations/portal/commands/push-report.ts` — real body: `resolvePushInput` → `exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!)` → `assertKeyKind(exchange, 'client')` → `POST /reports` with `agentToken: exchange.token` → returns portal body verbatim. (D1, D4)
- `integrations/portal/commands/push-update.ts` — same shape → `POST /updates`.
- `integrations/portal/commands/push-resource.ts` — same + `kind === 'link'` guard (`PORTAL_RESOURCE_KIND_UNSUPPORTED`) before the exchange → `POST /resources`. Null-safe: `payload?.kind` so a JSON `null` input gets the typed error, not a TypeError (B repair).
- `integrations/tests/portal-push.test.ts` (new) — fixtures for criteria 1–5 plus missing/unreadable/invalid-JSON/null `--input` negatives. (D5)
- `integrations/tests/portal.test.ts` — repointed the `portal stubs` test from `pushReport` to `pull-request-responses` (still stubbed).
- `integrations/portal/README.md` — documented the three push commands (`--input` file, OpenAPI schema names `ReportEnvelope`/`UpdateInput`/`LinkResourceInput`, write flag, `PortalApiError` surfacing); fixed stub count seven → four. (D8)

## Tests run

- Red (before command bodies): `bun test integrations/tests/portal-push.test.ts` → 3 pass, 9 fail, all `PORTAL_COMMAND_NOT_IMPLEMENTED` from stubs.
- Green: `bun test integrations/tests/portal-push.test.ts integrations/tests/portal.test.ts` → 24 pass, 0 fail.
- `bun run test:integrations` → 241 pass, 1 fail: `lens-closure-proof.test.ts` "canonical resolve" — the recorded pre-existing base failure (`integration-write-non-canonical` hook rejecting `handoff.subroutines`), identical signature to `learnings/history/2026-09-12-verify-preexisting-failure-on-base.md`; the diff touches no lens/hook files.
- `bun run integrations:verify` → `integrations: ok`.
- `AKROGON_BASE=a06ed8d50d1bbd5dbc34d6e13bbc614b987c881a bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- Smoke artifact: `PORTAL_CLIENT_API_KEY_PROD=dummy bun integrations/_runner.ts portal push-report --input /tmp/portal-push-smoke-input.json` → exit 1, `Command "push-report" requires --agent-acknowledged-write true`; saved at `.temp/push-report-guard-smoke.txt`.

## Known limitations

- Each push invocation performs two `POST /v1/auth/token` exchanges (runner pre-exchange + command-local kind-asserting exchange). Forced by the skeleton: `exchangeAgentSession` drops `kind`, and `_internal`/runner are excluded surfaces. Recorded in plan as open limitation.
- `bun run test:integrations` carries the one pre-existing `lens-closure-proof` base failure noted above.

## Unverified criteria

None. Criteria 1–5 covered by fixtures (write-guard refusal per command via `runIntegrationCli` with throwing fetch; per-command 201 asserting exact payload, route, `Bearer client-session-token`, verbatim body; runner-level 400 → `PortalApiError` with matching `code`/`message`; `kind: 'file'` and JSON `null` → `PORTAL_RESOURCE_KIND_UNSUPPORTED` with zero fetch calls; `kind: 'partner'` exchange → `PortalKeyKindError` before the POST). Criterion 6 evidenced by suite runs and README diff.
