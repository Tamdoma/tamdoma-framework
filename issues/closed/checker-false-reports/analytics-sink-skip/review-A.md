# Review A: analytics-sink-skip

Base: 565f50ed069dc24b75cdc428ad8551ffbc4b95ed — reviewed head: 7ed70ac92334aa2478378b756869d587391290cf (commits `42d63727e` tests+fixtures, `7ed70ac92` product+doc).

## Diff judged

- `data-extractor.ts` (+6): `ANALYTICS_SINK_PATH` literal plus a guard after the JSON eligibility checks pushing `{file, reason: 'analytics public-ID sink'}`. Match key is `toRepoRelativePosix(projectPath, file)` — the same key `pairDataFilesToRoutes` uses for map claims, and project-relative so the rule is inert under `_approved` walks (design Q6). Correct.
- `INDEX.md` step 3: skip enumeration now names the sink with the exact-path qualifier. Accurate.
- Test file + 3 fixtures: match plan D3/D4 (runner fixtures carry status/halt/skip-count; direct test carries reason, named halting file, schema agreement).

## Criteria

1. `pass-analytics-sink-skipped` PASS with `skipped_files: 1`; test 1 asserts skipped path = schema const and reason contains `analytics`. Green on head.
2. `halt-analytics-sink-unmapped-json` halt `PAIRING_UNMATCHED_FILE`; test 2 asserts message names `a-unmapped.json`. Green.
3. `halt-analytics-sink-nested-same-name` halt; test 3 asserts `pages/analytics.public.json` stays in `dataFiles`, not `skippedFiles`. `pass-restored` keeps `skipped_files: 2` (shared/`_*`/`_approved` preserved). Green.
4. Test 1 reads `container.public_id_sink.path.const` and pins `src/data/analytics.public.json`. Green.

Evidence: `check analytics-sink-skip-test: 0 check-analytics-sink-skip-test-1793223650255-2825998.log`, `check render-coverage-fixtures: 0 check-render-coverage-fixtures-1793223650529-2826067.log`, `akrogon verify` → `verify leaf 7ed70ac92...: green`, all on the reviewed head after the final `/index.js` import change.

## Checks

- Downstream callers of `extractDataFiles`: `coverage-core.ts` (consumed via `skipped_files` report field, shape unchanged), `composition-spine.test.ts` (site uses `src/data/_approved` only, no `analytics.public.json` writes — behavior identical), `approved-render-coverage.test.ts` (untouched). No skipped consumer.
- Test-Change trailers: not required — no existing `src/test-files.ts`-matched file changed.
- Docs: changed behavior documented in `INDEX.md` step 3; no other doc enumerates skip rules. No documented behavior changed beyond this line.

## Findings

None. No Fix, no Nit.

Verdict: ready
