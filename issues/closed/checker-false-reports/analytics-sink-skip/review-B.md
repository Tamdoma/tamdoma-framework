# Review B: analytics-sink-skip

Date: 2026-10-28
Phase: check.review
Base: `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`
Reviewed head: `7ed70ac92334aa2478378b756869d587391290cf`
Verdict: `ready`

## Findings

No Fixes, Nits or unresolved questions. Reviewed the complete 23-file diff against the brief, locked design, plan and implementation report without reading the peer's review. No code changes or commits made.

## Criteria and contracts

1. C1: The new branch compares `toRepoRelativePosix(projectPath, file)` with exactly `src/data/analytics.public.json` before extraction. It records the analytics reason in `skippedFiles`, which `coverage-core.ts` emits as `skipped_files`. The pass fixture includes built HTML, mapped home data and the sink, with no `_approved` directory. The fixture runner creates its page map through the existing writer and verifies pass, route and skipped count. Direct test 1 verifies the skipped path, analytics reason and extracted page set.
2. C2: Unmapped JSON remains in the census and reaches the unchanged map-only pairing halt. Direct test 2 checks `PAIRING_UNMATCHED_FILE` and the `a-unmapped.json` filename. The corresponding runner fixture preserves the halt.
3. C3: The nested same-name file is eligible and fails pairing, proven by direct test 3's membership and halt assertions and the corresponding runner fixture. The existing shared/private/TypeScript guards and `_approved` root selection are unchanged. The full fixture result remains green, including the existing restored-data fixture.
4. C4: Direct test 1 reads `container.public_id_sink.path.const` from the actual analytics schema and compares it with the observed skipped path. The shared path helper is the same helper pairing already uses. No runtime schema dependency or general ignore mechanism was introduced.

Opened the changed behavior's `render-paragraph-coverage/INDEX.md` and followed its extractor, pairing, report and page-map contracts. Its updated algorithm accurately describes the exact-path exception. No `AREA.md` is changed. No lesson file is changed or used as review input.

## Verification evidence

Existing evidence was read back with `akrogon log`. No rerun was needed: the test/fixture commit precedes the product commit, and neither tests, fixtures, helpers nor runner configuration changed after the recorded green runs.

- `check analytics-sink-skip-test: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-analytics-sink-skip-test-1793223528813-2822986.log` shows the original sink inclusion failure, with both preserved negatives green.
- `check render-coverage-fixtures: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-render-coverage-fixtures-1793223531333-2823115.log` shows the pass fixture halting on the actual sink path before the fix.
- `check analytics-sink-violation-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-analytics-sink-violation-red-1793223540062-2823386.log` shows the deliberately broadened basename skip failing the nested-file assertion and the altered reason failing the analytics assertion. That temporary edit is absent from the reviewed diff.
- `check analytics-sink-skip-test: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-analytics-sink-skip-test-1793223650255-2825998.log` proves all three direct tests green on the reviewed head using the planned `bun test --isolate ./.claude/hooks/tests/analytics-sink-skip.test.ts` command.
- `check render-coverage-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-render-coverage-fixtures-1793223650529-2826067.log` proves the planned unfiltered fixture command green, including both new halt fixtures.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-cheap-1793223677575-2826779.log` is backed by completed leaf verification receipt `08ac1881-94cc-4c57-8ecb-567bac8c3a08` in the registered checkout's `issues/verify-runs.jsonl`, with setup 0, cheap 0 and the exact reviewed head. No failed required check or known-red exception remains.
- `check review-B-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-review-B-audit-1793223765962-2843794.log` confirms the reviewed head, clean worktree, clean diff check, complete changed-path list and commit messages.

The implementation report uses the commands named in the plan. No proof-command correction was made. No planned test was skipped, filtered or disabled by this diff. The existing configured full suite still reaches the new direct test through `hooks:selftest` and the fixtures through `validators:verify-render-coverage-fixtures`.

## Test-Change trailers

`565f50ed069dc24b75cdc428ad8551ffbc4b95ed..HEAD` contains no `Test-Change:` trailers. This is correct under `src/test-files.ts`: commit `42d63727ee2dd9de69bb952d2cee428bb7ee17ec` only adds new test/fixture files, and `7ed70ac92334aa2478378b756869d587391290cf` changes only product code and its index. No existing assertion, fixture or recorded output was changed or deleted.

## Operator actions

None. The leaf has no required environment values or live grants, and no external mutation was needed.

## Merge pass: 2026-10-28

Attempt: `7bc49196-9ca8-4460-9404-095b20c30c22`. Recorded rebase target: `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`. Applied top and tested head: `7ed70ac92334aa2478378b756869d587391290cf`. The worktree is clean and remains at the reviewed head. No fetch, rebase, product repair or commit was performed.

`check merge-B-audit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-merge-B-audit-1793224101039-3097615.log` confirms the head, tracked default branch and scoped diff, read back through `akrogon log`.

The command's merge verify `d9509ddd-ce4e-42ce-8004-e000ddea5be2` completed red on this head. Its exact failing configured command was `bun run framework:verify` (exit 1), with log `/home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-verify-1793224069248-2846509.log`, read with `akrogon log`. The failing nested command was `test:remote-image`: `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. The proxy-control stage intentionally observes `CONNECT cdn.shopify.com:443` and passes its control. The actual failure is the subsequent normal build's `[FAIL] no network attempts during build: GET /; GET /`, followed by `remote-image: 1 assertion(s) failed` and exit 1.

Judgment: no cause in this leaf's diff. Its product change only skips one data-census path, while the remote-image fixture builds `OptimizedImage` and checks its recording proxy. No image template, proxy test, fixture-install helper, dependency manifest or runner configuration is changed. The unchanged-head retry is `akrogon verify --attempt 7bc49196-9ca8-4460-9404-095b20c30c22`, run `3902d51b-e82b-40d1-bff0-9a10683af000`.

Retry result: `verify merge 7ed70ac92334aa2478378b756869d587391290cf: green`, exit 0. Receipt `3902d51b-e82b-40d1-bff0-9a10683af000` records setup 0 and `bun run framework:verify` exit 0 on the identical head/tree. `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-verify-1793224362830-3098815.log` was read back with `akrogon log`: the normal remote-image build reports `[PASS] no network attempts during build` and `remote-image: all assertions passed`, its suite completes successfully, and all three analytics direct tests and the new halt fixtures pass. The proxy-control stage's intentional CONNECT failure remains the expected successful control.

Disposition: the original red is `inconsistent`, retaining both completed logs above. No known-red comparison or base-red issue filing applies to a green retry. No advisory failure remains.

`akrogon phase analytics-sink-skip merged --slot B --check --attempt 7bc49196-9ca8-4460-9404-095b20c30c22` returned `ok`, accepting the green merge receipt and trailer gates. Gathered all four completion-owner leaf briefs under `checker-false-reports`: analytics-sink-skip, architecture-gate, link-paragraph-coverage and binding-checks.
