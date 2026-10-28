# Slot B leaf review

2026-10-28. Disagreements only. T1 means runtime observation, T2 source or contract text, T3 an unproven consequence.

## forks/settle-signal.md

**F13: Q1 promises more chain coverage than its completion boundary establishes.** “Requests started up to load plus their response-driven chains” is broader than “nothing new and nothing pending” after one page task. A response callback can await another asynchronous operation before starting its next fetch. During that gap, the proposed accounting can be empty even though the promised chain is unfinished. Excluding future timers does not resolve other asynchronous operations.

Evidence: T2, Taken Q1 and draft design “Leaf architecture”, read 2026-10-28. T1, B's retained delayed-chain diagnostic at `/tmp/capture-load-wait-map-B-evidence-a5p6pk5b/`, 2026-10-28, establishes that load-only loses a direct fetch chain. It does not establish that a page-task checkpoint covers arbitrary response-driven chains. The broader omission risk is T3, not a measured failure of an implemented replacement.

Settle the contract before handoff: either limit coverage to requests observed through the stable page-task checkpoint, including immediate response-driven starts, or choose a mechanism and proof for the broader promise. I prefer the bounded observable contract. Exact event bookkeeping can remain a planning choice, but the coverage promise should not.

## brief.md

none

## design.md

F13 also applies to the copied binding Q1. Resolve the contract there consistently with the fork. Criterion 2 proves the direct delayed chain it describes, not the broader class of asynchronous response-driven work.

## readiness.yaml

none
