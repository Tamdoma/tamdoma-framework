# Compositions targeted route inputs

## Question
Q1: Split design-create-compositions `targeted` into separate apply-change and missing-slots routes so a one-file prop edit needs only the edit's inputs, keeping the union validator?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- Placed here by issues/chart/composition-contract/forks/role-fields.md Taken (Round 14 3a). Source #155 side finding (issues/chart/composition-contract/INTAKE.md:179-188).
- Related: forks/offer-route.md (same route/input ownership pattern).

## Findings
- B role-fields round: targeted selects both subroutines (design-create-compositions/SKILL.md:88-90). apply-change needs the composition dir (targeted/apply-change.md:7-11), missing-slots needs content, IA, design-system and spec paths (targeted/missing-slots.md:5-26). The validator correctly unions selected manifests (validate-handoff-schema.ts:1197-1215) and rejects handoff-level subroutine selection (:1256-1263).
- Round 24 exchange (2026-10-06, batched with sibling forks): A view consumer-repo-health/slots/round24-A.md, B blind round consumer-repo-health/slots/round24-B.md, merged consumer-repo-health/slots/round24-merged.md (rebuttal applied), rebuttal consumer-repo-health/slots/round24-rebuttal-B.md. Recommend 1a release-owned scope with migration findings, 2a offer-data-extraction-prep route, 3a explicit apply-change routes with the targeted bundles retired; hook-test-budget moot (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). Round 24 Q3: 3a.

Reason (operator, recommended option): a focused edit has its own route and the mixed bundle that caused the excess inputs goes away.

- Every focused edit uses an explicit apply-change route: exists in dev-build-astro (SKILL.md:291-292), added to design-create-compositions and write-content.
- The mixed targeted bundles retire in compositions (SKILL.md:88-90), dev-build-astro (:293-296) and write-content (:203). Each repair subroutine is reached through its own explicit route or its typed batch repair kind (design-compose-batch SKILL.md:19-24, dev-extract-batch:20, dev-assemble-batch:27, write-batch:36-37), with full context injected by the parent.
- Callers migrate, including delegation.md:31,40. Union validator unchanged.
- Missing-slots canonical ordering is a form judgment, not a new gate.
- Done criteria: a one-file prop edit with only its own inputs, every repair kind still resolves and runs, a repair with a required read absent fails.

Foreclosed: keeping the targeted bundles (3b); runtime-selected subroutine inputs.
