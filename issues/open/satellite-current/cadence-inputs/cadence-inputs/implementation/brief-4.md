# Brief 4: cadence fixture + harness (unit U4)

## 1. Goal

Rewrite the cadence fixture generator and its test harness to the canonical layout (plan D8) and wire the new criterion test into `test:drip-cadence`. Depends on U1 (new CLI) and U2 (new config shape) — they are landed on the branch already.

## 2. Numbered acceptance criteria

1. `scripts/regenerate-fixture.ts` writes the canonical layout under `<fixture>/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/`: `satellite-network-config.json` (renamed, `drip_cadence` carries `banned_outbound_domains: ["banned.example"]`, no `*_path` stale keys — approved pool path values point at that control dir), `ledger.json`, pools via `writeApprovedPools(controlRoot, networkId, siteIds)` from `../scripts/fixture-inputs`. No `banned-outbound-domains.json` or `site-domains.json` files. `ledger.config_hash` is the real `sha256(stableJsonForHash(config))` (import from `.claude/hooks/infrastructure/hash-canonical`), not `"fixture"`. Canned outputs move to `<fixture>/.spec/workspaces/seo/satellite-network/canned-llm-output/`. Replay canned dir target handling stays as the second arg. The committed fixture output stays committed-path-only or tmpdir per the existing target guard.
2. `test/run-fixture.ts` follows: `root`/`ledgerPath`/`configPath` point at the control dir; `runEngine`/`spawnEngine` call `run-drip-cadence.ts --network-id fixture-drip-2026-q2` with `cwd` unchanged; pool paths resolve inside the consumer (`resolveRepoPathField` accepts repo-relative and `.spec/` strings — keep pool path values pointing at the control dir); the `banned-outbound-domains.json` unlink case becomes a config `banned_outbound_domains` key deletion expecting `MISSING_INPUT` naming the key; the `site-domains.json` notions vanish; `cannedPath` resolves the canned dir next to the control root's parent. Every existing assertion kept where the behavior is unchanged (dedup counts, bundles, refusals, T1-T13).
3. `scripts/validate-schemas.ts`: fixture validation reads pools at `<fixture>/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/approved-{authority,dilutor}-pool.json`; drop the `site-domains.schema.json` validation of the deleted fixture file (the schema file itself stays for other consumers); emitted-bundle scan unchanged (bundles land under `seo/satellite-network/<net>/<site>/09-maintenance/`).
4. `.claude/hooks/tests/test-satellite-network-paths.ts` `scenarioDripDerivedRoot`: rewrite to canonical layout — config at `networkConfigPath(networkId)` (that helper already resolves under the temp project root), ledger at `networkLedgerPath(networkId)`, pools + inline `banned_outbound_domains` in config `drip_cadence`, run `run-drip-cadence.ts --network-id networkId`, keep the assertions (`drip-suggestions.json` under the derived `siteArtifactRoot` root, bogus `artifact_root` untouched).
5. `package.json` `test:drip-cadence`: `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts && bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts`.

## 3. Read-first list

- `scripts/regenerate-fixture.ts` — the layout to move; `scripts/fixture-inputs.ts` — committed helper with `writeApprovedPools`.
- `test/run-fixture.ts` — every path/CLI touch; `test/run-real-inputs.ts` — the committed criterion test (do not edit it; it's A's).
- `scripts/validate-schemas.ts`; `.claude/hooks/tests/test-satellite-network-paths.ts` (`scenarioDripDerivedRoot` ~`:95-160`).
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — canonical dirs; `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` for how pool paths resolve.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

`writeApprovedPools(root, networkId, siteIds, curatedAt?)` already exists — use it, don't re-author pools. `networkConfigPath`/`networkLedgerPath` resolve `TAMDOMA_TEST_SPEC_ROOT`-aware — in the fixture the engine's `CLAUDE_PROJECT_DIR=<fixtureRoot>` makes `<fixture>/.spec/...` canonical; `run-fixture.ts` spawns keep `env: fixtureEnv` (already carries `CLAUDE_PROJECT_DIR`).

## 5. Do-not, reasons and exceptions

- Do not edit `run-drip-cadence.ts`, the schema, `test/run-real-inputs.ts`, docs, or `run-satellite-update-replay.ts` — sibling/parent-owned; needed changes there are mismatches.
- Do not change engine semantics or add assertions to `run-fixture.ts` beyond what the layout change forces; a planned assertion that's now wrong is a mismatch return, not a quiet rewrite.
- Do not keep `banned-outbound-domains.json`/`site-domains.json` generation "for compatibility" — the files are gone (locked decision).
- `run-fixture.ts` edits: changing existing assertions requires citing which input-source change forces it; pure path/CLI rewiring needs no `Test-Change` trailer claim beyond naming the fixture-layout change.
- Do-not restated: owned paths, locked deletions, and test-correctness all belong to A.

## 6. Ordered steps

1. `regenerate-fixture.ts` (criterion 1).
2. `run-fixture.ts` rewiring (criterion 2).
3. `validate-schemas.ts` + `test-satellite-network-paths.ts` (criteria 3-4).
4. `package.json` wiring (criterion 5).
5. Regenerate the committed fixture: `bun .claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts .claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture .claude/workflow/scripts/fixtures/satellite-update-replay/canned-llm-output` — then `git add` the regenerated tree inside the fixture dirs (old `network/` tree must be deleted since nothing references it).
6. Run the commands below.

Advisory size: 5 files + regenerated fixture tree, under 45 turns.

## 7. Commands

- `akrogon run-check --name u4-run-fixture -- bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`
- `akrogon run-check --name u4-paths -- bun .claude/hooks/tests/test-satellite-network-paths.ts`
- `akrogon run-check --name u4-real-inputs -- bun .claude/skills/write-satellite-publish-cadence/test/run-real-inputs.ts`

All three must exit 0. The regenerated committed fixture must satisfy `git status` clean of stale `network/` files.

## 8. Done-when, evidence and report

All five criteria land, three commands green. Commit on the leaf branch in your worktree; a commit touching `test/run-fixture.ts` or `test-satellite-network-paths.ts` ends with `Test-Change: <path> cadence-inputs input-source rewrite: <what changed>` trailer per changed test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
