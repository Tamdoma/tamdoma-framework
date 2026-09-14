---
name: preflight
parent_skill: admin-bootstrap-operator-ds
inputs:
  required:
  - key: output_path
    type: path
    description: Output directory path.
  - key: lock_path
    type: path
    description: Bootstrap lock file path.
  optional:
  - key: force
    type: boolean
    description: Rebuild the shared operator design system after archiving the existing output.
---

# Subroutine: validation/preflight

## Purpose

Acquire the bootstrap lock and verify that the upstream design skill is compatible before idempotency or mutable bootstrap work.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `output_path` | path | `.claude/shared/design-systems/_operator/`. |
| `lock_path` | path | `.claude/shared/design-systems/_operator.bootstrap.lock`. |

## Procedure

1. Read `design-create-design-system/SKILL.md` and verify the version matches `["3.0.0", "3.0.x"]`.
2. Acquire the lock with atomic exclusive create.
3. If a recent lock exists, halt with the owning PID.
4. If a stale lock exists, remove it and take over.

The explicit output-parent writability probe belongs in `phases/bootstrap` after the default no-op idempotency short-circuit, so no-op invocations do not leave a probe-write footprint.

## Outputs

| Output | Location | Description |
|---|---|---|
| LockAcquisition | memory and lock file | Lock metadata including stale takeover status. |

## Verification

- [ ] Recent existing lock halts with `BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION`.
- [ ] Stale lock older than 600 seconds is taken over.
- [ ] Incompatible upstream version halts before output mutation.
- [ ] Default no-op idempotency can return before any explicit output-parent writability probe.

## HALT Conditions

- `DESIGN_SKILL_VERSION_INCOMPATIBLE` - Upstream skill version is outside the compatible range.
- `BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION` - Another recent bootstrap lock exists.
- `OPERATOR_DS_PATH_NOT_WRITABLE` - Output parent cannot be written.
