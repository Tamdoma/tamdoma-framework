# `bun test <path>` needs a `./` prefix or it is treated as a name filter

Case: workers-subfolder-deploy brief-3 verification. The brief's command `bun test .claude/hooks/tests/validate-handoff-schema.test.ts` matched zero tests; `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` ran the file (268 pass).

Evidence: report-3.md tests-run note; reproduced during implementation.

Learning: when a brief or plan names `bun test <path>` without `./`, run it with the `./` prefix and note the substitution in the report rather than reporting a silent zero-test pass. A bare path is a test-name filter, so the command exits green having run nothing.

## Case 2026-11-19 (mockup-content-closes)

- Case: A's worker brief-3 named `bun test .claude/hooks/tests/blueprint-phase-split.test.ts` with no `./`. This bun version printed no matching test and exited 1, so this time the bare path failed loudly instead of passing green.
- Evidence: `issues/open/mockup-content-evidence/mockup-content-closes/implementation/check-u3-blueprint-split-1795064328687-3882997.log` (exit 1). The rerun with `./` passed 8 tests: `check-u3-blueprint-split-1795064335230-3884155.log`.
- Learning: same cause. A bare path is a name filter, so a test command an author writes into a brief or plan needs the `./` prefix.
- Report: https://github.com/Tamdoma/tamdoma-framework/issues/723

Applied 2026-12-12 by akrogon src/run-check.ts:258-277 (commit 8b902fdd, release bd892b89): run-check refuses bun test path arguments bun would skip; bun 1.4.5 also exits 1 on a bare-path name filter
