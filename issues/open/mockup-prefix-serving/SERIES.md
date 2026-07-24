# Mockup Prefix Serving - Series Index

Parent seed: `issues/open/mockup-prefix-serving.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-router-navigation

- Parallelization claim:
  - files_disjoint: single-leaf phase; no intra-phase parallelism claimed
  - runtime_independent: single-leaf phase; no intra-phase parallelism claimed
  - acceptance_independent: leaf acceptance is verifiable alone via a prefixed-serve in-page-navigation check
- Dependency barrier before next phase: leaf 01's mockup-build router decision (router omission mode plus non-router init fallback) is settled and merged before phase 02 planning runs against the resulting runtime

| Order | Mode | Leaf                      | File                                                    |
|-------|------|---------------------------|---------------------------------------------------------|
| 01    | s    | router-prefix-navigation  | `01-router-navigation/01s-router-prefix-navigation/`    |

### 02-script-urls

- Parallelization claim:
  - files_disjoint: single-leaf phase; no intra-phase parallelism claimed
  - runtime_independent: single-leaf phase; no intra-phase parallelism claimed
  - acceptance_independent: leaf acceptance is verifiable alone via a prefixed-serve JS-emitted-asset check
- Dependency barrier before next phase: none

| Order | Mode | Leaf              | File                                    |
|-------|------|-------------------|-----------------------------------------|
| 02    | s    | script-url-rebase | `02-script-urls/02s-script-url-rebase/` |
