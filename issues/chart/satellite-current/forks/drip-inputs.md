# Drip inputs

## Question
Which step produces the drip engine's inputs, or does the engine read the control-root operator config?

### Carries
- #214 (2026-10-12): explicit network config and ledger path flags; where relative paths resolve and how config and ledger paths bind together (`run-drip-cadence.ts:251`, `:773`). Test renamed config, relocated ledger, legitimately empty banned set, stale inventories; the nonempty banned-list assertion `:544` needs a policy answer (B).
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a

## Findings
- run-drip-cadence.ts:773 reads network-root network-config.json; network-paths.ts:17 names satellite-network-config.json the control-root file; nothing in v2 writes the network-root file (C) vs wrong filename (A,B) [map-merged](../slots/map-merged.md)

## Taken
2026-10-18, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) and [B rebuttal](../slots/forks-rebuttal-B.md).

1. Paths: the engine resolves config and ledger only through `network-paths.ts` by network id, matching init and the shared ledger readers (B R1, A). No `--network-config-path` or `--ledger-path`: a cadence-only override could commit to a ledger the next phase never reads. #214's flag request is superseded by this choice. Noncanonical consumer layouts need separate adoption evidence and are off route.
2. Domains derive from the ledger. Candidates come from the frozen research citations with their source fields. No provisioning step and no copied lists (A,B).
3. Bans: one policy list in the control config. `[]` is valid, a missing list still fails. Sibling exclusion derives from the ledger. Config changes respect the `config_hash` refusal (A,B).
4. Page inventory stays derived from sitemap and weave manifest. Missing expected published pages fail against the deployed snapshot. Valid empty work passes (B).
5. Schema and runbook drop the obsolete page-inventory fields and name the canonical files (B).
6. The approved-pool envelopes, their preflight rules and their uses at E:709 and E:919 are retired by cadence-ideation together with the producer that replaces them, never before (B R2).
7. Rejected: a provisioning step (second copies that go stale), explicit path flags (second authority), relabelling research `observed_at` as a curation date (B).
