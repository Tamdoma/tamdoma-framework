# satellite-producer-contracts - Series Index

## Series Context

The durable record of the series decision, and the only place the leaves' shared context lives. Every leaf brief references this section rather than restating it.

- Parent intent: Fix the class of defect where a producer's output never reaches the consumer that declares it needs it. In every leaf the producer runs, reports success, and writes something real, while the consumer reads a different path, a different field, or nothing at all, and every gate stays green.
- Observed gap: Producer and consumer contracts are declared in separate places and never reconciled. Nothing in the pipeline asserts that what a phase produced is what the next phase reads, so a silent mismatch survives to the end client.
- Series-wide acceptance: For every leaf, the producer's output provably reaches its declared consumer, a mismatch fails a gate rather than passing silently, and the declaration each side reads names the same artifact.
- Constraints and exclusions: Framework-contract changes only. No per-site data patching and no hand-authored bridge artifacts as a standing mechanism. Extend gates rather than weakening them. Preserve deterministic, replay-testable behavior in every phase touched. Do not invent producer data to satisfy a consumer.
- Split rationale: Seven producer/consumer mismatches across four disjoint contract surfaces. Wave one takes the four leaves that share no file at all - design tokens, link placement, content research reachability, and the Lens connector - so they plan and implement fully in parallel. Wave two is sequential behind wave one only where two leaves would otherwise contend on one contract file: the phase input map, the satellite content skill, and the shared writing rule set.

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential behind at least one declared `serial` dependency.
- A barriered `p` leaf may plan in parallel but implements only after its declared barrier dependencies merge.
- Wave and dependency values are copied from normalized marker-deriver output, never authored in this file.

## Phases

### 01-producer-contracts

- Parallelization claim:
  - files_disjoint: The four leaves own four different contract surfaces - the design-system phase input map and token verifier, the network link-plan and link-payload audit scripts, the content prep routing and research subroutine, and the Lens connector summary formatter - with no shared file.
  - runtime_independent: Each leaf exercises a different run - design-system regeneration, link planning and audit, content prep-scope dispatch, and a Lens review pull - so no run contends with another.
  - acceptance_independent: Each leaf proves its own producer reaches its own consumer, and none consumes another leaf's output as evidence.
- Normalized dependency barriers: none
- Waves and dependencies, copied from normalized marker-deriver output: `design-tokens-path` wave 1, depends on none
- Waves and dependencies, copied from normalized marker-deriver output: `client-link-scope` wave 1, depends on none
- Waves and dependencies, copied from normalized marker-deriver output: `research-artifact-reachability` wave 1, depends on none
- Waves and dependencies, copied from normalized marker-deriver output: `lossy-annotation-summary` wave 1, depends on none

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 01 | p | design-tokens-path | `01-producer-contracts/01p-design-tokens-path/` |
| 02 | p | client-link-scope | `01-producer-contracts/02p-client-link-scope/` |
| 03 | p | research-artifact-reachability | `01-producer-contracts/03p-research-artifact-reachability/` |
| 04 | p | lossy-annotation-summary | `01-producer-contracts/04p-lossy-annotation-summary/` |

### 02-dependent-contracts

- Parallelization claim:
  - files_disjoint: The three leaves write three disjoint surfaces - the page-inventory and weaver per-site input contract, the weaver cross-site divergence path and audit core, and the shared writing-quality rule set and paragraph-rhythm validator.
  - runtime_independent: Each leaf exercises a different run - a bespoke-IA weave, a repeat weave of an already-written page, and a writing-quality gate evaluation.
  - acceptance_independent: Each leaf's acceptance is measured on its own artifact and none consumes another's output.
- Normalized dependency barriers: Leaf 05 `page-kind-propagation` executes only after leaf 01 `design-tokens-path` and leaf 02 `client-link-scope` complete.; Leaf 06 `weaver-cross-site-convergence` executes only after leaf 02 `client-link-scope` complete.; Leaf 07 `style-enforcement-asymmetry` executes only after leaf 03 `research-artifact-reachability` complete.
- Waves and dependencies, copied from normalized marker-deriver output: `page-kind-propagation` wave 2, depends on 01 serial, 02 serial
- Waves and dependencies, copied from normalized marker-deriver output: `weaver-cross-site-convergence` wave 2, depends on 02 serial
- Waves and dependencies, copied from normalized marker-deriver output: `style-enforcement-asymmetry` wave 2, depends on 03 serial

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 05 | s | page-kind-propagation | `02-dependent-contracts/05s-page-kind-propagation/` |
| 06 | s | weaver-cross-site-convergence | `02-dependent-contracts/06s-weaver-cross-site-convergence/` |
| 07 | s | style-enforcement-asymmetry | `02-dependent-contracts/07s-style-enforcement-asymmetry/` |

