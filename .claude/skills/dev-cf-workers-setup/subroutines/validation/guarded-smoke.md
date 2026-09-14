---
name: guarded-smoke
parent_skill: dev-cf-workers-setup
inputs:
  required:
  - key: deploy_handoff_path
    type: path
    description: Deploy handoff JSON for guarded smoke.
  optional: []
  variants: []
---

# Guarded Smoke

Dispatch only `prep` or `bring_up` deploy handoffs. Refuse `go_live`.

## Procedure

1. Load `inputs.deploy_handoff_path`.
2. Read `inputs.deploy_action` from the deploy handoff.
3. Halt on `go_live` or any action other than `prep` and `bring_up`.
4. Shell out to the deploy skill runner for the approved action.
5. Write the setup log with the dispatched handoff path or halt details.

## Outputs

- deploy action log
- setup halt for refused `go_live`
