# Provision Handoff

Resolve or provision the GitHub repository and generate a production deploy `prep` handoff.

## Procedure

1. Require `inputs.provision`.
2. Read the deploy account registry and resolve the account by `inputs.provision.account_label`.
3. When `github_token_env` is configured, resolve the GitHub token through the shared secret-env primitive and call `provisionRepository`.
4. When `github_token_env` is absent, require `inputs.provision.repo_id` and preserve the manual path.
5. Use resolve-only policy by default; create only when `inputs.provision.repo_create_policy` is `create-then-read-id`.
6. Write a deploy project config that validates against `project-deploy.schema.json`.
7. Generate a deploy `prep` handoff with `dry_run: false` and the resolved numeric `repo_id`.

## Outputs

- schema-valid deploy project config
- deploy `prep` handoff
- setup log listing generated paths and resolved repo id
