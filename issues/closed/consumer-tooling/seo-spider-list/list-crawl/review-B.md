# Review B

Base `42c14b81ff450f05d54aa2380710c246b172c46c`  
Reviewed head `18db8cb2f65a3054499451f005d4ef41837442c1`  
Verdict `fix`

## Fixes

- **F1 · Resolve the list path before validation and upload.** The caller can run the integration with `CLAUDE_PROJECT_DIR` pointing at its project and pass a list path relative to its working directory. `integrations/seo-spider/commands/pull.ts:23` checks the path relative to the caller, then `integrations/seo-spider/shared.ts:515` starts SCP in `repoRoot()`. The #799 consumer resolved its path before upload. On this head, a process-boundary diagnostic followed the real pull and SCP argument construction with an `exports/urls.txt` in the caller directory and another `urls.txt` in the project root. Validation selected the first file and the SCP invocation targeted the second. A crawl can use the wrong URL set, or fail if that second file is absent. This violates criterion 1. Resolve the caller's path once and use the same file for validation and upload. Update the report's claim that the implementation trims the supplied path. `check b-list-relative-source: 0 implementation/check-b-list-relative-source-1795515910398-3000570.log`
- **F2 · Prove the directory creation and provenance emission through the existing pull test.** At `integrations/tests/seo-spider.test.ts:1618`, any non-streaming SSH call counts as mkdir. At line 1627 the fake download supplies `crawl_list: 'urls.txt'` independently of the decoded script. Two isolated deliberate breaks each stayed green. Changing the mkdir destination alone to `wrong-folder` leaves SCP targeting a missing directory, the same failure seen on the approved-profile path and recorded in its test. Removing the script's `crawl_list` assignment causes a real list run to reach the parser as a spider run and move `latest.json`. Criterion 1 requires both outcomes to be caught. Check the actual list mkdir destination and the producer's literal assignment at the existing seam, with each break red and the intact test green. `check b-list-mkdir-break: 0 implementation/check-b-list-mkdir-break-1795515923096-3002548.log` and `check b-list-producer-break: 0 implementation/check-b-list-producer-break-1795515923100-3002546.log`
- **F3 · Preserve the list basename in the provenance reader.** A caller can pass a quoted path to a file named ` urls.txt`, with a leading space. The upload and generated run script retain the basename, then `parseRunProvenance` trims it at `integrations/seo-spider/shared.ts:352`. The published provenance names ` urls.txt` while the manifest names `urls.txt`. Criterion 1 and the binding reader contract require the recorded name. The plan's trimming decision conflicts with the design's requirement to return the string. Keep the whitespace-only rejection and preserve the value for valid filenames. `check b-list-name-roundtrip: 0 implementation/check-b-list-name-roundtrip-1795515951641-3007708.log`
- **F4 · Correct the README's artifact tree.** A caller can run a spider crawl and then a list crawl. The latter leaves the pointer on the spider crawl, while `integrations/seo-spider/README.md:103` says it points to the most recent crawl. This contradicts the new option description and can send a reader to the wrong run after a validation pull. Update the artifact tree to match criterion 1 and the reuse rule in criterion 2.

## Verification

- On the reviewed head, all three focused commands from the plan passed. The logs are `check b-c1-list-pull: 0 implementation/check-b-c1-list-pull-1795515910402-3000573.log`, `check b-c2-skip-crawl-list: 0 implementation/check-b-c2-skip-crawl-list-1795515910407-3000572.log` and `check b-c3-list-refusals: 0 implementation/check-b-c3-list-refusals-1795515910397-3000571.log`. The C1 diagnostics above show the limits of its passing result.
- The implementation's latest full two-file run includes all 55 tests and had zero failures. `check criterion-proof-suite: 0 implementation/check-criterion-proof-suite-1795515721221-2942707.log`. The recorded `akrogon verify` is green on the reviewed head. Read back `implementation/check-cheap-1795515747675-2943122.log`. No test, helper, fixture or runner config changed after the green implementation proof. The exact focused commands above supplement the full suite, which ran the same cases.
- The planning C2 deliberate flag-rule break failed at the list reuse pointer assertion. The old-run case is green now. `check c2-flag-based-break: 1 implementation/check-c2-flag-based-break-1795514851760-2320258.log`
- The README's `build-redirect-inventory.ts` path exists. Followed `docs/reference-index.md` through `integrations/docs/README.md` to the integration contract and checked the SEO Spider README and profile doc. F4 is the affected documentation mismatch. The approved-profile upload test still checks the shared helper at its real call site. No live VPS or paid operation ran.

## Test-Change trailers

Both trailers are on `3ec8dfbcc9`, the only commit touching paths matched by `src/test-files.ts`.

- `Test-Change: integrations/tests/seo-spider.test.ts adds criterion tests for brief done-criteria 1-3 (list pull upload/order/--crawl-list/latest.json bytes; skip-crawl pointer on list vs pre-change runs; refusal table) and extends the manifest field list with crawl_list for criterion 4`. Brief criteria 1–4 support the additions and the field-list extension. Existing expected outcomes are kept. F2 records where the C1 proof falls short.
- `Test-Change: integrations/tests/seo-spider-shared.test.ts extends the parseRunProvenance contract test to the new crawl_list reader (absent/null -> null, non-empty string, other -> throw) for criterion 4`. Brief What 2 and criterion 4 support the field extension and title change. The original malformed-input checks still run.

