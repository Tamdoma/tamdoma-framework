---
name: full-teardown
parent_skill: admin-satellite-network-decommission
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Subroutine: phases/full-teardown

## Purpose

Route an operator handoff to the correct tear-down phase based on ledger state and requested action.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `action` | string | Requested action or `full`. |
| `ledger` | object | Current network ledger. |
| `network_root` | path | Network folder. |

## Procedure

1. Load ledger state.
2. Refuse `archived` for fresh stage 1.
3. Refuse `stage_1_running` unless the operator repairs manually.
4. Route `none` to stage 1.
5. Route `cooldown` to stage 2 when action is full.
6. Route `stage_2_failed` to stage 2 retry.
7. Route explicit abort to abort.
8. Route pending with no deploy logs to cancel-pending.
9. Require confirmation for stage 1 and stage 2.
10. Keep action selection deterministic.
11. Do not infer live Cloudflare state here.
12. Return the selected phase.

## Outputs

| Output | Location | Description |
|---|---|---|
| phase | runtime | Selected stage. |

## Verification

- [ ] Retry uses `stage_2_failed`.
- [ ] Archived fresh runs are refused.
- [ ] Pending classification checks deploy logs.

