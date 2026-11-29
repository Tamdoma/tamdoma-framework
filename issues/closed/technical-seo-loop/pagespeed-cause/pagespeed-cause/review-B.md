# Slot B review

2026-11-28 · `check.review` · Verdict `fix`

- Reviewed base `3349fa3e733133f1726a122fd80206fa35953dda`
- Reviewed head `27be2937ed0efe04a40d47e4fb8f620745fae77c`
- Review target `origin/main` at `d568b9e2e01e4f67a1754922ec037c2d741ab7b6`

## Fixes

- **F1. An inline CSS preview can abort PageSpeed collection.** Lighthouse 13.6.0 puts stylesheet text previews in `details.items[].url` for inline styles reported by `unused-css-rules`. The byte-efficiency audit returns numeric LCP savings even when the estimate is zero. In `integrations/pagespeed/commands/collect.ts:244`, `new URL(item.url)` throws `ERR_INVALID_URL` for the preview. The replay through `collect` stops before recording the measured sample. Extraction also runs before the top-five cut, so an audit the cut would discard can stop collection. Criterion 1 and D2 require collecting usable origin-and-path URLs on kept opportunities. Add a regression at the collect boundary that preserves the measurement and carries genuine item URLs when an audit also contains a preview. [Lighthouse CSS rows](https://github.com/GoogleChrome/lighthouse/blob/v13.6.0/core/computed/unused-css.js#L126-L134) [Lighthouse audit filter](https://github.com/GoogleChrome/lighthouse/blob/v13.6.0/core/audits/byte-efficiency/unused-css-rules.js#L44-L60) [Lighthouse savings and details](https://github.com/GoogleChrome/lighthouse/blob/v13.6.0/core/audits/byte-efficiency/byte-efficiency-audit.js#L140-L209)
- **F2. A later PSI error hides counted samples from triage.** When a call fails after retries, `collect.ts:593` can write `api_error` to the main slot while preserving earlier counted samples in the sidecar. The existing collect test at `integrations/tests/pagespeed.test.ts:639` covers that state, and the review replay produced it with LCP samples of 2400 and 4800 ms. `rank-pagespeed.ts:71` exits on the main slot's status, so ingest receives neither the good-to-poor range nor the slowest sample's opportunities. Criterion 2 requires each lab slot's recorded LCP range. D3's measured-status condition narrows that requirement for a state the collector produces. Cover this state in the rank proof and preserve the slot's error status and existing metric banding.

## Verification

- `check review-b-pagespeed-boundaries: 1 implementation/check-review-b-pagespeed-boundaries-1795886384463-1734764.log`. Both regression probes failed on the reviewed head. The first hit `ERR_INVALID_URL`. The second confirmed that collect saved the range and rank returned an undefined `lcp_spread`. Both used local fixture replay through production collect and rank code.
- `check impl-c1-collect-urls-rerun: 0 implementation/check-impl-c1-collect-urls-rerun-1795885884317-1292289.log` (43 passed). This run follows the last collect test edit.
- `check impl-c2-rank-samples: 0 implementation/check-impl-c2-rank-samples-1795885662926-1214035.log` (23 passed). The test and its inputs match the reviewed tree. The test expects `good` at 2400 ms, as the threshold file specifies.
- `check impl-c3-ingest-guard: 0 implementation/check-impl-c3-ingest-guard-1795885667742-1214527.log` (12 passed). The planned guard also passed before implementation. The test and its inputs match the reviewed tree, including the triage rows.
- The proof commands retained the planned files, runner flags and case scope. The implementation log labels changed. Read the planning logs for the C1 and C2 fail-first runs and the deliberate breaks. `git diff --check origin/main...HEAD` passed.
- `check cheap: 0 implementation/check-cheap-1795885991421-1323709.log` is the configured `akrogon verify` result for the reviewed head.
- Read the three PageSpeed triage rows at lines 151–153. They carry the four rules across the rows as planned. Severity and fixability still follow the metric's own band. Model adherence remains unproven under criterion 4. Observed paid sessions and live PSI/CrUX calls in this pass were both zero.
- Opened the PageSpeed integration README, the crawl step, the ingest Run Artifacts entry, the triage rows and the consumer design notes. The changed documentation covers URL evidence and how triage uses it. The rank script and thresholds file linked by the rows resolve from the skill root. The diff contains no changed `AREA.md`.

## Test-Change trailers

- `25d26013e9` cites the brief's criteria 1, 2 and 3 for additions to `integrations/tests/pagespeed.test.ts`, `test/rank-pagespeed.test.ts` and `test/ingest-spider-findings.test.ts` under the technical SEO skill. The diff adds the named cases and preserves existing assertions and fixtures.
- `c70dc39d0c` cites the recorded fixture's `unused-javascript` entry. The fixture contains that entry, and replacing the optional access with a non-null assertion keeps the case inputs and expectations. The planned test file passed after the change.
- `27be2937ed` carries `Test-Change: none (learnings ledger only)`. Its sole path is outside the test-file rule.

## 2026-11-28 check.repair

Both initial reviews cover `27be2937ed0efe04a40d47e4fb8f620745fae77c`. Slot A found no additional fixes. The two review probes failed as recorded above. Each fix requires a product change and a regression case. The existing tests exercise the surrounding behavior and pass on the reviewed head. This pass made no commits.

### Handed to A

- **F1.** Update `collect.ts` and add a case in `integrations/tests/pagespeed.test.ts` using the existing PSI fixture replay. Verify that a Lighthouse inline CSS preview leaves the slot measured and that the opportunity still carries genuine item URLs stripped to origin plus path. The existing tests cover valid URLs and absent items but lack the preview case.
- **F2.** Update `rank-pagespeed.ts` and add a case in `test/rank-pagespeed.test.ts` with counted LCP samples of 2400 and 4800 ms and an `api_error` main slot. Verify that rank preserves the error status while carrying the good-to-poor spread and the slowest counted sample's opportunities. The existing spread tests use measured slots, and the existing error-status test has no counted sidecar spread.

## 2026-11-28 check.review round 1

Verdict `ready` on base `a1eaa34974485ccc318d50ae90fbe0995f6be84a` and head `51cdfabfa5e1344bea53d3eab6422b9381b2ebbb`. The range diff from the previously reviewed base and head matched all six original commits and identified four additions for this review. `check review-b-repair-range: 0 implementation/check-review-b-repair-range-1795887308953-2403422.log`.

- **F1 resolved.** `a8122643c8` skips display text and other entries that cannot yield an HTTP(S) resource URL. The regression test in `1203643a58` checks that collection succeeds and the HTTPS URL survives stripping. The before run produced `ERR_INVALID_URL` in the original parser. `check fix-f1-preview-red: 1 implementation/check-fix-f1-preview-red-1795886658978-1878508.log`. The full collect proof passed 44 tests on the repaired head. `check fix-c1-collect-urls: 0 implementation/check-fix-c1-collect-urls-1795887172307-2348292.log`.
- **F2 resolved.** `51cdfabfa5` attaches the sidecar spread whenever the lab slot has an LCP range and still picks only counted measured attempts. The regression test in `d52f7330f1` checks the retained `api_error` status and reason, good-to-poor spread, and opportunities from the slowest counted sample. The before run returned an undefined spread. `check fix-f2-apierror-red: 1 implementation/check-fix-f2-apierror-red-1795886659446-1879193.log`. The full rank proof passed 24 tests on the repaired head. `check fix-c2-rank-samples: 0 implementation/check-fix-c2-rank-samples-1795887172737-2348803.log`.

The two added `Test-Change:` trailers cite the Lighthouse inline CSS row and the collector's documented `api_error` state with earlier counted samples. Both commits add cases and preserve prior expectations. The before logs correspond to the cases at the intermediate rebase (`5b46fd3cf4`, `e89deb53ab`). The relevant test and product files match their final pre-fix counterparts.

The planned ingest proof passed all 12 tests, and the configured verify completed green on the repaired head. `check fix-c3-ingest-guard: 0 implementation/check-fix-c3-ingest-guard-1795887177302-2349232.log`. `check cheap: 0 implementation/check-cheap-1795887220898-2350998.log`. No documented behavior changed. Criterion 4's prior reading still applies. Observed live calls and paid sessions were zero. The repair introduced no blocking findings.
