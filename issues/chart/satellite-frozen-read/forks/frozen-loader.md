# Frozen loader

## Question
Do frozen 0.3.0 networks get a version-keyed read-only loader for status and shutdown, a config upgrade, or a documented unsupported state?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)
- runbook.md:91 freezes 0.3.0 networks to the shutdown lane

## Findings
- Keep freeze, add read-only loader; schema rule becomes "a bump ships a migration or a frozen-read path" (A,B,C systems-merged L3)
