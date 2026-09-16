# Design: selftest-shell-runtime

## Binding decisions, verbatim

### Diagnose before fixing, or fix the six named sites now?
Operator 2026-09-15: "5a".
- Diagnosis first on clean HEAD, three parallel diagnostic leaves, fixes assigned from verdicts. Reason: the baseline is from a different environment and the source already contains the cleanup the tests expect. Foreclosed: patching the six sites from the report.

Excluded: fixture isolation (fixture-isolation leaf), the batch and Skill-return cases (sibling leaves).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: "No vanity tests" forbids greening by weakening assertions; the measured verdict is the evidence. No secrets, no user-visible flow.

## Leaf architecture
Owned surfaces: `write-lane-reachability.test.ts` test at :911-962, and the source it exercises only if the verdict is product defect.

Exclusions: no change to other suites; no global test timeout change; no batching of commands into one shell input (B).

Dependencies: blocked-by fixture-isolation (the suite must be safe to run first).

Slot exchange 2026-09-16: A drafted, B reviewed as implementer (R15, R16), A merged.
