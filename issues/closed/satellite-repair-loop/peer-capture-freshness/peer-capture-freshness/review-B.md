# Slot B review of peer-capture-freshness

2026-11-28. Verdict **fix**.

- Base `b7b3010176bd41f20016f0a6b0ce903de40842c4` (`origin/main`).
- Reviewed head `85251aa84dbf7cb62ae2a06123a040e18a8884d2`.
- `git diff --check origin/main...HEAD` passed.

## Fixes

- **F1. Prep reuses a peer capture with no default evidence for a judged kind.** Criterion 2 includes defaults per judged kind. The prep route gets those kinds from each site's sitemap (`prepare-rendered-review.ts:580`), but `peerCaptureCurrent` passes only the manifest pages to the new guard (`:321`). The guard checks default widths only when at least one default entry exists (`satellite-site-capture.ts:421–445`). A page with zero defaults, or an entirely absent judged kind, passes that part of the guard. The variety worker is instructed to compare each shared kind at both widths, and verify checks pair coverage and manifest hashes. Using the existing criterion 2 fixture through real prep and verify, I removed only site-3's two home defaults and kept its shell states. Verify accepted the round instead of halting `PEER_REVIEW_STALE` naming site-3. The input is the missing-manifest-state scenario Criterion 2 expressly names. The diagnostic applied the fixture change in memory over the reviewed head. Require default evidence for the kinds the variety spec asks the worker to judge, and cover the default-only omission through prep and verify. Keep the shell and non-variety-state assertions.
- **F2. Criterion 3's fixture run misses build-record and package drift in prep.** The rebuilt-peer case (`run-fixtures.ts:6348`) changes dist and updates the build record together, so the dist comparison can do all the work. The cited package test (`test/all-kind-review.test.ts:239`) calls `reviewFreshness`, a different route from prep recapture. I removed both the build-record hash comparison and the package-hash branch from `peerCaptureCurrent` in memory, left the dist and variety checks active, and ran the entire fixture file. All 289 cases passed. Criterion 3 explicitly requires those bindings to trigger recapture. Cover a record-only mismatch and a package binding mismatch that reaches the peer loop with a fresh live build. The earlier `BUILD_INPUTS_STALE` preflight remains part of the route.

## Verification

Read the kept logs with `akrogon log`. The implementation's post-rebase proof runs cover the latest versions of the tests and their inputs. The configured leaf receipt is green on the reviewed commit. Verify and the committed rendered-review recordings had no branch changes.

| Evidence | Result |
| --- | --- |
| `implementation/check-c1-measurement-drift-1795892429989-870007.log` and `implementation/check-c1-measurement-drift-1795892929953-1002982.log` | Before, verify halted on site-3. After, the measurement-only drift case passed through verify with peer bytes intact. |
| `implementation/check-c2-peer-state-recapture-1795892444926-875152.log`, `implementation/check-c2-navgroups-violation-1795892620635-905246.log`, and `implementation/check-c2-peer-state-recapture-1795892930916-1003344.log` | Natural red, deliberate control red, and green for the combined menu-open/header omission. The runner takes one argument after `--only`, so the plan's unquoted `--only variety-read state` and the report's `--only variety-read` select the same case. A rerun with `--only "variety-read state"` also selected that one case and exited 0 in `implementation/check-review-b-c2-planned-selector-1795893258877-1101826.log`. |
| `implementation/check-review-b-default-variety-state-1795893259305-1101827.log` | Exit 1 on the default-only omission variant for F1. Verify passed silently on incomplete evidence. |
| `implementation/check-c3-run-fixtures-full-1795893046561-1018658.log` and `implementation/check-review-b-c3-drift-proof-sensitivity-1795893320714-1105683.log` | Full run green. Full run also green with both comparisons removed in memory, as described in F2. |
| `implementation/check-c4-identity-1795892452992-876487.log`, `implementation/check-c4-identity-1795892950875-1004179.log`, and `implementation/check-c4-outcome-proof-1795892951834-1007420.log` | Before, the hash differed from the independent two-source expectation. After, 8 capture tests and 41 recording replay tests passed. |
| `implementation/check-setup-1795893050195-1055359.log` and `implementation/check-cheap-1795893071058-1055359.log` | Setup and configured cheap check exited 0. |

## Documentation

Reviewed rendered-review prep steps 3–4, the variety worker's Step 2, verify's freshness and coverage documentation, and the skill entry points linked from the reference index. Prep documents recapture for missing defaults per judged kind. F1 reproduces the gap between that claim and the live route. The two-source identity description matches the code. No `AREA.md` changed.

## Test-Change trailers

`2d24d7f9b9` contains both trailers for the paths covered by `src/test-files.ts`.

