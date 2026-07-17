# Framework Redundancy Removal - Series Index

Parent seed: `issues/open/framework-redundancy-removal.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-learnings-removal

- Parallelization claim:
  - files_disjoint: single-leaf phase; no intra-phase parallelism claimed
  - runtime_independent: single-leaf phase; no intra-phase parallelism claimed
  - acceptance_independent: single-leaf phase; no intra-phase parallelism claimed
- Dependency barrier before next phase: starts after phase 01 merges; shares orchestrator.md and reference-index.md surfaces

| Order | Mode | Leaf              | File                                              |
|-------|------|-------------------|---------------------------------------------------|
| 01    | s    | learnings-removal | `01-learnings-removal/01s-learnings-removal/`     |

### 02-improve-category

- Parallelization claim:
  - files_disjoint: single-leaf phase; no intra-phase parallelism claimed
  - runtime_independent: single-leaf phase; no intra-phase parallelism claimed
  - acceptance_independent: single-leaf phase; no intra-phase parallelism claimed
- Dependency barrier before next phase: starts after phase 02 merges; shares orchestrator.md, llm-context.md, and reference-index.md surfaces

| Order | Mode | Leaf             | File                                            |
|-------|------|------------------|--------------------------------------------------|
| 02    | s    | improve-category | `02-improve-category/02s-improve-category/`     |

### 03-skill-retirements

- Parallelization claim:
  - files_disjoint: single-leaf phase; no intra-phase parallelism claimed
  - runtime_independent: single-leaf phase; no intra-phase parallelism claimed
  - acceptance_independent: single-leaf phase; no intra-phase parallelism claimed
- Dependency barrier before next phase: starts after phases 01-03 have all merged

| Order | Mode | Leaf              | File                                              |
|-------|------|-------------------|---------------------------------------------------|
| 03    | s    | skill-retirements | `03-skill-retirements/03s-skill-retirements/`     |

### 04-removal-verify

- Integration phase: sequential single-leaf integration phase.
- Parallelization claim:
  - files_disjoint: sequential single-leaf integration phase
  - runtime_independent: sequential single-leaf integration phase
  - acceptance_independent: sequential single-leaf integration phase
- Dependency barrier before next phase: none

| Order | Mode | Leaf           | File                                        |
|-------|------|----------------|----------------------------------------------|
| 04    | s    | removal-verify | `04-removal-verify/04s-removal-verify/`     |
