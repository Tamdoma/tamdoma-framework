# Review A: portal-skeleton-doctor

Base: `228e92c2478fded235379c785f15a60e18e06b0d`
Reviewed head: `26d5b4680` (`feat(portal-skeleton-doctor): portal integration skeleton with two-credential doctor`)

`debate: no` — no positions/rebuttal artifacts expected or present. No `AREA.md` files in the diff, so no area-path check applies.

## Verification evidence (re-run in worktree)

- `bun run integrations:verify` → `integrations: ok`, exit 0. Portal discovered; declared-equals-exported holds.
- `bun run validators:verify-secret-env-index` → self-test ok + verifier ok, exit 0.
- `bun test integrations/tests/portal.test.ts` → 11 pass, 0 fail.
- `env -u PORTAL_CLIENT_API_KEY_PROD -u PORTAL_PARTNER_API_KEY_PROD bun run integration portal doctor` → exit 1, no throw; JSON: `config` ok, `env` names both vars, `schema` ok (live apiVersion v1), both sessions skipped, `ok: false`. Matches criterion 2 exactly; artifact `.temp/integrations/portal/doctor-no-creds.json` present and identical.
- `AKROGON_BASE=228e92c24… bun run hooks:parity` → 35 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `grep -riE 'tamdoma|kadmeon' integrations/portal/` → only `config.yaml` base URL line.
- `bun run test:integrations` → 228 pass, 1 fail: `lens-closure-proof.test.ts` "passes one canonical resolve through the spawned hook and runner with PATCH proof" (hook `integration-write-non-canonical` rejects `handoff.subroutines`).

## Findings

### N1 (Nit) — `test:integrations` has one failing test, inherited from base

Criterion 5 / brief criterion 5 asks `bun run test:integrations` to exit 0. It exits 1 on `lens-closure-proof.test.ts`. Verified pre-existing: reproduced the identical failure on a clean worktree of base `228e92c24` (51 pass, 1 fail, same test). The diff touches no file the test or the `integration-write-non-canonical` hook depends on (`git diff --name-only` shows zero overlap with lens-closure/handoff/hook paths). The leaf cannot fix a base failure without scope expansion, so this is recorded as a Nit with the done-criterion gap noted, not a Fix.

### N2 (Nit) — README client scope ceiling wider than `required_scopes`

`README.md` lists the client-key ceiling as 8 scopes including `reports.read`, `updates.read`, `resources.read`; `config.yaml` `required_scopes` requests only the 5 in D1. No doc in the repo defines the portal ceilings (checked `integrations/docs/`), and the plan's open limitation confirms the partner ceiling (`info-requests.write`, `catalog.read`, `vault.read`) which the README matches. The extra `.read` scopes are plausible portal-side issuance ceilings, not requested scopes. Unverifiable against a source of truth; noted so B's doc pass can confirm.

## Checks against plan/brief

- D1 config: exact match (planned, prod, env_file, both credential envs, auth block, 8 commands, no settings). `env_file` deviation was pre-declared in the plan.
- D2/D3 shared.ts: `exchangePortalSession` returns full `PortalExchangeResponse` incl. `kind`/`clientId` (supersedes `exchangeAgentSession` per plan); payload is exactly `{apiKey, requestedScopes}`; `PortalApiError` parses the `{error:{code,message}}` envelope with `HTTP_<status>` fallback; `portalCredentialEnvName`, `exchangePartnerSession` (asserts `partner`), `assertKeyKind`/`PortalKeyKindError` (`PORTAL_KEY_KIND_MISMATCH` with expected/received), `notImplementedCommand`/`PortalCommandNotImplementedError` all present and typed.
- D4 doctor: five steps in order; env names each missing var; sessions skip on absent credentials; `ok` = all steps; runner maps `ok:false` → exit 1 without throwing (verified live).
- D5 stubs: seven one-line files via `notImplementedCommand`.
- D6 index.ts: eight commands, writeCommands, credentialTolerantCommands, buildExchangePayload — registry validation passes.
- D7 collector change: both collectors now skip only `disabled`; renames applied everywhere (zero `collectActiveIntegration*` references remain); self-test pin `["ACTIVE_API_KEY","PLANNED_API_KEY"]`; `LIVE_COVERAGE_EXPECTATIONS` includes both portal names; contract doc line 31 says "active and planned". All other integrations are `active`, so no unexpected drift — verifier passes.
- D8 `.env.example`: portal section with both empty rows and sourcing comments.
- D9 tests: cover every required case; fetch mocked with save/restore; no mocks of the unit under test; product-name scan is a fixed-reference check (allowed).
- D10 README: purpose, commands, credentials, planned status, doctor behavior.
- Exclusions held: no `_internal`/runner changes, stubs stay stubs, `status: planned`, no `settings`, no `ttlSec`, no product-name strings beyond the host.

## Verdict

`nits` — all blocking checks pass; the one criterion-5 gap is a verified pre-existing base failure outside this diff's reach.
