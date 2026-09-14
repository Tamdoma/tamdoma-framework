---
name: provision-handoff
parent_skill: dev-cf-workers-setup
inputs:
  required:
  - key: registry_path
    type: path
    description: Shared deploy accounts registry.
  optional: []
  variants: []
---

# Provision Handoff

Resolve or provision the GitHub repository and generate a production deploy `prep` handoff.

## Procedure

1. Require `inputs.provision`.
2. Read the deploy account registry and resolve the account by `inputs.provision.account_label`.
3. When `github_token_env` is configured, resolve the GitHub token through the shared secret-env primitive and call `provisionRepository`.
4. When `github_token_env` is absent, require `inputs.provision.repo_id` and preserve the manual path.
5. Use resolve-only policy by default; create only when `inputs.provision.repo_create_policy` is `create-then-read-id`.
6. Reserve `inputs.provision.project_config_path` for deploy prep without writing it.
7. Generate a deploy `prep` handoff with `dry_run: false` and the resolved numeric `repo_id`.

## Outputs

- deploy `prep` handoff
- setup log listing the handoff path, prep-owned project-config path, and resolved repo id
