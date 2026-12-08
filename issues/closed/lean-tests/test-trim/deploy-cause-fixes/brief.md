# Brief: deploy-cause-fixes

## What

Land the three committed flaky-cause fixes of the retired `deploy-test-audit` (local tag `retired/deploy-test-audit`, tip `c690412e7d`): `8483835d04` media-range cancel wait bounded poll, `370c0280e8` `test:cf-pages-deploy` per-test timeout floor at 30 s, `c690412e7d` capture failure-path teardown bounded against browser stall. No other change.

## Why

Cut-rule 2026-12-05 2: committed cause fixes are salvaged before the stopped audits are superseded. Operator, 2026-12-05 (cut-rule re-opened round): "I want to trim as much as possible, and keep only the important deterministic stuff inside. ... we only need deterministic code where it's really, really important, not for small details because and not for something that the agents can  think about and decide." and "we still need to be thorough and delete all of the redundancies." The earlier per-case audits deleted 292 of 3,294 cases (8.9%) in about 30 hours; this leaf applies the 2026-12-05 keep rule in the smaller leaf shape the akrogon change brought (inline implement).

## Done-criteria

1. `370c0280e8` and `c690412e7d`: each cause is fixed on the leaf branch, with the failure shown under the forced cause before the fix and gone after, that run kept as the record (no new test file).
2. `8483835d04`: the old leaf recorded that stress runs did not reproduce the race; a forced delay at the named wait shows the unbounded wait failing before the fix and the bounded poll passing after, that run kept as the record.
3. The tests these commits touch pass on the leaf branch.
