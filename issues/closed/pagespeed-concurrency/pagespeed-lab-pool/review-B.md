# Slot B review — 2026-12-01

Verdict `fix`.

Base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f` (origin/main). Reviewed head `ffe3386c9975c80f3c6e73ea0e5b1bf0b33f39c7`.

## F1. A waiting PSI retry starts a new request after quota exhaustion

A crawl with multiple eligible URLs can receive PSI 429 responses at different times. One worker can finish its 10/30/60-second retry ladder while a sibling is still sleeping before its next fetch. `collect.ts:621` checks `quotaHit` before entering `runPsiSlot`, and `collect.ts:627–629` sets it after quota is exhausted. The sleeping call resumes inside `callApi` and reaches `runtime.fetch` again at `collect.ts:126–129` without seeing that stop. Both HTTP and network retry waits lead back to that fetch. The extra request can consume quota and can change the persisted lab result after the stop.

At the collect boundary, I replayed the checked-in crawl CSV and API fixtures. Two PSI mobile slots received 429s. I held the second URL in its first retry wait, let the first URL exhaust retries, then released the waiting sibling. The first URL made four attempts. The second started one fresh mobile request after exhaustion and saved its result as `measured`. All 10 CrUX requests completed. This violates criteria 3 and 4. The planned in-flight quota test delays successful responses that already have a fetch in flight, so it misses a worker waiting to start a fresh request.

Repair the shared PSI stop at the request boundary so a retry waking after the stop makes no request. Keep processing responses already in flight and let CrUX finish. Add a collect-boundary proof with staggered retries and check that a skipped slot remains resumable. Describe retry exhaustion as the stop trigger in `integrations/pagespeed/README.md:30–31`. A 429 followed by a successful retry does not stop the lab pass.

Evidence from run `141278b7-0d3b-4fc5-9d9c-b3e90b5e2f7f`, read back with `akrogon log`: [check review-b-psi-retry-after-quota, exit 1](implementation/check-review-b-psi-retry-after-quota-1796138982748-2154692.log).

## Verification

- The committed head has green leaf receipt `6d03a6db-940f-4959-a978-d67154942760`. Both [setup](implementation/check-setup-1796138802917-2113395.log) and [cheap](implementation/check-cheap-1796138830438-2113395.log) exited 0.
- The six planned targeted commands passed on this head. The [whole-file run](implementation/check-pi-proof-fullfile-1796138795597-2110755.log) passed 52 tests. Read the corresponding natural base reds and deliberate-break logs. The refresh changed no integration files or runner inputs. The proof patterns selected the planned cases, and the whole file ran without a filter. The quota gap is recorded in F1.
- The two product blobs match the supplied port. The worktree was clean and `git diff --check` passed. Reviewed the PageSpeed README and followed the reference index to the integration contract. The technical SEO crawl procedure still uses the same collect command and resumes quota slots on a later run. F1 covers the changed README’s quota wording.
- All criterion proofs and the review probe used local fixtures. Paid sessions used: 0.

## Test-Change trailers

`13fbf18abb7030c1f50d3d28e143483d888575dd`

> Test-Change: integrations/tests/pagespeed.test.ts added cases for the pooling, pass-overlap, quota and hold criteria; two existing cases edited per the brief's designed behavior changes (retry-wait order and in-flight quota completion), no other existing expectation changed

`integrations/tests/pagespeed.test.ts` matches `src/test-files.ts`. Criterion 3 authorizes both changes to existing expectations. The uniform quota case still checks the 10/30/60-second waits while allowing CrUX pacing to interleave, and the resume case accounts for a sibling PSI request starting before quota exhaustion while retaining the sample and resume assertions. The added cases match the planned outcomes. There are no other trailers in `origin/main..HEAD`.

## 2026-12-01 check.repair

Both reviews cover `ffe3386c9975c80f3c6e73ea0e5b1bf0b33f39c7`. F1 is the only blocking finding. Slot A's N1 remains deferred because the tracked runtime's duplicate error event has no affected test. The kept red probe still matches the reviewed head, and the planned quota tests exercise successful in-flight responses or unstaggered retries.

### Handed to A

- F1 (criteria 3 and 4) requires both the PSI request-boundary fix and a regression test that fails on the reviewed head. Use the existing collect test harness to hold one URL in its retry wait until another exhausts its 429 retries. Assert zero new PSI requests after exhaustion, completion of active responses and CrUX, and resumability of the skipped slot. The [red probe](implementation/check-review-b-psi-retry-after-quota-1796138982748-2154692.log) records the source scenario for the test trailer. Update the README's stop trigger with the behavior fix.

## 2026-12-01 check.review after round 1

Verdict `fix`. Base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f), prior reviewed head `ffe3386c9975c80f3c6e73ea0e5b1bf0b33f39c7`, reviewed head `a7a00d8e6ce7f3ee69d0ac6e3e6ac22a2a8444a6`. Range-diff confirms the new test commit `171c6989a4` and repair `a7a00d8e6c` over the same base.

### F1. Quota detection and the shared stop are still separated

The repair suppresses a retry after the lab worker sets `quotaHit`. During a real collect, PSI response-body reads and sibling retry sleeps are independent asynchronous operations. `collect.ts:159–160` classifies the final 429, but two promise continuations (through `runPsiSlot` and its caller) run before `collect.ts:633` sets the shared stop. A waiting worker can resume between classification and that assignment, read false at line 129, and send a fresh request. The fixture probe arranged that order at the collect boundary and recorded `terminal 429 classified` followed by `about retry fetch started`. This still violates criteria 3 and 4 and the revised README's promise that a waiting retry is never sent. Publish the shared PSI stop in the terminal-429 branch before yielding. Preserve responses already in flight and keep CrUX independent. [Same-turn quota probe, exit 1](implementation/check-review-b-same-turn-quota-1796139744833-2260704.log)

### F2. The regression test can release its retry gate before requests start

`integrations/tests/pagespeed.test.ts:896–899` releases the gate 100 ms after calling collect. Collect first awaits the filesystem read of `raw/internal_all.csv` in `shared.ts:392`. A busy integration runner can take longer than 100 ms for that read, so the gate can open before either URL has received its first 429. The sibling then sends a valid retry before quota exhaustion, and the test falsely fails. Delaying only that first read to 150 ms while running the committed regression case reproduced the failure on the repaired head: two requests for the about page where the test expected one. Tie gate release to the terminal-response event so the criterion 3 and 4 proof exercises the intended request order regardless of startup latency. [Slow-read probe, exit 1](implementation/check-review-b-slow-crawl-read-1796139707737-2256751.log)

### Verification

- A's regression test failed before the repair and passed on the repaired head for its original schedule. The six planned targeted commands passed on the repaired head, and the [whole file](implementation/check-fix-fullfile-1796139567430-2228417.log) passed 53 tests. The two diagnostic probes exposed schedules those runs missed.
- Configured setup and cheap both exited 0 on the reviewed head. The receipt is `e48a5241-0c0a-430b-ab80-85bf34bb7b1d`. Its head, log paths and output match the repair report's green checks. The report lists a different receipt ID.
- `git diff --check` passed. The PageSpeed README and technical SEO crawl procedure describe the same invocation and quota resume behavior. F1 covers the remaining gap in the new quota wording. The checks used local fixtures with zero paid sessions.

### Test-Change trailers

The planning trailer at `13fbf18abb` is unchanged and keeps its original judgment above. The repair adds this trailer at `171c6989a4af2cc6feb9ef069213b9eb48f36ca7`:

> Test-Change: integrations/tests/pagespeed.test.ts realistic source: B's collect-boundary probe check-review-b-psi-retry-after-quota, a second URL's 429 retry wait outlasting the first URL's ladder exhaustion, reproducing in recorded PSI/CrUX fixtures; adds one case, no existing expectation changed

The test file matches `src/test-files.ts`. The source and criteria support the added case. The sleep override preserves the prior behavior for existing callers and no existing expectations were edited. F2 covers the new case's timing defect.

## 2026-12-01 check.repair after round 1

Reviewed head `a7a00d8e6ce7f3ee69d0ac6e3e6ac22a2a8444a6` over base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`. Slot B owns F2's test-only correction.

