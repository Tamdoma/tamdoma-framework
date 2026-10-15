# Design: page-speed-ranking

## Binding decisions, verbatim

### Speed ranking (issues/chart/seo-crawl-evidence/forks/speed-ranking.md)
Operator 2026-10-13: "7a". 7a: speed findings are ranked with Google's published Core Web Vitals thresholds (good, needs improvement, poor for LCP, INP and CLS, https://web.dev/articles/vitals). Poor metrics become high-priority findings, needs-improvement metrics medium, and good ones stay `info`. Field and lab results stay labelled separately. A lab-only result is never stated as a Core Web Vitals verdict. The threshold source and the date it was checked are recorded in the rule data. Fixability (`spider-findings-triage.md:178`) stays review-needed unless the evidence supports a specific change.
Foreclosed: keeping every speed finding at `info`, and thresholds taken from one site's samples.

Interpretation: triage's severity scale is `error`, `warning`, `info` (`spider-findings-triage.md:63`, `:104-126`). "High" maps to `error` and "medium" to `warning`.

Held disagreement (C, X18): C would cap a lab-only poor result at `warning`, because one throttled lab run can cross the 4 s line on variance. Kept as decided: 7a says poor metrics become high-priority findings and protects lab results only through the label, so lab poor is `error` labelled "lab". Changing this needs a new operator decision. (A)

### Page speed source 4a, quota 5a, origin 6a (consumed, owned by page-speed-collect)
This leaf reads `pagespeed.json` through the type page-speed-collect exports and never calls an API.

### Excluded here
- Run binding 3a, schema capture 1a, schema values 2a.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here:
- Banding is logic: unit tests on the script at each limit, just above it and just below it, for every metric, plus the status cases. These synthetic boundary cases are hand-written. The fixture recorded by page-speed-collect is the real-data case, with no fixed sample numbers (criterion 6). (A,B,C)
- Acceptance is a recorded ingest and triage run on that fixture, not a wording check. (A,B)
- Writer and checker share one rule: the rule data file is the only copy of the limits. The triage text names the script and the file and never restates numbers. Tests keep their own expected bands.
- No outside call. No live run.

## Leaf architecture

### Owned surfaces
- New `.claude/skills/test-audit-technical-seo/data/cwv-thresholds.yaml`.
- New `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` and its test.
- `whole-skill-crawl.md`: one step after page-speed-collect's collect step: `bun .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts <run folder>`. (A,B,C)
- `spider-findings-ingest.md`: the `pagespeed` Run Artifacts row reads `pagespeed-ranked.json` and carries `band`, `source`, `metric`, `value`, `unit` into each finding's metrics, and keeps every fact page-speed-collect's row already reports (coverage, statuses, warnings, opportunities, times, origin collection period) unchanged. Ingest still assigns no severity. (A,B,C)
- `spider-findings-triage.md`: the `pagespeed` severity row (`:122`) becomes three rows by band (poor `error`, needs improvement `warning`, good and coverage notes `info`), naming the script and the rule file and restating no numbers. The fixability row (`:178`) is unchanged. (A,B,C)

### Interfaces
- Rule file:
  ```yaml
  source: [https://web.dev/articles/lcp, https://web.dev/articles/inp, https://web.dev/articles/cls]
  checked: '2026-10-13'
  percentile: 75
  metrics:
    LCP: {unit: ms, good: 2500, poor: 4000}
    INP: {unit: ms, good: 200, poor: 500}
    CLS: {unit: score, good: 0.1, poor: 0.25}
  ```
  Band: value ≤ good is good, value > poor is poor, otherwise needs improvement. Checked by the door on 2026-10-13: LCP page (updated 2025-09-04) "greater than 4.0 seconds" is poor, INP page (2025-09-02) "above 500 milliseconds", CLS page (2023-04-12) "greater than 0.25". https://web.dev/articles/vitals gives only the good limits. The leaf copies these values and makes no outside call. (A,C)
- Script: `bun .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts <run folder>` parses `<run folder>/pagespeed.json` with page-speed-collect's exported schema and writes `<run folder>/pagespeed-ranked.json` atomically: the whole parsed `pagespeed.json` unchanged (counts, `processed`, `full_lab_coverage`, run warnings, opportunities, fetch times, origin collection periods, statuses), plus `rules: {source, checked}` and a `band` beside each measured LCP, INP and CLS value. Nothing collected is dropped. No severity in the file: triage owns severity. (A,B)
- Origin values are ranked once, and ingest shows them only beside pages whose own field status is `no_data` (6a). (A)
- Lab metrics ranked: LCP and CLS from `largest-contentful-paint` and `cumulative-layout-shift`. Other lab audits (TBT, FCP, Speed Index, score) pass through as `info` facts.

### Exclusions
- No change to collection or statuses (page-speed-collect).
- No business-priority weighting. Fixability rules are unchanged.
