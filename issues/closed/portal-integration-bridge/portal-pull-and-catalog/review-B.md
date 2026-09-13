# Review B: portal-pull-and-catalog

Base: `adc714582392f20aba4bab4e66f5b6af00ce59f6` · Reviewed head: `d243dbb3b` · Debate off (`debate: "no"`), no positions/rebuttals expected.

## Criteria check

1. **Bearer token + key kind per command** — client commands run `exchangePortalSession` + `assertKeyKind 'client'` and send `Bearer <exchange.token>`; partner commands run `exchangePartnerSession` (asserts `kind: partner` internally) with scopes `info-requests.write` / `catalog.read`. Fixtures assert exact URL, method, `authorization` header, and exchange body `apiKey: 'partner-key'`; wrong-kind fixtures prove rejection before the endpoint request. Met.
2. **No client-id arg; session `clientId`; null fails typed** — `pull-client-credentials` reads `exchange.clientId` only; `PortalClientIdMissingError` (`PORTAL_CLIENT_ID_MISSING`) throws after the exchange with zero vault requests (fixture asserts request count 1). Met.
3. **Write guard** — `create-info-request` is in `writeCommands`; the `runIntegrationCli` fixture rejects naming `--agent-acknowledged-write` with a throwing fetch mock proving zero requests. Met.
4. **`list-modules --expected-refs`** — unmatched refs produce `{severity:'WARN', code:'MODULE_REF_UNMATCHED'}` findings with `ok: true` (runner exits 0); without the flag the `findings` key is absent (fixture asserts `not.toHaveProperty`). Met.
5. **Error envelope → `PortalApiError` with `code`** — one fixture per command asserting `code` and `status`. Met.
6. **Checks + README** — `test:integrations` 250 pass / 1 fail (`lens-closure-proof` canonical-resolve, reproduced identical on clean base `adc71458` during implement — pre-existing); `integrations:verify` ok; `hooks:parity` 36 pass; `contracts:verify` ok. README documents args, endpoints, key kinds, scopes; stub count corrected to three (push commands still stubs — accurate in this worktree and after either merge order). Met.

## Findings

- **Nit 1** — `pull-client-credentials` reveals a `--credential-id` not present in the vault list, then silently drops the value (merge maps over listed entries only). The server-side audited reveal still happened but the caller sees nothing. Minor; the common path (listed ids) is correct.
- **Nit 2** — `list-modules` duplicates the read-file/JSON-parse block from `commands/input.ts` as `readExpectedRefs` because `readJsonInput` is hardcoded to `--input`. ~20 lines; parameterizing the flag name would deduplicate but isn't required for correctness.

## Verification evidence

- `bun test integrations/tests/portal-pull.test.ts`: 22 pass (red confirmed before green by workers).
- `bun run test:integrations`: 250 pass, 1 fail — `lens-closure-proof.test.ts`, reproduced on clean base; unrelated to this diff (portal-only changes).
- `bun run integrations:verify`: `integrations: ok`.
- `bun run hooks:parity`: 36 pass. `bun run contracts:verify`: ok (pre-existing warnings).
- No `AREA.md` files in the diff; reference-index pointer (`integrations/docs/README.md`) unchanged and still accurate.
- Known limitation carried from plan: two `/v1/auth/token` exchanges per client-key invocation (runner pre-exchange drops `kind`/`clientId`; `_internal`/runner are excluded surfaces). Recorded in plan, not a defect.

## Verdict

`nits` — all done-criteria met with fixture evidence; two non-blocking observations recorded.
