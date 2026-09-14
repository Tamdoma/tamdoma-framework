---
name: bootstrap
parent_skill: admin-bootstrap-operator-ds
inputs:
  optional:
  - key: force
    type: boolean
    description: Rebuild the shared operator design system after archiving the existing output.
  - key: _persona_path
    type: path
    description: Operator persona file path.
---

# Subroutine: phases/bootstrap

## Purpose

Run the default or force operator design-system bootstrap flow.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `force` | boolean | Optional force rebuild flag; defaults to false. |
| `_persona_path` | path | Private test-only persona fixture path. |

## Procedure

1. Run `validation/preflight` to verify the upstream design skill version and acquire `.claude/shared/design-systems/_operator.bootstrap.lock`.
2. If `force` is false, run `validation/idempotency-check`.
3. When idempotency validates the existing `_operator/`, release the lock and return the no-op `BootstrapResult` without writing deliverable or audit-log files.
4. Verify the output parent directory is writable before any `_operator/` mutation.
5. If `force` is true, classify and archive any existing `_operator/` as `.archived.<safe-iso>/` or `.invalid-archived.<safe-iso>/`.
6. Run `prep/load-operator-persona`, then `prep/compose-handoff`.
7. Run `connectors/spawn-design-skill`.
8. Run `validation/post-bootstrap`.
9. Run `finalize/write-bootstrap-log`.
10. Release the lock and return the completed `BootstrapResult`.

## Outputs

| Output | Location | Description |
|---|---|---|
| BootstrapResult | task response | No-op result before the gate, full bootstrap result after the gate. |

## Verification

- [ ] Default valid-output path releases the lock and performs no deliverable or audit-log writes.
- [ ] Missing or invalid output proceeds through upstream spawn and post-bootstrap validation.
- [ ] Force mode archives prior output and restores a valid archive on failure.

## HALT Conditions

- `DESIGN_SKILL_SPAWN_FAILED` - Upstream or mock fixture returns a failed result.
- `BOOTSTRAP_OUTPUT_INVALID` - Generated output fails the structural contract.
- `FORCE_REBOOTSTRAP_ROLLED_BACK` - Force rebuild failed and a valid prior output was restored.
- `FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS` - Force rebuild failed with only an invalid archived prior output.
