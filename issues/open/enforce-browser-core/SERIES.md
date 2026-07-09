# Enforce Browser Core - Series Index

Parent seed: `issues/open/enforce-browser-core.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-purge-legacy

- Parallelization claim:
  - files_disjoint: Leaf 01 touches only the pack doc, two framework docs, two hook test fixture files, one script comment, and one subroutine doc — none of which leaf 02 edits.
  - runtime_independent: Reference purging changes no runtime behavior; nothing in leaf 02 executes against these files at runtime.
  - acceptance_independent: Leaf 01 is accepted by a zero-hit dev-browser search plus passing existing hook tests, independent of any enforcement work.
- Dependency barrier before next phase: Leaf 02's repo-tree zero-violations test over extended scan scope requires leaf 01's purge to have landed.

| Order | Mode | Leaf              | File                                        |
|-------|------|-------------------|---------------------------------------------|
| 01    | s    | purge-dev-browser | `01-purge-legacy/01s-purge-dev-browser/`    |

### 02-enforce-policy

- Parallelization claim:
  - files_disjoint: Leaf 02 touches only default-browser-policy.ts, a new enforcement rule file, enforcement wiring, fixtures, and tests — none of which leaf 01 edits.
  - runtime_independent: The enforcement layer runs independently of leaf 01's doc/fixture edits.
  - acceptance_independent: Leaf 02 is accepted by its own red-team fixture tests and rule unit tests; only the repo-tree zero-violations sweep depends on leaf 01 via the declared barrier.
- Dependency barrier before next phase: none

| Order | Mode | Leaf           | File                                     |
|-------|------|----------------|-------------------------------------------|
| 02    | s    | enforce-policy | `02-enforce-policy/02s-enforce-policy/`  |
