# Slot B review

- Phase `check.review`, 2026-11-21.
- Base `aa306706b1d6b37e2f5046a25f23a29170c26439`.
- Reviewed head `5420669fcb4a531cdf794586b6264c5fe747ea90`.
- Verdict `fix`.

## Fix

**F1. The documentation test rejects valid wording.** The new `bracket-markers.test.js:74` case reads the contract prose and requires `(*)` and `[*]` to appear verbatim. These examples are neither required output for criterion 4 nor text that a consumer parses. The test is wired into `framework:verify:rest-b`, so a valid rewrite by a maintainer fails the suite. In an isolated copy, I spelled out the two delimiter types, kept the rule and both named limits, and changed only the new documentation bullet. All 15 walker behavior tests passed and the documentation test failed with `Expected to contain: "(*)"`. This breaches the standing-design rule on checking authored wording and the operator's Function over form instruction. A should remove the prose assertion and record the criterion 4 review by reading the Contract bullet. The runtime tests already exercise the literal inputs.

Evidence: `check review-b-doc-equivalent: 1 implementation/check-review-b-doc-equivalent-1795260745278-2132224.log`.

## Verification

- **Criteria 1 and 2.** The two rendered withdrawal-form lines in [issue #755](https://github.com/Tamdoma/tamdoma-framework/issues/755) are covered in the suite. On base code, all nine marker cases failed. The exact planned Bun invocation runs through the new package script without filters and returned 16 passes on reviewed content. The test and its inputs had no subsequent changes. The two plan mutations caught overbroad pair masking and masking of other rules. The brief also names removal of the italic rule, so I ran that exact mutation on an isolated copy of HEAD with the same suite. Four italic tests failed. A direct comparison with base retained the reason, location and excerpt on all six plain-text cases in criterion 2, including line 1, column 8 for `*stvarno*`.
- **Criterion 3.** The report ran both planned wrapper self-tests successfully. The wrappers return 0 for the pass fixture and 1 for leaks and missing or empty dist. My base-to-head comparison verified identical finding objects for both fail fixtures (Astro 19, Pitch 11). EmDash's blocking gate continues to use the Astro entry point.
- **Criterion 4.** The live Contract bullet correctly states the marker rule, its matching scope and both limits. Both named limits still report `italic-leak` on head with the same findings as base. No `AREA.md` or index pointer is changed.
- **Configured check.** The implementation's `akrogon verify` was green on the reviewed SHA with `cheap` exit 0. Read the log and matching timings row. The check and both wrapper commands are unchanged. The new walker test is wired into `framework:verify:rest-b` in the exact planned position.
- **Trailers and grants.** `Test-Change:` trailers in `origin/main..HEAD`: none. The path rule identifies the new `bracket-markers.test.js` as a test file and the diff edits no existing test file. No grants, paid activity, or covered operations.

### Kept evidence

- `check planned-red-main: 1 implementation/check-planned-red-main-1795260491295-1934576.log`
- `check break-mismatched-pairs: 1 implementation/check-break-mismatched-pairs-1795260498861-1940667.log`
- `check break-mask-all-rules: 1 implementation/check-break-mask-all-rules-1795260504182-1944752.log`
- `check criterion-1-2-walker: 0 implementation/check-criterion-1-2-walker-1795260567771-2037608.log`
- `check criterion-3-astro-gate: 0 implementation/check-criterion-3-astro-gate-1795260570199-2042259.log`
- `check criterion-3-pitch-gate: 0 implementation/check-criterion-3-pitch-gate-1795260570200-2042261.log`
- `check cheap: 0 implementation/check-cheap-1795260605468-2047939.log`
- `check review-b-italic-removal: 1 implementation/check-review-b-italic-removal-1795260727752-2123213.log`
- `check review-b-baseline-comparison: 0 implementation/check-review-b-baseline-comparison-1795260727706-2123214.log`

## check.repair, 2026-11-21

Both initial reviews cover head `5420669fcb4a531cdf794586b6264c5fe747ea90`. F1 is the sole Fix. The worktree matches the reviewed head and the kept reproduction still supports the handoff.

### Handed to A

- **F1 — Correct a test expectation.** Remove the exact-text assertion on the authored Contract bullet from `bracket-markers.test.js`. Record criterion 4 by reading the Contract and citing the kept runtime evidence that both named limits still report. Keep the walker cases for criteria 1 and 2 and run `bun run test:markdown-leak-walker` on the repaired head. The rejected valid wording is in `implementation/check-review-b-doc-equivalent-1795260745278-2132224.log`.

## check.review after check.fix, 2026-11-21

- Base `aa306706b1d6b37e2f5046a25f23a29170c26439`. Prior reviewed head `5420669fcb4a531cdf794586b6264c5fe747ea90`. Repaired head `adac219e12324e5864d9623e798d8d697d40c6b7`. The repair is one commit on the prior head.
- F1 resolved. The repair removes only the documentation wording test and its unused path. The `Test-Change:` trailer names the exact changed test path and cites F1's failing reproduction. The Contract bullet still states the rule and both limits, and the prior base comparison still proves both limits report. The revised criterion 4 plan records the direct review of that bullet.
- The planned walker invocation passed all 15 behavior cases after the test edit, with no change to the runner or the remaining cases. The same valid documentation rewrite that failed the original suite now passes all 15 cases in an isolated copy of the repaired head. Both wrapper proof inputs are unchanged from the prior green runs.
- Kept evidence: `check checkfix-f1-walker: 0 implementation/check-checkfix-f1-walker-1795260869037-2164429.log`, `check recheck-b-doc-equivalent: 0 implementation/check-recheck-b-doc-equivalent-1795260946114-2201782.log`, and `check cheap: 0 implementation/check-cheap-1795260907078-2175437.log`. The implementation report records a green verify receipt for the repaired SHA, and the configured check log and timing record agree. No covered operation ran.
- Verdict `ready`.
