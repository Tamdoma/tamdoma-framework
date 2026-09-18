# Residual reproducer at HEAD

## Question
Q1. Close #16 as already fixed at HEAD, or open a leaf for the residual `repoRoot()` write in the decoy test and the narrow root-state guard?

### Carries
- Closed leaf `issues/closed/selftest-spec-safety/fixture-isolation` (owner of the class).
- Consumer ran a vendored copy older than 9247e844a.

## Findings
- better-than-training (both): HEAD test file and git history above. No destructive `repoRoot()` rmSync remains.
- better-than-training (both): `validate-handoff-schema.test.ts:4785-4839` still writes decoys under the live root with exclusive create and planted-only cleanup. A crash between create and cleanup leaves files but deletes nothing pre-existing.
- model-knowledge (A): a whole-tree guard in `run-with-root-state-guard.ts` would catch the class in any future suite. Searched: no practitioner source for bun test root guards.
- Recommendation (both): close at intake, tell the reporter to re-vendor. Open a leaf only if a disposable-consumer run at HEAD reproduces a deletion.

## Taken
Operator 2026-09-18: "1a"
Close #16 at intake as fixed at HEAD; reporter re-vendors. Foreclosed: a leaf without a HEAD reproducer.