## 2026-11-24 check.repair

Started at `18db8cb2f65a3054499451f005d4ef41837442c1`. Both initial reviews cover that head. A recorded N1 and no Fixes. A already corrected the implementation report's path-trimming claim.

- **F2 repaired** in `2d1551dea`. The existing criterion 1 test uses the existing Bun runner and SSH/SCP seam. Previously it counted any non-streaming SSH call as mkdir and got the list name from a fixed fake download. It now also checks that the first SSH script creates the exact run list directory and that the crawl script writes the list basename into provenance. All prior assertions and cases still run. Brief criterion 1 and design decisions 1–2 are the source. The old test stayed green in both break logs cited under F2 above. With the updated test, changing only the PowerShell mkdir destination failed at the new directory assertion, and removing only the provenance assignment failed at the new producer assertion. The changes were loaded temporarily in memory. The intact case passed.
  - `check b-repair-c1-mkdir-red: 1 implementation/check-b-repair-c1-mkdir-red-1795516071667-3023731.log`
  - `check b-repair-c1-producer-red: 1 implementation/check-b-repair-c1-producer-red-1795516071671-3023732.log`
  - `check b-repair-c1-final: 0 implementation/check-b-repair-c1-final-1795516099072-3025724.log`
- **F4 repaired** in `35cacfede`. The artifact tree now reads “points to the last spider crawl pulled or reused, if any”. It previously read “points to the most recent crawl”. The updated text describes both the fresh and reuse pointer rule.
- The planned criteria passed on `35cacfede`. The two-file suite ran all 55 tests and had zero failures. No live or paid proof ran. This handoff requires the criterion proofs. A will run the leaf verification on its repaired head.
  - `check b-repair-c2-final: 0 implementation/check-b-repair-c2-final-1795516099073-3025726.log`
  - `check b-repair-c3-final: 0 implementation/check-b-repair-c3-final-1795516099068-3025725.log`
  - `check b-repair-seo-spider-suite: 0 implementation/check-b-repair-seo-spider-suite-1795516099123-3025727.log`

### Handed to A

- **F1** needs a code change and a regression test. The existing upload proof uses an absolute filename, so it cannot catch the SCP working-directory mismatch. Resolve the caller-relative path before stat and use it for upload. Prove both operations target the same file when the caller and SCP working directories differ.
- **F3** needs a code change and a regression test. The existing reader and pull proofs use basenames with no leading spaces. Preserve a valid basename in the reader as design decision 1 requires, and prove the basename survives into the manifest. Record the change from the plan's trim behavior without changing the binding design.

## 2026-11-24 check.review after check.fix

Verdict `ready`. Reviewed head `0ac76d241f700c3928be72a545a9d45c43d82a3e`. The range-diff from the prior reviewed pair (`42c14b81ff450f05d54aa2380710c246b172c46c`, `18db8cb2f65a3054499451f005d4ef41837442c1`) to the refreshed pair (same base, repaired head) shows four unchanged implementation commits and six added repair commits. No conflicts or base movement. `check b-recheck-range-diff: 0 implementation/check-b-recheck-range-diff-1795516453928-3088071.log`

- **F1 closed.** `090dde783b` makes the caller-relative path absolute once, before stat, and passes that same value to SCP. The regression case supplies different caller and SCP working directories and a decoy list. It failed before the repair on the relative upload operand. `check f1-relative-path-red: 1 implementation/check-f1-relative-path-red-1795516287248-3055796.log`
- **F3 closed.** `0ac76d241f` preserves the original basename through the provenance reader and manifest writer. Blank values are still refused. The new leading-space case failed before the repair on the trimmed basename. The implementation note records the correction to D2 under binding design decision 1. `check f3-basename-red: 1 implementation/check-f3-basename-red-1795516289191-3055986.log`
- **F2 and F4 stay closed.** The original list test still checks the mkdir destination, SCP order and literal provenance assignment. The README points to the last spider crawl pulled or reused. The pointer decision and CLI refusals also passed the focused proof commands. No further documentation change is needed.

The three test trailers in this repair series are grounded in brief criterion 1. `2d1551dea` adds the mkdir and producer assertions under design decisions 1–2. `320b08f8e` adds the caller-relative source case. `fad9918f1` adds the verbatim reader-to-manifest case and a whitespace-only refusal under design decision 1. Existing assertions still run.

The final two-file suite includes all 57 cases and passed, including both regressions and the plain and approved-profile pulls. `check fix-criterion-suite: 0 implementation/check-fix-criterion-suite-1795516356783-3064766.log`. The leaf verify receipt `e6fa2264-9718-45ed-83e8-8c0e898c7d45` is green for the same head. Read back `implementation/check-cheap-1795516380848-3065090.log`. The three planned focused invocations also passed on that head.

- `check b-recheck-c1: 0 implementation/check-b-recheck-c1-1795516453899-3088072.log`
- `check b-recheck-c2: 0 implementation/check-b-recheck-c2-1795516453892-3088073.log`
- `check b-recheck-c3: 0 implementation/check-b-recheck-c3-1795516453890-3088070.log`

No new Fixes or Nits. No live VPS or paid operation ran.
