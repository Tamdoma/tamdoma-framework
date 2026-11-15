1. The standing-design interpretation requires a failure that criterion 3 cannot produce.

   Evidence: `directions-repeat-refusal/design.md`, Binding decisions, says “each criterion's test fails on the base and passes after.” Criterion 3 preserves acceptance of valid one-row-per-site plans. At HEAD `7f6b9be9a4`, the real `check-homepage-directions.ts` CLI over the committed chain plan, its seed config and `seed/sites` exits 0. A direct `validateHomepageDirections` invocation using those actual sitemaps also returns `valid: true` with the plan reversed. This criterion already passes before the fix, as readiness.yaml's first proof also records.

   Exact proposed change: replace “this is a bug fix, so each criterion's test fails on the base and passes after” with “the duplicate-refusal regressions for criteria 1, 2 and 4 fail on the base and pass after; criterion 3 preserves existing acceptance and passes before and after.” Keep the existing criterion 5 diff-review exception.
