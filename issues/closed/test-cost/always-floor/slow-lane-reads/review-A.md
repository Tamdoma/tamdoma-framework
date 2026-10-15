# Review A: slow-lane-reads

Date: 2026-10-14. Phase: check.review. Head `c2a0fa8f9`. Verdict: fix.

## Fixes

### F1. Criterion 2 unmet for render-satellite
`implementation/report.md` records render-satellite as still always because 75 reads use `fileURLToPath` self-dirs the scanner cannot resolve. A resolver limit is not a repo-wide read, so the brief's alternative is not met either. Needs resolution of those reads or an operator narrowing of criterion 2.

### F2. Whole-file selector proof is red without a base comparison
`run-test-changed.test.ts:461-487` fails 2 units on head. Base `38ef05f8d` made `e2e:emdash-kit` always, which these tests predate, so the cause is likely base. The base comparison still needs to run and be recorded.
