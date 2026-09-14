---
name: stage-2
parent_skill: admin-satellite-network-decommission
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Subroutine: phases/stage-2

## Purpose

After cooldown, record domain retirement and per-platform hosting retirement outcomes, then archive or mark retryable failure.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `ledger_path` | path | Network ledger. |
| `archive_path` | path | Stage-1 archive. |
| `confirm` | boolean | Operator confirmation. |

## Procedure

1. Require explicit confirmation.
2. Require state `cooldown` or `stage_2_failed`.
3. Enforce cooldown elapsed.
4. Recompute snapshot manifest.
5. Refuse if the snapshot changed.
6. Transition ledger to `stage_2_running`.
7. Load purchase logs.
8. Record domain retirement decisions.
9. Record auto-renew warnings without mutation.
10. Record hosting retirement operations per platform: CF Pages archives and CF Workers deletions.
11. Transition to `stage_2_failed` on retryable failures.
12. Transition to `archived` only when all outcomes are terminal.

## Outputs

| Output | Location | Description |
|---|---|---|
| stage_2_report | archive sibling | Retirement and archive results. |

## Verification

- [ ] Early cooldown runs halt.
- [ ] Snapshot manifest remains identical.
- [ ] Failures are retryable.

