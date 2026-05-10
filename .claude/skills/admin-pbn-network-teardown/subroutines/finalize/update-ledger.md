# Subroutine: finalize/update-ledger

## Purpose

Update only documented tear-down ledger fields after a validated phase transition.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `ledger_path` | path | Network ledger. |
| `state_patch` | object | Allowed tear-down field updates. |

## Procedure

1. Load the ledger.
2. Validate the current state allows the requested transition.
3. Apply only tear-down fields.
4. Preserve unrelated ledger content.
5. Write `stage_1_running` before deploy work begins.
6. Write `cooldown` only after snapshot, deploy, and live verify pass.
7. Write `stage_2_running` before stage 2 operations begin.
8. Write `stage_2_failed` when any required operation fails.
9. Write `archived` only after terminal outcomes.
10. Write `aborted` only during cooldown.
11. Use atomic write semantics.
12. Halt on illegal transitions.

## Outputs

| Output | Location | Description |
|---|---|---|
| ledger | `ledger.json` | Updated tear-down fields. |

## Verification

- [ ] Unrelated ledger fields are preserved.
- [ ] Illegal states are refused.
- [ ] Terminal states match the report.

