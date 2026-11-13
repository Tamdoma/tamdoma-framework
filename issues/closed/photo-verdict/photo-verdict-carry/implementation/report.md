# Implementation report: photo-verdict-carry

## Grant count

- Grant N1 (readiness.yaml grants[0], operator 2026-11-12), bound 2 leaf-seat runner invocations. Count before launch 1: 0 used. Invocation 1: `akrogon run-check --name c7-live -- bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/case` on head f252d0ab9a. Result: exit 0, `rendered-review: PASS`, wall 1m47s, log `implementation/check-c7-live-1794522749910-2107646.log`. Count after: 1 of 2 used.

## Base and head

- Base `b0af6392815c` (AKROGON_BASE). Refresh at end: origin/main still at base, no rebase movement. Committed head `2e0c3e97a4`.
- Mode: serial-solo (every plan wave holds one unit), A implemented U1 to U5 itself.

## Changed files

- `_shared/libraries/satellite-review-records.ts`, `site-review.schema.json`: photo rule identity, `input_key`/`failure` on verdicts, `photoKeyInputs`/`photoInputKey`, carry file build/write/parse, `writeSiteReview` carry placement, key stamping, result rule and photo-finding refusal (D2 to D8).
- `dev-render-satellite/scripts/photos-file.ts` (new), `site-render-halt.ts` (new), `site-dist.ts`: `hashedAssetHref` and `loadPhotosFile` live in a light module that `site-dist.ts` re-exports. Reason: importing them from `site-dist.ts` made the records library load the whole renderer, which failed 40 cases in `.claude/hooks/tests/batch-scripts.test.ts` (`Cannot find module ../../write-satellite-content/scripts/home-display-contract`) during `hooks:verify`. Fixed in `2e0c3e97a4`, same behavior.
- `test-audit-satellite-network/scripts/prepare-rendered-review.ts`: fingerprint hashes the photo rule, units carry `carry_path`, the fresh branch writes carry files (D9).
- `test-audit-satellite-network/scripts/verify-rendered-review.ts`: carry parse, key recompute, carried equality, merge lists every failing photo (D10, D11).
- Reviewer and verify text: `rendered-satellite-review.md`, `test-rendered-satellite-batch/SKILL.md` (`batch.reads.review` adds `carry_path`), `test-audit-design-impeccable/SKILL.md` catalog row, `rendered-review-verify.md` (D7, D13). The rule sentence is unchanged (`bun run test:photo-relevance-rule` OK).
- `workflow/scripts/lib/rendered-review-case.ts`, `run-unit-outcome-proof.ts`: the seeder rebinds prior verdict keys and writes the reviewed site's carry file. `renderedCaseSeed` sets `carry_path`, or `null` when the reviewed site has no photos (D12).
- New case `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/photo-carry/` (case + recording, 474 files, D14/D15). The images were made with `magick` from hand-written SVG. The sites are the anonymized distinct-15 trees, so no consumer-repo name or domain was used (N6). I checked the 360 and 1440 captures: the wrench covers the body text on both.
- Test files: the planning commit `ac14cda603`; `43dcd076ee` updates the fixtures (D16); `a676d0328d` fixes the batch-reads pin in run-fixtures.ts (D7); `f252d0ab9a` updates the case lists in check-unit-outcome-proof.test.ts (D14); `5d54d0bb56` fixes 2 lint errors in photo-carry.test.ts with the same assertions; `fbcaab4501` is a trailer-only commit citing the added case files. Each change carries a `Test-Change` trailer.

## Criterion proof (head `2e0c3e97a4` unless noted)

