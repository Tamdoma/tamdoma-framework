# Final-shape check: satellite-state-truth / build-input-truth (slot C)

Three defects found in the marked `[corr]` items against HEAD (`cd021adb3d`):

### 1. Q2 `[corr]` (line 26): `siteAddress` crashes `run-fixtures.ts` and weakens missing-ledger-domain refusals

- **Evidence:**
  - `domain-purchase-core.ts` `effectiveSiteDomain` (`:373`, called by `siteAddress` at `:383` when `ledger.sites[].domain?.name` is absent) runs `config.per_site_overrides.find(...)` without an optional guard. `audit-core.ts` `AuditConfig` (`:131`) types `per_site_overrides?` as optional, and `test-audit-satellite-network/test/run-fixtures.ts` `writeBaseConfig` (`:454-482`) omits both `per_site_overrides` and `sites[].domain`, while `ledgerSiteRow` (`:419`) sets `domain: null`.
  - `admin-satellite-approve/scripts/resolve-gate.ts` `rendererSiteUrl` (`:55-61`) throws `SATELLITE_APPROVAL_DOMAIN_MISSING`, and `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` `rendererSiteUrl` (`:86-89`) and `run-network.ts` `republishMissingSnapshot` (`:117-119`) halt `DOMAIN_NOT_READY` when `ledger.sites[].domain?.name` is absent; `siteAddress` silently falls back to `config`'s `preferred_name`.
- **Consequence:** Calling `siteAddress` inside `audit-core.ts` `verifyPayloadFreshness` throws `TypeError` on every `run-fixtures.ts` network-comparison test using `writeBaseConfig`/`ledgerSiteRow` unless `effectiveSiteDomain` guards `(config.per_site_overrides ?? [])` AND `run-fixtures.ts` seeds site domains matching `writeRendererArtifacts` (`:813`, `https://${siteId}.fixture.test`). In approval and deploy, dropping the explicit ledger `domain?.name` check weakens missing-domain refusal into a config fallback unless those callers keep a ledger-domain presence check before calling `siteAddress`.

### 2. Q2 `[corr]` (line 25): Flat `string[]` from `buildFreshness` cannot preserve approval/deploy halt codes

- **Evidence:** `admin-satellite-approve/scripts/resolve-gate.ts` `assertReviewedBuilds` (`:98-117`) maps `BuildRecordHalt`, dist mismatch, and stale inputs to three distinct halt codes (`SATELLITE_APPROVAL_BUILD_RECORD_INVALID`, `SATELLITE_APPROVAL_DIST_STALE` asserted in `resolve-gate.test.ts:469`, `SATELLITE_APPROVAL_BUILD_INPUTS_STALE`). `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` `assertRendererBuildFresh` (`:70-82`) lets `BuildRecordHalt` propagate as `BUILD_RECORD_INVALID` (asserted in `renderer-deploy-contract.test.ts:54`) and halts `STALE_BUILD_DETECTED` otherwise (`renderer-deploy-contract.test.ts:77-145`).
- **Consequence:** A `buildFreshness` that catches `BuildRecordHalt` and returns a flat `string[]` prevents approval and deploy from preserving their distinct halt codes (violating line 25 and done-criterion 3). Fix: let `BuildRecordHalt` propagate (or return a structured result `{ record, distHash, distStale, staleInputs }`).

### 3. Q2 `[corr]` (line 28): Moving `networkDir` + `rmSync` to top of `runNetworkComparisonStrict` inherits the `'.'` fallback

- **Evidence:** `audit-core.ts` `runNetworkComparisonStrict` (`:882`) resolves `networkDir` with `handoff.inputs.network_root || '.'`, which today runs only after `heldSitesForComparison` (`:823`) has already halted `MISSING_INPUTS` on absent `network_root`.
- **Consequence:** Moving `rmSync(join(networkDir, 'network-deploy-readiness.json'), { force: true })` before all checks without removing/guarding the `'.'` fallback lets a malformed handoff missing both `outputs.network_dir` and `inputs.network_root` delete `<repo>/09-network/network-deploy-readiness.json`. Guard `rmSync` on `(handoff.outputs.network_dir ?? handoff.inputs.network_root) !== undefined`.

*(Verified clean: Q1 `[corr]` line 9 and Q3 `[corr]` line 16 — `build-record.schema.json` has only one import at `build-record.ts:11`, and `parseBuildRecord` copies named keys only; note minor filename typo on line 20: `site-build-record.json` → `07-build/build-record.json`.)*
