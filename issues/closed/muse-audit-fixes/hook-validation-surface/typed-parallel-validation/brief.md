# Brief: typed-parallel-validation

## What
`.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` imports `validateParallelExecution` with a typed import. The validator's parameter type models the caller's real contract: the existing run guard (`normalize.ts` resolves `skillName || skillNameFromText` and returns a boolean, so it does not prove `skillName` non-null) admits invocations with a null `skillName` and a text-derived name, and those invocations must keep flowing through the validator exactly as today, so the params type accepts what the rule actually passes rather than the rule adding a new early allow or block. `handoff.options` is parsed into a typed value that preserves the validator's current treatment of missing or incomplete override fields as no override. The result type is modeled from the validator's real return sites so a disallowed result carries a required message without casts, non-null assertions or a fallback message.

## Why
Audit S22: an untyped `require` hides a real contract mismatch; a typed import alone fails typecheck with TS2322 at the two name/path arguments and TS2345 at the message.

## Done-criteria
1. `bun run hooks:typecheck` passes with no `as`, `!` or `any` introduced in the rule or validator.
2. A new rule-level regression test (`.claude/hooks/tests/parallel-execution-rule.test.ts`) runs the rule through the engine on fixtures covering: null skillName with text-derived name, null skillPath, missing options, incomplete override fields, and a disallowed case; emitted diagnostics recorded on the base commit are reproduced byte for byte.
3. parallel-execution-mandate.test.ts, validate-parallel-execution.test.ts and registry-path-normalization.test.ts pass unedited.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