### Handed to A

- F1 requires publishing the PSI stop when the last 429 is classified, plus a proof that releases a waiting retry in the continuation gap. The earlier guard caught retries after the lab worker had published the stop. I traced both callers of `callApi` and every lab request entry: PSI's first request follows the strategy guard without an intervening await, PSI retries use the guard in `callApi`, and CrUX has separate quota state. The remaining gap is between classifying the terminal PSI response and publishing its stop, which the suite does not exercise. The [same-turn probe](implementation/check-review-b-same-turn-quota-1796139744833-2260704.log) establishes that case. Add its red-first proof with the product fix and preserve the corrected slow-start coverage from F2.

### Repaired by B

- F2 in `8dea7769a9ca0804a7f1e82ea9d57b68c21008f1`. The old test released a gate 100 ms after calling collect. The corrected test releases it on the next event-loop turn after the final 429 body is read, and the same gate holds the already-started successful response. The expected calls and persisted results are unchanged. The [old slow-read run](implementation/check-review-b-slow-crawl-read-1796139707737-2256751.log) failed with PSI's guard active. The [corrected slow-read run](implementation/check-repair-b-f2-slow-read-1796139882928-2282115.log) passed. Temporarily removing only the PSI retry guard let a second request through and failed the [same corrected case under the same slow-read command](implementation/check-repair-b-f2-guard-disabled-1796139882462-2282018.log). The guard was restored byte for byte before the test-only commit.
- On the committed head, all six planned targeted commands passed: [criteria 1–2](implementation/check-repair-b-proof-c1c2-1796139898963-2284560.log), [criterion 3](implementation/check-repair-b-proof-c3-1796139898692-2284561.log), [mixed quota](implementation/check-repair-b-proof-c4quota-1796139898659-2284571.log), [uniform quota](implementation/check-repair-b-proof-c4uniform-1796139898798-2284558.log), [lab hold](implementation/check-repair-b-proof-c4labhold-1796139898695-2284562.log), and [field hold](implementation/check-repair-b-proof-c4fieldhold-1796139898799-2284559.log). The [corrected targeted case](implementation/check-repair-b-proof-f2-1796139898745-2284580.log) and [all 53 tests in the whole file](implementation/check-repair-b-proof-fullfile-1796139901544-2284563.log) also passed. F1's same-turn schedule still requires the separate product repair and proof above.

