# 2026-09-16: operation-scoped inputs discharge per-account readiness items for every account

## Case

`readiness-by-operation` review (slot A): `buildReadiness` derives one `repoId` from `smoke?.repo_id ?? provision?.repo_id` and passes it to `accountItems(account, repoId)` for every account in the registry. In a multi-account registry, a non-target account's `github_token_env` item reports `pass` with `derived_value: repo_id:<id>` naming the target account's repo.

## Evidence

- `setup-core.ts` `buildReadiness`: `registry.accounts.flatMap((account) => accountItems(account, repoId))` — one repoId, all accounts.
- Same shape pre-exists in `githubRepoItems`/`githubAppItems`: the single `smoke` repo (`smoke.repo_owner`/`smoke.repo_name`) is probed and reported under every account label.
- `SmokeProjectInput.account_label` exists on the input but nothing in the readiness path filters accounts by it.
- Single-account fixtures make the bug unreachable in tests; the registry schema permits multiple accounts.

## Learning

An operation input that names one account (`account_label`, `repo_id`) applied to per-account readiness items silently discharges the other accounts' items. When a registry can hold more than one account, gate account-scoped items on `account_label` or emit them only for the target account — otherwise a green readiness summary asserts facts about accounts the operation never touched.
