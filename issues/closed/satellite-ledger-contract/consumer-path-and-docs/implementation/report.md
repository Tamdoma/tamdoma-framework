# Implementation report: consumer-path-and-docs

Commit: `58ceb867b` on `consumer-path-and-docs`.

## What landed

- `orchestrator-wrapper.ts` `main()` derives `siteArtifactRoot(networkId, siteId)`; `<site-root>` argv and the runbook row-8 argument removed; `orchestrator-wrapper.test.ts` spawn updated.
- `gather-network-state.ts` derives per-site root via `siteArtifactRoot(ledger.network_id, site.site_id)`; emitted `SiteState.artifact_root` is the derived root.
- `run-drip-cadence.ts` resolves `siteArtifactRoot(config.network_id, site.site_id)`; `artifact_root` dropped from `LedgerSite`.
- Drip fixture suite migrated to `<fixtureRoot>/seo/satellite-network/fixture-drip-2026-q2/<site_id>/` with `CLAUDE_PROJECT_DIR` on spawned runs; `validate-schemas.ts` and `kit/quickref.md` repointed. Regeneration also replaced stale canned-LLM-output files keyed by current prompt-template hashes.
- `audit-core.ts` reads built output through one `siteDist(siteRoot)` = `07-build/dist`; `run-fixtures.ts` writes there; ten subroutine input lines and `SKILL.md` updated.
- `framework-overview.md` and `llm-context.md` state the repo-root artifact root `seo/satellite-network/<network_id>/`; `cast-satellite-status-report/SKILL.md` names `admin-bootstrap-operator-ds` as `operator_ds_root` owner.
- New `.claude/hooks/tests/test-satellite-network-paths.ts` (standalone bun script; `bun test` does not discover `test-*.ts`) proves both consumers read where the wrapper writes against a ledger storing a bogus `artifact_root`. Wired as `test:satellite-network-paths` into `framework:verify:core`. `checksums.json` regenerated.

## Verification (all exit 0)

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

Changed files and reasons: wrapper/runbook/wrapper-test (D1), gather-network-state (D2), run-drip-cadence (D3), drip fixture suite + quickref (D4), audit-core + audit fixtures + subroutine docs + audit SKILL.md (D5), framework-overview + llm-context + cast SKILL.md (D6), new paths test + package.json + checksums.json (D7, D8).
Tests run: listed above, all green.
Known limitations: ledger `sites[].artifact_root` remains schema-required but unread by consumers; drift detection belongs to sibling ledger-contract leaves (plan open limitation).
Unverified criteria: none.
