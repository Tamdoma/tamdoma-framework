---
name: preflight
parent_skill: admin-satellite-network-decommission
inputs:
  required:
  - key: archive_root
    type: path
    description: Network archive root directory.
  optional: []
  variants: []
---

# Subroutine: validation/preflight

## Purpose

Validate handoff, confirmation, writable archive target, and peer invocation readiness before side effects.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `handoff` | object | Parsed handoff. |
| `network_context` | object | Resolved config and ledger. |
| `archive_root` | path | Archive parent folder. |

## Procedure

1. Confirm handoff schema.
2. Confirm required inputs.
3. Confirm required outputs.
4. Require confirmation for stage 1 and stage 2.
5. Reject fixture clock outside fixture mode.
6. Confirm archive root can be created.
7. Confirm peer deployer path or mock path is configured.
8. Confirm browser-core invocation shape is available or fixture-substituted.
9. Confirm CF token requirement is satisfied for non-fixture stage 2.
10. Confirm ledger state is compatible with requested action.
11. Record missing peers as durable ask status, not fallback edits.
12. Halt before path mutation on boundary failures.

## Outputs

| Output | Location | Description |
|---|---|---|
| preflight | runtime | Startup gate result. |

## Verification

- [ ] Boundary halt codes are stable.
- [ ] Confirmation is mandatory.
- [ ] Main checkout is not used as fallback.

