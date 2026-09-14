---
name: registry-repair
parent_skill: dev-cf-workers-setup
inputs:
  required:
  - key: registry_path
    type: path
    description: Shared deploy accounts registry.
  optional: []
  variants: []
---

# Registry Repair

Write only non-secret account identity fields to `.spec/shared/infrastructure/deploy-accounts.yaml`.

## Procedure

1. Require `inputs.account`; reject handoffs that do not name the replacement account record.
2. When the registry exists, validate it against `deploy-accounts.schema.json`. When it is absent, bootstrap from an empty registry (`_schema_version: "1.0.0"`, no accounts) — this is the only absence-tolerant registry read; `doctor` and `provision_handoff` halt on a missing registry and point here.
3. Upsert the account by `label`, replacing placeholder or stale non-secret identity fields.
4. Validate the repaired registry before writing.
5. Write the blank env template from repaired env-var names and log Bun visibility by name only.

## Outputs

- repaired `.spec/shared/infrastructure/deploy-accounts.yaml`
- `setup.env.local.template`
- setup log with no secret values
