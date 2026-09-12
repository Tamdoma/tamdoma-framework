# Implementation report: portal-skeleton-doctor

## What changed

New `integrations/portal/` (D1–D6, D10):

- `config.yaml` — `status: planned`, `prod` profile with `env_file: .env` and both credential env names, `auth` block (`/v1`, `/auth/token`, `token`, five client-key scopes, prod base URL), all eight commands declared.
- `shared.ts` — `buildPortalExchangePayload` (exactly `{apiKey, requestedScopes}`), `PortalApiError` + `portalRequestJson` (portal `{error:{code,message}}` envelope → typed error), `PortalExchangeResponse`, `exchangePortalSession` (portal-local exchange returning `kind`/`clientId` — `exchangeAgentSession` cannot expose them and `_internal` is excluded), `portalCredentialEnvName`, `exchangePartnerSession` (asserts `kind === 'partner'`), `PortalKeyKindError`/`assertKeyKind` (`PORTAL_KEY_KIND_MISMATCH`), `PortalCommandNotImplementedError`/`notImplementedCommand`.
- `commands/doctor.ts` — `config`, `env` (names each missing var), `schema`, `client-session`, `partner-session` steps; credential-tolerant, `ok: false` without throwing.
- Seven stub commands via `notImplementedCommand`; `index.ts` module contract (`writeCommands`, `credentialTolerantCommands`, `buildExchangePayload`); `README.md`.

Modified:

- `.env.example` — portal section with both `PORTAL_*=` rows (D8).
- `verify-secret-env-index-shared.ts` — both collectors now skip only `status === "disabled"` and are renamed `collectIntegrationProfileCredentialNamesFromConfigs` / `collectIntegrationSettingsEnvNamesFromConfigs` (D7; required so a `planned` integration's declared env names reach the index instead of failing as drift).
- `verify-secret-env-index.ts` — renames + portal names in `LIVE_COVERAGE_EXPECTATIONS`.
- `verify-secret-env-index-self-test.ts` — renames + `["ACTIVE_API_KEY","PLANNED_API_KEY"]` pin.
- `integrations/docs/integration-contract.md` — "active and planned integrations".
- `integrations/tests/portal.test.ts` — 11 tests (D9).

## Test evidence

- `bun test integrations/tests/portal.test.ts` — red first (`Cannot find module '../portal/index'`), then 11 pass, 0 fail.
- `bun run integrations:verify` — `integrations: ok`, exit 0.
- `bun run validators:verify-secret-env-index` — self-test ok + verifier ok, exit 0.
- `bun run integration portal doctor` (both env vars unset) — exit 1, no throw; `env` names both vars, `schema` ok (live apiVersion v1), both sessions skipped, `ok: false`. Artifact: `.temp/integrations/portal/doctor-no-creds.json`.
- `bun run test:integrations` — 228 pass, 1 fail: `lens-closure-proof.test.ts` "passes one canonical resolve through the spawned hook and runner with PATCH proof" (hook `integration-write-non-canonical` rejects `handoff.subroutines`). Reproduced on the clean base commit `228e92c24` via stash — pre-existing, unrelated to this leaf.
- `AKROGON_BASE=228e92c2478fded235379c785f15a60e18e06b0d bun run hooks:parity` — 35 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `grep -riE 'tamdoma|kadmeon' integrations/portal/` — only the `config.yaml` base URL line.

## Known limitations

- Runner-exchanged sessions carry no `kind`/`clientId`; commands needing them call `exchangePortalSession` themselves (plan open limitation, inherited by push/pull leaves).
- `bun run hooks:typecheck` cannot run in this worktree (no local `node_modules`/`tsc`; `bunx tsc` v7 rejects `tsconfig.hooks.json`). Not a blocking check; bun executed all touched files.
- Live session steps stay unproven until the operator issues both keys — the recorded human prerequisite for the activation leaf.

Changed files and reasons: portal folder + test file (criteria 1–3, 5), `.env.example` + collector trio + contract doc (criterion 4).
Tests run: portal.test.ts 11/11, integrations:verify ok, env-index ok, doctor exit 1 with correct JSON, test:integrations 228/229 (1 pre-existing base failure), parity 35/35, contracts ok.
Known limitations: runner sessions lack `kind`/`clientId`; typecheck unavailable in worktree; live sessions unproven pending issued keys.
Unverified criteria: criterion 5 partially — `test:integrations` has one pre-existing base failure unrelated to portal; all portal tests pass.
