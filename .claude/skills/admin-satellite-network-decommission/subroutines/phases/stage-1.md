---
name: stage-1
parent_skill: admin-satellite-network-decommission
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  - key: archive_root
    type: path
    description: Network archive root directory.
  optional: []
  variants: []
---

# Subroutine: phases/stage-1

## Purpose

Create the immutable snapshot, deploy graceful link removal, live-verify absence, and enter cooldown.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `network_root` | path | Network folder. |
| `archive_root` | path | Archive parent. |
| `confirm` | boolean | Operator confirmation. |

## Procedure

1. Require explicit confirmation.
2. Run preflight.
3. Transition ledger to `stage_1_running`.
4. Snapshot deliverables before deploy work.
5. Validate snapshot manifest.
6. Enumerate live or halted-with-prior-deploy sites.
7. Build link-removal deploy handoffs.
8. Run deployer per target site.
9. Validate deploy logs.
10. Run browser-core invocation-shape live verify.
11. Refuse cooldown while any client link anchor remains on a resolved route.
12. Transition ledger to `cooldown` with `stage_2_ready_at`.

## Outputs

| Output | Location | Description |
|---|---|---|
| stage_1_report | archive sibling | Cooldown report. |

## Verification

- [ ] Snapshot precedes deploy.
- [ ] Live verify gates cooldown.
- [ ] Stage 2 ready timestamp is written.

