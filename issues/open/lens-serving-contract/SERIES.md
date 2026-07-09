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
- Dependency barrier before next phase: none (single terminal phase). Cross-repo input: leaf 01 consumes the serving preconditions settled by the `tamdoma-lens` series `mockup-serving-contract` leaf 01s: promoted partner `mockup_host`, host-preserving Cloudflare routing/SaaS custom hostname, R2 object existence, and the 30s host-cache bound. Both leaves still consume the 404-class strings from Lens leaf 02p once they settle.

| Order | Mode | Leaf                       | File                                                    |
|-------|------|----------------------------|----------------------------------------------------------|
| 01    | p    | document-serving-contract  | `01-contract-surfaces/01p-document-serving-contract/`    |
| 02    | p    | extend-halt-vocabulary     | `01-contract-surfaces/02p-extend-halt-vocabulary/`       |
