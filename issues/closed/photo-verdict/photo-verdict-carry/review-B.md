# Review B: photo-verdict-carry

- Phase: check.review (initial, blind)
- Base: `b0af6392815c`. Reviewed head: `2e0c3e97a4`.
- Verdict: **fix**

## Verification evidence

- `akrogon verify` (cheap) green on `2e0c3e97a4` (report and `implementation/check-cheap-1794523590793-2453267.log`, which shows `head_ref` 2e0c3e97a4).
- Criterion proofs are as the report lists them. `check-photo-tests-2` shows 126 pass and 0 fail over the 5 files. `check-run-fixtures-2` exits 0. Both ran after the last commit at 23:42, so they prove the reviewed head.
- B's runs:
  - `akrogon run-check --name b-verify-rendered-review-test -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`: exit 1, 26 pass, 1 fail. Log `implementation/check-b-verify-rendered-review-test-1794523751585-2487929.log`.
  - `akrogon run-check --name b-audit-sat-dir -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/`: exit 1, 150 pass, 1 fail (the same test). Log `implementation/check-b-audit-sat-dir-1794523763055-2489129.log`.
- Grant count: one `check-c7-live-*.log` and one `c7-live` start in `issues/timings.jsonl` for this leaf. That matches the report's 1 of 2 used. No unwarned overrun and no unexplained paid activity.
- C7: the case and the recording are committed. The replay (C7b) seeds the case, checks the carried verdict for equality, checks the relevance fail (with `failure`, no finding) and the broken-photo finding on entry 2 only, and runs `requirePhotoVerdicts`. It passes on head.

## Fixes

### F1. `verify-rendered-review.test.ts` is red on head because of this leaf

- Defect: `mergeReviewFindings` now builds the `PHOTO_REPAIR_REQUIRED` message from `photoRepairLines`. For a photo finding with no verdict, that gives `site=site-1 photos=site-1/06-images/photos.json entry=2 asset_href=none broken: ...` and then the route on a new line. The existing test "mergeReviewFindings halts PHOTO_REPAIR_REQUIRED naming site, photos path and entry on a photo finding" (`.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts:50-71`) still expects the old one-line message with `toBe`.
- Realistic source: the repo's own suite. `package.json` script `test:audit-satellite-network` runs `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/`, which includes this file. At base the code built exactly the expected string (`site=${siteId} photos=${photo.photos_path} entry=${photo.entry_index}: ${photo.failure}; re-place ...`), and the test file is not in the diff. So this leaf causes the red.
- Consequence today: `bun run test:audit-satellite-network` fails on the leaf head. No configured check catches it because `framework:verify:cheap` does not run this directory. The report's claim that the merge listing is covered leaves out that this existing proof of the halt message is now red.
- Criterion and gap: criterion 6 (the halt format). Repair: correct the expectation to the criterion 6 line format, with a `Test-Change` trailer citing criterion 6. This corrects a test expectation, so it belongs to A in check.fix. Then rerun the whole directory.

## Nits

- N1. Precedence inside one site has no test (A disclosed it as a known limitation). If a site's photo branch were moved above its `page_content` branch, every test would stay green, because no test has a first failed review that holds both a `page_content` finding and a photo fail. The code follows D11 today, so it is deferred. Promotion evidence: a change that reorders those branches, or a real round where one review holds both and halts `PHOTO_REPAIR_REQUIRED`.
- N2. `photoRepairLines` falls back to `no failure recorded` when a fail verdict has no `failure`. `requirePhotoVerdicts` already refuses such a verdict before the merge, so the branch cannot run through `verifyRenderedReview`. It is deferred because it changes no behavior. It would become a Fix if `mergeReviewFindings` gained a caller that skips `requirePhotoVerdicts`.

## Contract checks (no finding)

