# Review B: portal-push-commands

Base: `a06ed8d50d1bbd5dbc34d6e13bbc614b987c881a` · Reviewed head: `2872a02af68ee542b2db430f5795977367509341`

## Criteria check

1. **Write guard** — per-command `runIntegrationCli` fixtures without the ack flag reject naming `--agent-acknowledged-write true`, with a throwing fetch proving zero requests. Met.
2. **201 POSTs** — per-command fixtures assert exact parsed file payload, route (`/v1/reports|updates|resources`), `Bearer client-session-token`, and verbatim returned body. Met.
3. **400 envelope** — runner-level fixture: `PortalApiError` with `code: 'REPORT_INVALID'`, `status: 400`, message containing the envelope message; a throw through `runIntegrationCli` is the runner's exit-1 path. Met.
4. **kind guard** — `kind: 'file'` and JSON `null` both raise `PORTAL_RESOURCE_KIND_UNSUPPORTED` with zero fetch calls; guard precedes the exchange. Met.
5. **Partner kind** — exchange returning `kind: 'partner'` throws `PortalKeyKindError`; only the exchange request was made. Met.
6. **Suites + README** — `test:integrations` 241/242 (sole failure is the recorded pre-existing `lens-closure-proof` base failure, unrelated files); `integrations:verify` ok; `hooks:parity` 36/0; `contracts:verify` ok. README documents the three commands, `--input` shape by OpenAPI schema names, and the write flag. Met.

## Findings

None. The double `/auth/token` exchange per invocation is a recorded plan limitation forced by excluded `_internal` surfaces, not a defect introduced here. Tests mock only the fetch boundary; no mocks of the unit under test, no wording assertions. `portal.test.ts` stub repoint to `pull-request-responses` is correct and minimal. No `AREA.md` in the diff.

## Verdict

ready
