# Review B: portal-skeleton-doctor

Base: `228e92c2478fded235379c785f15a60e18e06b0d` · Reviewed head: `26d5b4680`

## Scope reviewed

Full diff: `integrations/portal/` (config, shared, doctor, 7 stubs, index, README), `integrations/tests/portal.test.ts`, `.env.example`, env-index collector trio, `integration-contract.md` line 31. No `AREA.md` files in the diff.

## Verification evidence

- `bun test integrations/tests/portal.test.ts` — 11 pass, 0 fail (rerun by reviewer).
- `bun run integrations:verify` — `integrations: ok`.
- `bun run validators:verify-secret-env-index` — self-test ok + verifier ok.
- `bun run integration portal doctor` (both env vars unset) — exit 1, JSON shows config ok, env naming both vars, schema ok (live apiVersion v1), both sessions skipped, `ok: false`.
- `bun run test:integrations` — 228 pass, 1 fail: `lens-closure-proof.test.ts` reproduced on clean base via stash — pre-existing, unrelated.
- `AKROGON_BASE=228e92c2… bun run hooks:parity` — 35 pass. `bun run contracts:verify` — ok (pre-existing warnings).
- `grep -riE 'tamdoma|kadmeon' integrations/portal/` — only the `config.yaml` base URL line.

## Criteria check

1. `integrations:verify` passes with portal present — verified.
2. Doctor no-creds output matches the criterion exactly — verified live.
3. Test file covers all four required cases (exact payload, partner exchange at `/v1/auth/token`, typed `PORTAL_KEY_KIND_MISMATCH` naming both kinds, stub `PORTAL_COMMAND_NOT_IMPLEMENTED`) plus doctor and hygiene scan. Mocks are at the fetch boundary only.
4. Env-index verifier reports and accepts both rows — verified.
5. `test:integrations` green for portal files; the single failure is pre-existing on base. Product-name scan enforced by a real test.

## Findings

### Nits

- **N1 — Exchange request can carry a stale bearer.** `exchangePortalSession` passes the whole `ctx` into `portalRequestJson`, which adds `authorization: Bearer <ctx.agentToken>` when set. In this leaf the path is unreachable with a token (doctor is credential-tolerant; stubs throw before exchanging), so no wrong behavior ships. But the sibling leaves' client-key commands are non-tolerant — the runner sets `ctx.agentToken`, and a command calling `exchangePortalSession` to obtain `clientId` would send the old client token while exchanging. Lens's `exchangeAgentSession` sends no bearer on exchange. One-line fix when needed: pass `{baseUrl: ctx.baseUrl, basePath: ctx.basePath}` instead of `ctx`.

## Deviations noted (from plan, for the record)

- `env_file: .env` on the prod profile (plan D1) — required for doctor to see `.env`-held keys; justified.
- `exchangePortalSession` replaces `exchangeAgentSession` (plan D2) — forced: the internal helper never returns `kind`/`clientId` and `_internal` changes are excluded.
- Env-index collectors now include `planned` configs (plan D7) — forced by criterion 4; self-test pins and contract doc updated consistently.

## Verdict

`nits` — all done-criteria verified with command evidence; one latent nit for sibling leaves, no blocking defect.
