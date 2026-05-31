# issue-state-refactor - Series Index

Parent seed: `issues/P-draft-refactor-issues.md`

## Execution Legend

- `p` in `P-draft-<NN>p-...` = parallelizable within its dependency wave.
- `s` in `P-draft-<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-foundation

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 01-foundation merged to main

| Order | Mode | State   | Leaf             | File                                             |
|-------|------|---------|------------------|--------------------------------------------------|
| 01    | s    | P-draft | state-foundation | `01-foundation/P-draft-01s-state-foundation.md`  |

### 02-read-cutover

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 02-read-cutover merged to main

| Order | Mode | State   | Leaf         | File                                          |
|-------|------|---------|--------------|-----------------------------------------------|
| 02    | s    | P-draft | read-cutover | `02-read-cutover/P-draft-02s-read-cutover.md` |

### 03-write-cutover-unify

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 03-write-cutover-unify merged to main

| Order | Mode | State   | Leaf               | File                                                          |
|-------|------|---------|--------------------|---------------------------------------------------------------|
| 03    | s    | P-draft | write-cutover-unify | `03-write-cutover-unify/P-draft-03s-write-cutover-unify.md`  |

### 04-migrate-and-retire

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 04-migrate-and-retire merged to main

| Order | Mode | State   | Leaf              | File                                                        |
|-------|------|---------|-------------------|-------------------------------------------------------------|
| 04    | s    | P-draft | migrate-and-retire | `04-migrate-and-retire/P-draft-04s-migrate-and-retire.md`  |

### 05-worktree-relocate-automate

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 05-worktree-relocate-automate merged to main

| Order | Mode | State   | Leaf                       | File                                                                          |
|-------|------|---------|----------------------------|-------------------------------------------------------------------------------|
| 05    | s    | P-draft | worktree-relocate-automate | `05-worktree-relocate-automate/P-draft-05s-worktree-relocate-automate.md`     |

### 06-init-issues-skill

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: none - final phase

| Order | Mode | State   | Leaf             | File                                                    |
|-------|------|---------|------------------|---------------------------------------------------------|
| 06    | s    | P-draft | init-issues-skill | `06-init-issues-skill/P-draft-06s-init-issues-skill.md` |
