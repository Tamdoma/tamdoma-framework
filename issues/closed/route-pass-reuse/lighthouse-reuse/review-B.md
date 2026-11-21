# Lighthouse reuse review, slot B

Base `93b2970cbbb15d319644735d9ca66740f97fdb05`  
Reviewed head `76c2cb3f89a25efd6cd35f1e6546570ed22e192c`  
Verdict `fix`

## Fixes

- **F1** The deletion case leaves the all-reused save unproven. A developer deleting a page from an Astro site with five or fewer sampled routes has no unsampled replacement. The remaining routes reuse, and the gate has to write the store before returning so restoring identical HTML triggers a fresh measurement. The seven-page test promotes `gamma` and saves through the measurement branch. Removing only the all-reused save in a temporary copy still passed all six reuse cases. Cover deletion with no replacement through the existing sampled-loop test, check both the stored routes and the calls after restoration, and correct the implementation report's criterion 5 claim. This is plan proof 5 and D3, implementing lock #793 item 1. Evidence is `lighthouse-floor.test.ts:372–394`, `verify-lighthouse-floor.js:215–219` and `check b-lighthouse-all-reused-save: 0` in [the mutation log](implementation/check-b-lighthouse-all-reused-save-1795226062391-3537646.log).
- **F2** The gate's runtime version inputs lack a proof under brief criterion 3. Updating the installed Playwright Chromium or Lighthouse CLI can change the versions resolved by `main()` with the checker source and dist unchanged. Dropping both versions from its settings lets a warm project reuse results from the old tools. The shared-helper settings test proves hashing, while the gate tests supply fixed versions. All six reuse cases still passed with the version fields removed in a temporary copy. In the existing suite, vary each resolved version input independently and count actual runner calls for every sampled route. The dependency-mirror case also clears its call list without asserting it after the edits, although the brief requires actual call counts and `ran` is computed from the planned list length. Evidence is `verify-lighthouse-floor.js:205–214,270,313–315`, `lighthouse-floor.test.ts:317–324,420–439` and `check b-lighthouse-runtime-settings: 0` in [the mutation log](implementation/check-b-lighthouse-runtime-settings-1795226086473-3541343.log).
- **F3** The post-build agent instructions still say each Lighthouse sample runs once and require the execution report to attest that the gate measured the sample. Agents following `build-verify` or `page-assembly-finalize` read this subroutine and run the registered gate. On the brief's unchanged rebuild the gate exits successfully with zero measurements and no per-route measurement lines. The required checklist can therefore report measurements that did not occur or mark a successful run incomplete. Update the run-policy sentence and checklist to accept measured or reused passes in line with criterion 1 and the lock item 6 description. The registry already describes reuse, and the browser-default exception still names the correct script. Evidence is `.claude/skills/dev-build-astro/SKILL.md:295,304`, `subroutines/phases/post-build-gate.md:113,188–194,225–243`, `verification-gates.json:365` and the passing zero-call test at `lighthouse-floor.test.ts:326–341`. No AREA file changed.

## Verification

- The expected full commands ran after the final test edit. `bun run test:lighthouse-floor` passed 16 tests including the two-real-launch budget. `bun run test:route-verdicts` passed 12 tests including helper settings invalidation. The runner scripts and membership are unchanged. The green leaf receipt `148fce2c-d611-451c-a124-577bb588d149` names the reviewed SHA and tree and records `cheap` exit 0. See [Lighthouse](implementation/check-lighthouse-floor-full-1795225921731-3485306.log), [helper](implementation/check-route-verdicts-suite-1795225923822-3502124.log) and [configured check](implementation/check-cheap-1795225949204-3502479.log).
- The port keeps the existing sample selector, the fail-closed tool guards and finding policy, adds the C4 MIME dependency and prints the cold-run counts. The saved runs cover unchanged rebuilds, sampled and unsampled HTML edits, shared-asset and code invalidation, below-floor retries and exit lines, and the original real runner failure. No proof-command correction was recorded. `git diff --check` passed. Grant ledger and timings show zero covered launches.
- The two review diagnostics ran only the committed LHR cases in temporary copies. The copies were deleted, and the reviewed checkout remained clean.

## Test-Change trailers

- `4ee9e02787` for `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` cites the brief and the red-before proof for the new reuse cases and the existing passing real run's count assertion. The source supports the assertion change. The trailer counts five new cases, while the saved red run shows six. See [reuse red](implementation/check-lighthouse-reuse-red5-1795225772702-3448174.log) and [summary red](implementation/check-lighthouse-reuse-okline-red-1795225751358-3436048.log).
- `76c2cb3f8` for the same path cites actual `selectPages` output. Deleting `epsilon` promotes `gamma` and the correct result for that fixture is one measurement and four reuses. The source supports that expectation correction. F1 records the resulting proof gap. See [deletion trace](implementation/check-lighthouse-reuse-green2-1795225867940-3481606.log).

## 2026-11-21 check.repair

- **F3 repaired** in `83f19f7625914a6a063654cf7e7fac4b1a01ffba`. The gate guide said “each page runs once,” and the checklist attested that the gate “measured home plus up to four other built HTML routes.” The guide now says “The gate reuses eligible stored passes as described in `verification-gates.json`,” and the checklist accepts “new measurements or reused passes.” The retry and environment handling in `post-build-gate.md:113,243` agree with the gate and registry. `git diff --check 76c2cb3f8..HEAD` passed. The commit changes only the guide, so the current product proof commands and inputs still match their last green runs.