- `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts flipped the measurement-drift case to peers byte-identical plus a verify leg per the locked design's binding, and added the missing-variety-state peer case with a nav-groups control peer`. Accepted. Brief criteria 1–2 and the design's binding require the flip and the new case. The retained identity test checks the manifest stamp that the old drift case also checked.
- `Test-Change: .claude/skills/_shared/libraries/satellite-site-capture.test.ts updated the identity test to the two measurement sources per brief criterion 4`. Accepted. Criterion 4 calls for an independent two-source expectation, and the test still checks both the identity function and the capture stamp.

## 2026-11-28 check.repair

**F2 repaired** in `2fa62fca304589a4f6f462ccc11c45c7d27391dc`. Brief criterion 3 requires recapture for either binding. The existing `run-fixtures.ts` runner now exercises both peers in one added case. One has a changed build record with identical dist. The other has a changed package, a fresh build record, and a peer capture with a current build-record binding and a stale package binding. Both recaptures must write the current hash.

The old full suite passed with both comparisons removed (`implementation/check-review-b-c3-drift-proof-sensitivity-1795893320714-1105683.log`). Each deliberate break below affected only the loaded product module in memory. All 289 old cases ran and passed in both diagnostics.

| Run | Result |
| --- | --- |
| `implementation/check-repair-b-c3-no-build-record-comparison-1795893698581-1219421.log` | Exit 1. The added case reported that the build-record-only peer was not recaptured. |
| `implementation/check-repair-b-c3-no-package-comparison-1795893698585-1219413.log` | Exit 1. The added case reported that the peer with package-binding drift was not recaptured. |
| `implementation/check-repair-b-c3-run-fixtures-full-1795893707653-1240183.log` | Exit 0. All 290 cases ran and passed. The case list contains all 289 original names and the added case. |
| `implementation/check-repair-b-c1-measurement-drift-1795893659129-1240180.log` and `implementation/check-repair-b-c2-peer-state-recapture-1795893658769-1240181.log` | Both planned scoped checks exited 0 with the committed test file content. |

The verified fixture blob is `491b2fb537a413532228d31e0212ce1804089d8d`. Criterion 4's earlier identity and replay runs still cover its inputs. The configured leaf receipt is due after Slot A's repair.

### Handed to A

- **F1.** The missing-default behavior needs a change to the guard plus a regression test through prep and verify. The existing shell-state proof passes on the broken guard. Reuse the default-only diagnostic recorded above and have the check consume the judged kinds prep already derives.

## 2026-11-28 check.review round 1

Verdict **fix**. Base `b7b3010176bd41f20016f0a6b0ce903de40842c4`, prior reviewed head `85251aa84dbf7cb62ae2a06123a040e18a8884d2`, handed-off head `66318e70cb30ebdc93e7dcf1da56df8d7ed9da2c`. Range-diff confirms the original commits and adds B's F2 test, A's F1 test and A's F1 product change. `git diff --check` passed.

- **F1 confirmed.** Prep now takes the judged kinds from the live sitemap and restores both missing home defaults. The committed fixture's verify assertion reaches the shell-state peer first. I retained the shell states on that earlier peer in an in-memory fixture variant so only site-5 could trigger the stale-peer halt. It recaptured the defaults and verify halted `PEER_REVIEW_STALE` naming site-5 on the reviewed head (`implementation/check-review-b-default-only-current-1795894754560-1497957.log`, exit 0).
- **F2 confirmed.** The added independent build-record and package drift scenarios passed on the repaired head in the 290-case full run.

### Fixes

- **F3. Prep accepts default captures split across two pages of a judged kind.** The new guard merges widths by `page_kind` across pages (`satellite-site-capture.ts:430–446`). The variety worker's Step 2 requires the same captured page at 360 and 1440. The capture writer can produce two pages of one kind because it appends a depth-two sample after the usual per-kind selection (`:164`). The committed `distinct-15/case/sites/site-1/08-review/capture/manifest.json` shows this real capture layout with the `service` pages `/tucson-s1-jobs` and `/tucson-s1-jobs/drain-clear`. I exercised criterion 2's missing-default scenario at that layout through prep and verify, removing opposite widths from two captured `article` pages of peer site-5 and leaving its shell states intact. The prior prep and capture library from `2fa62fca30` recaptured and verify halted `PEER_REVIEW_STALE` naming site-5 (`implementation/check-review-b-split-default-prior-1795894754559-1497959.log`, exit 0). The reviewed head reused the incomplete manifest and verify passed silently (`implementation/check-review-b-split-default-current-1795894754694-1497958.log`, exit 1). Require a complete width pair on one page of each judged kind and cover the split-width omission through prep and verify. Keep F1's coverage for a kind with no defaults.

