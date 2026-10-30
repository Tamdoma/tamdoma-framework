# Review B: root-route-spelling

Date: 2026-10-29. Phase: check.review. Verdict: ready.

Base: `fcea18c2521792f916fe9596ee98c6331b13d7a1`.
Reviewed head: `1cd4de7d8f83f8d906ab691aa78fb4a50577c5ff`.

## Scope and findings

No Fixes, Nits, or operator actions. Reviewed the complete two-file diff against the brief, design, plan, implementation report, standing design, and ponytail guidance. The worktree was clean. No code, tests, runner configuration, producer, AREA file, or lesson was changed during review.

The product change removes only the empty-string refusal and corrects its error detail. The existing normalization converts `""` to `/`, preserves first occurrence, and deduplicates it with an explicit `/`. Non-string and non-array refusals remain intact. Every already-accepted string follows exactly the same code as before.

Read `docs/reference-index.md`, `.claude/skills/AREA.md`, the test-verify skill and its `subroutines/verify/finished-site-review.md` capture contract. No documented behavior changed: capture still covers the published build's route inventory. The fix lets the reader consume the producer's homepage spelling. Traced `captureFinishedSite` through `readBuildOriginRoutes`, `resolveStaticFile`, and `captureSlug`; `/` already has its root-file and `home` handling. The real producer's two Astro hooks write the record exercised by the new integration case. No changed AREA files require path listings.

## Criterion and verification evidence

All cited logs were read with `akrogon log`. Existing current-head evidence is sufficient, so no tests were rerun.

- C1: The planned `bun test --isolate ./.claude/skills/test-verify/test/site-capture.test.ts` run proves both the exact mixed list and the real kit-hook record return `["/", "/about"]`. The red-first run contains both `BUILD_ORIGIN_ROUTES_MISSING` failures on the unchanged base reader. The kit case also fails when empty entries are deliberately skipped, so accepting and then dropping the root cannot pass.
- C2: The same current-head run proves non-string, absent routes, and non-array routes retain `BUILD_ORIGIN_ROUTES_MISSING`. The deliberate guard removal produces a failing raw TypeError assertion.
- C3: Existing route-reader and fixture assertions retain `/404.html`, normalization, ordering, and deduplication. The planned file-format command passes both real capture and flat-HTML serving cases. The deliberate `.html` stripping edit fails the existing assertions.

Kept proof results:

```text
check criterion-tests: 1 implementation/check-criterion-tests-1793270152620-1375665.log
check criterion-tests: 1 implementation/check-criterion-tests-1793270160719-1383098.log
check criterion-tests: 1 implementation/check-criterion-tests-1793270175877-1401237.log
check criterion-tests: 1 implementation/check-criterion-tests-1793270185762-1410270.log
check criterion-tests: 0 implementation/check-criterion-tests-1793270241905-1437988.log
check file-format-capture: 0 implementation/check-file-format-capture-1793270242108-1438319.log
```

Current-head criterion runs report 15/15 and 2/2 passing. The tests were committed in `4594e3a17e0892844c6a5a1edbc841ed4d4019d8` before product commit `1cd4de7d8f83f8d906ab691aa78fb4a50577c5ff`, and neither the tests nor their helpers or fixtures changed afterward. The report uses the plan's commands without correction, filtering, or disabled cases.

The saved `akrogon verify` receipt `daac0187-23e7-41ee-8cdd-b5ebe71d8f17` names the reviewed head and tree, setup exit 0, and configured `cheap` command exit 0. Its log was read back:

```text
check cheap: 0 implementation/check-cheap-1793270262000-1439172.log
```

Review inspection and receipt evidence:

```text
check review-B-diff: 0 implementation/check-review-B-diff-1793270301776-1480346.log
check review-B-receipt: 0 implementation/check-review-B-receipt-1793270341862-1490399.log
```

## Test-Change trailers

Checked the installed `src/test-files.ts` path rule. `.claude/skills/test-verify/test/site-capture.test.ts` matches both its test directory and basename rules. The only trailer in base..HEAD is in `4594e3a17e0892844c6a5a1edbc841ed4d4019d8`:

```text
Test-Change: .claude/skills/test-verify/test/site-capture.test.ts adds three cases ("" maps to /, kit-emitted record with "" root, non-string/missing/non-array refusals); no existing expectation changed
```

The diff confirms this is additive and preserves all existing expectations. Its three additions directly prove brief criteria 1 and 2 and reproduce #491 through the unchanged kit producer. No source citation is required for newly added expectations. The product commit changes no test-matched path.

## Verdict

Ready. All three done-criteria have current passing proof, the configured leaf check is green, and the implementation stays within the locked decisions.

## Merge attempt 2026-10-29

Attempt: `3bf77dde-cd67-4904-83d7-62abeafc3475`. Applied rebase target: `5b8293dcfce1304add263825c882a13fde57c61b`. Tested top: `0d3236aebd5dafbff4207fab69ed8dc8fc863b91`.

The command applied the rebase. The worktree is clean and HEAD matches the supplied top. Independent range-diff from the reviewed base/head to the supplied target/top marks both commits unchanged (`=`). No merge-seat code changes, fetch, or rebase.

```text
check merge-B-inspect: 0 implementation/check-merge-B-inspect-1793270971606-1971398.log
```

Initial merge receipt: `35769d81-672c-43ea-9340-3d0f506a0a62`, setup 0, command `bun run framework:verify`, exit 1. Invoked by the command's `akrogon verify --attempt 3bf77dde-cd67-4904-83d7-62abeafc3475`.

```text
check verify: 1 implementation/check-verify-1793270938202-1699692.log
```

Read the log with `akrogon log`. Its only failing test is `capture waits for the current document load after a previous document loads during goto`, in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10259`. Expected response SHA `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`, received `undefined`; deploy suite totals 574 pass, 1 fail. The test drives `captureSite` from `scripts/libraries/unchanged-output`, with its own local HTTP server and explicit `["/"]` routes. It does not use the modified route reader, and neither it nor its capture implementation is in this leaf's diff. There is no plausible cause in this leaf. Retrying the unchanged top once through the same attempt's verify command, as required by the merge retry rule.

Retry command: `akrogon verify --attempt 3bf77dde-cd67-4904-83d7-62abeafc3475`. Receipt `210b8c9e-fbfd-4beb-bcc6-68291f679eef` is green, setup 0, on the identical head and tree. The full `bun run framework:verify` exits 0. Read its log with `akrogon log`: the previously failing capture test passes, the deploy suite reports 575 pass / 0 fail, and the root-route criteria pass. The first result is **inconsistent**, not a proven base red. No known-red comparison or intake filing is warranted by a green retry.

```text
verify verify: 0 implementation/check-verify-1793271244278-1979888.log
verify merge 0d3236aebd5dafbff4207fab69ed8dc8fc863b91: green
check merge-B-retry-receipt: 0 implementation/check-merge-B-retry-receipt-1793271255056-2178306.log
```

Read all five website-checkers leaf briefs for the completion owner's context. Proceeding to the tested-head gates without product or test changes.

`akrogon phase root-route-spelling merged --slot B --check --attempt 3bf77dde-cd67-4904-83d7-62abeafc3475` returned `ok`. The matching `merged` call returned `moved merged` and `deployed 5b8293dcfce1..0d3236aebd5d`. The command pushed the tested head and completed this leaf. It printed no `issue complete` or `epic complete` line, so no owner broadcast is due.
