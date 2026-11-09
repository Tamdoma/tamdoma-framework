# reservation-size: rebuttal B

I withdraw the same-site-only limit. Network-wide re-sharing of mutable pending ideas removes the analogous starvation from another site's pass-2 reservations. I found no concrete invariant it must break. The participation boundary remains never-deployed sites with open entries and pending refresh ideas lacking a valid choice after withdrawal subtraction. Keep deployed/closed entries, completed outcomes, saved carriers and valid choices fixed. Rewrite candidate arrays only, preserving each existing idea's identity, source group and repair intent. Do not recalculate rebalance keeper membership as a side effect of sharing offers.

Evidence: tier `better-than-training`, inspected 2026-11-08: `projectedDilutorTally` reserves candidates across sites; `passOneMatching` already models per-site reuse and global URL capacity. `recordSwapIdeas` visits never-deployed sites and distinguishes open from completed entries. Rebalance chooses keeper/non-keeper targets before selection. `repeatsRejectedCandidates` remains meaningful with stable IDs, deterministic ordered lists and preserved rejection history. These boundaries permit broader sharing without changing those policies. The extra cost is local reads and rewrites of other mutable entries, not paid rejudgments of valid choices.

I also accept recomputing on every opener invocation, with one qualification: determinism alone is not proof that a rerun performs no write. Compare the proposed changes with current state and skip recording when no list, new group or mandatory drain changes. Preserve ledger bytes, valid choice files and the absence of an empty new cycle. This retains the no-op contract while allowing changed inputs to be reconsidered.

Evidence: tier `better-than-training`, inspected 2026-11-08: dead-url-withdrawals brief Done-criteria 5 requires no changes on untainted reruns; both current openers have an early no-write return. `isValidChoiceFile` binds exact ordered candidate lists, so avoid incidental list/order changes to fixed choices.

No other disagreement. The fixed-choice sequencing limit remains explicit as merged.
