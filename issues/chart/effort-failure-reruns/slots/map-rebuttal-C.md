# Rebuttal: effort-failure-reruns merged map (slot C)

Disagreements only. Date for all evidence: 2026-10-21.

## X1. Fork 2's trace misstates `normalize.ts:70`, so option 2a blocks every positional rerun instead of fixing it

The merged map says a positional rerun with the same args stores the same raw string on both sides, making a shared strict-null predicate (2a) sound. Live code refutes the admission half: the assignment at `normalize.ts:70` sits inside `if (skill?.argumentKind === 'handoff')` (`.claude/hooks/infrastructure/enforcement/normalize.ts:69-71`). For positional skills `invocation.handoffPath` stays null no matter what args the rerun carries. Positional failures, meanwhile, store the raw args string (writer meta at `.claude/hooks/pretool/pretool-skill.ts:155`, written at `:172-178`; fixture at `.claude/hooks/tests/effort-failures.test.ts:278-283`). Under 2a's "else both non-null and equal" rule, a positional rerun can never match such a failure at admission. That converts today's admitted-never-cleared into never-admitted, a worse deadlock for positional pinned skills.

This split was deliberate, not drift: the original effort-guard repair recorded that a live positional rerun carries `handoffPath: null` while the stored failure holds the raw args string, and added the admission wildcard on purpose with a regression test (`issues/closed/opus-effort-tiers/effort-dispatch-guard/implementation/repair-3.md:5-10`). So the Fork 2 "Differ" claim, that the admission/clearing difference is the bug rather than a legitimate split, is unsupported. The two sides hold different representations by design: admission sees a normalized invocation (null for positional), completion sees dispatch/args state (raw args string). A shared predicate over those inputs is only sound after the representation is unified first, an option the merged map does not list. The clean unification is at the writers: a positional skill has no handoff path, so writers could store `handoff_path: null` instead of the raw args, after which 2a's "failure path null matches any" works on both sides. Failing that, 2b (keep the admission wildcard) is the option that does not regress positional admission.

Evidence: better-than-training (inspected live code and closed-leaf record), paths above, 2026-10-21.

## X2. 2a as scoped still leaves positional verified reruns clearing nothing

Fork 2 frames the positional hole as clearing-side strictness (`skill-completion.ts:839`). The branch that actually writes raw-args positional failures never reaches that matcher on its verified side: positional skills have no dispatch record (`.claude/hooks/posttool/posttool-skill.ts:240-241`), their completion runs through the record-less inline reconcile branch, and that branch on `verified` calls `completeDispatch(null, ...)` with no `clearEffortFailure` call (`.claude/hooks/pretool/pretool-skill.ts:165-166`). With a null dispatch, `completeDispatch` never runs `recordEffortEvidence`, so `clearMatchingEffortFailures` never runs either (`.claude/hooks/posttool/skill-completion.ts:217`). Sharing the predicate between the rule and `skill-completion.ts` therefore does not remove the admitted-never-cleared class for positional skills; it only removes admission (X1). Removing the class for positional requires touching that branch (clear on verified, matched on the stored args identity) or the writer-side null storage in X1 plus that branch. Neither is in 2a.

Evidence: better-than-training (inspected live code), paths above, 2026-10-21.

## X3. The deferred-progression matcher is not a precedent for 2a

Fork 2 cites `hook-state-tracking.ts:1595-1602` as already using strict null plus normalization. That matcher compares two values from the same representation: deferred entries are only created inside dispatch-record completions (`putDeferredProgression` is called with a live dispatch at `.claude/hooks/posttool/skill-completion.ts:364-365`), and both sides compare a stored dispatch `handoff_path` against a completing dispatch's path, resolving phase per entry from its handoff file (`.claude/hooks/infrastructure/hook-state-tracking.ts:1592-1604`). Positional record-less completions never create deferred entries, and no admission invocation is involved. It does not show that strict null is safe across the invocation-vs-dispatch representation split in X1.

Evidence: better-than-training (inspected live code), paths above, 2026-10-21.

## X4. Do not delete the test at `effort-failures.test.ts:278`; Fork 3's proof list would then pass the X1 regression

Fork 2 calls that test a false expectation to be deleted, and Fork 3's criterion list contains no positional admit-and-clear case. Under 2a, every Fork 3 criterion passes while positional reruns lose their only recovery path (X1). The test was the regression test for a prior live limitation (`repair-3.md:5-10`, cited in X1); whichever positional semantics the leaf chooses (writer-side null storage, or wildcard admission plus a record-less-branch clear), the test should be replaced by an admit-and-clear criterion for a positional rerun carrying the same args, not deleted. Deleting it removes the only check that would catch this class returning.

Evidence: better-than-training (inspected live test and closed-leaf record), `.claude/hooks/tests/effort-failures.test.ts:278-283`, `issues/closed/opus-effort-tiers/effort-dispatch-guard/implementation/repair-3.md:5-10`, 2026-10-21.
