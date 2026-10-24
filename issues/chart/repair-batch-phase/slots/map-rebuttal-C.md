# Rebuttal: repair-batch-phase merged map (slot C)

Disagreement only. Points not listed here stand as merged.

## RB1 D1 over-attributes the "every site" scope to C, and the blanket rule is wrong for posttool

Merged D1 O1 tags `(A,B,C)` on a predicate "used by every site that matches a named phase against a skill". My pick was narrower: the two guards plus the schema check (`.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts:46-61`, `.claude/hooks/validation/validate-phase-sequence.ts:232-248`, `.claude/hooks/validation/validate-handoff-schema.ts:245`), with posttool explicitly left alone. Merged D2's own Differences list states my scope correctly, so D1 and D2 contradict each other on what C holds.

I also hold a different pick from A's proposed blanket rule, at least for posttool. A named-phase match does not mean the same thing at every site. The guards ask "may this skill run in this phase" (admission). `getMatchedPhaseIndex` (`.claude/hooks/posttool/posttool-core.ts:126-141`) asks "did the phase's own skill complete" (attribution for progression). Feeding the admission predicate into attribution runs the gate skill's completion logic for a repair worker, and the branches are ordered checkpoint first, then parallelizable, then `repairs_with` (`.claude/hooks/posttool/posttool-core.ts:411-442`). On a phase combining `checkpoint` with `repairs_with`, a repair completion would arm the checkpoint gate before the `repairs_with` no-advance branch is ever reached. That is a behavior change the merged map does not price, and it makes my Q4 (merged as an off-route lint candidate) a precondition of the posttool change, not off-route.

Pick: classify each site as admission or primary-skill attribution before applying the predicate. Admission sites take it; posttool stays as is unless the leaf also decides the checkpoint combination. I have not inspected `handoff-route.ts` or `checkpoint-gate.ts` (the rebuttal brief limited reading to the merged map), so I hold no pick on those two sites; merged correctly tags them `(A,B)` and `(A)` in Downstream, and they must not be folded into an `(A,B,C)` agreement in D1.

## RB2 D2 "union" claim is a misstatement

Merged D2 says A's list "is the union of B and C". It is not. A's list includes `checkpoint-gate` priority 1, which appears in neither B's nor C's list in the same Differences block. A's list is a superset proposed by A. Calling it a union makes an A-only expansion look like three-slot consensus, which is how scope grows without a decision. The leaf should take the expanded list as A's proposal and decide it, per RB1's site classification.

## RB3 My handoff-resolver position is conditional, and the condition is met by merged D1

Merged D2 lists C as "handoff-resolver optional". My D4 pick was: include `.claude/hooks/infrastructure/handoff-resolver.ts:649-663` if the shared predicate is adopted, exclude only if the door takes the smallest two-guard patch. Merged D1 adopts the shared predicate, so under the merged map's own pick my position resolves to include, not optional. No disagreement on the site itself; the merged text understates the conditional.

## RB4 Proof shape takes A/B's posttool item without the scope decision it depends on

Merged Proof shape includes "Completion attributed to the gate phase without advancing. (A,B)". That item only makes sense if posttool takes the predicate (A/B scope). Under my scope, a repair completion correctly produces no progression record at all (`.claude/hooks/posttool/posttool-core.ts:126-141` unchanged, outcome still no-advance), and the proof should assert exactly that current behavior so a future change is noticed. The door must pick one: posttool in scope, with that proof item plus a checkpoint-combination case (RB1); or posttool out of scope, with a no-progression assertion. Listing the A/B item while leaving D2 undecided bakes in the wider scope by default.

Minor attribution in the same block: "future phase refused" is tagged `(A,B,C)`. My proof shape covered a third unrelated skill still getting `phase-skill-mismatch`; I did not include a future-phase case. I do not oppose the case, only the tag.

## RB5 Off-route list upgrades my unverified duplicate-name point to a checked fact

Merged Off route candidates: "Duplicate phase names with different scopes under `repairs_with`: none in current blueprints. (C)". My R2 said no current blueprint is *known* to do this and the proof should grep for it; I did not verify absence. The risk is real because `resolveNamedPhase` takes the first name match (`.claude/hooks/validation/validate-phase-sequence.ts:232-248`) and repair handoffs carry a phase name but no `scope` (`.claude/skills/_shared/scripts/batch-size-fit.ts:70-97`). Keep the grep as a proof step; do not record "none" as established, and do not move it off route until the grep has run.

Most important point: RB1. The merged map's blanket "every named-phase match" rule, tagged as three-slot agreement, is neither my pick nor safe at the posttool site without first deciding the checkpoint combination.
