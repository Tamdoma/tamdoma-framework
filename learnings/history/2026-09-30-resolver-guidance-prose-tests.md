# Resolver guidance prose tests

Case: resolver-missing-outputs review B, 2026-09-30.

Evidence: handoff-resolver.test.ts:1887 duplicates the provide_output guidance sentence and line 1948 asserts complete byte equality. The current implementation passes. A harmless wording change would fail the parity rows despite preserving the workflow. This remains a Nit, with no current functional failure.

Learning: validate structured next-step fields and the required guidance meaning. Reserve exact text checks for commands, numbers, and fixed references that execute literally.
