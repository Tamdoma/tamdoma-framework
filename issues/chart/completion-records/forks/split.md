# Split

## Question

1. One issue with three leaves, or three standalone issues with one leaf each? 1a three standalone issues, no blocked-by. 1b one issue.

## Findings

- All slots: three independently checkable outcomes, no consumed output between them or with open leaves in render-coverage-truth and repair-loop-closure; shared files are merge order only (../slots/forks-merged.md Split; rebuttals: none).
- Charting proof (A, 2026-11-20): `bun test --timeout=30000 --isolate` over promotion-recheck, deliverable-notice, userprompt-deliverable-gate, residue-verdicts, deliverable-verification, phase-advance-decisions, walk-receipt, lost-receipt-replay, manual-phase-close, hook-state and manual-gate-entry tests on main 4e5832fe2c, bun 1.4.5, local shell, no credential: 331 pass, 0 fail, checkout clean afterwards; cleanup none (temp dirs). Limits: baseline only, proves the helpers and the negative controls the leaves name exist and pass on main, not any changed behavior; the same files without `--isolate` report 13 cross-file failures. Linked from each leaf's readiness.yaml `proofs`.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-20, not operator words: 1a. Issues `accepted-deliverable-close` (leaf `deliverable-acceptance-close`, #763), `finished-walk-entry` (leaf `finished-walk-orphan-entry`, #765), `top-level-phase-write` (leaf `progression-field-write`, #773). Reason: one completion owner per seed, each closes as soon as its leaf lands (speed, signpost 5a one leaf per outcome). Rejected 1b: all seeds wait for the slowest leaf.
