# schema-handoff-and-scope - Series Index

Parent seed: `issues/open/fix-upgrade-schema.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-handoff-binding

- Parallelization claim:
  - files_disjoint: Leaf 01 edits the dev-build-astro input contract plus the three website blueprint dev-phase handoffs; Leaf 02 adds a new validation hook plus a producer-side deliverable declaration; no shared file.
  - runtime_independent: The binding wiring and the unconsumed-deliverable gate are built and tested independently; the gate proves it fires against a fixtured unbound blueprint, not the live repo state.
  - acceptance_independent: Leaf 01 passes when the input key and the three typed handoff edges exist; Leaf 02 passes when the gate fires on a fixtured unbound case and the declaration mechanism exists.
- Dependency barrier before next phase: Leaf 01 (`consumer-input-binding`) has landed the `schema_recommendations_path` input on dev-build-astro so the renderer can read it.

| Order | Mode | Leaf                        | File                                                   |
|-------|------|-----------------------------|--------------------------------------------------------|
| 01    | p    | consumer-input-binding      | `01-handoff-binding/01p-consumer-input-binding/`       |
| 02    | p    | unconsumed-deliverable-gate | `01-handoff-binding/02p-unconsumed-deliverable-gate/`  |

### 02-schema-subphase

- Parallelization claim:
  - files_disjoint: Single leaf; owns the dev-build-astro phase 5.1a "Schema definition" subphase exclusively.
  - runtime_independent: Single leaf.
  - acceptance_independent: Single leaf.
- Dependency barrier before next phase: The phase 5.1a renderer reads `schema_recommendations_path` and emits one resolved `@graph` per page with no placeholder tokens.

| Order | Mode | Leaf              | File                                          |
|-------|------|-------------------|-----------------------------------------------|
| 03    | s    | graph-id-renderer | `02-schema-subphase/03s-graph-id-renderer/`   |

### 03-scope-conformance

- Parallelization claim:
  - files_disjoint: Single leaf; owns the schema-conformance verifier script plus the three per-scope fixtures.
  - runtime_independent: Single leaf.
  - acceptance_independent: Single leaf.
- Dependency barrier before next phase: A registered schema-conformance gate passes for local, national, and e-commerce fixtures.

| Order | Mode | Leaf                    | File                                                 |
|-------|------|-------------------------|------------------------------------------------------|
| 04    | s    | multi-scope-conformance | `03-scope-conformance/04s-multi-scope-conformance/`  |

### 04-integration

- Parallelization claim:
  - files_disjoint: sequential single-leaf integration phase.
  - runtime_independent: sequential single-leaf integration phase.
  - acceptance_independent: sequential single-leaf integration phase.
- Dependency barrier before next phase: none (terminal phase).

| Order | Mode | Leaf                     | File                                              |
|-------|------|--------------------------|---------------------------------------------------|
| 05    | s    | cross-scope-build-verify | `04-integration/05s-cross-scope-build-verify/`    |
