# satellite-render-fidelity - Series Index

## Series Context

The durable record of the series decision, and the only place the leaves' shared context lives. Every leaf brief references this section rather than restating it.

- Parent intent: Close the gap between what the satellite build pipeline declares it produces and what a built site actually renders. Each leaf is a case where the pipeline shipped output that violated its own contract and no verification stage caught it, so the defect reached a human reviewer or the end client instead of a gate.
- Observed gap: Verification is desktop-shaped and contract-blind. Structural variety, mobile-viewport geometry, and brand-identity provenance are all asserted nowhere, so a build can satisfy every existing gate while being visibly wrong.
- Series-wide acceptance: A freshly built network has structurally distinct members, records a machine-checkable mobile-viewport verdict per site, and carries business-derived brand identity in both its assets and its rendered header, with a gate covering each of the three.
- Constraints and exclusions: Framework-contract changes only. Do not weaken or repurpose the anonymizer to compensate for a missing build-side mechanism. Do not encode aesthetic judgment into any gate. Do not hand-correct per-site CSS or assets as a substitute for a contract fix. Do not retroactively re-run previously approved networks.
- Split rationale: The three defects share an originating build but not a file. Layout owns the build kit, mobile owns the audit and blueprint verification path, and brand owns the synthesis skills. Layout and mobile are fully disjoint and run in parallel; brand is sequential because it must add a logo input to the same header template layout reshapes and must keep mobile's geometry invariants passing.

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential behind at least one declared `serial` dependency.
- A barriered `p` leaf may plan in parallel but implements only after its declared barrier dependencies merge.
- Wave and dependency values are copied from normalized marker-deriver output, never authored in this file.

## Phases

### 01-rendered-output

- Parallelization claim:
  - files_disjoint: The two leaves share no file - layout owns the build kit templates and DOM permutation scripts, while mobile owns the audit core, the blueprint contract and the blueprint test path.
  - runtime_independent: Each leaf verifies against its own surface - a built network DOM for layout, a headless mobile render for mobile - with no shared runtime state.
  - acceptance_independent: Each leaf proves a distinct check exists - structural variety across network members, and a mobile-viewport layout verdict - and neither consumes the other's output.
- Normalized dependency barriers: none
- Waves and dependencies, copied from normalized marker-deriver output: `satellite-layout-uniformity` wave 1, depends on none
- Waves and dependencies, copied from normalized marker-deriver output: `mobile-render-verification` wave 1, depends on none

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 01 | p | satellite-layout-uniformity | `01-rendered-output/01p-satellite-layout-uniformity/` |
| 02 | p | mobile-render-verification | `01-rendered-output/02p-mobile-render-verification/` |

### 02-brand-assets

- Parallelization claim:
  - files_disjoint: Single-leaf phase; it is the only writer of the brand-asset synthesis skills and the operator image brief.
  - runtime_independent: Single-leaf phase with no sibling to contend with at runtime.
  - acceptance_independent: Single-leaf phase whose acceptance is proved on its own built-site brand assets.
- Normalized dependency barriers: Leaf 03 `brand-identity-wiring` executes only after leaf 01 `satellite-layout-uniformity` and leaf 02 `mobile-render-verification` complete.
- Waves and dependencies, copied from normalized marker-deriver output: `brand-identity-wiring` wave 2, depends on 01 serial, 02 serial

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 03 | s | brand-identity-wiring | `02-brand-assets/03s-brand-identity-wiring/` |