### Handed to A

- **F1** Missing proof case for plan criterion 5 and D3. Use the existing `bun run test:lighthouse-floor` suite and committed LHRs to delete a sampled page with no unsampled replacement, assert zero page-runner calls and removal from the store, then restore identical HTML and assert the restored route is measured. Update the implementation report's proof claim.
- **F2** Missing proof case and test assertions for brief criterion 3. Use the same suite and recorded-LHR runner to change the Chrome and Lighthouse versions independently on a warm build and assert actual calls for every sampled route. Assert the calls in the existing checker-dependency mirror case as well. Reuse the saved mutation logs to identify which breaks the updated tests must catch.

## 2026-11-21 re-check

Base `93b2970cbbb15d319644735d9ca66740f97fdb05`  
Prior reviewed head `76c2cb3f89a25efd6cd35f1e6546570ed22e192c`  
Reviewed head `25db22555f6e8b12a462d5b6074ccb740a5cf44f`  
Verdict `nits`

- **F1 closed.** The new five-page case deletes `epsilon` with no replacement. It asserts zero calls and removal from the store, then restores the identical bytes and checks the one call to `/epsilon/`. With the early-exit save removed, the test fails because the store still contains `epsilon/index.html`. [F1 deliberate break](implementation/check-fix-f1-red-1795226284364-3609727.log)
- **F2 closed.** The test changes Lighthouse and Chrome one at a time, checks five calls after each change and checks zero calls when both versions stay fixed. The mirror case checks the actual route list after each dependency edit. The saved deliberate break fails on the Lighthouse change. I removed only the Chrome setting in a temporary copy and verified the test instead failed at the Chrome change, showing five reuses where it expected five measurements. [F2 deliberate break](implementation/check-fix-f2-red-1795226287447-3614231.log), [Chrome-only deliberate break](implementation/check-b-recheck-chrome-version-key-1795226439820-3802516.log)
- **F3 closed.** The two post-build guide changes in `83f19f762` describe the eligible stored passes and let the checklist recognize them. No AREA file changed.
- **N3.** The implementation report still attributes the replacement-page run to the all-reused save in criterion 5 and says the guide stayed unchanged under Known limitations. The correct no-replacement proof is recorded in that same criterion, and the report and diff identify the guide commit. Deferred because the current tests, commits and logs establish both results. A discrepancy that made the branch or passing evidence ambiguous would block. [Lesson](/home/ivan/Work/infra/tamdoma/framework/learnings/history/2026-11-21-repair-evidence-leaves-stale-report-claims.md)

The only new `Test-Change:` trailer is in `25db22555` for `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`. It cites plan criterion 5, brief criterion 3 and the deliberate breaks. The diff adds both missing cases and strengthens the mirror assertions, consistent with those sources.

The base is unchanged. The repair diff changes the tests and guide. No proof command was replaced, skipped or filtered in the full suite. `bun run test:lighthouse-floor` ran after the repair test commit and passed all 18 tests with the two-real-launch budget. Leaf receipt `825c90f6-99c0-4974-9452-ac85551d90bb` matches the reviewed commit and records the configured `cheap` check passing, including 12 route-verdicts tests. `git diff --check 76c2cb3f8..HEAD` passed. The repair and re-check logs match the timing records and show no covered activity. [Lighthouse suite](implementation/check-lighthouse-floor-full-fix-1795226340722-3625741.log), [configured check](implementation/check-cheap-1795226383635-3671815.log)

## 2026-11-21 solo merge rebase

Attempt `23cd9404-8a96-49f2-b3e2-4ce87ce99ae1`  
Previous base `93b2970cbbb15d319644735d9ca66740f97fdb05`  
Prior reviewed head `25db22555f6e8b12a462d5b6074ccb740a5cf44f`  
Rebase target `05b4d7a1b2ea5277b48925fe2e38afba739388e4`  
Rebased head `afcdff6a9e587ce35620f8cf0c996fd301afce33`

The range-diff shows the test and product conflicts in the two initial reuse commits, the post-build guide conflict and unchanged replay of the two follow-up test commits. The resolution keeps the page-map selector's route ordering and file-family coverage, carries the associated dist HTML paths into the reuse loop, and includes the page-map resolver among the cache key dependencies. The real CLI assertion keeps the sampler counts required by `lighthouse-family-sample` and the reuse counts required by this leaf together on the same line. The gate registry retains the page-map artifact and timeout. The guide keeps the page-map selection and failure policy and accepts reused passes. The retired-lesson scan returned `none`. `git diff --check origin/main...HEAD` passed. [Range-diff](implementation/check-merge-lighthouse-reuse-range-diff-1795229880790-1133768.log)

`akrogon verify --attempt 23cd9404-8a96-49f2-b3e2-4ce87ce99ae1` returned green on `afcdff6a9e587ce35620f8cf0c996fd301afce33`. Merge receipt `73683c97-533d-4d95-af28-5ca097130f5f` records setup exit 0 and `bun run framework:verify` exit 0. The Lighthouse suite passed 25 tests, including the two-real-launch limit. [Merge verification](implementation/check-verify-1795230666341-1136246.log)
