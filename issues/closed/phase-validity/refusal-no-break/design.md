# Design: refusal-no-break

## Binding decisions, verbatim

Source fork: issues/chart/phase-validity/forks/phase-history.md (A's picks under autopilot, 2026-10-29).

- Q1 = 1a: `handoff-schema.ts` `refuse` keeps `pushBlock` (and so the ledger line) and records no hard-break, for every refusal code; stored `contract-input` facts block nothing in every reader that judges hard-breaks (`triageRefusals`, `problemBlocking`, `attemptEvidenceClear`), matched by the fact's structured `boundary`; `context-delivery`, `execution` and `effort` breaks unchanged. Reason: a refusal ran nothing and owes nothing; removes the trap for every code and for deleted handoffs. Rejected: clear on assigned-skill completion (third replacement path, deleted handoff stays live); exempt one code (other codes keep the trap); operator acceptance of hard-breaks (C). Dissent: none.

Excluded binding decisions: Q2 open-phase predicate (closed-phase-history), Q3 retention (phase-leave-retention), Q4 dual-flag close (single-close-contract).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md: the bug fix shows its failing case on the base first (criteria 1 and 2); proofs are the leaf's own tests at the real module and CLI boundaries (a scratch `pretool-skill` hook invocation for criterion 1's ledger line, since only its exit appends it; the `handoff-schema` rule run for the block code and absent hard-break; `advance-phase.ts` `decide`; `readBlockingProblems` and `attemptEvidenceClear` for criterion 4) (B,C) with scratch hook state and handoffs built in the test, no live model call and no new proof machinery; expected results come from the base run or independent fixtures; tests that assert the old recording are rewritten to assert the ledger line and no break, with the reason stated.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` (`refuse` loses its `recordHardBreak` call and the now-unused imports); `.claude/hooks/infrastructure/residue-triage.ts` (`problemBlocking`, `attemptEvidenceClear`); `.claude/workflow/scripts/advance-phase.ts` (`triageRefusals`, beside its existing `effort` boundary skip); `.claude/hooks/tests/residue-hard-break.test.ts` and any test asserting the refusal recording.

Interfaces: `HardBreakBoundary` keeps `'contract-input'`, because stored facts in existing `.hook-state.json` files still carry it; no code writes it after this leaf. The skip reads `state.hard_breaks[problem.evidence_revision].boundary`, never message text or handoff existence.

State relied on (B,C): `pushBlock` records the structured block in the rule result; `hook-logger.ts` `exitBlock` appends the block-ledger line (`appendLedgerLine`) when `pretool-skill.ts` exits blocking. The rule's block code and message stay unchanged. After this leaf the hard-break writers are `skill-completion.ts` (`context-delivery`) and `hook-state-tracking.ts` `recordDispatchFailure` (`execution`) and `setEffortFailure` (`effort`); no code writes `contract-input`.

Open for the plan: whether a hard-break problem whose fact is missing from `hard_breaks` (a problem written before its fact, or a fact pruned) keeps today's blocking in each of the three readers; the leaf must not change that case.

Excluded: residue of closed phases (closed-phase-history); deleting stored facts when their phase leaves (phase-leave-retention); context-delivery breaks whose handoff file is deleted (recorded only in the chart).
