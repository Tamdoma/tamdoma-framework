---
name: load-operator-persona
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

# Subroutine: prep/load-operator-persona

## Purpose

Read the fixed operator persona JSON and validate it against the v1 persona contract before any upstream handoff is composed.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `_persona_path` | path | Private test-harness override; default is `data/operator-persona.json`. |

## Procedure

1. Resolve `_persona_path` only when supplied by the internal test harness.
2. Read the persona JSON.
3. Validate `_persona_version: "1.0.0"`.
4. Validate required persona fields and brand color hex values using `libraries/admin-bootstrap-operator-ds-core.ts`.
5. Return the parsed `OperatorPersona`.

## Outputs

| Output | Location | Description |
|---|---|---|
| OperatorPersona | memory | Validated persona object. |

## Verification

- [ ] Malformed JSON halts with `OPERATOR_PERSONA_MALFORMED`.
- [ ] Incompatible `_persona_version` halts with `OPERATOR_PERSONA_VERSION_DRIFT`.
- [ ] Private `_persona_path` is accepted only as an internal test affordance.

## HALT Conditions

- `OPERATOR_PERSONA_MALFORMED` - Persona JSON is malformed or fails the v1 shape.
- `OPERATOR_PERSONA_VERSION_DRIFT` - Persona version is not compatible with schema version `"1.0.0"`.
