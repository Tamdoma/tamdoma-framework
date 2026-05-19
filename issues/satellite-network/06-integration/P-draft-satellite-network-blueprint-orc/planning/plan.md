# Satellite Network Blueprint ORC Registry Source

## Purpose

This issue root preserves the Coordination Ask Registry source table consumed by `.claude/workflow/scripts/test-satellite-network-blueprint.ts`. The verifier parses this table instead of carrying registry rows inline, so row-shape drift and source/verification drift remain visible.

## Coordination Ask Registry

| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |
|---|---|---|---|---|---|
| 1 | ledger-state | network-runtime | ledger.json | preserve audited awaiting-approval state transitions | validateLedgerStateBehavior |
| 2 | network-config | network-runtime | pbn-network-config.json | preserve network concurrency and TTL fields | validateConfigFieldBehavior |
| 3 | network-audit | preapproval-status | network-deploy-readiness.json | require frozen audit completion evidence | validateNetworkReadiness |
| 4 | status-report | orchestrator-wrapper | STATUS.html | debounce status refreshes before approval | validateStatusHeaderBehavior + validateDebounceBehavior |
| 5 | drip-cadence | admin-pbn-drip | drip-suggestions.json | keep pbn-drip alias and per-network phase route | getSkillByName + phases/per-network |
| 6 | teardown | admin-pbn-teardown | teardown skills | share teardown intent id across teardown stages | intent_id === teardown |
| 7 | domain-purchase | runbook | runbook.md | keep domain purchase sequential | recordPurchase order + runbook text |
| 8 | operator-design-system | runbook | runbook.md | document bootstrap idempotent no-op behavior | runbook bootstrap text |
| 9 | approval-gate | checkpoint-gate | hook state | approve clears gate and reject preserves audited sites | validateCheckpointBehavior |

## Status

This is a restored source-of-truth issue artifact for the existing satellite-network verifier. It is not part of the Impeccable design gate implementation scope beyond restoring the parser-backed registry dependency that the C-fix review required.
