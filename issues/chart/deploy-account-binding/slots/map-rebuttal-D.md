# Rebuttal — Seat D (`deploy-account-binding` #555)

1. **Q2 Halt code (concede to C — `POOL_ACCOUNT_DRIFT`)**:
   - Under `3a`, `DOMAIN_NOT_READY` should mean only a missing/invalid `purchase_log.json` or `propagation_check.all_resolved !== true`.
   - When `cf_assigned_hosting_account_id` is absent from `cf_hosting_pool`, matches multiple pool entries, differs from `ledger.sites[].cf_account_id`, or differs from `resolveAccount().resolved_account_id`, halting with `POOL_ACCOUNT_DRIFT` (including both ids in context) preserves the exact failure signal without misblaming DNS/domain state.

2. **Q2 Sticky and override label checks at deploy (concede to B, C — drop label checks in `prepareRun`)**:
   - Under `1a` (no second derivation) and `3a` (identity over mutable label), checking `strategy === "sticky"` or `per_site_overrides` labels in `prepareRun` re-introduces a label-based derivation after purchase has already bound `cf_assigned_hosting_account_id`.
   - Keeping only the `account_id` checks (`ledger.sites` membership -> `INVALID_HANDOFF`; unique pool `account_id` match, `site.cf_account_id` match when set, and `resolved_account_id` match -> `POOL_ACCOUNT_DRIFT`) keeps every real account-identity signal with the fewest moving parts. Note: in `deploy-core.test.ts`, `pool account drift halts on sticky resume` (`site.cf_account_id = "acc-old"`) still halts `POOL_ACCOUNT_DRIFT` via the `site.cf_account_id` check, while `sticky strategy requires a configured hosting label` in `deploy-core.test.ts` should be removed or replaced since `pickHostingAccount.test.ts` already tests `STICKY_REQUIRES_LABEL`.

3. **Q3 `siblingHeldAccounts` in `init.ts` (defer out of `#555` scope)**:
   - Under fewest moving parts for `#555`, leave `arch-plan-satellite-network/scripts/init.ts` (`siblingHeldAccounts`) out of this fix and track it separately; only remove the deploy call to `pickHostingAccount` and update the stale comment in `purchase-approval.ts` (`assignedHostingAccounts`).
