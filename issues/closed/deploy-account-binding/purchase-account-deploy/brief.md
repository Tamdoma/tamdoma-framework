# Brief: purchase-account-deploy

## What

Satellite deploy prep deploys each site on the hosting account its domain was bought on. `prepareRun` takes the account id recorded in the site's purchase log and selects the matching hosting-pool entry, instead of re-running round-robin against the live ledger. The second derivation is deleted. Identity conflicts halt `POOL_ACCOUNT_DRIFT` with the conflicting ids. `DOMAIN_NOT_READY` keeps its domain meaning.

## Why

On network ayang-pbn-2026-q4 every later site halted `DOMAIN_NOT_READY` in three consecutive deploy runs while an earlier site was not live. The deploy re-picks accounts from labels that only live sites carry, so one stalled site shifts every later pick away from the account the domain was bought on (Tamdoma/tamdoma-framework#555).

## Done-criteria

1. A network of round-robin accounts with unlabeled ledger sites, whose earlier site is not live, deploys each later site on its purchase log's account, through network deploy, per-site deploy and pending reconciliation alike.
2. A site whose purchase account id is absent from the pool, whose account env resolves to a different id, or whose ledger records a different `cf_account_id` halts `POOL_ACCOUNT_DRIFT` before any Cloudflare call, naming both ids or the absent id.
3. A missing, unparseable or structurally invalid purchase log, one with no `cf_assigned_hosting_account_id`, or incomplete propagation halts `DOMAIN_NOT_READY` before any account is selected. A site missing from the ledger halts `INVALID_HANDOFF` first, and unset account credentials still halt `MISSING_ENV`.
4. Deploy prep reads no rotation strategy or hosting label to choose the account: a renamed pool label, or a missing purchase-log label, with an unchanged account id still deploys on that account.
5. `pickHostingAccount` is unchanged for its pre-purchase callers, and a site that reaches live records the matched pool entry's `cf_hosting_label` and `cf_account_id` in the ledger.
6. The deploy skill's instructions describe deploy-time account binding from the purchase log and `POOL_ACCOUNT_DRIFT`, and describe the picker as pre-purchase allocation only.
