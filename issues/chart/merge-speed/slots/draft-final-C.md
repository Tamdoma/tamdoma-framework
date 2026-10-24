# Final check: merge-speed handoff, seat C

Remaining defects only.

## F1: D5 is not resolved; the new balance bound still passes a lane near 188 s

Rest-lanes criterion 1 now bounds the planned lanes: totals by base times "differ by no more than the longest single item or ordered pair placed in a lane." The longest ordered pair is the emdash-kit unit plus e2e pair, about 88.5 s (20.9 + 67.6 in the merge logs). With about 487 s of rest work over four lanes, a spread of 88.5 s allows one lane of about 188 s and three of about 100 s. Even read as the longest single item (e2e, 67.6 s), a lane of about 172 s passes. Both leave core far above the fork's reason for choosing O2: rest work near 122 s, where cf-workers-deploy at 111-115 s sets core.

The bound also applies only to planned totals from base times. No criterion bounds the slowest lane in the recorded head run (criterion 4 records its per-member times), so a head run whose slowest lane is 195 s still passes every criterion as long as core is below the base's 205 s. The bound needs to apply to the head run's lane times, against the same run's slowest direct member, for the checker to judge the outcome O2 was chosen for.

## F2: The waits correction left rest-lanes design contradicting itself

The corrected Leaf architecture (tag B) now states that today's retry cases "check responses and request counts, not wait lengths," that only the minute-reset case records `sleepCalls`, and that recording waits in the retry cases "is a new check, not a preserved one, and the plan decides whether to add it." The Standing design interpretation in the same file still says each retry case "keeps its assertions, and the recorded wait lengths take the place of real time," as if recorded wait lengths were an existing proof the leaf preserves. Criterion 3 as corrected does not require recording wait lengths. The plan cannot tell from the design whether recording the waits is required preservation or an optional new check.
