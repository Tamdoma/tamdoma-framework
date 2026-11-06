# Territory Map — Seat D (`deploy-account-binding` #555)

## Systems Lens: Stock, Flows, and Broken Loop
- **Stock**: Per-site Cloudflare hosting account assignment (`account_id` + pool credentials `cf_hosting_label`, `account_id_env`, `api_token_env`).
- **Flows writing/reading the stock**:
  1. **Network Init (`arch-plan-satellite-network/scripts/init.ts` `runInit`)**: Fresh networks assign 1 D1 account per site and pin `per_site_overrides[].overrides.cf_hosting_label` in config, but leave `ledger.sites[].cf_hosting_label` unset. Existing-ledger re-inits (`existsSync(ledgerPath)`) and pre-pinning networks (`ayang-pbn-2026-q4`, `round_robin`) have neither config overrides nor `ledger.sites[].cf_hosting_label`.
  2. **Purchase Gate & Registration (`dev-cf-domain-purchase/libraries/purchase-approval.ts` `assignedHostingAccounts`, `runRendererPurchase`; `legacy-purchase-approval.ts` `runLegacyRegistration`)**: Simulates `pickHostingAccount` sequentially across all sites in config order (`simulated` ledger mutating `bySite` after each pick) and binds `account_id` into `ledger.purchase_approval.sites[]` (`0.4.0`) or `legacy-purchase-approval.json` (`0.3.0`).
  3. **Purchase Log (`dev-cf-domain-purchase/libraries/domain-purchase-core.ts` `buildAdoptionPurchaseLog`, `writeTerminalPurchaseState`)**: Records required `cf_assigned_hosting_account_id` (and optional `cf_assigned_hosting_account_label`) in `<site_root>/08-domain/purchase_log.json`. Ledger transitions to `domain_ready` via `satellite-ledger-cli.ts` without writing `site.cf_hosting_label` or `site.cf_account_id`.
  4. **Deploy Prep (`dev-cf-pages-deploy/scripts/deploy-core.ts` `prepareRun`, also called by `reconcilePendingSite`)**: Calls `pickHostingAccount(config, ledger, site_id)` against live `ledger.json` (single-site, no sequential simulation), resolves env vars via `resolveAccount`, reads `08-domain/purchase_log.json` via `readDomainPurchaseLog`, and halts `DOMAIN_NOT_READY` if `purchase.cf_assigned_hosting_account_id !== account.resolved_account_id`.
  5. **Post-Deploy Live Patch (`dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts` `transitionToLive`)**: Only writes `cf_hosting_label` and `cf_account_id` to `ledger.sites[]` after deploy + liveness + smoke succeed.
- **Broken Loop**: `runNetworkDeploy` isolates per-site halts so later sites can still deploy. Because `transitionToLive` is the sole writer of `ledger.sites[].cf_hosting_label`, when `site-1` stalls (e.g., `LIVENESS_SETTLE_TIMEOUT`) on an unpinned `round_robin` network, `site-1` stays unlabeled in `ledger.json`. Every later site's `prepareRun` sees `site-1`'s pool account at count `0`, re-picks `site-1`'s account instead of its own bought account, and halts `DOMAIN_NOT_READY`.

## 1. Material Forks
### Fork F1: How does deploy `prepareRun` determine the site's hosting account?
- **Option F1a (Pick — Bind from `08-domain/purchase_log.json` `cf_assigned_hosting_account_id` validated against `cf_hosting_pool`)**: Read `readDomainPurchaseLog(site_root)` first in `prepareRun`, resolve the pool entry from `config.infrastructure.cf_hosting_pool` by immutable `account_id === purchase.cf_assigned_hosting_account_id` (verifying `site.cf_account_id`, `site.cf_hosting_label`, `per_site_overrides`, and `ledger.purchase_approval` if present), then run `resolveAccount`.
  - *Reason*: Eliminates the second derivation (`1a`), keys on immutable `account_id` (`3a`), and repairs already-bought networks (`ayang-pbn-2026-q4`) on rerun without new commands or ledger surgery (`7a`).
  - *Cost*: `prepareRun` ordering shifts (`readDomainPurchaseLog` runs before `resolveAccount`), requiring careful preservation of `STICKY_REQUIRES_LABEL`, `INVALID_HOSTING_LABEL`, `POOL_ACCOUNT_DRIFT`, and `MISSING_ENV` halt contracts and updating the `wrongAccount` subtest in `deploy-core.test.ts`.
