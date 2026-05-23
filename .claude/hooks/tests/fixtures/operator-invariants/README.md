# Operator Invariant Hook Fixtures

`cases.json` is the fixture index for the invariant handoff-schema lane. The executable setup and handoff bodies live inline in `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` because these cases mutate temporary workspace state and root activation state before each assertion.

This differs from the per-case `case.json` layout used by the `test-verify` fixture runner, where each case is data-only and does not need hook-state setup code.
