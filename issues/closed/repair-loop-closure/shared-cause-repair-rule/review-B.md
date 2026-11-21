# Slot B review

- Base: `4e5832fe2c319e2b74081d538f86a92e4f5571b0` (`origin/main`)
- Reviewed head: `6e16d04558a52f2c982a7d2ad5352256aa04c11e`
- Verdict: `fix`

## Fixes

**F1. Both worker prompts omit the category from the failed report.** Brief criterion 1 requires the worker to say which of the three cause categories applies. Both prompts enumerate the categories in the trigger, then ask the worker to report only the file, missing behavior and line or alternate citation. For a concrete source, `test-verify/subroutines/verify/render-coverage.md` maps `RENDER_DATA_UNCLASSIFIED` to a `failing_checks` unit. Its report identifies a data file and field, which the worker can cite while following the current prompt without ever identifying the issue as approved data or extraction output. The parent then has to infer the category that Q2 uses to distinguish the remedies. The same omission is in `targeted/rendered-review.md:83` and `targeted/failing-checks.md:105`. Require both workers to identify the applicable category in the existing failed report. The parent remedy stays in its own leaf.

**F2. The planned test treats prompt wording as proof of the rule.** `.claude/hooks/tests/shared-cause-repair-rule.test.ts:68` uses phrase matches on the model-authored paragraph and line 120 compares the two prose strings. The actual texts in this diff satisfy all 47 assertions even though neither asks for the report category in F1. The runner checks keywords and agreement between copies where criterion 1 calls for the reviewer to judge what the instructions mean. Replace those assertions with mechanical coverage where needed, such as subroutine selection by the fixed dispatch reference. Use the brief's diff read for the reporting instructions. The planning red log also used the original section extractor, which stopped at the subroutine's own frontmatter even when a rule existed below it, so it cannot establish that the final proof detects a missing rule.

## Verification

- Traced both repair kinds through `.claude/skills/dev-assemble-batch/SKILL.md` into their mapped sections, checked the `dev-build-astro` index and read the Repair Lane in `.claude/workflow/orchestrator/parallel.md` against lock corrections Q1 and Q2. The rule to leave the finding untouched, report `failed`, include the file, missing behavior and evidence citation, and avoid page-level workarounds is present in both. Neither worker text assigns a remedy lane. No changed AREA file or dead pointer.
- Read the recorded planned runs. The focused command passed with 1 test and 47 assertions after the extractor change in `implementation/check-criterion1-rule-rendered-green-1795204518662-2120742.log`. The preceding red is `implementation/check-criterion1-rule-rendered-red-1795204431861-2083815.log`. No proof-command correction, runner change or test filter appears in the diff.
- `bun run hooks:verify` exited 0 with 5,823 selftests passing. The schema spine stages a real `failing_checks` handoff, and the finished-site review replays recorded findings through `batch-lane repair` for `rendered_review`. Both use the production fit check before staging. See `implementation/check-criterion2-hooks-verify-1795204693135-2177820.log`.
- Independently exercised the live injection CLI with local fixture handoffs and `--page 1`, which checks the full context before it emits a page. Both fit, at 102,126 characters for `failing_checks` and 101,706 for `rendered_review`. `check review-b-repair-context-fit: 0 implementation/check-review-b-repair-context-fit-1795204830905-2478200.log`. This checks packaging only. The worker's live disposition remains unproven as specified by criterion 2.
- Configured `cheap` check exited 0 per `issues/timings.jsonl` and `implementation/check-cheap-1795204565072-2125501.log`. The planned green runs and receipt are from `cbc5eb043b`. Its tree is identical to the reviewed head, whose only additional commit supplies the test citation. `git diff --check origin/main...HEAD` passed. No grants or paid/live calls appear in the artifacts or timings.

## Test-Change trailers

- `6e16d04558` — `Test-Change: .claude/hooks/tests/shared-cause-repair-rule.test.ts section-boundary extractor skipped the subroutine file's own frontmatter --- markers; no expectation changed`. The path matches `src/test-files.ts`. The source is the actual injection layout in `context-build.ts` and both subroutines' frontmatter. The old extractor stopped at the opening `---`; the change distinguishes that from the separator before the next section. The citation is supported and covers the extraction correction only.

## 2026-11-20 check.repair