### Proof and docs

- Read the corrected F1 red (`implementation/check-checkfix-c2-red-corrected-1795894433911-1416349.log`) and repaired green (`implementation/check-checkfix-c2-green-1795894445599-1418729.log`). The red shows the corrected fixture reaching the restored-default assertion and finding 360 missing. The older run cited in the test commit is superseded by the corrected run in A's report.
- The final head's C1, C3 and C4 logs show the measurement-drift case green, 290 fixtures passing, 8 identity/capture tests passing and 41 recording replay tests passing. Read `implementation/check-checkfix-c1-measurement-1795894471100-1422494.log`, `implementation/check-checkfix-c3-run-fixtures-full-1795894535757-1428418.log`, `implementation/check-checkfix-c4-identity-1795894485609-1422857.log` and `implementation/check-checkfix-c4-outcome-proof-1795894486589-1426747.log`. The configured leaf check passed in `implementation/check-cheap-1795894566340-1460317.log`.
- Prep Step 3 promises the default captures per judged kind. Variety Step 2 requires both widths on the captured page, as exercised by F3. Verify and the committed rendered-review recordings match the base.

### Test-Change trailers

- `2fa62fca30` — `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts add independent build-record-only and package-binding drift scenarios per brief criterion 3 and review B F2; no existing expectations changed`. Accepted against criterion 3 and the deliberate-break receipts above.
- `69f30d0be0` — `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts extended the missing-variety-state case with a peer stripped of only home default captures per review-B F1; no existing expectation changed`. Accepted against F1 and the corrected red/green evidence. The existing shell and control assertions still run.

## 2026-11-28 check.repair round 2

F3 is the only open fix on `66318e70cb30ebdc93e7dcf1da56df8d7ed9da2c`. The first repair's regression fixture removed the home defaults from a single page, so it passed with widths pooled by kind. The same-kind width aggregation appears once, in `captureVarietyEvidenceComplete`, with one caller in prep. The unchanged 290-case fixture run on this head passed. The isolated split-width run failed at verify, as recorded in the preceding review.

### Handed to A

- **F3.** Fix the guard and add the criterion 2 regression together because the existing fixture suite passes with the broken guard. Use a peer sharing an `article` kind with an affected site, with captures on `/guides` and the additional depth-two sample `/guides/drains`. Drop 360 from one page and 1440 from the other, keep the shell states, and prove verify names that peer after recapture. Require one complete width pair for each judged kind. Retain the no-defaults, shell-state and unaffected-peer coverage.

## 2026-11-28 check.review round 2

Verdict **ready**. Reviewed base `b7b3010176bd41f20016f0a6b0ce903de40842c4`, prior reviewed head `66318e70cb30ebdc93e7dcf1da56df8d7ed9da2c`, final head `9aedc6ffeb96b90760e12810642c5334ba120500`. Range-diff shows the two new F3 commits, and `git diff --check` passed.

- **F3 confirmed.** A judged kind becomes complete only when a single manifest page has both default widths. The new fixture failed on the prior guard because verify accepted the split-width peer (`implementation/check-checkfix-f3-red3-1795895065464-1551162.log`, exit 1). With the repair, prep restores a same-page pair and verify names site-2 with `PEER_REVIEW_STALE` (`implementation/check-checkfix-f3-green-1795895088481-1552639.log`, exit 0). The committed fixture's article kind appears only on the peer, so I also reran the earlier diagnostic with an affected site sharing that article kind. Verify named site-5 with `PEER_REVIEW_STALE` (`implementation/check-review-b-r2-shared-split-widths-1795895269865-1613911.log`, exit 0).
- **F1 and F2 confirmed.** The scoped measurement and missing-state checks passed. The final full fixture run kept all 290 earlier cases and passed the new case, for 291 passing (`implementation/check-checkfix-r2-c1-measurement-1795895096965-1553548.log`, `implementation/check-checkfix-r2-c2-variety-read-1795895097948-1553951.log`, and `implementation/check-checkfix-r2-c3-full-1795895161080-1560883.log`).
- The identity suite passed all 8 tests and the committed recordings replayed with 41 passing (`implementation/check-checkfix-r2-c4-identity-1795895112581-1554270.log` and `implementation/check-checkfix-r2-c4-outcome-proof-1795895113556-1560340.log`). Leaf receipt `9c7facf1-9f42-42f6-88ce-2f3c4fc18a2b` records setup and cheap check exit 0 on the final head.
- Prep Step 3 and variety Step 2 match the repaired behavior. The verify script and rendered-review recordings match the base.

`914c0afb52` carries `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts added the split-width peer case per review-B F3; no existing expectation changed`. Accepted against brief criterion 2, variety Step 2 and the red/green evidence above.
