# Pick Hosting Account

Read the network config and ledger site. Reuse an existing sticky `cf_hosting_label` when present. Otherwise choose from `infrastructure.cf_hosting_pool[]` by the configured deploy rotation strategy. Halt with `POOL_ACCOUNT_DRIFT` if a sticky label no longer exists or maps to a different literal account id.
