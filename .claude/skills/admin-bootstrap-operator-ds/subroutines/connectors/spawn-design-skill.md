---
name: spawn-design-skill
parent_skill: admin-bootstrap-operator-ds
inputs:
  required:
  - key: handoff_path
    type: path
    description: Handoff JSON path for the spawned skill.
  - key: output_path
    type: path
    description: Output directory path.
  optional:
  - key: force
    type: boolean
    description: Rebuild the shared operator design system after archiving the existing output.
---

# Subroutine: connectors/spawn-design-skill

## Purpose

Invoke `design-create-design-system` with the composed handoff, or load the private mock-upstream fixture during tests.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `handoff_path` | path | Handoff JSON for `design-create-design-system`. |
| `output_path` | path | Shared operator design-system output path. |

## Procedure

1. If `BOOTSTRAP_TEST_MOCK_UPSTREAM` is set in the test environment, load that fixture path through `loadMockFixture`.
2. Otherwise spawn `design-create-design-system` with `handoff_path`.
3. Capture exit status, stdout tail, stderr tail, and full log path.
4. On failure, call `haltWithRename(_operator/, [lockPath], "DESIGN_SKILL_SPAWN_FAILED", ...)`.

## Outputs

| Output | Location | Description |
|---|---|---|
| SpawnDesignSkillResult | memory | Structured upstream or mock result. |

## Verification

- [ ] Mock fixture protocol writes declared `output_files` only under the requested output path.
- [ ] Mock env var is not documented as public operator API.
- [ ] Real spawn receives the composed handoff path.
- [ ] Failure includes exit status, last error line, and handoff path.

## HALT Conditions

- `DESIGN_SKILL_SPAWN_FAILED` - Upstream or mock fixture returns a failed result.
