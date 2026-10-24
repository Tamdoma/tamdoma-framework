# Review B: variant-parity-fold

Date: 2026-10-24. Phase: check.review. Verdict: **ready**.

Base: `448d255fe1a0069d19fccc562582b290376f595e`.
Reviewed head: `89b40cdaf047f69c9fd0ad0d6b4d7510631fc2bf`.

No Fixes, Nits, or operator actions. Initial review performed blind. No positions-B.md or rebuttal-B.md exists in this leaf.

## Contract review

- **C1:** The self-test supplies its shared browser and a rejecting launch dependency to every fixture. The existing launch counter rejects an additional own launch. The saved planted-launch run reports 14 attempts instead of 1. The child import verifies zero launches, and the standalone test is deleted from the unchanged audit directory glob. The survivor covers the removed test's injection and import claims.
- **C2:** A failing runParity prints the variant path alongside the existing failed checks and differing values. The real CLI failure case requires exit 1, the fixture path, and variant/dist values. Its planned red run lacked the path, and the final green run passes both new cases and all 12 fixture verdicts.
- **C3:** The old child converted a parity failure into exit 11 while the assertion retained stderr only. The kept historical verify log shows status 11 with empty stderr. The report distinguishes that proven visibility problem from the unproved underlying flip. Three diagnostic runs, including the reported parallel audit load, produced no unexpected parity failure. Keeping the settle waits satisfies the brief's explicit unproved-cause branch.
- **C4:** All three incidental settle sites and recorded wait replay are unchanged. The compare-break log shows the deliberately silenced layout failure causing the CLI visibility case to fail. No conditional wait replacement was required.

Opened `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`: its CLI invocation and blocking nonzero-exit contract remain correct. No documented invocation or browser ownership contract changed. No AREA.md or lesson file is in the diff. Callers remain selfTest and main after deletion of the standalone test.

## Verification evidence

All paths below are relative to this leaf. Cited kept logs were read with `akrogon log`.

- **E1:** `check B diff and context: 0 implementation/check-B%20diff%20and%20context-1792866759861-2375733.log` records the whole diff, clean worktree, head and commit trailers. `check B doc and test policy: 0 implementation/check-B%20doc%20and%20test%20policy-1792866774351-2387680.log` confirms no code changes after `c4836aaa8`, the last tested product commit. No planned test or runner was skipped, filtered, or disabled.
- **E2:** `check after variant-parity: 0 implementation/check-after%20variant-parity-1792866635720-2171448.log` runs the planned alias on the final code: 12 accepted fixture verdicts, import safety and real CLI failure visibility pass. `check after audit: 0 implementation/check-after%20audit-1792866210690-2004569.log` records 7 passing tests across 4 files after removal, versus 8 across 5 before.
- **E3:** Planned red evidence is in `implementation/check-plan-red%20self-test-1792865541961-1039851.log`. `check planted own launch: 1 implementation/check-planted%20own%20launch-1792866171427-1929976.log` catches the own launch. `implementation/check-compare%20break%202-1792866550475-2156250.log` records `[FAIL] parity failure output: exit 0 namesVariant=false namesValues=false`. Both plants are absent from the final diff.
- **E4:** Read all three `implementation/check-repro*` logs. Their self-test cases pass. The final report records the unproved cause and preserves waits. Before/after wall logs include host load, with revisions bound by the report and tested tree. Audit wall is 33.53 s to 30.35 s and parity wall is 58.29 s to 75.25 s. These loaded samples do not establish an aggregate speedup. The full-run after measurement is deliberately assigned to merge by criterion 1.
- **E5:** Required checks passed in `implementation/check-cheap-1792866695580-2263798.log`. Review invocation of `akrogon verify` returned `reuse receipt 5e2ae25e-f37d-4ebd-821b-a083319620bb tree=9829c4469cb12b3d128cfac095b6c55ad4018100`. Reuse is valid because the reviewed head has the same tree as the tested product commit. No code rerun was needed.

## Test-Change trailers

Read the installed `src/test-files.ts` path rule. The deleted Bun test matches it. The script containing selfTest does not match it. The two trailers in base..HEAD are:

1. `Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts deleted under the cut license; survivor test:variant-parity self-test covers its claim, shown red on a planted own launch in implementation/report.md`
2. `Test-Change: .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts added two selfTest cases (import launches no browser; CLI parity failure prints variant and differing values) and passes a rejecting launch dep; no existing expectation changed`

Both agree with brief criteria 1–2, the diff and saved red/green evidence. Existing fixture expectations are unchanged. The deleted test's survivor and planted-defect proof satisfy the cut license.
