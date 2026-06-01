# issue-state-refactor - Series Index

Parent seed: `issues/refactor-issues.md`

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

| Order | Mode | Leaf             | File                                             |
|-------|------|------------------|--------------------------------------------------|
| 01    | s    | state-foundation | `01-foundation/01s-state-foundation.md`  |

### 02-read-cutover

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 02-read-cutover merged to main

| Order | Mode | Leaf         | File                                          |
|-------|------|--------------|-----------------------------------------------|
| 02 | s | read-cutover | `02-read-cutover/02s-read-cutover.md` |

### 03-write-cutover-unify

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 03-write-cutover-unify merged to main

| Order | Mode | Leaf               | File                                                          |
|-------|------|--------------------|---------------------------------------------------------------|
| 03 | s | write-cutover-unify | `03-write-cutover-unify/03s-write-cutover-unify.md` |

### 04-migrate-and-retire

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 04-migrate-and-retire merged to main

| Order | Mode | Leaf              | File                                                        |
|-------|------|-------------------|-------------------------------------------------------------|
| 04    | s    | migrate-and-retire | `04-migrate-and-retire/04s-migrate-and-retire.md`  |

### 05-worktree-relocate-automate

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 05-worktree-relocate-automate merged to main

| Order | Mode | Leaf                       | File                                                                          |
|-------|------|----------------------------|-------------------------------------------------------------------------------|
| 05    | s    | worktree-relocate-automate | `05-worktree-relocate-automate/05s-worktree-relocate-automate.md`     |

### 06-init-issues-skill

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: 06-init-issues-skill merged to main

| Order | Mode | Leaf             | File                                                    |
|-------|------|------------------|---------------------------------------------------------|
| 06    | s    | init-issues-skill | `06-init-issues-skill/06s-init-issues-skill.md` |

### 07-merge-approval-gate

- Parallelization claim:
  - files_disjoint: single sequential leaf
  - runtime_independent: single sequential leaf
  - acceptance_independent: single sequential leaf
- Dependency barrier before next phase: none - final phase

| Order | Mode | Leaf                | File                                                          |
|-------|------|---------------------|---------------------------------------------------------------|
| 07    | s    | merge-approval-gate | `07-merge-approval-gate/07s-merge-approval-gate.md` |
