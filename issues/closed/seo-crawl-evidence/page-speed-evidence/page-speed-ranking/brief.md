# Brief: page-speed-ranking

## What
Speed findings are ranked with Google's published Core Web Vitals thresholds instead of all sitting at `info`. A script bands each measured value, ingest carries the band into the `pagespeed` findings, and triage turns poor into `error`, needs improvement into `warning` and good into `info`. (A,B,C) Field and lab results stay labelled separately, and a lab-only result is never called a Core Web Vitals verdict. The thresholds, their source URL and the date checked live in one rule data file that the script applies.

## Why
Triage puts every pagespeed finding at `info` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:122`), and #219 asks for ranked findings. Consumes from page-speed-collect: `pagespeed.json` and its exported schema, the `pagespeed` Run Artifacts row in ingest, and the collect step in `whole-skill-crawl.md`. (A,B,C)

## Done-criteria
1. The rule data file holds the good and poor limits for LCP (2.5 s, 4 s), INP (200 ms, 500 ms) and CLS (0.1, 0.25) at the 75th percentile, with the three web.dev metric pages as sources and the date checked, 2026-10-13. (A,C)
2. `rank-pagespeed.ts <run folder>` reads `pagespeed.json` and writes `pagespeed-ranked.json`. Each measured field p75 gets the band good, needs improvement or poor, labelled "field" or "field, site-wide" for origin data. A value exactly on a limit lands in the better band.
3. Lab LCP and CLS get bands the same way, labelled "lab". Their wording never says Core Web Vitals pass or fail. INP gets no lab band, because Lighthouse doesn't measure it.
4. Slots not measured get no band and keep their status as a coverage note.
5. The audit crawl step runs the script right after the collect step. Ingest's `pagespeed` row reads `pagespeed-ranked.json` and puts `band` and `source` on each finding. Triage gives poor `error`, needs improvement `warning`, good and coverage notes `info`, and orders them with the rest by severity. Fixability stays `review-needed` (`spider-findings-triage.md:178`) unless the evidence names a specific change. (A,B,C)
6. On page-speed-collect's recorded fixture, every measured value gets the band its number gives under the rule file, checked by the test against its own expected bands, and a recorded ingest and triage run shows each finding's severity matching its band and its lab or field label. (A,B,C)
