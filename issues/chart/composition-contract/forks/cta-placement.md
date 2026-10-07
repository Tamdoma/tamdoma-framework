# CTA position

## Question
Q1: Under the function lens, does the CTA-terminal position rule go, and does any CTA presence check stay (every page offers a working action) or is presence also the approved design's call?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L05 compositions-rules D3 (A70).

## Findings
- A D2; B C13-Q1.
- Round 15 exchange (2026-10-06): A view slots/cta-placement-A.md, B blind round slots/cta-placement-B.md, merged slots/cta-placement-merged.md (B rebuttal F1-F3 applied), rebuttal slots/cta-placement-rebuttal-B.md. A,B recommend 1a: drop the terminal rule, no universal presence rule, function checks on approved actions, agent flags missing needed actions.

## Taken
Operator 2026-10-06: Round 15 "1a |".

Reason (operator, recommended option): actions are checked for function, position and presence follow the approved design and the agent's purpose review.

- Remove CTA-terminal (rule 17) and CTA_TERMINAL_MISSING: kit/contracts.md:318, kit/quickref.md:52, build/page-composition.md:158, build/template-composition.md:179-182, finalize/composition-validator.md:241,301,326. No universal CTA presence rule replaces it. Revises delivered L05 compositions-rules D3 (issues/closed/website-build-contracts/compositions-rules/brief.md:4,11). Geo, orphan and background checks keep their own forks.
- Function checks on every action the approved design shows, learned from approved evidence before output, on every dispatched family page:
  - Links: label and target kept as a pair, no blank or placeholder target, internal routes and fragments resolve, rendered activation reaches the destination. A real fragment is not a placeholder.
  - Phone/email match the business source. That does not prove calls or mail arrive.
  - Forms reuse form-integration stages (structure :24-32, provenance :63-79, consented delivery :81-123, browser :138-152). No provider call in composition finalize. Unproven delivery is recorded as unverified, not as an unwired form.
  - Conditional actions are checked where their condition applies. A required action must be present after conditions resolve. An optional action absent under its condition is not a defect.
- Agent review compares the design's actions with the page purpose. A missing needed action goes to the design owner or the operator. The composer never invents a closing CTA or certifies completeness from its own output.
- Landing pages keep their wireframe conversion path (arch-design-landing-wireframe path-mapping).
- Fixtures: verify-composition-rules-fixtures.js:55-63,126-130,163-185, verify-canonical-section-coherence-fixtures.js:174-179, test/aggregation.test.ts:58-69. Done cases: early form then details passes, action only in hero passes, policy page without sales CTA passes. Missing approved action, placeholder target, broken internal link and unwired form fail.

Foreclosed: universal next-step requirement (1b); CTA section anywhere (1c, seed #140 repair); presence HALT by page-type list.
