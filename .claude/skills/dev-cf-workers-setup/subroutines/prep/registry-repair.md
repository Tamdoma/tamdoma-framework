# Registry Repair

Write only non-secret account identity fields to `.spec/shared/infrastructure/deploy-accounts.yaml`.

## Procedure

1. Require `inputs.account`; reject handoffs that do not name the replacement account record.
2. Validate the existing registry against `deploy-accounts.schema.json`.
3. Upsert the account by `label`, replacing placeholder or stale non-secret identity fields.
4. Validate the repaired registry before writing.
5. Write the blank env template from repaired env-var names and log Bun visibility by name only.

## Outputs

- repaired `.spec/shared/infrastructure/deploy-accounts.yaml`
- `setup.env.local.template`
- setup log with no secret values
