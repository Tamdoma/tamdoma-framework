# Slot B: disagreement-only rebuttal, team hosting ledger

Read `issues/chart/satellite-hosting-assignment/slots/ledger-merged.md` and `ledger-map-A.md`. Reply only where you disagree, with evidence (path:line or URL) and the exact fix. Focus on A's trims (items 12-16): does dropping the `networks` table and the request manifest break retry, legacy truth or the unique rule? Is the `legacy` column with a partial unique index sound in D1/SQLite? Is item 5's NULL-subquery shortage failure correct inside a REST batch? Anything simpler that still works.

Operator constraint: simplest, no bloat, cut code instead of adding.

Write to `issues/chart/satellite-hosting-assignment/slots/ledger-rebuttal-B.md`. Read-only otherwise. No `.env*`, skip `.spec/orchestrator`.
