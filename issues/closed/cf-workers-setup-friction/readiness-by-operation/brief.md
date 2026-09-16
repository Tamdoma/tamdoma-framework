# Brief: readiness-by-operation

## What
In `dev-cf-workers-setup/scripts/setup-core.ts`, make readiness items follow the chosen operation. `accountEnvVars` (:139) stops listing `build_token_uuid_env` and `github_token_env`; `envVisibilityItems` (:165) therefore never emits `operator_secret` for an optional field. `secretItem` for `build_token_uuid_env` stays non-blocking (:179). `githubTokenItem` (:215/:238) yields one class, `operator_dashboard_action`, whether or not `github_token_env` is configured: when the token env is configured but not visible, the item names the variable in `ask_reason` and never takes class `operator_secret` (B). The item is `pass` when the operation input already carries `repo_id` (`libraries/setup-contracts.ts` SmokeProjectInput `repo_id`, ProvisionProjectInput optional `repo_id`; the registry has no such field and its schema forbids extra fields, `dev-cf-workers-deploy/data/deploy-accounts.schema.json:24`, B). The App installation probe (:352) becomes informational: a failed `user/installations` call reports but does not set `blocked`. `future_mutating_token_scope` (:255) is informational, not `blocked`, for a first deploy of an existing repo.

## Why
Setup demanded two optional secrets and reported unprovable App state as blocking, so an existing-repo deploy could not go green even with everything deploy actually needs. The contract marks both fields `optional?` (`libraries/setup-contracts.ts:40-41`) and deploy discovers its own build token (`dev-cf-workers-deploy/scripts/deploy-core.ts:530`).

## Done-criteria
1. Test in `dev-cf-workers-setup/test/setup-core.test.ts`: an account with only `cf_account_id_env` and `cf_api_token_env` present, an operation input with `repo_id`, and a failing `user/installations` probe yields a readiness summary with `operator_secret == 0` and `blocked_external_state == 0`.
2. Negative test: a missing `cf_api_token_env` still yields `operator_secret` with `action_required`.
3. Test: `github_token_env` configured but not visible yields exactly one GitHub item, class `operator_dashboard_action`, `action_required` without `repo_id` and `pass` with it; not configured yields the same class (B).
4. `kit/quickref.md:25` wording matches the new behavior in one sentence, no other quickref change.
5. `bun run hooks:parity && bun run contracts:verify` exit 0, and the skill's own test file passes.
