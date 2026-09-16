# Design: fixture-isolation

## Binding decisions, verbatim

### Isolate fixtures or track test-created files?
Operator 2026-09-15: "Okay, let's go with your recommendations." (recommendation: isolate both sites to a temp root).
- Both sites move to a test-owned temp root. Reason: the pattern exists in the same file and removes the whole class, including the failing-assertion path. Foreclosed: track-and-remove on live paths.

Excluded: making the suite green (selftest-green-baseline leaves); other fixtures in the file that use repository-relative roots (B).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: no secrets, no user-visible flow. Criterion 2 is the mandatory negative test. The suite is run in the leaf worktree, where `.spec/` is gitignored and absent, so no live state is at risk during the leaf itself.

## Leaf architecture
Owned surfaces: `validate-handoff-schema.test.ts` sections around :3178-3206 and :4994, and any helper they call that resolves `repoRoot()`.

Mechanism: a per-suite `mkdtempSync` root in `beforeAll`, removed in `afterAll`; every path previously built from `repoRoot()` in the two sites is built from that root (B: the in-file FIXTURE_ROOT/ARTIFACT_ROOT constants are repository-relative and are not reused as-is). Helpers under test take the root by parameter or env.

Exclusions: no change to assertions; no test deletion; no change to fixtures outside the two sites.

Dependencies: none. Prerequisite of the three selftest-green-baseline leaves.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer (R11-R14), A merged.
