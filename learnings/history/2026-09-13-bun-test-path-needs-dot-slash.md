# `bun test <path>` needs a `./` prefix or it is treated as a name filter

Case: workers-subfolder-deploy brief-3 verification. The brief's command `bun test .claude/hooks/tests/validate-handoff-schema.test.ts` matched zero tests; `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` ran the file (268 pass).

Evidence: report-3.md tests-run note; reproduced during implementation.

Learning: when a brief or plan names `bun test <path>` without `./`, run it with the `./` prefix and note the substitution in the report rather than reporting a silent zero-test pass. A bare path is a test-name filter, so the command exits green having run nothing.
