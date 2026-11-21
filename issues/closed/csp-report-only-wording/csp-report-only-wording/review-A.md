# review-A: csp-report-only-wording — initial check.review

Base: `3c82a850ed8dd1f815fe4adeaa5166dc72356355`. Reviewed head: `40a90b2e6e22f51fb5da8820e1d6f70d0882502d`.

## Diff audited

- `0abc8a1a5c` test: new case `missing-CSP row keeps warning/review-needed and states the Report-Only boundary` in `ingest-spider-findings.test.ts`, `Test-Change` trailer present.
- `40a90b2e6e` fix: Guidance cell of the missing-CSP `security-header` row rewritten. One-line diff, class cells untouched.

## Criterion 1 — row states the three points, keeps `warning`/`review-needed`

Row read against `issues/chart/seo-audit-lane/forks/csp-report-only.md` `## Taken`. All four required statements present in the new Guidance cell:

1. "The crawl sees only the enforcing `Content-Security-Policy` header" — matches Taken point 1.
2. "a `Content-Security-Policy-Report-Only` stage is not confirmed by a re-crawl and does not clear this finding" — matches Taken point 2.
3. "the plan names a direct response-header check for that stage" — matches Taken point 3.
4. "The finding clears when the enforcing header ships" — matches Taken's clearing condition.

Severity `warning`, fixability `review-needed` unchanged. Observable holds: a plan written from this row no longer says a re-crawl will confirm a Report-Only stage.

## Criterion 2 — model-choice

plan.md `## Implementation notes` records the model-choice reading; no test or case was added for the wording — correct. Held re-record `triage-rule-edges-rerecord` owns the recording; this leaf changed no model-facing input (diff touches only the named row). Committed recordings that mention Report-Only untouched (design correction honored: no folder grep was run as proof).

## Design exclusions

Only the owned row changed. Crawl profile, `EXPORT_TIER_FLAGS`, `security`/`security-missing-header` emitters, every other Rule Table row: untouched (diff is two files).

## Test judgment

- Boundary: reads the live subroutine doc — the surface the model consumes. Correct smallest boundary.
- Assertions: row existence, class cells, and the locked claim terms (`Content-Security-Policy`, `Report-Only`, re-crawl, response-header) — literal contract words, not prose coupling on a model's choice.
- Shown red at planning: missing claims (`csp-row-red`) and class violation via discarded break (`csp-row-red-class`). Green on head (`csp-row-green`, `check csp-row-green: 0`).
- Test-first commit order kept; `Test-Change` trailer cites the plan criterion.

## Checks

- `akrogon verify` on head `40a90b2e6e`: green (report cites receipt; kept logs `check-cheap-*.log`, `check-setup-*.log` in `implementation/`).
- Report matches the actual diff and commands.

## Docs

Changed surface documented in place (the edited cell is itself the doc). No AREA.md touched; none needed.

## Findings

None. No Fixes, no Nits, no operator actions.

## Verdict

ready
