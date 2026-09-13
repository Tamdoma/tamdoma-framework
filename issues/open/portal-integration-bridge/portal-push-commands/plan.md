# Plan: portal-push-commands

Debate off (`debate: "no"`); synthesized directly from brief and locked design. Dependency `portal-skeleton-doctor` is merged; its surfaces are live in this worktree.

## Decisions

- **D1 — Command-local client exchange, own token for the POST.** Each push command resolves its input, then calls `exchangePortalSession(ctx, ctx.apiKey!, ctx.requiredScopes!)` + `assertKeyKind(exchange, 'client')`, then POSTs with `agentToken: exchange.token`. The runner also pre-exchanges (push commands are not credential-tolerant), but `exchangeAgentSession` drops `kind`/`clientId`, so the kind assertion is only meaningful on a command-local exchange — this is the skeleton plan's recorded inheritance ("commands needing them must exchange via `exchangePortalSession` themselves"). Using the asserted token for the POST keeps the assertion honest; `ctx.agentToken` is ignored. `_internal` and the runner stay untouched (excluded surface).

- **D2 — Input handling in one helper, `commands/push-input.ts`.** New file (lens `commands/closure-proof-input.ts` precedent: helpers may live under `commands/`). `resolvePushInput(args)` reads `--input <path>` (required, `path.resolve`), `fs.readFile` utf8, `JSON.parse`, returns the parsed value. Failures throw `PortalPushInputError` (one class, `code` field): `PORTAL_INPUT_REQUIRED`, `PORTAL_INPUT_UNREADABLE`, `PORTAL_INPUT_INVALID_JSON`. No schema re-validation — the portal 400 envelope is the validator (design).

- **D3 — `push-resource` kind guard before any request.** After parse, before the exchange: `payload.kind !== 'link'` throws `PortalPushInputError` with code `PORTAL_RESOURCE_KIND_UNSUPPORTED` naming the received kind. Satisfies criterion 4's "before any request" literally — no exchange, no POST.

- **D4 — Endpoints and result shape.** `portalRequestJson({baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken: exchange.token}, 'POST', route, payload)` with routes `/reports`, `/updates`, `/resources` (helper joins `basePath` `/v1`). Command returns the parsed portal body verbatim — criterion 2 says "returns the portal's 201 body"; no `ok` field is added.

