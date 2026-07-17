# Smoke Handoff

Generate schema-valid deploy `prep` plus `bring_up` handoffs for a disposable smoke. Deploy prep owns project-config emission.

## Procedure

1. Require `inputs.smoke`.
2. Require `inputs.approved_public_hostname` to be the only `inputs.smoke.custom_domains` entry and exactly match `inputs.smoke.canonical_host`.
3. Reserve `inputs.smoke.project_config_path` for deploy prep without writing it.
4. Generate only `prep` and `bring_up` deploy handoffs.
5. Keep `go_live` out of generated setup smoke execution.

## Outputs

- deploy `prep` handoff
- deploy `bring_up` handoff
- setup log listing generated handoff paths and the prep-owned project-config path
