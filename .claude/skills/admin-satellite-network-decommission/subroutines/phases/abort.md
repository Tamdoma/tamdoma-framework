---
name: abort
parent_skill: admin-satellite-network-decommission
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Subroutine: phases/abort

## Purpose

Abort the cooldown window and optionally restore the original link-bearing build before stage 2 starts.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `ledger_path` | path | Network ledger. |
| `archive_path` | path | Existing stage-1 archive. |
| `restore_link` | boolean | Operator-selected restoration flag. |

## Procedure

1. Load ledger state.
2. Refuse if stage 2 has started.
3. Require current state `cooldown`.
4. Load the stage-1 snapshot.
5. If `restore_link` is false, do not invoke deployer.
6. If `restore_link` is true, restore link payload from snapshot through deploy handoff.
7. Record restoration evidence per site.
8. Transition ledger to `aborted`.
9. Write report status `aborted`.
10. Append a structured log entry.
11. Preserve the snapshot manifest.
12. Return the framework log path.

## Outputs

| Output | Location | Description |
|---|---|---|
| abort_report | archive sibling | Abort result. |

## Verification

- [ ] Stage-2-started networks are refused.
- [ ] Restore is opt-in only.
- [ ] Ledger state is `aborted`.

