# Review A — page-speed-ranking

Base `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`, reviewed head `648443e70` (rebased onto origin/main 8e93f3da2 + later main commits).

## Verified

- `cwv-thresholds.yaml` holds design-verbatim limits (LCP 2500/4000 ms, INP 200/500 ms, CLS 0.1/0.25 score), three web.dev sources, `checked: '2026-10-13'` (C1).
- `rank-pagespeed.ts`: `bandFor` gives `<= good` → good, `> poor` → poor (C2 boundary); field ids map to LCP/INP/CLS under `field` / origin `field, site-wide`; lab map covers `largest-contentful-paint` + `cumulative-layout-shift` only — lab INP and TBT/FCP/SI pass unbanded (C3); non-measured slots untouched (C4); output is whole parsed file + `rules` stamp, atomic `.tmp`+rename (C2 mechanics).
- Ingest row reads `pagespeed-ranked.json` carrying `band`/`source`/`metric`/`value`/`unit`, labels and `no_data`/`data_not_available` rules preserved (C5). Triage severity rows map poor→error, needs_improvement→warning, good/coverage→info and restate no numbers; fixability row unchanged (C5). Crawl step runs `rank-pagespeed.ts seo/<site-slug>/crawls/<run-id>` immediately after collect (C5).
- Criterion 6: T6 fixture test bands every measured value against the test's own limits; recorded ingest+triage on `recorded-run` → `implementation/evidence/ingest-triage-recorded-run/` (`findings.json`, `remediation-plan.md`, `pagespeed-ranked.json`): 108 banded findings, 8 poor→error, 19 needs_improvement→warning, 81 good→info, all `source: "lab"`, 0 mismatches; unmeasured field/origin slots surfaced as `data_not_available` coverage notes.
- Checks on this head family: `test_changed` run-check green (0 fail, `check-test_changed-1791965618679-187604.log`), `selftest` green 3754/0 (`check-selftest-1791966353393-1633715.log`), `cheap` green on rerun after the `test-changed-reads` map fix `648443e70` (`check-cheap-1791967558873-2853519.log`).
- `648443e70` touches only `test-changed-{ownership,paths}.json` — not test-file paths under `src/test-files.ts` — so no `Test-Change` trailer owed. `2517bab8e` carries the required trailer for `seo-spider-subroutines.test.ts`.
- `docs/consumer-design-notes.md` mentions `pagespeed` only as a category name; no stale claim introduced. No AREA.md in the diff.

## Findings

None.

## Verdict

ready
