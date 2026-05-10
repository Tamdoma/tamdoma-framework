# Subroutine: prep/compose-handoff

## Purpose

Compose the `design-create-design-system` handoff JSON using the resolved operator-tooling system-font mode.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `operator_persona` | object | Parsed operator persona from `prep/load-operator-persona`. |

## Procedure

1. Read upstream `design-create-design-system/SKILL.md` inputs at compose time.
2. Halt on upstream input contract drift.
3. Map the fixed operator persona into upstream handoff inputs.
4. Set `discovery_answers.theme_mode` to `"both"`.
5. Set `discovery_answers.typography_class` to `"system-fonts-operator-tooling"`.
6. Write `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.<safe-iso>.json`.

## Outputs

| Output | Location | Description |
|---|---|---|
| handoff JSON | `.spec/orchestrator/handoffs/` | Upstream design-create-design-system handoff. |

## Verification

- [ ] Upstream required input drift halts with `UPSTREAM_INPUT_CONTRACT_DRIFT`.
- [ ] Handoff contains `verified_inputs: ["output_path"]`.
- [ ] Handoff contains `typography_class: "system-fonts-operator-tooling"`.

## HALT Conditions

- `UPSTREAM_INPUT_CONTRACT_DRIFT` - Upstream input contract no longer matches the implementation plan.
