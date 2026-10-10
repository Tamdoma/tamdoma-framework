# Gate arg binding

## Question
Are gate argument paths resolved when they are bound?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- skill-completion.ts:1010-1026 resolveGateArg binds raw paths (A); resolve at binding recommended (B,C) [map-merged](../slots/map-merged.md)
