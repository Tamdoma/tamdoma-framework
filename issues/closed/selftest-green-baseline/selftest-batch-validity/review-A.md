# Review A: selftest-batch-validity

- Base: `1f6f24744343354a872e1c0b570858b5bb3a384c`
- Reviewed head: `85b630048345f4598ab9ae425bde7fe7fcd4d5c2`
- Diff: `.claude/hooks/tests/batch-scripts.test.ts` only, +20/-1 (D2 one-line `env` in `run()`, D3 pin test). No AREA.md files in diff.

## Verification evidence

- Mechanism verified live: `Bun.spawnSync` without `env` does not inherit runtime `process.env` mutations; with `env: { ...process.env }` it does (spawned `printenv` check, this machine).
- Error site verified: `handoff-blueprint-mismatch` emitted at `validate-handoff-schema.ts:172` when `resolveEffectivePhases` returns a blueprint differing from the handoff's; `readEffectivePhases` → `specPath('orchestrator','state.md')` → `rootSpecDir()` honors `TAMDOMA_TEST_SPEC_ROOT` (`repo-paths/index.ts:88-91`).
- `bun test --isolate ./.claude/hooks/tests/batch-scripts.test.ts` clean: 11 pass, 0 fail.
- Same file with `.spec` planted at worktree root (workspace `website`, blueprint `local-business-website`): 11 pass, 0 fail. `.spec` removed after; worktree clean.
- `AKROGON_BASE=1f6f247… bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing `test-audit-backlink-portfolio` warnings only).
- `bun run hooks:selftest`: 1441 pass, 0 fail across 99 files.
- Blueprint `local-business-website` resolvable at `.claude/workspaces/website/blueprints/local-business-website.md`.

## Findings

None.

## Notes (non-blocking observations, not findings)

- The pin test depends on `testpfx-r1-b1.json` emitted by the earlier batch test; this ordering dependency matches existing file style (`objective`, `batch handoff units` tests read the same emitted files).
- Pin restores `process.env.TAMDOMA_TEST_SPEC_ROOT` in `finally` including the `undefined` → `delete` case; env-var access style matches sibling `deliverable-verification.test.ts:22`.
- Report's consumer-reproduction claim (`north-fork-radiance` at `d500d823`, 8 pass / 2 fail) is consistent with the verified mechanism; not independently re-run there, but the planted-`.spec` run here reproduces the same condition.

## Criteria

1. Report states per-case verdict with observed validator error text — met.
2. Both named cases pass in `hooks:selftest` — met (1441/0).
3. Product-defect negative test N/A under environment verdict; D3 pin covers the fixed mechanism — met.
4. `hooks:parity` + `contracts:verify` exit 0 — met.

## Verdict

ready

## Merge evidence (slot A)

- Rebase: `85b630048` onto `origin/main` `0581a294a` — clean, no conflicts. Rebased head: `3f7b9b6ea`.
- `AKROGON_BASE` refreshed to `0581a294a5eed0cd0821a307e146fe20d0fc8acb`.
- `bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing `test-audit-backlink-portfolio` warnings only).
- `test_changed` (parity + contracts under refreshed AKROGON_BASE): green.
- `bun run hooks:selftest`: 1441 pass, 0 fail across 99 files.
