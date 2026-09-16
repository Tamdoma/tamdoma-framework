# Design: selftest-batch-validity

## Binding decisions, verbatim

### Diagnose before fixing, or fix the six named sites now?
Operator 2026-09-15: "5a".
- Diagnosis first on clean HEAD, three parallel diagnostic leaves, fixes assigned from verdicts. Reason: the baseline is from a different environment and the source already contains the cleanup the tests expect. Foreclosed: patching the six sites from the report.

Excluded: fixture isolation, the shell-runtime and Skill-return cases.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: no vanity tests, verdict is evidence, negative test required on a product-defect verdict (criterion 3). No secrets, no user-visible flow.

## Leaf architecture
Owned surfaces: `batch-scripts.test.ts` cases at :143 and :221, their fixtures, and the batch script or handoff producer only if the verdict is product defect.

Exclusions: no schema change in `validate-handoff-schema.ts`; a schema mismatch is fixed on the producer or fixture side.

Dependencies: blocked-by fixture-isolation.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer, no disagreement.