| Criterion | Command | Result |
|---|---|---|
| C1, C2 prep | `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (full) | exit 0, log `check-run-fixtures-2-1794523420874-2337863.log`, 1m28s |
| C3 to C6, C7b | `bun test ./.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` (with photo-verdicts, satellite-review-spine, unit-outcome-spine, batch-scripts) | exit 0, log `check-photo-tests-2-1794523331286-2335900.log` |
| C7 live | grant N1 run 1, see Grant count, on `f252d0ab9a` | exit 0, `rendered-review: PASS`. Recorded review: entry 0 is carried unchanged, entry 1 fails relevance with `failure` and no finding, entry 2 passes relevance and has a `photo` finding with failing P1 on `/tucson-s1-jobs` at 360 and 1440, result `fail` |
| C7 replay | `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` | 63 pass, 1 fail. The fail is the known base red below. The photo-carry replay cases pass |
| checks | `akrogon verify` | green on `2e0c3e97a4` |
| extra | `bun run hooks:verify` exit 0. `bun run test:render-satellite` exit 0, 303 tests, 36s, log `check-render-satellite-1794523549181-2434580.log` |

C7 rerun judgment: `2e0c3e97a4` changed only where the writer's helpers are imported from, not the reviewer text, the writer's behavior or the case bytes, so the C7 recording stands. C7b and the replay pass on the new head.

## Deliberate breaks at implement (each reverted after its run)

- B1, write the carry on resume: `photo-carry prep: a resumed request keeps the original carry file` FAIL.
- B2, the duplicate scan stops at the first match: `photo-carry prep: a duplicate prior key with different results is judged` FAIL.
- B3, keep the reviewer verdict for a carried entry: `a reviewer verdict for a carried entry is replaced by the carried verdict...` fail.
- B4, derive the result from verdicts only: `an authored fail stays fail...` and `a failing P1 entry makes an authored pass a fail` fail.
- B5, skip carried verdicts in the result: `a carried fail verdict makes an authored pass a fail` fail.
- B6, compare the stored key instead of recomputing: `an input_key that differs from the recomputed key halts naming the entry` fail.
- B7, list only the first failed site: `every failed site's relevance fails...` and `a photo halt from the first site lists a later site's fail verdict` fail.
- B8, require `input_key` in the parse: `a review written before input_key and failure existed still parses` fail.
- B9, check photos across all sites before the page_content branch: `the first failed site's page_content finding decides` and the listing case fail.

## Known limitations

- B9 within one site is not covered. Swapping the photo and page_content branches inside the per-site loop keeps all 27 photo-carry cases green, because no case has a single failed review with both a page_content finding and a photo fail as the first failed site. D11 says page_content wins there. The code does this, but no test catches a swap.
- Known base red: `check-unit-outcome-proof.test.ts` "recording revisions pin the current rubric" (`distinct-15 recording bound at 3f6e2e05cdbd does not contain the current rubric`). It is red at base, log `check-base-unit-outcome-proof-1794520706793-1882929.log`, and this leaf does not cause it. Re-recording distinct-15 or stub needs new operator approval under the grant's stop_line.
- plan.md says the repo has no grounding index. `akrogon config` names `docs/reference-index.md`. The reviewed paths are unaffected.
- Grant N1 used 1 of 2 runs.

## check.fix round 1 (A)

- Refresh: origin/main and AKROGON_BASE both `b0af6392815c`, branch already on it, no move. Prior reviewed base/head `b0af6392815c`/`2e0c3e97a4`. Handed-off base/head `b0af6392815c`/`e5b357a3d6`. Pass start head `13575d02f3` (after B's A-F1 docs repair).
- B-F1, commit `b041a51cdb`: `verify-rendered-review.test.ts:50-71` expectation corrected to the criterion 6 line format (`site=... photos=... entry=2 asset_href=none broken: <failure>` then the route on its own line). Test-Change trailer cites criterion 6.
  - Before: `implementation/check-a-fix-f1-red-1794523950057-2529771.log` exit 1. After: `check-a-fix-f1-green-1794523969045-2531612.log` exit 0 (whole `test-audit-satellite-network/test/` directory).
- A-F2, commit `e5b357a3d6`: one case in `photo-carry.test.ts` ("a page_content finding beside a photo fail on the first failed site decides"). site-1 holds a fail verdict, a photo finding and a page_content finding, and the case expects `PAGE_CONTENT_REPAIR_REQUIRED`.
  - Deliberate break: photo branch moved above the page_content branch inside the per-site loop of `mergeReviewFindings`. `check-a-fix-f2-red-break-1794523983581-2533992.log` exit 1 (27 pass, 1 fail, the new case). Break reverted with `git checkout --`. `check-a-fix-f2-green-1794523984035-2534278.log` exit 0.
  - This closes the B9 limitation recorded above.
- Proofs on `e5b357a3d6`: `check-a-fix-photo-carry-1794524042703-2545653.log` exit 0, `check-a-fix-audit-sat-dir-1794524043903-2545936.log` exit 0. `akrogon verify`: green on `e5b357a3d6`.
- No paid run in this pass. The count stays at 1 of 2.