- **Option F1b (Simulate config-order `round_robin` in `pickHostingAccount` / `prepareRun`)**: Make `prepareRun` call `assignedHostingAccounts`-style sequential simulation across `ledger.sites` before comparing to `purchase_log.json`.
  - *Reason to reject*: Keeps two independent derivations alive; any config/pool order edit after purchase breaks deploy even when `purchase_log.json` and the pool entry are valid.
- **Option F1c (Write `cf_hosting_label` / `cf_account_id` to `ledger.sites[]` during purchase or `prepareRun`)**: Persist the picked account into `ledger.json` before `transitionToLive`.
  - *Reason to reject as standalone*: Purchase-time writes do not self-heal networks whose domains are already bought (`7a`); `prepareRun` ledger writes mutate network state before preflight passes.

### Fork F2: How to validate pool lookup & existing test contracts under F1a?
- **Option F2a (Pick — Pool match by `account_id` + explicit override/sticky/approval drift checks)**:
  1. Verify `site_id` exists in `ledger.sites`.
  2. If `strategy === "sticky"` or `site.cf_hosting_label` or `per_site_overrides` specifies a label, validate that label exists in `cf_hosting_pool` (`STICKY_REQUIRES_LABEL` / `INVALID_HOSTING_LABEL`), matches `site.cf_account_id` (`POOL_ACCOUNT_DRIFT`), and its `account_id === purchase.cf_assigned_hosting_account_id` (`DOMAIN_NOT_READY`).
  3. Otherwise look up the unique pool entry where `entry.account_id === purchase.cf_assigned_hosting_account_id` (halting `DOMAIN_NOT_READY` if absent from pool or mismatched with `ledger.purchase_approval`), then call `resolveAccount(entry)` and verify `resolved_account_id === purchase.cf_assigned_hosting_account_id`.
  - *Reason*: Preserves every existing halt code (`STICKY_REQUIRES_LABEL`, `INVALID_HOSTING_LABEL`, `POOL_ACCOUNT_DRIFT`, `MISSING_ENV`, `DOMAIN_NOT_READY`) while removing `round_robin` count dependency on sibling sites.
  - *Cost*: In `deploy-core.test.ts` (`domain readiness variants halt during preflight`), `createFixture` (`site-fixture.ts`) puts both `acc-1` (`pool-a`) and `acc-2` (`pool-b`) in `cf_hosting_pool` with no per-site override; `wrongAccount` sets `cf_assigned_hosting_account_id: "acc-2"`. Under F2a, `wrongAccount` only halts `DOMAIN_NOT_READY` if `wrongAccount` uses an account id not in the pool (e.g., `"acc-other"`), or if the fixture has a pinned label/approval for `"acc-1"`, or if `resolved_account_id` mismatches.
- **Option F2b (Lookup by `cf_assigned_hosting_account_label` first)**:
  - *Reason to reject*: `cf_assigned_hosting_account_label` is optional in `purchase-log.schema.json` and is a mutable human label (`3a`).

### Fork F3: What happens to `pickHostingAccount` and its non-deploy callers?
- **Option F3a (Pick — Retain `pickHostingAccount` for pre-purchase planning; fix `siblingHeldAccounts` in `init.ts`)**: Keep `pickHostingAccount` for `assignedHostingAccounts` (`purchase-approval.ts`), and fix `siblingHeldAccounts` (`arch-plan-satellite-network/scripts/init.ts`) which currently calls `pickHostingAccount(hostingConfig, pickLedger, site.site_id)` in a loop without mutating `pickLedger` between sites (undercounting sibling unpinned `round_robin` networks to just 1 account).
  - *Reason*: Fixes a latent sibling-network collision bug in D1 account exclusion while keeping pre-purchase assignment deterministic.
  - *Cost*: Small targeted edit + unit test in `arch-plan-satellite-network/test/init.test.ts`.
- **Option F3b (Leave `siblingHeldAccounts` untouched)**:
  - *Reason to reject*: Any unpinned `round_robin` sibling network with unlabeled sites reports only the first pool account as held during new network `init`.