## 2026-12-01 check.review after round 2

Verdict `ready`. Reviewed head `012ff8f4fab27bf4ac3f0e9b6b368ea16e21ef8f`, base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`. Range-diff from the prior review at `a7a00d8e6c` shows B's F2 correction, A's regression test, and A's F1 product repair. Origin/main advanced in the schema review files after the implementation refresh.

- F1 resolved. The terminal 429 publishes the shared PSI stop before returning or yielding. The lab strategy loop checks it before starting a slot, and the request loop checks it on every retry. The in-flight response path still consumes responses and CrUX uses its own quota state. I ran the finalized regression case with the previous product file from `8dea7769a9` and reproduced the second about-page mobile request. The same test passed with the reviewed product file restored. [Prior product, exit 1](implementation/check-review-b-round2-prior-product-1796140962828-2830927.log) · [Reviewed product, exit 0](implementation/check-review-b-round2-current-product-1796140963049-2831013.log)
- F2 remains resolved. Its gate still opens from the final response body and the current [targeted run](implementation/check-fix2-proof-gated-1796140855093-2819923.log) passed. The six planned targeted commands passed on this head, and the [whole file](implementation/check-fix2-proof-fullfile-1796140854643-2819461.log) passed all 54 tests. The configured setup and cheap check both exited 0 in verify pass `8423a767-ffa5-4673-864f-9aa04e64943f`. The implementation report lists the cheap check's run ID, `21cddf3a-a693-4421-bddf-792d96f84f0a`. All proofs used local fixtures. The worktree was clean and `git diff --check` passed.
- The PageSpeed README's quota behavior matches the repaired path and the technical SEO crawl procedure's resume contract. No documented behavior changed in this repair.

### Test-Change trailers

The two earlier trailers at `13fbf18abb` and `171c6989a4` are unchanged. The later trailers name the test path covered by `src/test-files.ts`.

`8dea7769a9`

> Test-Change: integrations/tests/pagespeed.test.ts F2 and check-review-b-slow-crawl-read show criteria 3 and 4 could fail when crawl startup exceeded 100 ms. Trigger the same case from the final 429 body and preserve all assertions.

Accepted. The delayed-read red, the corrected green, and the deliberate guard break above establish the correction without changing its assertions.

`3eff52a969`

> Test-Change: integrations/tests/pagespeed.test.ts realistic source: B's collect-boundary probe check-review-b-same-turn-quota, a sibling retry resuming between the terminal 429 classification and the worker publishing the stop, reproducing in recorded PSI/CrUX fixtures; adds one case, no existing expectation changed

Accepted. The fixture schedule corresponds to the F1 probe and runs the actual collect path.

`012ff8f4fa`

> Test-Change: integrations/tests/pagespeed.test.ts expectations of the added round-2 case finalized against the fixed behavior: url3's desktop first fetch is legitimately in flight inside the held window and finishes, its retry is what must not fire; the defect's red was reproduced with publish removed (url2 mobile 2 vs 1)

Accepted. The held terminal body allows URL 3's measured mobile to advance to desktop before the stop. This adjusts the new case to count that scheduled desktop request and leaves the one-call assertion on URL 2's waking retry intact. The saved red and green runs above exercise the finalized test on both product versions.

## 2026-12-01 check.repair after red merge exit

Merge run `f6d466b8-2969-4987-937c-4091fed3d16d`, attempt `df83d00e-c639-4006-bef7-015855df6606`, top `f3e8361c1ab4aa635c19680e776c86404521b969`. The run receipt identifies base `23162c44c96739942bba14afff98dd7305821a87`. The merge exit recorded no refusal text or base verdict. The base has a prior green merge receipt, `d145b38f-2c57-429b-8f73-a318a3e17d99`. Range-diff confirms the land rebase preserved all seven reviewed commits. The diff against the land base contains only the three PageSpeed files.

`bun run framework:verify` reported a 5000 ms timeout in `recorded cadence chain replay (criterion 7) > the recorded proposal commits through the real engine and real ledger consumers`. The direct retry on the rejected head used `bun test --isolate ./.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts -t 'the recorded proposal commits through the real engine and real ledger consumers'` and passed in 353 ms. The test timeout is inconsistent. An earlier diagnostic omitted the leading `./` and Bun selected no test. [Original verification](implementation/check-verify-1796141683979-2835966.log) · [Direct test retry, exit 0](implementation/check-review-b-merge-red-cadence-test-1796141756281-3289765.log)

The final red is main-caused. The merge's `bun run framework:rerun` refused the exact saved title before launching a test. It failed identically on the rejected head with the merge's saved `rerun-verify.txt` as `AKROGON_RERUN_NAMES`. The owner is `package.json:148` (`test:drip-cadence`), whose two `&&` setup steps cause `.claude/hooks/scripts/rerun-named-failures.ts:48` to discard the entire script before extracting its trailing Bun test path. The resulting lookup throws at line 79. Both the script and package entry are unchanged from the land base. The prior base receipt never exercised this title's dispatcher path. [Merge rerun refusal](implementation/check-verify-1796141684171-2835966.log) · [Dispatcher reproduction, exit 1](implementation/check-review-b-merge-red-dispatch-1796141751296-3289259.log)

The framework merge-verification owner needs to restore named reruns for the cadence test while preserving its setup steps. The branch remains at the rejected head with a clean worktree.

## 2026-12-01 check.review after merge-blocker recovery

Verdict `ready`. Reviewed head `f3e8361c1ab4aa635c19680e776c86404521b969` over `23162c44c96739942bba14afff98dd7305821a87`. Range-diff against the previously reviewed `15ff5c808d..012ff8f4fa` marks all seven commits equivalent. The three PageSpeed files are byte-identical to the previous reviewed tip. The rebased `Test-Change:` trailers retain their earlier judgments. The README and crawl procedure still agree on quota reporting and resume.

- A's round 3 report records the rejected merge command and timeout, base and top, and the exact filtered cadence rerun. The direct cadence test passed again on the rejected head. No leaf repair was required. [A's direct rerun, exit 0](implementation/check-fix3-repro-cadence-1796142875327-4025449.log)
- Main commit `2447975b6dca13176762b409b59b2f5a10edd63c` preserves setup commands in named Bun test reruns. I ran that commit's dispatcher from the leaf worktree with the exact saved names from the rejected merge. The cadence script and inputs match main. Both setup scripts reported success, the named test passed, and 36 other tests were filtered out. The original dispatcher refusal is resolved on main. [Main dispatcher replay, exit 0](implementation/check-review-b-main-cadence-rerun-1796143005665-4068968.log)
- The rebased leaf passed all six criterion commands and both regression cases, and the full PageSpeed file passed all 54 tests. Configured setup and cheap passed in leaf verify pass `48f70fb3-4b4d-48b7-8dfd-25fdaa535bb9`. The round 3 report cites the cheap check's run ID, `33d2a1cf-b489-4c45-97fc-b7b3723e6397`. The worktree was clean. [PageSpeed file](implementation/check-fix3-proof-fullfile-1796142890852-4029789.log) · [Cheap check](implementation/check-cheap-1796142923978-4032592.log)
