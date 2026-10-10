# Rebuttal · verify-speed · round 4 · slot C

Disagreements only, against round4-merged.md (read 2026-10-08).

1. Pitfalls, dropped: "ranking never looked at". Q4 keeps nothing printed, so the only moment anyone sorts the log is a review. My notes tied it to the 4a review rule: a leaf that raises a heavy suite's time runs the `Done in` sort over its own `merge-verify.log` and pastes the top lines in its plan. Without that line Q4's cost (regrowth unseen) has nothing removing it. Add it to the pitfalls list under 4a.

2. Open questions, dropped: Q-C3, whether akrogon's merge phase needs `checks` at all once `merge_checks` is defined, for every registered repo or only this one. Line 20 records the two representations (B explicit declaration, C "only when defined"), but the scope question decides which one the akrogon issue is written against: a per-repo declaration if other repos keep thin `merge_checks`, the general rule if none do. `src/config.ts:47` defaults `merge_checks` to `{}`, so repos without it are unaffected either way; the issue should list the registered repos that define it.

No other disagreements. Facts, Q1 through Q4 and the differences state my notes correctly. I accept B's explicit coverage declaration over my inferred check if the operator prefers it; both remove the thin-`merge_checks` pitfall.
