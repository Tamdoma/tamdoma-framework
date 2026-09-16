# Diagnose before fixing, or fix the six named sites now?

## Question
Q1: The 1423/6 baseline is from consumer d500d823 on WSL2/bun 1.4.2, not framework HEAD. Diagnose each case on a clean HEAD checkout and assign fixes from verdicts (A), or patch the six named sites directly from the report (B)?

### Carries
- Blocked by ../selftest-spec-safety (live-state deletion) for any run in a live consumer.
- No claim in the report that all six still fail at HEAD.

## Findings
- (both) Sites exist: `write-lane-reachability.test.ts:911/:953`, `batch-scripts.test.ts:143/:221`, `posttool-skill.test.ts:113/:125`, `declared-output-window.test.ts:710`.
- (B) `posttool-skill.ts:420` closes windows and `:440` clears missing logs, so the source already expresses the expected cleanup. The failing call path is unidentified, which means a direct patch would be guessing.
- Disagreements: none.

## Taken
Operator 2026-09-15: "5a".
- Diagnosis first on clean HEAD, three parallel diagnostic leaves, fixes assigned from verdicts. Reason: the baseline is from a different environment and the source already contains the cleanup the tests expect. Foreclosed: patching the six sites from the report.
