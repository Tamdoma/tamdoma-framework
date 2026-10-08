# Rebuttal · verify-speed · Q1 elegance · slot C

Disagreements only, against elegance-merged.md (read 2026-10-08).

1. Line 28, "Admission rule: C yes, loud alias test. B no new manifest, review rule only" overstates the gap. My rule adds no manifest either. The only mechanical check is the alias-test assertion that no test file sits in two core scripts (elegance-C.md section 2, O5; systemic-C.md P-R1). Size, time and the "fact only it proves" line are declared in the leaf plan and judged at review, which is B's review rule. The difference is one assertion, not a manifest. Record it as: B and C agree on review-level admission; C adds one loud duplicate-file assertion.

2. Line 16 and 27, A's "4 heavy + rest" shape. No disagreement, and a dropped fact that settles it: in log 4 the four heavy suites sum to 1483 s and the remaining 125 scripts sum to about 472 s, under render-satellite's 516 s. So "rest" as one sequential lane already sits below the critical path and binning buys nothing. The done-time floor is fast plus render-satellite, about 10 min, until that suite itself gets concurrency. One condition the merged notes should carry: `framework:verify:core` itself becomes the `--parallel` alias over the five lanes, not a new alias beside it, so `contracts-verify.ts:767-789` `reachableScriptNames` still reaches every script through `bun run` tokens and `run-test-changed.ts:34-42` `isCompositionAlias` (already accepts `--parallel`) keeps working.

3. Dropped pitfall from my section 4: if `bun test --changed` later replaces the leaf-gate map (Q-E2), it is trusted beyond imports unless the plan template states its scope. Measured today: a changed `SKILL.md` read at runtime or a changed `package.json` selects nothing. The 12 `always` entries and the full merge run cover that gap; the note should say so where Q-E2 is listed.

No other disagreements. Agreed, E1, E4, the pitfalls and the open questions state my notes correctly.
