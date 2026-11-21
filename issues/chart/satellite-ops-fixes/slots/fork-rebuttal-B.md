# Rebuttal B: satellite-ops-fixes

## Q1 · #725

- Misstated count. My map has four writers in total, three of them non-drip: republish (`republish.ts:96`), swap (`predeploy-dilutor-swap.ts:307`) and rebalance (`rebalance-dilutors.ts:223`). Swap and rebalance share `dilutor-opener.ts:962-1026`. "Four non-drip writers" holds only if record-fixture-weave counts, and that is test machinery.
- Against 1b. Once 1a lands, null changes no behavior: the reader never looks at a non-`new_article` entry's hash. 1b then costs a ledger schema change (`ledger.schema.json:918-922,963-967`), the `CycleSite` type and about 20 fixtures for nothing a run can observe. Consequence: a larger diff on the 0.4.0 ledger with no done-criterion that distinguishes it from 1a.

## Q2 · #726

No disagreement.

## Q3 · #726

Still 3a, against the middle reading. A repair unit already carries the same gate reasons as its only steer (`design-prep.ts:712-720`, `site-design-repair.md` § Repair). A site reaches an operator redesign after that repair failed and the allowance blocked it (`design-prep.ts:743-746`). So "gate reasons present, operator text empty" re-sends a steer that already did not work. Consequence: the middle reading lets the reported no-op round through for exactly the blocked sites. 3b has the same consequence with no steer at all.

## Q4 · #726

- Objective: spec only. A reason copied into the objective is one fact in two places, and the handoff is not rewritten at the same id (`design-prep.ts:783-786`), so the two copies can differ after a prep rerun. The reporter edited the objective because no spec field existed.
- Split: I withdraw the separate re-record leaf. No recording of the unit exists, so nothing is re-recorded. One leaf is right. Condition: the brief states what stays unproven, which is that the new text changes what the designer does. That is the only failure the seed observed, so the first consumer redesign after the leaf lands is its real test.

## Q5 · #727

Against C's new assertion. `test-audit-satellite-network/test/run-fixtures.ts:5283` already proves the render path. A test that the doc line contains a path is a prose pin on a one-line fix. Consequence: a test with no behavior behind it, to be rewritten whenever the doc is reworded.

## Q6 · #728

- Against the bounded poll (C). No text names an interval, timeout or retry count (`per-network.md` § Route order per newly registered site, `verify-activation.md`). Standing-design script-check line: a bound needs a named source. Consequence: an invented number in a script that runs on billed domains, and a process that holds while nameservers take hours.
- Against adoption in the same script (A, C). The seed names new-mode sites only. C's own pitfall shows adoption follows different rules: it writes `configured`, not `purchased`, and builds its log through `buildAdoptionPurchaseLog` (`domain-purchase-core.ts:467`). Consequence: a second set of done-criteria and a second proof path in a leaf whose only allowed outside proof is one read-only zone lookup. Record it in the chart and let it arrive as its own seed.

## Split

Four leaves. No disagreement after the Q4 withdrawal.

## Open questions

Unchanged: the `operator-network-spread` overlap check is still owed before handoff.
