# Implementation report: legacy-config-compat

Base: `5ee9b5236` (`origin/main` at fetch). Committed head: `41eb645cb`. Refresh: rebased the leaf onto `origin/main` at pass start — prior base `c71f316ec`, prior head `a96bb7e89` (planning test commit), new head after rebase `15a8dd40e`; no conflicts.

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `banned_outbound_domains` dropped from `drip_cadence.required`; the four retired keys returned as optional `deprecated: true` properties with their dda95eaaa~1 constraints; an `allOf` (`anyOf` either-source + `not` both) enforces exactly one ban source. Worker U1 commit `e80f08e12` (cherry-picked from `166ec72e5`).
- `.claude/workspaces/seo/satellite-network/README.md` — one sentence in `## Schema Version` recording the 0.6.0 deprecated-key compatibility. Same commit.
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts` — `DripCadenceConfig` gains `banned_outbound_domains_path?`; `bannedOutboundDomains(drip)` resolves the legacy path through `resolve(repoRoot(), p)`, refuses both/neither/missing/malformed by name. Worker U2 commit `979c3d49d` (cherry-picked from `4131c0a16`).
- `.claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts`, `run-drip-cadence.ts` — call sites pass the cadence block. Same commit.
- `.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`, `test/fixtures/frozen-configs/{pre-dda95eaaa,inline-0-6-0}.satellite-network-config.json` — planned frozen-config tests, committed during planning (`15a8dd40e`).
- `.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` — planned legacy cadence block (`15a8dd40e`), plus three A corrections to it (`bf693bf9c`, `9426c24fd`, `41eb645cb`) with `Test-Change` trailers: the planned test wrote `legacy/banned-domains.json` before `regenerate()`, which `rmSync`s `fixtureRoot`; writes now follow the regenerate calls and `mkdir` the dir; the empty-policy leg asserts the dry-run JSON `sites` array (`sites_processed` is wet-run output). U2 returned a mismatch naming this defect; the correction is A's under the planned-test rule.
- No worker worktrees remain; `git worktree list` shows only the leaf.

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `bun test ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts` | base `15a8dd40e` | red as planned: `SATELLITE_CONFIG_SCHEMA_MISMATCH … must have required property 'banned_outbound_domains'` (`check-legacy-config-readers-1792447185608-1250482.log`) |
| `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts` | base `15a8dd40e` | red as planned: `MISSING_INPUT: drip_cadence.banned_outbound_domains` from proposal-context on the legacy shape (`check-legacy-config-cadence-1792447195586-1253713.log`) |
| criterion-7 deliberate break (transient required `deliberate_break_probe`, reverted) | base | both frozen-reader tests red on the added required field |
| U1 `u1-legacy-readers` | worker `166ec72e5` | 7 pass / 2 resolver reds expected pre-U2 (`check-u1-legacy-readers-1792447406030-1422503.log`) |
| U2 `u2-resolver` | worker `4131c0a16` | resolver legs green, reader reds expected pre-U1 (`check-u2-resolver-1792447627816-1554534.log`); `u2-cadence` surfaced the fixture-ordering mismatch (`check-u2-cadence-1792447545168-1450838.log`) |
| `legacy-config-readers` rerun | head `979c3d49d` | 9 pass / 0 fail (`check-legacy-config-readers-1792447690923-1613609.log`) |
| `legacy-config-cadence` rerun | head `41eb645cb` | `drip fixture smoke: ok`, exit 0 (`check-legacy-config-cadence-1792447738326-1652246.log`) |
| `bun run test:satellite-network` (87 tests, ~40s) | head `41eb645cb` | green (`check-satellite-network-suite-1792447806429-1700754.log`) |
| `bun run test:drip-cadence` (~2.5 min wall incl. run-fixture + run-real-inputs) | head `41eb645cb` | green (`check-drip-cadence-suite-1792447824310-1763224.log`) |
| `bun test ./.claude/hooks/tests/satellite-config-gate.test.ts` | head `41eb645cb` | 6 pass green (`check-satellite-config-gate-1792447837172-1783387.log`) |
| `bun run test:satellite-network-plan` (174 tests, ~24s) | head `41eb645cb` | green (`check-satellite-network-plan-1792447861273-1783389.log`) |
| `bun run test:satellite-fixture-network` (~1.5 min wall) | head `41eb645cb` | green (`check-fixture-network-1792447871271-1805794.log`) |
| `bun .claude/hooks/tests/test-satellite-network-paths.ts` | head `41eb645cb` | green (`check-satellite-network-paths-1792447871621-1814820.log`) |
| `akrogon verify` | head `41eb645cb` | `verify leaf 41eb645cb…: green`, `verify cheap: 0` (`check-cheap-1792447909342-1819920.log`) |

## Criteria coverage

1. Frozen pre-dda95eaaa bytes pass `readSatelliteConfig`/`assertValidSatelliteConfig`; base red observed. Covered by `legacy-config-readers`.
2. Bytes/hash/seed/identity-binding unchanged after read; a `drip_cadence` edit is refused `CONFIG_HASH_MISMATCH` by the real `network-plan.ts`. Same proof.
3. Legacy-path domain published in `banned_domains` by the real `proposal-context.ts` and refused `BANNED_DOMAIN_TARGET` by the engine; inline arm by the existing fixture case and `run-real-inputs` C3. `legacy-config-cadence`.
4. Relative path resolves against the repo root with the engine spawned from a foreign cwd; absolute used as given. `legacy-config-cadence`.
5. Both/neither refuse at the schema boundary naming `/drip_cadence`; cadence-side refusals (dual `INVALID_INPUT`, neither `MISSING_INPUT`, missing/malformed file by path) verified byte-safe by `runExpectFailure`; `[]` and `{"domains":[]}` accepted. Both proofs.
6. Retired keys point at missing files throughout the legacy legs and cadence still runs. `legacy-config-cadence`.
7. Both frozen configs green under the suites; adding a required `drip_cadence` property turns the reader tests red (observed at planning).

## check.fix pass (F2)

- Reviewed base/head (B): `5ee9b5236` / `41eb645cb`. Handed-off base/head: `5ee9b5236` / `d542ba186` (B's F1 repair `48cef3e0c`, rebased). Opening refresh: `git rebase origin/main` replayed all seven commits unchanged (`41eb645cb` -> `8737518bb` …, `48cef3e0c` -> `d542ba186`); no conflicts, no content change.
- F2 (Handed to A, check.fix missing-case exception): added the frozen inline 0.6.0 config to the resolver in the planned test, commit `5fffc635d` with `Test-Change` trailer. Deliberate break before commit: appending `deliberate-break.example` to the resolver's inline result made the new case red (`check fix-f2-red: 1` at `implementation/check-fix-f2-red-1792448181133-1982323.log`); reverted, then `check fix-f2-green: 0` at `implementation/check-fix-f2-green-1792448184702-1987267.log` — 10 pass / 0 fail.
- F1 was repaired by B in `48cef3e0c`/`d542ba186` (producer preflight, SKILL.md and quickref consume the resolved `banned_domains`); reviewed in the diff, consistent with criterion 5's naming rule.
- `akrogon verify` on committed head `5fffc635d`: `verify leaf 5fffc635d…: green`, `verify cheap: 0` (`implementation/check-cheap-1792448232006-2006821.log`).

## Known limitations

- A legacy relative path that only ever resolved from a non-root cwd is unsupported by design (fork decision 1 limit).
- `run-satellite-update-replay.ts` keeps its inline-array assertion: its only config source is the canonical inline-shaped snapshot, so it cannot meet a legacy config (D5).

## Unverified criteria

None.
