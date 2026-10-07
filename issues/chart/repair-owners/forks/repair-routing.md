# Repair routing

## Question
Q1: Split foundation gates by artifact owner, or emit typed repairs dispatched to the right worker?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

## Findings
- B C19-Q1; A: component repair skill vs keep unmappable plus operator path; per-gate repairs location.
- Round 26 exchange (2026-10-06, batched with sibling forks): A view repair-owners/slots/round26-A.md, B blind round repair-owners/slots/round26-B.md, merged repair-owners/slots/round26-merged.md (rebuttal applied), rebuttal repair-owners/slots/round26-rebuttal-B.md. Recommend 1a split foundation into data and component checks with a focused component repair contract, 2a gates bound to the skill route names, 3a inline on the L04 sample with the unused batch path retired (A) (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 26 Q1: 1a.

Reason (operator, recommended option): each problem goes to a worker that can legally fix it.

- Foundation verification splits into a data check (repaired by dev-extract-batch) and a component check. Both pass before page assembly, keeping the foundation barrier (local-business-website.md:161-173).
- The component check has its own focused repair: a component finding kind (replacing unmappable at component-coverage.md:58-65) with path, identifier, missing behavior and facts, dispatched to dev-build-astro apply-change with parent-injected inputs, never through the batch builder (batch-lane.ts:347-419). Acceptance is a fresh verifier run with an empty envelope, satisfying advance-phase.ts:347-388 or migrating it.
- Findings with no extraction unit (script-generated pages, content-extraction-coverage.md:61) name their real producer.
- gate-repairs.ts adds only the owner-specific mappings for the split. Other gates keep phase provenance.
- Plain repair: each gate run writes findings and repairs under its own declared directory, bound to handoff, phase, scope and artifact revision (replacing fixed names at test-verify SKILL.md:214,231-233). Producer and readers change together. Existing stale-envelope rejection stays.
- Done criteria: mixed data and component failure, correct owner dispatch, rejected cross-owner write, stale receipts from another gate.

Foreclosed: one gate with multi-owner typed repairs (1b); unmappable plus human fix (1c).
