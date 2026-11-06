# Design: recipient-multiset

## Binding decisions, verbatim

From issues/chart/recipient-set-equality/forks/recipient-equivalence.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. settings.ts exports one function `sameRecipients(intended: readonly string[], actual: unknown): boolean`. All six comparers call it; `sameStrings` is deleted from provision-run.ts and the positional loop in `diffApplied` is replaced by it. Reason: signpost 1a, one rule instead of two copies; a recipient-specific name keeps unordered semantics off ordered arrays. All seats agreed. Rejected 1b (the stuck key stays stuck, provision keeps false drift) and 1c (record churn, old records still need the compare).
- 2a. Multiset over exact strings: `actual` is an array of strings, same length, and equal after sorting copies. No trimming, case folding or dedupe in the compare. Reason: signpost 3a, it relaxes only index order, the observed defect. All seats converged (B and D withdrew 2b and 2c). Rejected 2b (passes count changes) and 2c (a new input rule with no provider evidence, and recorded and remote lists bypass the parsers).
- 3a. No new command or migration. With 1a in `sameIntentChange`, `appliedMatches` and `remoteMismatches`, a rerun of the same recipients in either order reconciles through the existing branch: GET, receipt saved from the intent change, intent removed, zero PATCHes. Reason: signpost 7a. The live rerun on the client form is the operator's, under a grant (4a), outside this leaf.
- 4a. The receipt and intent keep the intended order already written; the remote order is never adopted. No schema change. Reason: removes nothing needed and churns no records.
- Off route: `run-formspark-build-wiring-proof.ts` (retained fixture proof); seed separately if it false-fails on a reordering provider.

Corrections after the final-shape check and leaf review (slots/final-and-leaf-B.md, -C.md, -D.md; C and D: none), A's, 2026-11-05, restating 3a and 4a with no new mechanism (B, checked against `runUpdate`, where `intentChange` comes from `updateDelta(reconcile.prior, parsed.change)`):
- 3a: on reconcile the receipt is saved from the rerun's equivalent change, not from the stored intent change.
- 4a: the comparison never reorders a stored list. The existing intent keeps its stored order until removal; the receipt stores the order of the request that succeeded, including a reconciliation rerun's order.
- Done-criterion 6 wording (B): a changed request produces a delta or an intent conflict; a present remote value that is not a string array produces a mismatch or drift.

Signposts carried (issues/chart/recipient-set-equality/forks/signposts.md, Taken): 1a one rule read by every comparer, delete the second copy; 3a records decide, never widen what passes; 4a framework code and fixtures only, no client `.spec`, live calls only under an operator grant; 7a existing stuck state repairs on rerun.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the defect is shown failing on the base first with the existing mocked Formspark client returning reordered recipients; proofs use that mock; no external operation and no live Formspark call.

## Leaf architecture

Owned surfaces:
- `integrations/formspark/settings.ts` (`sameRecipients`, `diffApplied`);
- `integrations/formspark/update-run.ts` (`sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`);
- `integrations/formspark/provision-run.ts` (`sameStrings` removed, `runProvision` recipient check);
- the existing formspark domain, update and provision tests and their mock client, where proof cases land and the order-sensitive `diffApplied` expectation is inverted.

Consumers of the changed state: `formspark update` and `formspark provision` CLI results and artifacts; receipts in `formspark.yaml` and pending intents under `formspark-update-intents/` read by those commands.

Exclusions: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`; receipt and intent schemas; input parsers (`update-input.ts`, `input.ts`); client `.spec`; other integrations.
