# Hook test budget

## Question
Q1: Measure on the consumer first, then move most cases in-process, raise the budget, or split cases?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.
- L10: issues/chart/verify-gate/CHART.md:7-10,27.

## Findings
- A: in-process classifier for 35 cases plus 1-2 spawned; B C27-Q1: measure first, keep hang detection.
- bash-capabilities Round 21b (2026-10-06): the spawned Bash adapter and its classifier tests are removed (issues/chart/bash-capabilities/forks/operation-capability.md Taken). The reported slow test retires with them (slots/operation-capability-final-check-r2-B.md F6). Propose closing this fork at its round.
- Round 24 exchange (2026-10-06, batched with sibling forks): A view consumer-repo-health/slots/round24-A.md, B blind round consumer-repo-health/slots/round24-B.md, merged consumer-repo-health/slots/round24-merged.md (rebuttal applied), rebuttal consumer-repo-health/slots/round24-rebuttal-B.md. Recommend 1a release-owned scope with migration findings, 2a offer-data-extraction-prep route, 3a explicit apply-change routes with the targeted bundles retired; hook-test-budget moot (A,B unless marked).

## Taken
Operator 2026-10-06: Rounds 24-26 "24: | 1a | 2a | 3a | 1a | 25: | 1a | 2a | 3a | 26: | 1a | 2a | 3a", clarified "36: 3a" as a typo for 26: 3a (the extra R24 "1a" is a typo). No choice (Round 24): closed as moot.

Reason: the slow test (write-lane-reachability.test.ts:866-911) spawns the Bash adapter that bash-capabilities/forks/operation-capability.md Taken deletes with its cases (:27,30) (A,B).

- No separate leaf. The test retires with the bash-capabilities leaf. Do not raise the timeout or keep a Bash classifier to make it pass. Remaining Write/Edit/Skill tests and the lease observer checks stay.
- #133 closes on GitHub when the bash-capabilities leaf delivers, with that leaf as deliverer.

Foreclosed: in-process classifier rewrite; raised budget; split cases.
