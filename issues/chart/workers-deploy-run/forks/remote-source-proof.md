# Remote source proof

## Question
When static bring-up finds the source is not on the remote, does it stop with a repair step or push it, and does it reuse the verifyRemoteProductionCommit call EmDash bring-up runs?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)
- Operator wording in INTAKE: source proven on the remote before any Cloudflare change

## Findings
- verifyRemoteProductionCommit runs at deploy-core.ts:2093,2477,2759,2920; static bring-up has none and halts at :769 (C systems rebuttal R1)
- Pushing needs operator consent (A,B,C) [map-merged](../slots/map-merged.md)