## 2. What Each Option Could Break or Invite Later
- **F1a / F2a**:
  - *Now*: If `readDomainPurchaseLog` runs before `pickHostingAccount`'s sticky/override checks or `resolveAccount`, tests expecting `STICKY_REQUIRES_LABEL`, `POOL_ACCOUNT_DRIFT`, or `MISSING_ENV` could halt with `DOMAIN_NOT_READY` if a fixture lacks a valid purchase log (all current fixtures in `deploy-core.test.ts` write a valid purchase log except `domain-missing`). And `wrongAccount` in `deploy-core.test.ts` will find `acc-2` in `pool-b` unless updated or constrained by override/approval.
  - *Later*: If `cf_hosting_pool` ever contains two pool labels sharing one `account_id`, lookup by `account_id` alone is ambiguous unless disambiguated by `per_site_overrides` / `cf_assigned_hosting_account_label` or rejected as duplicate pool config.
- **F1b**:
  - *Later*: Re-ordering `config.sites` or `cf_hosting_pool` after domain purchase silently shifts simulated `round_robin` assignments on unlabeled sites, re-triggering `DOMAIN_NOT_READY`.
- **F1c**:
  - *Later*: Partial ledger writes during failed deploys leave dirty `ledger.json` diffs and cannot help already-purchased networks without a migration step.

## 3. Practitioner Questions, Pitfalls & External Operations
- **Pitfall 1 (`reconcilePendingSite` path)**: `reconcilePendingSite` (`deploy-core.ts`) also calls `prepareRun` on rerun when `pending_deploy` exists and `site.cf_account_id` is still unset (`pending_liveness` before `transitionToLive`). Binding `prepareRun` from `purchase_log.json` automatically fixes both fresh deploy and `pending_liveness` reconciliation.
- **Pitfall 2 (`deploy-core.test.ts` `wrongAccount` fixture)**: In `test/_helpers/site-fixture.ts` `createFixture`, `cf_hosting_pool` includes both `pool-a` (`acc-1`) and `pool-b` (`acc-2`) with no `per_site_overrides` and no `ledger.purchase_approval`. Practitioner question: should `wrongAccount` test an `account_id` absent from `cf_hosting_pool` / mismatched with `ledger.purchase_approval` or `per_site_overrides`, since `acc-2` is otherwise a valid pool account?
- **Pitfall 3 (`transitionToLive` label persistence)**: Even after deleting deploy-side `pickHostingAccount`, `transitionToLive` (`post-deploy/index.ts`) still writes `cf_hosting_label: account.cf_hosting_label` and `cf_account_id: account.resolved_account_id` onto `ledger.sites[]`, which the matched pool entry provides cleanly.
- **External Operations**: None required for the framework fix (`4a`). All verification runs against local Vitest suites (`dev-cf-pages-deploy`, `dev-cf-domain-purchase`, `arch-plan-satellite-network`); no live Cloudflare API/Wrangler calls are needed unless the operator later requests a live rerun on `ayang-pbn-2026-q4`.

## 4. Evidence (All Inspected `2026-11-05`)
- `operator`: `issues/chart/deploy-account-binding/INTAKE.md` (sections `Problem`, `Symptoms`), `issues/chart/deploy-account-binding/forks/signposts.md` (sections `Taken`, `Findings`).
- `better-than-training`:
  - `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`prepareRun`, `reconcilePendingSite`, `runSingleSiteDeploy`, `finishActivatedDeploy`).
  - `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts` (`pickHostingAccount`, `byLabel`, `hostingOverride`).
  - `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (`readDomainPurchaseLog`, `runPreflight`).
  - `.claude/skills/dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts` (`transitionToLive`, `makeDeployLog`).
  - `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts` (`resolveAccount`) & `run-network.ts` (`runNetworkDeploy`).
  - `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (`assignedHostingAccounts`, `purchaseApprovalFor`, `checkPurchaseApproval`, `runRendererPurchase`) & `libraries/legacy-purchase-approval.ts` (`runLegacyRegistration`).
  - `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` (`buildAdoptionPurchaseLog`, `writeTerminalPurchaseState`) & `data/purchase-log.schema.json`.
  - `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (`runInit`, `siblingHeldAccounts`).
  - `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, `test/network-deploy.test.ts`, `test/_helpers/site-fixture.ts`, `test/_helpers/network-fixture.ts`.

## 5. Fog
- Whether any legacy (`0.3.0`) or hand-adopted production `08-domain/purchase_log.json` in live client specs carries a `cf_assigned_hosting_account_id` whose `cf_hosting_pool` entry was later rotated to a different `account_id` without updating `purchase_log.json` (which would surface as `DOMAIN_NOT_READY` or `POOL_ACCOUNT_DRIFT` until reconciled).
