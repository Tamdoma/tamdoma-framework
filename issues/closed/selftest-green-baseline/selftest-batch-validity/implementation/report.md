# Implementation report: selftest-batch-validity

## Verdict

Environment-dependent, both cases. The generated handoffs are schema-valid; the spawned `validate-handoff.ts` resolved the live repo's `.spec` workspace state instead of the preload sandbox.

- `batch-scripts.test.ts:143` — passes clean at HEAD; fails `handoff-blueprint-mismatch: handoff declares test-blueprint but active workspace resolves local-business-website` when a `.spec` with an active blueprint workspace is present.
- `batch-scripts.test.ts:221` — same verdict, same error.

## Root cause

`bunfig.toml` preloads `spec-sandbox-preload.ts`, which calls `setTestSpecRoot()` — a runtime `process.env.TAMDOMA_TEST_SPEC_ROOT` write. `Bun.spawnSync` without an explicit `env` option does not inherit runtime env mutations (verified: spawned `printenv` sees the var unset while the parent has it). The test's `run()` spawned the validator with no `env`, so it read the live `.spec`. Framework HEAD has no `.spec` → `unavailable` → VALID. Consumer `north-fork-radiance` at `d500d823` has workspace `website` on `local-business-website` → `handoff-blueprint-mismatch`, deterministically. Reproduced in the consumer checkout: identical test file and preload, 8 pass / 2 fail with the mismatch error. WSL2 was incidental.

## Changed files and reasons

- `.claude/hooks/tests/batch-scripts.test.ts` —
  - `run()` (:33): added `env: { ...process.env }` to `Bun.spawnSync`, so spawned scripts honor the preload's `TAMDOMA_TEST_SPEC_ROOT` sandbox (its documented contract).
  - New pin test `spawned validator honors TAMDOMA_TEST_SPEC_ROOT sandbox`: points the env var at a fixture foreign-spec (workspace `website`, blueprint `local-business-website`), asserts the spawned validator exits 1 with `handoff-blueprint-mismatch`, restores env in `finally`. Red before the `run()` fix, green after — the environment-verdict analog of criterion 3's negative test.

No changes to `validate-handoff-schema.ts`, `validate-handoff.ts`, or the shell scripts: ambient-state resolution is intended validator behavior in production; the defect was the test spawn (design exclusion honored).

## Commands run

- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` — baseline clean: 10 pass, 0 fail.
- Same file with `.spec` planted at worktree root (workspace `website`, blueprint `local-business-website`), before fix: 8 pass, 2 fail — both named cases `handoff-blueprint-mismatch` (red evidence).
- Same file with `.spec` still planted, after fix: 11 pass, 0 fail including the pin (green evidence). `.spec` removed after.
- Same file clean, after fix: 11 pass, 0 fail.
- `bun run hooks:selftest` (B, full suite): 1441 pass, 0 fail across 99 files.
- `AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c bun run hooks:parity && bun run contracts:verify` — 13 parity pass, contracts ok (pre-existing `test-audit-backlink-portfolio` warnings), exit 0.
- Consumer reproduction (read-only, `north-fork-radiance` at `d500d823`): `bun test ./.claude/hooks/tests/batch-scripts.test.ts` → 8 pass, 2 fail, `handoff-blueprint-mismatch` on both named cases.

## Base and head

- Base: `1f6f24744343354a872e1c0b570858b5bb3a384c` (AKROGON_BASE)
- Head: `85b630048345f4598ab9ae425bde7fe7fcd4d5c2` on branch `selftest-batch-validity`

## Deviations from plan

None. D2 and D3 implemented as written.

## Known limitations

- The consumer repo stays red until it takes a framework update containing this fix; the leaf repairs the framework test, not the consumer checkout.
- The pin depends on `local-business-website` remaining resolvable under `.claude/workspaces/website/blueprints/`; if renamed, the pin fails loudly and is updated.
- The same spawnSync env-inheritance mechanism may explain the sibling leaf's three Skill-return lifecycle failures if those cases spawn hooks that read `.spec` state; noted for `selftest-skill-return`.

## Unverified criteria

None. Criterion 3's product-defect negative test is N/A (environment verdict); the pin test covers the fixed mechanism instead.
