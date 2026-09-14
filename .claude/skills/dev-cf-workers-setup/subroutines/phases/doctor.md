---
name: doctor
parent_skill: dev-cf-workers-setup
inputs:
  required:
  - key: registry_path
    type: path
    description: Shared deploy accounts registry.
  optional: []
  variants: []
---

# Doctor

Emit `setup-readiness.json` without mutating provider or project state.

## Procedure

1. Load the setup handoff and validate `registry_path`.
2. Read `.spec/shared/infrastructure/deploy-accounts.yaml`; treat stored env fields as names only. When the registry does not exist yet, halt with `INVALID_CONFIG` naming `repair_registry` as the bootstrap path.
3. Check Bun-process visibility for each configured env name and write the local-only blank env template.
4. Run read-only Cloudflare probes for Workers scripts, Builds tokens, and zones when required env values are visible.
5. Run authenticated `gh api` probes for owner id, private smoke repo access, and Cloudflare Workers and Pages App access when smoke input is present.
6. Emit readiness items with doc anchor URLs and five-class automation boundaries.

## Outputs

- `setup-readiness.json`
- `setup.env.local.template`
- `setup-operator-guidance.md`
- setup log with env-name visibility only
