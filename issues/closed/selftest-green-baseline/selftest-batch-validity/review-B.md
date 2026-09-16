# Review B: selftest-batch-validity

Base: `1f6f24744343354a872e1c0b570858b5bb3a384c` — reviewed head: `85b630048345f4598ab9ae425bde7fe7fcd4d5c2` on `selftest-batch-validity`.

## Scope reviewed

One file: `.claude/hooks/tests/batch-scripts.test.ts` (+20/-1). `run()` gains `env: { ...process.env }`; new pin test `spawned validator honors TAMDOMA_TEST_SPEC_ROOT sandbox` at file end.

## Criteria check

1. Report states the verdict per case (environment-dependent, both) with the observed validator error `handoff-blueprint-mismatch: handoff declares test-blueprint but active workspace resolves local-business-website`, plus a consumer-repo reproduction at `d500d823`. Met.
2. Both named cases pass in `bun run hooks:selftest` (1441 pass / 0 fail reported; reviewer re-ran the file: 11 pass / 0 fail). Met.
3. Product-defect negative test N/A under an environment verdict; the pin test covers the fixed mechanism instead — red before the `run()` change, green after. Reasonable substitution, recorded in the report.
4. `bun run hooks:parity` 13 pass; `bun run contracts:verify` exit 0 (pre-existing `test-audit-backlink-portfolio` warnings only). Met.

## Defect inspection

- Root cause verified independently: `Bun.spawnSync` without `env` drops runtime `process.env` mutations, so the preload's `TAMDOMA_TEST_SPEC_ROOT` never reached the spawned validator; it read live `.spec` workspace state. The fix propagates the full env — superset of launch env, no removals.
- Pin test is hermetic: fixtures under `fixtureRoot` (`.temp`, gitignored), env restored in `finally`, no live-root writes. Asserts a fixed error-code reference, which is permitted.
- Design exclusions honored: no change to `validate-handoff-schema.ts`, the validator, or the shell scripts.
- No AREA.md files in the diff; no doc/index updates owed for a test-only change.

## Findings

None.

## Verdict

ready
