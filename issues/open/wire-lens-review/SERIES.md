# Wire Lens Review - Series Index

Parent seed: `issues/open/wire-lens-review.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-foundations

- Parallelization claim:
  - files_disjoint: leaf 01 touches .claude/skills/admin-activate-partner/** plus its docs rows, leaf 02 touches integrations/lens/** only, leaf 03 touches .claude/skills/design-create-mockup/** only
  - runtime_independent: partner activation, runner commands, and the refine subroutine each execute and verify without the other two existing
  - acceptance_independent: each leaf's acceptance is provable with fixtures local to its own surface
- Dependency barrier before next phase: lens-mint-key must reach D-merge before leaf 02's provisioning commands execute live (satisfied 2026-07-05); the upload command moved to leaf 06 in `04-upload-integration`

| Order | Mode | Leaf                 | File                                              |
|-------|------|----------------------|---------------------------------------------------|
| 01    | p    | partner-activation   | `01-foundations/01p-partner-activation/`          |
| 02    | p    | lens-runner-commands | `01-foundations/02p-lens-runner-commands/`        |
| 03    | p    | mockup-refine-mode   | `01-foundations/03p-mockup-refine-mode/`          |

### 02-connector

- Parallelization claim:
  - files_disjoint: sequential single-leaf phase
  - runtime_independent: sequential single-leaf phase
  - acceptance_independent: sequential single-leaf phase
- Dependency barrier before next phase: all three 01-foundations leaves merged

| Order | Mode | Leaf                 | File                                              |
|-------|------|----------------------|---------------------------------------------------|
| 04    | s    | lens-connector-skill | `02-connector/04s-lens-connector-skill/`          |

### 03-blueprint-wiring

- Integration phase.
- Parallelization claim:
  - files_disjoint: sequential single-leaf integration phase
  - runtime_independent: sequential single-leaf integration phase
  - acceptance_independent: sequential single-leaf integration phase
- Dependency barrier before next phase: 02-connector leaf merged

| Order | Mode | Leaf                  | File                                              |
|-------|------|-----------------------|---------------------------------------------------|
| 05    | s    | blueprint-lens-phases | `03-blueprint-wiring/05s-blueprint-lens-phases/`  |

### 04-upload-integration

- Parallelization claim:
  - files_disjoint: sequential single-leaf phase
  - runtime_independent: sequential single-leaf phase
  - acceptance_independent: sequential single-leaf phase
- Dependency barrier before next phase: the tamdoma-lens upload route must reach D-merge and be deployed to production before this leaf implements or live-verifies

| Order | Mode | Leaf                | File                                             |
|-------|------|---------------------|--------------------------------------------------|
| 06    | s    | lens-upload-command | `04-upload-integration/06s-lens-upload-command/` |
