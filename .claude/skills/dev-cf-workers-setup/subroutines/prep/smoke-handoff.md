# Smoke Handoff

Generate a schema-valid deploy project config and `prep` plus `bring_up` handoffs for a disposable smoke.

## Procedure

1. Require `inputs.smoke`.
2. Require `inputs.approved_public_hostname` to be the only `inputs.smoke.custom_domains` entry and exactly match `inputs.smoke.canonical_host`.
3. Write a deploy project config that validates against `project-deploy.schema.json`.
4. Generate only `prep` and `bring_up` deploy handoffs.
5. Keep `go_live` out of generated setup smoke execution.

## Outputs

- schema-valid deploy project config
- deploy `prep` handoff
- deploy `bring_up` handoff
- setup log listing generated paths
