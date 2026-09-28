# Coordination Ask Registry - satellite-network blueprint

| # | source_leaf | target_leaf | target_artifact | asked_change | verification_probe |
|---|---|---|---|---|---|
| 1 | ledger-state | network-runtime | ledger.json | preserve audited awaiting-approval state transitions | validateLedgerStateBehavior |
| 2 | network-config | network-runtime | satellite-network-config.json | preserve network concurrency and TTL fields | validateConfigFieldBehavior |
| 3 | network-audit | preapproval-status | network-deploy-readiness.json | require frozen audit completion evidence | validateNetworkReadiness |
| 4 | status-report | orchestrator-wrapper | STATUS.html | status header links every satellite alias | validateStatusHeaderBehavior |
| 5 | drip-cadence | admin-satellite-publish-cadence | drip-suggestions.json | keep satellite-publish-cadence alias and per-network phase route | getSkillByName + phases/per-network |
| 6 | teardown | admin-satellite-decommission | teardown skills | share teardown intent id across teardown stages | intent_id === teardown |
| 7 | domain-purchase | runbook | runbook.md | keep domain purchase sequential | recordPurchase order + runbook text |
| 8 | operator-design-system | runbook | runbook.md | document bootstrap idempotent no-op behavior | runbook bootstrap text |
| 9 | approval-gate | checkpoint-gate | hook state | approve refuses a frozen 0.3.0 ledger and reject halts named sites while preserving audited sites | validateCheckpointBehavior |
