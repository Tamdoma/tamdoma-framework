# Brief: consumer-path-and-docs

## What
Every producer and consumer derives site paths from network-paths.ts, the audit reads the folder the build writes, and the docs say so.

## Why
`network-paths.ts` is the single path declaration since 65d43c03b, but `orchestrator-wrapper.ts:176-180` still takes siteRoot as a CLI argument, `cast-satellite-status-report/scripts/gather-network-state.ts:154-158` and `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:610` join `artifact_root` raw, `test-audit-satellite-network/scripts/audit-core.ts:474,557-559` reads `siteRoot/dist` while the build writes `siteRoot/07-build/dist`, and `framework-overview.md:329-338` still places deliverables under `.spec/`.

## Done-criteria
1. The wrapper derives siteRoot from `siteArtifactRoot(networkId, siteId)`; the CLI argument and the runbook line telling the orchestrator to supply it are removed.
2. gather-network-state.ts and run-drip-cadence.ts resolve `artifact_root` through `siteArtifactRoot`; `hooks/tests/test-satellite-network-paths.ts` asserts both consumers read where the wrapper writes.
3. audit-core.ts reads `07-build/dist`; `test/run-fixtures.ts` writes fixtures there; the audit suite passes.
4. `framework-overview.md` and `llm-context.md` state the repo-root artifact root; `cast-satellite-status-report/SKILL.md:73` names `admin-bootstrap-operator-ds` as the owner of `operator_ds_root`.