- **F1 repaired in `7424f5a000b5317e420b8723c55b8666ae4e09d6`.** Both subroutines previously jumped from the failed status to “naming the file.” Both now say “naming which of those three categories applies, the file” and still require the missing behavior and the line or alternate citation. The three categories are those listed in each rule's opening clause. Read both amended paragraphs against brief criterion 1 and corrections Q1/Q2. The dated plan note records the requirement from the brief.
- Reran the planned focused command on the repaired commit. `check repair-b-criterion1-render: 0 implementation/check-repair-b-criterion1-render-1795204958932-2505823.log` records 1 pass and 47 assertions. The direct diff read verifies the newly explicit category. The test expectation correction remains F2.
- Reran `bun run hooks:verify` on the same commit. `check repair-b-criterion2-hooks: 0 implementation/check-repair-b-criterion2-hooks-1795205051333-2505802.log` records 5,823 selftests passing, including successful staging for both repair kinds through the production fit check. Live worker behavior still awaits a render-verify repair round under criterion 2.

## Handed to A

- **F2** — Test expectation and proof correction. For criterion 1, remove the keyword and normalized-prose comparisons from `.claude/hooks/tests/shared-cause-repair-rule.test.ts` and retain only any needed mechanical dispatch coverage. The existing Bun runner and `buildSlotRender` can check fixed repair-kind-to-subroutine references. Use the brief's diff read for the instruction semantics and record the corrected proof and fresh evidence.

## 2026-11-20 re-check after check.fix

- Base: `63828a52f399bd44c004c629c3e7df91b89a3ca4` (`origin/main`)
- Reviewed head: `3beb0a551df53ea1c4673bb74e1efbf5783446a2`
- Verdict: `ready`

Compared `4e5832fe2c..7424f5a000` to `63828a52f399..aa456a023f` with `git range-diff`. All four patches are equivalent after rebase. The range from the initial reviewed head adds only B's category repair and A's test correction. `git diff --check` passed on the clean worktree.

- **F1 closed.** The verified category instruction survived the rebase in `aa456a023f`. Both prompts explicitly require the applicable category, file, missing behavior and line or alternate evidence citation in the failed report. Both decline page-file workarounds and assign no remedy lane.
- **F2 closed.** `3beb0a551d` removes the clause matches, remedy-name checks and equality comparison of model-authored prose. The existing runner now checks the fixed repair dispatch references and named file identities through the real context builder. The brief's diff read covers the instructions. The proof command and runner scope are unchanged.

The focused check cited by A ended just before the commit timestamp. The corrected test also ran in the post-commit hooks suite, and B reran the focused command on the exact reviewed head. `check recheck-b-dispatch-head: 0 implementation/check-recheck-b-dispatch-head-1795205412755-3019289.log` records 1 pass and 4 assertions. In a temporary copy of the reviewed tree, B pointed each repair kind at the other subroutine in turn. Each run failed on its missing expected dispatch reference, and the same test passed after restoring the mappings. `check recheck-b-dispatch-break: 0 implementation/check-recheck-b-dispatch-break-1795205404182-3013460.log`.

The post-commit `bun run hooks:verify` log records 5,821 selftests passing, including production fit checks for both repair kinds. `check criterion2-hooks-verify: 0 implementation/check-criterion2-hooks-verify-1795205261722-2649740.log`. The leaf verify receipt `956fd201-5a21-48b4-bbd8-5aafc6b9989f` names the reviewed head and the passing `cheap` check in `implementation/check-cheap-1795205307318-2835333.log`. The recorded checks, timings and report contain no covered launches. Live worker behavior still awaits a render-verify repair round under criterion 2.

### Test-Change trailers after refresh

- `99480b506f` — `Test-Change: .claude/hooks/tests/shared-cause-repair-rule.test.ts section-boundary extractor skipped the subroutine file's own frontmatter --- markers; no expectation changed`. Same patch and source as the initially reviewed `6e16d04558`.
- `3beb0a551d` — `Test-Change: .claude/hooks/tests/shared-cause-repair-rule.test.ts review-B F2: phrase matches on model-authored instructions cannot prove criterion 1's instruction semantics; corrected to mechanical dispatch coverage (mapped subroutine selection), with the diff read judging the rule text`. The path matches the test rule. Criterion 1 assigns the semantic proof to diff review, and F2 records the concrete false positive. The test diff implements that correction and retains fixed dispatch coverage.
