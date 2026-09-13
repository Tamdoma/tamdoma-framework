# Review B: consumer-path-and-docs

Base: `7e08439ca` (AKROGON_BASE). Reviewed head: `58ceb867b`.

## Scope checked

Whole initial diff against plan D1-D8, brief criteria, and live contracts. No `AREA.md` files in the diff — area check vacuous.

## Findings

None.

Verified:

- `orchestrator-wrapper.ts` `main()` derives `siteArtifactRoot(networkId, siteId)`; usage string and runbook row 8 updated; exported signatures unchanged; `orchestrator-wrapper.test.ts` spawn updated and now builds expected inputs against the true per-site root (previously passed the network root as `siteRoot` — the change makes the test more accurate).
- `gather-network-state.ts` derives the root once per site in the map callback, threads it into `gatherSite`/`fallbackSite`, emits it as `SiteState.artifact_root`. Downstream uses of `SiteState.artifact_root` are display-only (`render-per-site-card.ts` `source_artifact`, error messages); nothing re-joins it, so the relative→absolute change is safe. `network-state.schema.json` types it as plain `string`.
- `run-drip-cadence.ts` uses `siteArtifactRoot(config.network_id, site.site_id)`; `config.network_id === ledger.network_id` is asserted in `validatePreflight` before the loop; `artifact_root` dropped from `LedgerSite` (subset typing tolerates the stored field).
- New `test-satellite-network-paths.ts` is a real end-to-end check: spawns the actual wrapper CLI and drip engine, stores a bogus `artifact_root` in both ledgers, asserts persona read and `drip-suggestions.json` write land under the derived root and the bogus path stays untouched. Standalone-script form is correct — `bun test` does not discover `test-*.ts`; wired via `test:satellite-network-paths` into `framework:verify:core`.
- Drip fixture migration is consistent: `fixtureEnv` sets `CLAUDE_PROJECT_DIR` to the resolved fixture root, `regenerate-fixture.ts` writes canonical `artifact_root` strings and the matching inventory pattern, `validate-schemas.ts` repointed, `quickref.md` corrected. Regenerated canned-LLM-output files are keyed by current prompt-template hashes — the old keys were stale relative to the templates.
- `audit-core.ts` routes all 12 built-output sites through `siteDist()`; `route: 'dist'` label and `ajv/dist/2020` untouched; fixtures write under `07-build/dist` including manifest slot paths; ten subroutine input lines and `SKILL.md` updated. Matches `BUILD_DIST_PATH = "07-build/dist"` in dev-cf-pages-deploy and `phase-input-map.json`.
- Doc lines: `framework-overview.md` and `llm-context.md` state the repo-root artifact root; `cast-satellite-status-report/SKILL.md` names `admin-bootstrap-operator-ds` as `operator_ds_root` owner (verified: that skill writes `.claude/shared/design-systems/_operator/`).
- `checksums.json` regenerated (includes the new test file plus entries for files added since the last regeneration — mechanical).
- No `issues/` files on the branch; worktree clean after commit.

## Evidence

```text
bun .claude/hooks/tests/test-satellite-network-paths.ts        → satellite network paths: ok
bun run hooks:selftest                                          → 1322 pass, 0 fail
bun run hooks:parity                                            → 13 pass, 0 fail
bun run contracts:verify                                        → contracts: ok (pre-existing warnings)
bun run test:audit-satellite-network                            → 66 PASS, 0 FAIL
bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts → drip fixture smoke: ok
bun run test:cast-satellite-status-report                       → all PASS
bun run test:satellite-network-blueprint                        → all PASS
```

## Verdict

ready
