# Satellite Network Blueprint ORC

## Coordination Ask Registry

| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |
|---|---|---|---|---|---|
| 1 | ledger-state-contract | blueprint-orchestration | ledger.schema.json | Preserve the accepted satellite-network state enum. | validateLedgerStateBehavior |
| 2 | network-config-contract | blueprint-orchestration | network-config.network-mode.json | Preserve audit TTL and network concurrency fields. | validateConfigFieldBehavior |
| 3 | audit-readiness | blueprint-orchestration | audit-core.ts | Preserve frozen-time network readiness validation. | auditCoreReadinessProbe |
| 4 | status-reporting | blueprint-orchestration | render-network-header.ts | Preserve status command links and debounce behavior. | statusHeaderAndDebounceProbe |
| 5 | drip-cadence | blueprint-orchestration | write-pbn-drip-cadence | Preserve pbn-drip alias and per-network drip suggestions. | pbnDripProbe |
| 6 | teardown | blueprint-orchestration | admin-pbn-teardown skills | Preserve teardown intent wrappers. | teardownIntentProbe |
| 7 | domain-purchase | blueprint-orchestration | runbook.md | Preserve sequential domain-purchase guidance. | purchaseSequenceProbe |
| 8 | operator-design-system | blueprint-orchestration | runbook.md | Preserve idempotent operator DS bootstrap guidance. | operatorDsProbe |
| 9 | approval-gate | blueprint-orchestration | checkpoint gate | Preserve approve and reject checkpoint behavior. | checkpointBehaviorProbe |