- **D5 — Fixtures in a new `integrations/tests/portal-push.test.ts`.** Sibling leaf owns `portal-pull.test.ts`; a separate file keeps both diffs clean. `portal.test.ts` is still edited once: its stub test asserts `pushReport` throws `PORTAL_COMMAND_NOT_IMPLEMENTED`, which becomes false — repoint it at `pull-request-responses` (still stubbed; the pull leaf owns that command's eventual flip).

- **D6 — Write-guard fixture through `runIntegrationCli`.** `runIntegrationCli(['portal','push-report'], {cwd: repoRoot, ambientEnv: {PORTAL_CLIENT_API_KEY_PROD: 'key'}})` rejects with `--agent-acknowledged-write true`; a throwing fetch mock proves zero requests. `ambientEnv` supplies the key so profile resolution passes and the guard itself is what fires (guard runs before the runner exchange).

- **D7 — 400 fixture through `runIntegrationCli`.** One runner-level test (`push-report`): fetch mock serves `/v1/auth/token` (`kind: 'client'`, twice — runner + command exchange) then `/v1/reports` → 400 `{error:{code,message}}`. Assert rejection is `PortalApiError` with matching `code`/`message`; a throw through `runIntegrationCli` is the runner's exit-1 path (runner.test.ts precedent), satisfying "exits non-zero".

- **D8 — README scope.** Rewrite the three push command bullets ( `--input <path>` JSON file, payload schema names `ReportEnvelope`/`UpdateInput`/`LinkResourceInput` per portal OpenAPI, `--agent-acknowledged-write true` requirement, `PortalApiError` surfacing) and fix the stale "seven operational commands are typed stubs" line to four. No other sections move; the sibling leaf owns the pull/partner bullets.

## Read-first

- `integrations/portal/shared.ts` — `exchangePortalSession`, `assertKeyKind`/`PortalKeyKindError`, `portalRequestJson`, `PortalApiError`, `PortalExchangeResponse`
- `integrations/portal/index.ts` — module contract; `writeCommands` already lists all three
- `integrations/portal/commands/doctor.ts` — exchange + `assertKeyKind` usage precedent
- `integrations/_runner.ts` — write guard order, context build, runner exchange
- `integrations/_internal/types.ts` — `IntegrationContext`, `IntegrationCommand`
- `integrations/tests/portal.test.ts` — `createContext`/`exchangeFixture` patterns to mirror
- `integrations/tests/runner.test.ts` — `runIntegrationCli` fixture pattern
- `integrations/lens/commands/closure-proof-input.ts` — typed input-resolution precedent
- `integrations/portal/README.md` — section to edit

## Interfaces

Consumed (exist, unchanged): `exchangePortalSession(ctx, apiKey, scopes): Promise<PortalExchangeResponse>`; `assertKeyKind(exchange, 'client')`; `portalRequestJson<T>(ctx, 'POST', route, body): Promise<T>`; `PortalApiError {code, status, message, body}`.

Added: `resolvePushInput(args): Promise<unknown>` and `PortalPushInputError {code}` in `commands/push-input.ts`; three command bodies replacing stubs.

## Checklist (file → criterion)

1. `integrations/portal/commands/push-input.ts` — helper + `PortalPushInputError`. (criteria 3, 4)
2. `integrations/portal/commands/push-report.ts` — `resolvePushInput` → exchange + `assertKeyKind 'client'` → `POST /reports` → return body. (criteria 2, 3, 5)
3. `integrations/portal/commands/push-update.ts` — same shape → `POST /updates`. (criterion 2)
4. `integrations/portal/commands/push-resource.ts` — same + `kind === 'link'` guard pre-exchange → `POST /resources`. (criteria 2, 4)
5. `integrations/tests/portal-push.test.ts` — fixtures: write-guard refusal via runner (criterion 1); per-command 201 asserting exact file payload, endpoint, `Bearer` token, returned body (criterion 2); runner-level 400 → `PortalApiError` code/message (criterion 3); `kind: 'file'` → typed error with zero fetch calls (criterion 4); exchange `kind: 'partner'` → `PortalKeyKindError`, no POST (criterion 5); missing/unreadable/invalid-JSON `--input` negatives (standing mandatory-edge-case line).
6. `integrations/tests/portal.test.ts` — repoint stub test to `pull-request-responses`. (keeps suite green)
7. `integrations/portal/README.md` — push command docs + stub count. (criterion 6)

## Verification

- `bun test integrations/tests/portal-push.test.ts` — new fixtures pass.
- `bun run test:integrations` — note: `lens-closure-proof.test.ts` "canonical resolve" fails on this base (reproduced pre-change; skeleton leaf recorded it as pre-existing on `228e92c24`). If it fails, confirm identical failure is unrelated per `learnings/history/2026-09-12-verify-preexisting-failure-on-base.md`; all portal tests must pass.
- `bun run integrations:verify` — registry/docs checks.
- `bun run hooks:parity` and `bun run contracts:verify` — repo blocking checks.
- Manual smoke (artifact): `bun integrations/_runner.ts portal push-report --input <file>` without the ack flag exits 1 naming the flag — runner guard end-to-end.

## Open limitation

Each push invocation performs two `POST /v1/auth/token` exchanges (runner pre-exchange plus the command-local kind-asserting exchange). Forced by the skeleton: `exchangeAgentSession` never returns `kind`, and `_internal`/runner changes are excluded surfaces. Recorded for review, not worked around.

## Notes for review

- Design line "the runner supplies the client-key session" is honored for credential gating, but the session used for the POST is the command's own asserted exchange — the runner's token carries no assertable `kind`. Deviation is mechanical, not behavioral.
