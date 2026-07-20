# Subroutine: prep/load-defaults

## Purpose

Load the skill's static teardown defaults and merge operator-provided overrides from the handoff.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `defaults_path` | path | `data/teardown-defaults.json`. |
| `handoff.inputs` | object | Operator override fields. |

## Procedure

1. Load defaults JSON.
2. Validate cooldown days.
3. Validate default retirement mode.
4. Validate archive layout version.
5. Validate link-removal build mode.
6. Validate abort window days.
7. Apply handoff cooldown override when provided.
8. Apply handoff retirement mode override when provided.
9. Reject unknown retirement modes.
10. Keep defaults immutable on disk.
11. Return resolved defaults.
12. Halt on malformed values.

## Outputs

| Output | Location | Description |
|---|---|---|
| defaults | runtime | Resolved default values. |

## Verification

- [ ] Defaults file is not rewritten.
- [ ] Unknown modes halt.
- [ ] Cooldown remains numeric.