- Key (D1): one function serves prep (`buildPhotoCarry`), the writer, verify and the seeder. Its inputs match the brief: asset href from the bytes through `hashedAssetHref` shared with `copyHashedAsset`, the sitemap `url_path` and `page_kind`, `placement`, `target`, the page source sha, `home-display.json` only on `/`, the rule text sha and `rule_version`. A missing input or two page files with the same `url_path` refuses with `PHOTO_KEY_INPUT_INVALID` naming the path. `collectSources` already halts on a sitemap route with no markdown page, so a built site always has every page file.
- Prep: the carry file is written on a fresh request only, after captures and before units are emitted. Resume keeps it. `unitFor`/`varietyUnit` set `carry_path`, and the fingerprint hashes the rule identity. Prep and verify both cover `affectedSites`, so every verified affected site gets a carry file.
- Writer: carried verdicts replace reviewer verdicts, and judged verdicts get the current key. The result rule never erases an authored fail. The photo-finding refusal checks P1 on the same `url_path`, and a missing carry file is refused.
- Verify: carry parse with the re-run message, out-of-range carry index, fail verdict with no `failure`, missing or recomputed-differing `input_key`, and carried equality on the four fields. The ride check is gone.
- Merge: config order, `page_content` first per site, and the list spans every failed site.
- Docs: `rendered-satellite-review.md`, `test-rendered-satellite-batch/SKILL.md`, the catalog row and `rendered-review-verify.md` step 4 plus the halt list match the code. The diff has no `AREA.md`. Brief, design and grant exclusions hold: the rule text is unchanged, no stub or distinct-15 re-record, and no new runner capability.
- Known base red `check-unit-outcome-proof.test.ts` "recording revisions pin the current rubric": the base log exists, the leaf did not cause it, and it is not a configured check or a criterion proof.

## Test-Change trailers in `b0af6392815c..HEAD`

