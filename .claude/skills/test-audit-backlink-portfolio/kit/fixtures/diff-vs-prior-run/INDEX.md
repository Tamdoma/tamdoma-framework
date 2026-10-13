# Diff vs Prior Run Fixture

Ten deterministic cases for `analysis/diff-vs-prior-run`. Each case contains a `current-run/` folder, and non-baseline cases contain a `prior-pack/` folder shaped like the promoted canonical pack.

| case | expected result |
|---|---|
| `01-baseline-no-prior-pack` | Baseline sentinel because no prior pack exists. |
| `02-populated-second-run` | Populated RunDiff across all six dimensions. |
| `03-partial-prior-pack-missing-cluster-csv` | `prior pack incomplete; missing cluster.csv` |
| `04-schema-version-mismatch` | `prior findings.json schema_version=0, expected 1` |
| `05-persisting-surge` | Matching deterministic surge signature lands in `persisting_surges`. |
| `06-new-and-resolved-surge` | Current-only and prior-only signatures split into `new_surges` and `resolved_surges`. |
| `07-toxic-tail-changes` | Toxic-tail set diff produces new, resolved, and persistent domains. |
| `08-missing-current-run-id` | `current findings.json missing run_id` |
| `09-segmented-benchmark-migration` | Segmented current benchmark against blended prior benchmark returns a migration baseline. |
| `10-unavailable-coverage` | `unavailable` on either side reports as unavailable, never as a change; a cluster absent from a side's coverage map is `unavailable` on that side. |

Fixture JSON and CSV values are synthetic `.test` examples only. Coverage findings use the real `coverage_findings` key (the `service_page_coverage` name is the RunDiff output dimension, not the findings key); cases 02, 09 and 10 were re-keyed under `coverage-unavailable-guard`.
