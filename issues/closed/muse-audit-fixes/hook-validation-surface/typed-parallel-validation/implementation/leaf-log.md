# Leaf log: typed-parallel-validation

## Outcome

The parallel-execution rule now imports `validateParallelExecution` typed. The validator's params admit the real caller contract (`fullSkillPath`/`skillName` `string | null`), its result is a discriminated union so a disallowed result carries a required `message`, and `handoff.options` is parsed into `HandoffOptions` preserving the no-override treatment of missing/incomplete fields. A new engine-level regression test reproduces base-commit diagnostics byte-for-byte across six fixtures.

## Changed files and reasons

- `.claude/hooks/validation/validate-parallel-execution.ts` — exported `ValidateParallelParams` with widened `fullSkillPath`/`skillName` (D2); `ParallelValidationResult` union on `allowed` with required `message` on disallowed (D4); `readSkillFrontmatterResult`/`frontmatterFailureResult` accept `null` → `skill-not-found`, matching base `existsSync(null)` behavior (D3); `validateInternalParallelSkill` uses the file-standard `skillName || fm.name` fallback (D6).
- `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts` — typed import replaces `require` (D1); `parseHandoffOptions` narrows `unknown` options without casts (D5); call site updated.
- `.claude/hooks/tests/parallel-execution-rule.test.ts` — new; F1–F6 through `runEnforcement`, asserting `formatResult` byte equality and structured deep equality against base-captured literals (D7–D9).
- `.claude/hooks/checksums.json` — regenerated as the last write (D10).

Base capture evidence: `implementation/base-diagnostics.txt`.

## Tests run

- `bun test ./.claude/hooks/tests/parallel-execution-rule.test.ts` — 6 pass at base (pre-edit, proving capture fidelity) and after edits.
- `bun run hooks:typecheck` — exit 0; no `as`/`!`/`any` added.
- `bun test` on `parallel-execution-mandate.test.ts` (16), `validate-parallel-execution.test.ts` (22), `registry-path-normalization.test.ts` (10) — all green, files unedited.
- `AKROGON_BASE=4d503b6780a0b230986ead2cdc54952634c9fac0 bun run hooks:parity` — 13 pass.
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings, untouched).
- `bun run hooks:selftest` (B full suite) — 1352 pass, 0 fail, 92 files.

## Known limitations

- `fullSkillPath: null` is type-reachable only; the rule's `skillPath` guard still prevents it at runtime (plan open limitation).
- D6's internal-mode fallback replaces a latent `skillName.toLowerCase()` crash that required a live `state.md`; unreachable under the test sandbox.
- F1's block `meta.skill` is `""` (null skillName) vs the named skill in F4/F6 — captured base behavior, asserted as-is.
- `checksums.json` diff includes generator sort normalization of unrelated entries in addition to the three touched files.

## Unverified criteria

None.
