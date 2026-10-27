# Map A (written before reading B and C)

Source: framework `issues/log.jsonl` transitions, 2026-10-26.

| Window | Merged | merge→check.fix | review→repair | repair→fix | →failed |
|---|---|---|---|---|---|
| since 10-14 | 265 | 106 | 253 | 185 | 78 |
| since 10-21 | 98 | 44 | 87 | 68 | 28 |
| since 10-24T22 | 13 | 0 | 9 | 5 | 0 |

- Merge bounces (merge→check.fix) were 40% of merges and are 0 of 13 since the fixture-flakes fix. Treat as fixed unless B or C shows otherwise.
- The review loop is the remaining pool: B's review finds Fixes on about 95% of leaves (253/265) and about 70% pass to A's fix (185/265). Post-fix window 9 and 5 of 13. The lever is making the first implementation pass B's review more often, or making the review cheaper, not the tests.
- Failed transitions are criterion-specific (`failure.reason`), often live-run or operator-decision blockers. No single cause visible from counts alone; needs classification.
- Open: which review Fix categories repeat (missing proof, scope, wrong test form)? That decides whether the fix sits in the chart door's contracts, plan-issue, or implement-issue.
