# lens-serving-contract - Series Index

Parent seed: `issues/open/lens-serving-contract.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-contract-surfaces

- Parallelization claim:
  - files_disjoint: leaf 01 owns integrations/lens/README.md; leaf 02 owns .claude/skills/dev-lens-connector/** — no shared files
  - runtime_independent: the guide text and the connector halt vocabulary function independently; neither leaf's change requires the other's to operate
  - acceptance_independent: leaf 01 is accepted by the published contract text alone; leaf 02 by halt inventory/prose/fixture agreement alone
- Dependency barrier before next phase: none (single terminal phase). Cross-repo input: both leaves consume the serving preconditions and 404-class strings settled by the `tamdoma-lens` series `mockup-serving-contract` (leaves 01s/02p); final wording lands after those settle.

| Order | Mode | Leaf                       | File                                                    |
|-------|------|----------------------------|----------------------------------------------------------|
| 01    | p    | document-serving-contract  | `01-contract-surfaces/01p-document-serving-contract/`    |
| 02    | p    | extend-halt-vocabulary     | `01-contract-surfaces/02p-extend-halt-vocabulary/`       |
