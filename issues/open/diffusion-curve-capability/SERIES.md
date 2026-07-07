# diffusion-curve-capability - Series Index

Parent seed: `issues/open/diffusion-curve-capability.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-lens-ownership

- Parallelization claim:
  - files_disjoint: single-leaf phase; the leaf owns its doctrine/report-spec/verifier surface set exclusively within the phase
  - runtime_independent: lens-ownership edits function without any sibling leaf landing
  - acceptance_independent: acceptance is provable by a run producing gated lens parts, independent of later leaves
- Dependency barrier before next phase: Leaf 01 lands first; leaves 01 and 02 both edit report-structure.md, recon.md, and the report-coverage verifier scope, so sequential ordering avoids write collisions on shared surfaces.

| Order | Mode | Leaf                        | File                                                       |
|-------|------|-----------------------------|------------------------------------------------------------|
| 01    | s    | render-time-analysis-lenses | `01-lens-ownership/01s-render-time-analysis-lenses/`       |

### 02-social-parity

- Parallelization claim:
  - files_disjoint: single-leaf phase; the leaf owns the tag-vocabulary/substrate/report-spec/verifier surface set exclusively within the phase
  - runtime_independent: the social tag layer functions without any sibling leaf landing
  - acceptance_independent: acceptance is provable by a substrate carrying the social layer and a verifier fixture, independent of later leaves
- Dependency barrier before next phase: Leaves 01-02 land first; leaf 01 also edits report/build-report.md, and the capability leaf inherits leaf 03's single-authority path rule for its new phase deliverables.

| Order | Mode | Leaf                        | File                                                       |
|-------|------|-----------------------------|------------------------------------------------------------|
| 02    | s    | social-brain-analysis-parity | `02-social-parity/02s-social-brain-analysis-parity/`      |

### 03-report-contract

- Parallelization claim:
  - files_disjoint: single-leaf phase; the leaf owns the subroutine-frontmatter/handoff-hook surface set exclusively within the phase
  - runtime_independent: the path-contract fix functions without any sibling leaf landing
  - acceptance_independent: acceptance is provable by dispatch-time validation behavior, independent of later leaves
- Dependency barrier before next phase: Leaves 01-03 land first (gated lens home, four-layer analysis vocabulary, single-authority deliverable paths); shared-ahrefs-capability (standalone, outside this series) must be merged before leaf 04's implementation executes real pulls.

| Order | Mode | Leaf                 | File                                            |
|-------|------|----------------------|--------------------------------------------------|
| 03    | s    | report-path-contract | `03-report-contract/03s-report-path-contract/`  |

### 04-curve-capability

- Parallelization claim:
  - files_disjoint: sequential single-leaf capability phase
  - runtime_independent: sequential single-leaf capability phase
  - acceptance_independent: sequential single-leaf capability phase
- Dependency barrier before next phase: none (terminal phase).

| Order | Mode | Leaf            | File                                       |
|-------|------|-----------------|---------------------------------------------|
| 04    | s    | diffusion-curve | `04-curve-capability/04s-diffusion-curve/` |