- `ac14cda603` run-fixtures.ts (adds the C1/C2 cases, criteria 1-2): accepted, additive.
- `ac14cda603` photo-verdicts.test.ts (deletes the ride-check test, criterion 5 and D17): accepted. The second record it tied no longer exists.
- `43dcd076ee` run-fixtures.ts and photo-verdicts.test.ts (stage key inputs and carry files, keyed verdicts, P1 fail for a photo finding's page, ride-check twin deleted, criteria 4-5): accepted. The assertions are unchanged and the staging is forced by the writer and verify contracts.
- `a676d0328d` run-fixtures.ts (batch-reads pin, D7): accepted. Criterion-driven contract change.
- `f252d0ab9a` check-unit-outcome-proof.test.ts (case lists gain `photo-carry`, D14): accepted.
- `5d54d0bb56` photo-carry.test.ts (lint fix): accepted. The expected values are the same, and it is still green after the change (`check-photo-tests-2`).
- `fbcaab4501`: trailers for the 474 added case and recording files. Added files need no trailer, so this is harmless.
- Missing: `verify-rendered-review.test.ts` needs a correction with a trailer (F1).

## Lesson recorded

`learnings/LESSONS.md` line dated 2026-11-12 ("changing a function's output can break a sibling test...") plus `learnings/history/2026-11-12-changed-halt-message-sibling-test.md`, left for the operator to commit.

## Operator actions

None.

## check.repair 2026-11-12 (B)

Reviewed head `2e0c3e97a4`. Repaired head `13575d02f3`. Fixes read: A-F1, A-F2 (review-A.md) and B-F1 (above).

### Repaired

- A-F1 (docs): commit `13575d02f3`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`.
  - Before, step 3: "one `site` unit per affected site in config order (`spec_path` the site's capture manifest, `review_only: true` when a site review already exists)". It did not mention the carry file.
  - After, step 3: adds "`carry_path` the site's `08-review/photo-carry.json`". It now states that prep writes the carry file on a fresh request from the prior review, before any reviewer runs, that matching keys carry and the rest are judged, that `no_carry_reason` explains why nothing carried, that a resume keeps the file, and that the variety unit has `carry_path` `null`.
  - Before, step 4: "plus the measurement-source hash over the three measurement sources, so any input, package or measure-source change recaptures."
  - After, step 4: "plus the measurement-source hash over the three measurement sources and the photo rule identity (sha256 of `PHOTO_RELEVANCE_RULE_TEXT` and `rule_version`), so any input, package, measure-source or photo-rule change starts a fresh request."
  - Evidence: the text matches `prepare-rendered-review.ts` (`unitFor`, `varietyUnit`, the fresh-branch `writePhotoCarry` loop, `requirementsFingerprint` `photo_rule`). No test pins this file's text (grep over `*.ts`). `akrogon run-check --name b-repair-doc-scans -- sh -c 'bun run skills:scan && bun run sections:scan'` exit 0, log `implementation/check-b-repair-doc-scans-1794523910767-2523376.log`.
  - No criterion proof's inputs changed (docs only), so no proof rerun.

### Handed to A

- B-F1: correct the `toBe` expectation in `verify-rendered-review.test.ts:50-71` ("mergeReviewFindings halts PHOTO_REPAIR_REQUIRED naming site, photos path and entry on a photo finding") to the criterion 6 line format. Add a `Test-Change` trailer citing criterion 6, then rerun `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/`. Exception: correcting a test expectation.
- A-F2: criterion 6 is missing one case that the existing tools can run. The tool is `bun test` on `photo-carry.test.ts` with its `mergeReviewFindings photo listing` helper. The missing case: the first failed site holds both a `page_content` finding and a fail verdict, and the test expects `PAGE_CONTENT_REPAIR_REQUIRED`. Show it red against the within-site branch swap. Exception: the proof lacks only a case that the existing runner and helpers can run.

### Nits

No new reusable Nit beyond the lesson already recorded at check.review. A's N1 to N4 stay A's.

Operator actions: none.

## Re-check after check.fix round 1, 2026-11-12 (B)

- Scope: the repair diff `2e0c3e97a4..e5b357a3d6`, which is `13575d02f3` (B, docs), `b041a51cdb` and `e5b357a3d6` (A). The base did not move: origin/main and the merge-base are both `b0af6392815c`, so no range-diff was needed.
- B-F1 confirmed fixed (`b041a51cdb`). The expectation now matches the criterion 6 line format, and the `Test-Change` trailer cites criterion 6 and this finding. Red before: `check-a-fix-f1-red-1794523950057-2529771.log`. Green after: `check-a-fix-audit-sat-dir-1794524043903-2545936.log`, 152 pass and 0 fail over the whole `test-audit-satellite-network/test/` folder. That log was written at 23:54:03, after the last commit at 23:53:57.
- A-F2 confirmed fixed (`e5b357a3d6`). The new case puts a fail verdict, a photo finding and a `page_content` finding on one first failed site and expects `PAGE_CONTENT_REPAIR_REQUIRED`. A deliberate within-site branch swap turned it red (`check-a-fix-f2-red-break-1794523983581-2533992.log`, 1 fail) and reverting the swap made it green. Trailer present. It only adds a case and changes no existing expectation.
- A-F1 was repaired by B in `13575d02f3`. The repair is recorded above.
- The repair introduced no new defect. It touched only tests and one doc, with no product code change, so the C7 recording and the other criterion proofs stand. No paid run happened in this pass, so the count stays at 1 of 2. The report records `akrogon verify` as green on `e5b357a3d6`, and the merge move reruns it.
- Nits: none new. The lesson recorded at check.review covers the reusable point.
- Verdict: **ready**

## merge, attempt 21fab86e-eef9-4f83-b982-fb941823594e (B), 2026-11-13

- Rebase target and base: `b0af6392815c` (origin/main, unchanged). Tested head: `e5b357a3d6` (the recorded top).
- Command land run `241a2399-67cf-4092-ae41-9c129cdbcddc` (`akrogon verify --attempt 21fab86e-eef9-4f83-b982-fb941823594e`): red. Log `implementation/check-verify-1794524781277-2586774.log`. `framework:verify:cheap` exit 0. `framework:verify:core` exit 1, with one failure in `test:homepage-design`:
  - `(fail) check-site-design client-link own-block rule > a slot alone in its own block passes with other footer text in sibling blocks [5031.58ms]  ^ this test timed out after 5000ms.` (`check-site-design.test.ts:1242`)
- Cause judgment: no cause in the leaf's diff. The diff touches nothing under `.claude/skills/_shared/scripts/`, and `check-site-design*.ts` imports none of `site-dist`, `photos-file` or `satellite-review-records`.
- Retry, same command on the unchanged head (run `d8c6efa8-b467-4961-972b-99c486a59bbd`): red. Log `implementation/check-verify-1794525664701-3152960.log`. Verify printed `verify slow: 14m measured vs 9m normal`. `test:homepage-design` passed this time. `hooks:selftest` failed 2 of 5096 tests:
  - `(fail) blueprint commit: subject "<blueprint>: <phase> done (<i>/<total>)", exactly the declared files, on current branch`: `[step-commit] git commit ... failed exit unknown: spawnSync git ETIMEDOUT` (`.claude/hooks/tests/step-commit.test.ts:195`).
  - `(fail) handoff-schema-write-destination > (unnamed)`: `a beforeEach/afterEach hook timed out for this test` (`.claude/hooks/tests/validate-handoff-schema.test.ts`).
  - The leaf touches neither file.
- Next step: `akrogon verify --attempt 21fab86e-eef9-4f83-b982-fb941823594e --known-red` on the same head (running).
- Known-red run refused: `error: No merge leaf for attempt: 21fab86e-eef9-4f83-b982-fb941823594e`. At 2026-11-12T23:08:56Z, while the retry was still running, the command had moved the leaf to `failed`, with `failure.cause: attempts` and the reason "seat B ended 3 turns without reporting". This seat ended its turns to wait for the background verify runs and made no phase call in them. The merge turn is released and attempt `21fab86e…` is gone, so this pass can make no further `merged`, `--check` or `check.fix` call.
- Where things stand for the operator: the head `e5b357a3d6` was red in 2 verify runs, on different tests each time. All failures were timeouts (a 5000ms test timeout, `spawnSync git ETIMEDOUT`, a hook timeout) under a slow host (14m measured vs 9m normal), and none had a cause in the leaf's diff. No known-red base comparison exists. Reopening the leaf into `merge` gives a fresh attempt and a fresh verify.

## Merge attempt 63556e64-1b81-4b29-a60b-9acc20d016c9 (2026-11-13)

Top `0345a2e6e9ca1f363397906106c60405b23dcc4b`, rebase target base `917c8811715f82720cc2b0ad3b2aedec8f878d4e`, holder head before rebase `e5b357a3d6`.

- Land run 25209f10 (`implementation/check-verify-1794532389530-3100577.log`): red. Only failure was `test:meta-content-coverage`, 2 fail in `.claude/skills/test-verify/test/storefront-evidence.test.ts`: "image evidence records size, srcset choice, lazy state, bytes and remote flags" (srcset image not recorded, :173) and "scroll-0 evidence is identical with and without card measurement" (:266, 19.1s browser probe). The leaf diff from `917c881` touches nothing under `.claude/skills/test-verify/`, and that suite imports none of the changed modules. No cause in the leaf's diff.
- Retry `akrogon verify --attempt 63556e64-1b81-4b29-a60b-9acc20d016c9` on the unchanged head (`implementation/check-verify-1794532997253-3389095.log`): green, `verify merge 0345a2e6e9: green`.
- Disposition: `test:meta-content-coverage` marked `inconsistent` (red then green on the same head). On to `merged --check`.
