# Brief: registry-allowlist

## What
Add `.spec/shared/infrastructure/deploy-accounts.yaml` to the root control-plane patterns in `.claude/hooks/validation/validate-spec-path.ts` next to the `partner.yaml` entry (:340-343), family `control-plane`, scope `root`. Add the env-name-only content check from `dev-cf-workers-setup/kit/quickref.md:21` on the credential-reference fields only (`cf_account_id_env`, `cf_api_token_env`, `build_token_uuid_env`, `github_token_env`, per `dev-cf-workers-deploy/data/deploy-accounts.schema.json:13-20`): each must match `^[A-Z][A-Z0-9_]*$`. Non-credential fields (`label`, `github_owner`, `github_provider_account_id`, `workers_dev_subdomain`) are free strings (B). `decideSpecPath` takes only path and workspace (`:584`, `:634`) and never inspects content (B), so the content check lives on the content-validation path that already runs on Write at `.claude/hooks/index.ts:69` (`validateYamlFrontmatter` via `getSchemaForPath`), with the registry schema wired there if that path accepts a plain YAML document; if it does not, add the check where the file's content is available in the Write hook, scoped to this exact path.

## Why
`quickref.md:6` assigns the registry write to `repair_registry`, but the spec-path lane admits `partner.yaml` and not `deploy-accounts.yaml`, so the documented edit is blocked for the orchestrator. The file holds env variable names, never secret values.

## Done-criteria
1. Hook test: `decideSpecPath` allows `.spec/shared/infrastructure/deploy-accounts.yaml` and still blocks `.spec/shared/infrastructure/other.yaml`.
2. Positive test: a complete registry document valid against `deploy-accounts.schema.json` is allowed on Write (B).
3. Negative test: a registry document whose `cf_api_token_env` value is not an env variable name (contains lowercase, spaces or punctuation other than underscore) is blocked with a message naming the field and the env-name-only rule (B).
4. `bun run hooks:parity && bun run contracts:verify` exit 0.
