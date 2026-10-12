# Drip inputs

## Question
Which step produces the drip engine's inputs, or does the engine read the control-root operator config?

### Carries
- #214 (2026-10-12): explicit network config and ledger path flags; where relative paths resolve and how config and ledger paths bind together (`run-drip-cadence.ts:251`, `:773`). Test renamed config, relocated ledger, legitimately empty banned set, stale inventories; the nonempty banned-list assertion `:544` needs a policy answer (B).
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a

## Findings
- run-drip-cadence.ts:773 reads network-root network-config.json; network-paths.ts:17 names satellite-network-config.json the control-root file; nothing in v2 writes the network-root file (C) vs wrong filename (A,B) [map-merged](../slots/map-merged.md)
