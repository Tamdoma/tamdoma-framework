# Extension System - Series Index

Parent seed: `issues/open/extension-system.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-contracts

- Parallelization claim:
  - files_disjoint: each leaf owns a different contract surface - new extension schema plus registry home, blueprint schema plus blueprint template, state schema plus state template
  - runtime_independent: each contract validates standalone with no shared runtime behavior
  - acceptance_independent: each leaf is accepted by its own schema or template validating with existing surfaces unchanged
- Dependency barrier before next phase: all 01-contracts leaves merged so the extension, blueprint, and state contracts exist

| Order | Mode | Leaf                    | File                                              |
|-------|------|-------------------------|---------------------------------------------------|
| 01    | p    | extension-schema        | `01-contracts/01p-extension-schema/`              |
| 02    | p    | blueprint-attach-fields | `01-contracts/02p-blueprint-attach-fields/`       |
| 03    | p    | state-selection-fields  | `01-contracts/03p-state-selection-fields/`        |

### 02-runtime

- Parallelization claim:
  - files_disjoint: selection-flow owns the admin-select-blueprint skill surface while walk-composition owns orchestrator workflow runbook surfaces
  - runtime_independent: selection writes state fields while composition is specified against given state fixtures with no shared mutable surface
  - acceptance_independent: selection is accepted by state writes and boundary refusal behavior while composition is accepted by documented deterministic derivation
- Dependency barrier before next phase: 02-runtime leaves merged so composition and selection semantics are fixed

| Order | Mode | Leaf             | File                                  |
|-------|------|------------------|----------------------------------------|
| 04    | p    | selection-flow   | `02-runtime/04p-selection-flow/`      |
| 05    | p    | walk-composition | `02-runtime/05p-walk-composition/`    |

### 03-verification

- Parallelization claim:
  - files_disjoint: sequential single-leaf verification phase
  - runtime_independent: sequential single-leaf verification phase
  - acceptance_independent: sequential single-leaf verification phase
- Dependency barrier before next phase: 03-verification merged so the gates exist before the end-to-end proof

| Order | Mode | Leaf         | File                                  |
|-------|------|--------------|----------------------------------------|
| 06    | s    | verify-gates | `03-verification/06s-verify-gates/`   |

### 04-integration

- Parallelization claim:
  - files_disjoint: sequential single-leaf integration phase
  - runtime_independent: sequential single-leaf integration phase
  - acceptance_independent: sequential single-leaf integration phase
- Dependency barrier before next phase: 04-integration merged so the proven fixture is the acceptance target

| Order | Mode | Leaf              | File                                      |
|-------|------|-------------------|--------------------------------------------|
| 07    | s    | fixture-extension | `04-integration/07s-fixture-extension/`   |

### 05-authoring

- Parallelization claim:
  - files_disjoint: sequential single-leaf authoring phase
  - runtime_independent: sequential single-leaf authoring phase
  - acceptance_independent: sequential single-leaf authoring phase
- Dependency barrier before next phase: none

| Order | Mode | Leaf                  | File                                          |
|-------|------|-----------------------|------------------------------------------------|
| 08    | s    | meta-create-extension | `05-authoring/08s-meta-create-extension/`     |
