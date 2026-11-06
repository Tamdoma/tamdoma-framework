# Recipient equivalence

## Question

1. Where does the recipient comparison live? 1a (rec) one recipient-named function in settings.ts read by all six comparers, deleting `sameStrings` and the inline copy in `diffApplied`; 1b patch `remoteMismatches` only; 1c sort records at save.
2. What does "same recipients" mean? 2a (rec) multiset: same exact strings, same counts, any order; 2b set, duplicates collapse; 2c set plus dedupe at parse.
3. How does the stuck key recover? 3a (rec) the existing reconcile branch on a rerun in either order, no new command, no manual deletion, no extra PATCH.
4. What order does the receipt keep? 4a (rec) the intended order already recorded; never adopt remote order.

### Carries

- Signposts (forks/signposts.md, Taken): 1a one rule read by every comparer, delete the second copy; 3a records decide, never widen what passes; 4a framework code only, no client `.spec`, live calls only under grant; 7a existing stuck state repairs on rerun.
- Intake #556 (INTAKE.md).

## Findings

Merged notes: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, -C.md, -D.md.

- (A) The positional rule exists twice: `sameStrings` (provision-run.ts, imported by update-run.ts) and an inline copy in `diffApplied` (settings.ts). Six readers: `sameIntentChange`, `appliedMatches`, `remoteMismatches`, `updateDelta`, provision `recipient-diff`, `diffApplied`.
- (C) A rerun in remote order is refused `intent-conflict` by `sameIntentChange` before any request; with the original order it reaches reconcile and fails `remoteMismatches` again (D). Reinforcing block.
- (C,D) settings.ts is already imported by both run files; the reverse import makes a cycle.
- (B,C,D after rebuttal) Duplicates are a representable recorded state: no parser dedupes and the intent schema sets no uniqueness. No inspected evidence shows the provider dedupes. A set compare would pass count changes and suppress a duplicate-removal PATCH.
- (C) Loaded receipt and intent objects are saved later in the run, so the compare must not sort in place. Remote `notificationEmails` is cast unchecked; non-strings must compare unequal.
- (B,C,D) `formspark-domain.test.ts` pins order-sensitivity for `diffApplied` today.
- (B,C,D) `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` `checkRetainedReadBack` compares a retained fixture read-back by `JSON.stringify`; not a CLI comparer, out of this leaf.

## Taken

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
