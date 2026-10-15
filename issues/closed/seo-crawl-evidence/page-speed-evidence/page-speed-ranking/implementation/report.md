# Implementation report: page-speed-ranking

Serial-solo run (every plan wave holds one unit). Base `38ef05f8d24f2aca0efaa7661d8ab31e266b1cba`, head `648443e70`.

## Changed files

- `.claude/skills/test-audit-technical-seo/data/cwv-thresholds.yaml` (new): single copy of LCP/INP/CLS limits, web.dev sources, checked date (plan D1).
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` (new): `parsePagespeedFile` + `js-yaml` rules → `pagespeed-ranked.json` atomically; bands field (field/site-wide) and lab (lab) values; unmeasured slots and non-CWV metrics untouched (plan D2–D4).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`: pagespeed row reads `pagespeed-ranked.json`, carries `band`/`source`/`metric`/`value`/`unit` (plan U2).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`: pagespeed row split into three band rows (poor→error, needs_improvement→warning, good/coverage→info) naming script + rule file, no restated numbers; fixability row untouched (plan D5).
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`: rank step after collect on `seo/<site-slug>/crawls/<run-id>` (plan U2).
- `integrations/tests/seo-spider-subroutines.test.ts`: planned T7 cases + corrected stale `pagespeed.json` row expectation (`Test-Change` trailer on `2517bab8e`).
- `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` (new, committed red `c2c72f4b1`).
- `.claude/workflow/scripts/test-changed-ownership.json`, `test-changed-paths.json`: `test:technical-page-inventory` marked `always` (new test reads `.claude/skills/...` + `integrations/...` → repoAll per the checker's own instruction) and map regenerated (`648443e70`).

## Commits

- `c2c72f4b1` tests red (planned)
- `e54beb9f8` U1 product
- `2517bab8e` U2 docs + test corrections
- `648443e70` test-changed map regen

## Done-criteria proof

| C | Command / evidence | Result |
|---|---|---|
| 1 | `bun test ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` (T1) | green @ 648443e70 |
| 2 | same (T2 boundary table, origin site-wide labels) | green @ 648443e70 |
| 3 | same (T3 lab banding, no lab INP, no non-CWV bands) | green @ 648443e70 |
| 4 | same (T4 unmeasured slots) | green @ 648443e70 |
| 5 | `bun test ./integrations/tests/seo-spider-subroutines.test.ts` (T7) | green @ 648443e70 |
| 6 | T6 fixture band check green; recorded ingest+triage run: `implementation/evidence/ingest-triage-recorded-run/{findings.json,remediation-plan.md,pagespeed-ranked.json}` — 108 banded pagespeed findings, 8 poor→error, 19 needs_improvement→warning, 81 good→info, all `source:"lab"`, 0 severity/band mismatches | green |

## Checks run

- `test_changed` via `akrogon run-check` @ `2517bab8e` head: green, 0 fail across 38 leaf suites (`implementation/check-test_changed-1791965618679-187604.log`).
- `selftest` via `akrogon run-check` @ `2517bab8e`+: green, 3754 pass / 0 fail (`implementation/check-selftest-1791966353393-1633715.log`).
- `cheap` via `akrogon run-check`: first run exit 1 on `test:changed-reads` map drift (`implementation/check-cheap-1791966598525-1881657.log`) — new leaf paths uncovered and `test:technical-page-inventory` newly resolving repoAll because the new test spans skill + integrations roots. Repaired in `648443e70` (mark `always`, regen map); rerun green (`implementation/check-cheap-1791967558873-2853519.log`).

## Notes

- The two `seo-spider-subroutines.test.ts` expectation corrections (scoped no-severity assertion; `pagespeed.json`→`pagespeed-ranked.json` in the pre-existing row test) are A's test-correction path per implement rules, committed under `Test-Change` on `2517bab8e` citing brief criterion 5.
- Fixture has no measured field/origin slots (all `no_data`), so field banding proof rests on synthetic T2 cases plus the field/origin shape in T4; recorded run exercises lab banding + `no_data` coverage notes end to end.
- Held disagreement (C, X18) implemented as decided: lab poor findings are `error` labelled `lab`.
- No slow runs; nothing delegated; no env values needed (`akrogon status` shows no `Missing:` lines).
