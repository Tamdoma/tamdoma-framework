# Drip inputs

## Question
Which step produces the drip engine's inputs, or does the engine read the control-root operator config?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a

## Findings
- run-drip-cadence.ts:773 reads network-root network-config.json; network-paths.ts:17 names satellite-network-config.json the control-root file; nothing in v2 writes the network-root file (C) vs wrong filename (A,B) [map-merged](../slots/map-merged.md)
