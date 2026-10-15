# Speed ranking

## Question
Q7. Does this chart make slow pages ranked findings (stated metric thresholds), or keep every speed finding at `info` and leave ranking to a later audit-wide decision?

### Carries
- [page-speed-source](page-speed-source.md) Taken 4a.

## Findings
- Triage sets every pagespeed finding to `info` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:122`). `:178` controls fixability, not priority (B).
- #219 Expected behavior asks for "ranked findings" (B).
- C: thresholds are an audit-wide triage policy and shouldn't be set from one site's samples.
- Google publishes good, needs-improvement and poor thresholds for LCP, INP and CLS (https://web.dev/articles/vitals) (A). Using them answers C's concern about thresholds taken from one site.

## Taken
Operator 2026-10-13: "7a". 7a: speed findings are ranked with Google's published Core Web Vitals thresholds (good, needs improvement, poor for LCP, INP and CLS, https://web.dev/articles/vitals). Poor metrics become high-priority findings, needs-improvement metrics medium, and good ones stay `info`. Field and lab results stay labelled separately. A lab-only result is never stated as a Core Web Vitals verdict. The threshold source and the date it was checked are recorded in the rule data. Fixability (`spider-findings-triage.md:178`) stays review-needed unless the evidence supports a specific change.
