# drift-ambiguity

## Scenario

Reference-index drift is detected before merge and requires bounded Tamdoma-variant judgement.

## Operator Actions

| action | covered_by |
|---|---|
| run the pre-merge reference-index audit | audit-reference-index-drift, pre-merge-audit |
| route unresolved ambiguous drift before merge continuation | pre-merge-audit |
| classify whether post-merge docs review is required | classify-merge-for-docs-review |
