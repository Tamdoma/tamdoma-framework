# Brief: csp-report-only-wording

## What

The missing-CSP row in the Rule Table of `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` says the crawl sees only the enforcing `Content-Security-Policy` header, that a `Content-Security-Policy-Report-Only` stage is not confirmed by a re-crawl and does not clear the finding, and that the plan names a direct response-header check for that stage. The finding clears when the enforcing header ships. Observable: a plan that recommends a Report-Only stage no longer says the next crawl will confirm it.

## Why

Screaming Frog's missing-CSP filter checks only the enforcing header. A site that ships Report-Only first, as plans advised, still shows "missing CSP" on every URL and looks unfixed (#791). The crawl cannot see Report-Only without a profile change made by a person in the GUI (Off route).

## Done-criteria

1. The missing-CSP row states the three points above and keeps its `warning` / `review-needed` class. Proof: the reviewing seat reads the row against `forks/csp-report-only.md` Taken.
2. Stated unproven in this leaf: the triage model's wording on a run. The held re-record `triage-rule-edges-rerecord` records it on the `triage-inventory-rows` case (needs row N1). Committed recordings that mention Report-Only stay as recorded (B F5, D G7).
