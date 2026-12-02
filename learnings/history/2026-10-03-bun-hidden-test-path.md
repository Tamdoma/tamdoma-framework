# Bun hidden-directory test paths

Case: test-cleanup-hooks review B, 2026-10-03.

Evidence: on Bun 1.4.2, `bun test .claude/hooks/tests/hooks-verify-chain.test.ts` exits 1 because it is interpreted as a search filter and finds no matching test. `bun test ./.claude/hooks/tests/hooks-verify-chain.test.ts` runs the file and passes all three tests.

Learning: use an explicit `./` path for Bun test files under hidden directories. Verify literal proof commands before publishing them in a plan.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/723
