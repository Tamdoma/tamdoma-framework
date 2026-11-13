# U2 return — early check at the init boundary

Commit: 134a991f6fa40a3754e193c22bcac2c8c8703d3e (detached HEAD, one commit, init.ts only)

## Changed files and reasons

- .claude/skills/arch-plan-satellite-network/scripts/init.ts — sole owned path.
  Imports checkEarlyDomains/earlyCheckProblemLines/EarlyCheckInput/EarlyCheckResult
  from dev-cf-domain-purchase/libraries/early-check; InitDeps gains optional
  earlyCheck (production default binds checkEarlyDomains); the SiteLedger[]
  view moved up after the INIT_HOSTING_ACCOUNT_COLLISION check and is reused
  for the ledger object; earlyCheck runs on {ledger: {network_id, sites},
  config: labeledConfig, liveLogSiteIds: new Set()} and !ok throws
  'HALT: EARLY_CHECK_FAILED: ' + earlyCheckProblemLines(problems,'init')
  before writeJsonAtomic(cli.config) — nothing written before the throw.

## Tests run

- akrogon run-check --name u2-init-tests -- bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts
  → 44 pass / 1 fail (run f3a3a7d1-9d53-4ac8-b094-5521dc5d6a4c)
- akrogon run-check --name u2-init-early-check -- bun test ./.claude/skills/arch-plan-satellite-network/test/init-early-check.test.ts
  → 5 pass / 1 fail (run a540c17b-563a-4234-b0b7-715164ab8138)

All early-check criterion tests pass, including both spawned-CLI tests that
exercise the production default binding (missing-token exit 1; taken reply
halts then completes after rename).

## Known limitations

Two reds, both upstream test-harness defects in test/ files (worker cannot
edit; confirmed by A, who owns the fixes and cherry-picks this commit):

- F1 init.test.ts:812 'running init from another cwd yields the same
  network_key' — spawns init.ts directly, bypassing spawnInitCli, so
  INIT_CHECK_FIXTURE='ok' never reaches the preload. The real checkEarlyDomains
  runs; readSecret only reads process.env (no .env fallback), so
  CF_A1_API_TOKEN/CF_A2_API_TOKEN miss → EARLY_CHECK_FAILED, exit 1 vs
  expected 0. No init.ts change can satisfy both this spawn and the check
  contract.
- F2 init-early-check.test.ts:201 — runInit(cli, deps2.deps) where line 200's
  "const { deps: deps2 }" already gives the InitDeps, so deps2.deps is
  undefined → real createHostingLedger() → INIT_HOSTING_LEDGER_ENV:
  TAMDOMA_LEDGER_CF_ACCOUNT_ID. Intended call is runInit(cli, deps2).

## Unverified criteria

- Acceptance criterion "both test files green": blocked by F1 and F2 above;
  both are test-side fixes owned by A, not diff defects. All
  early-check-behavior criteria (1–4) verified green.
